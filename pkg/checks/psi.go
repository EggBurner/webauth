package checks

import (
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"slices"
	"strings"
)

const (
	psiEndpoint        = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"
	maxPSIFindingsEach = 6
)

// Lighthouse category -> our category. Best practices counts towards
// "Security / Best practices" in the score model.
var psiCategories = map[string]string{
	"performance":    Performance,
	"accessibility":  Accessibility,
	"seo":            SEO,
	"best-practices": Security,
}

type psiResponse struct {
	Error *struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
	} `json:"error"`
	LighthouseResult *struct {
		FinalURL     string `json:"finalDisplayedUrl"`
		RuntimeError *struct {
			Code    string `json:"code"`
			Message string `json:"message"`
		} `json:"runtimeError"`
		Categories map[string]struct {
			Score     *float64 `json:"score"`
			AuditRefs []struct {
				ID     string  `json:"id"`
				Weight float64 `json:"weight"`
				Group  string  `json:"group"`
			} `json:"auditRefs"`
		} `json:"categories"`
		Audits map[string]struct {
			Title            string   `json:"title"`
			Description      string   `json:"description"`
			Score            *float64 `json:"score"`
			ScoreDisplayMode string   `json:"scoreDisplayMode"`
			DisplayValue     string   `json:"displayValue"`
			NumericValue     float64  `json:"numericValue"`
		} `json:"audits"`
	} `json:"lighthouseResult"`
}

type psiData struct {
	Strategy string            `json:"strategy"`
	FinalURL string            `json:"finalUrl"`
	Metrics  map[string]string `json:"metrics"` // Core Web Vitals and friends, display values
}

var metricIDs = map[string]string{
	"first-contentful-paint":   "FCP",
	"largest-contentful-paint": "LCP",
	"total-blocking-time":      "TBT",
	"cumulative-layout-shift":  "CLS",
	"speed-index":              "Speed Index",
}

// PSICheck asks Google PageSpeed Insights to run Lighthouse (mobile) on the
// page, then trims its ~1 MB answer down to four scores and the failing
// audits that matter most.
func PSICheck(ctx context.Context, u *url.URL) (*Result, error) {
	q := url.Values{}
	q.Set("url", u.String())
	q.Set("strategy", "mobile")
	for _, c := range []string{"PERFORMANCE", "ACCESSIBILITY", "BEST_PRACTICES", "SEO"} {
		q.Add("category", c)
	}
	if key := os.Getenv("PSI_API_KEY"); key != "" {
		q.Set("key", key)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, psiEndpoint+"?"+q.Encode(), nil)
	if err != nil {
		return nil, err
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		if errors.Is(err, context.DeadlineExceeded) {
			return nil, &SiteError{Msg: "PageSpeed Insights took too long to test the page."}
		}
		return nil, fmt.Errorf("psi request: %w", err)
	}
	defer resp.Body.Close()

	var out psiResponse
	if err := json.NewDecoder(io.LimitReader(resp.Body, 32<<20)).Decode(&out); err != nil {
		return nil, fmt.Errorf("psi decode (HTTP %d): %w", resp.StatusCode, err)
	}
	if out.Error != nil {
		log.Printf("psi error %d: %s", out.Error.Code, out.Error.Message)
		switch {
		case out.Error.Code == 400 && strings.Contains(out.Error.Message, "API key not valid"),
			out.Error.Code == 403:
			// Our configuration, not the site: bad key, key restricted to
			// websites (HTTP referrers), or the API not enabled for the project.
			return nil, fmt.Errorf("psi rejected the API key: %s", out.Error.Message)
		case out.Error.Code == 429:
			return nil, &SiteError{Msg: "PageSpeed Insights is over its daily quota. Try again later."}
		case strings.Contains(out.Error.Message, "FAILED_DOCUMENT_REQUEST"),
			strings.Contains(out.Error.Message, "ERRORED_DOCUMENT_REQUEST"),
			strings.Contains(out.Error.Message, "DNS_FAILURE"):
			return nil, &SiteError{Msg: "PageSpeed Insights couldn't load the page."}
		default:
			return nil, &SiteError{Msg: "PageSpeed Insights couldn't test the page."}
		}
	}
	lr := out.LighthouseResult
	if lr == nil {
		return nil, fmt.Errorf("psi: no lighthouseResult (HTTP %d)", resp.StatusCode)
	}
	if lr.RuntimeError != nil && lr.RuntimeError.Code != "NO_ERROR" {
		return nil, &SiteError{Msg: "PageSpeed Insights couldn't load the page."}
	}

	res := &Result{Scores: map[string]int{}}
	d := psiData{Strategy: "mobile", FinalURL: lr.FinalURL, Metrics: map[string]string{}}
	for id, name := range metricIDs {
		if a, ok := lr.Audits[id]; ok && a.DisplayValue != "" {
			d.Metrics[name] = a.DisplayValue
		}
	}

	for lhCat, ourCat := range psiCategories {
		cat, ok := lr.Categories[lhCat]
		if !ok || cat.Score == nil {
			continue
		}
		res.Scores[ourCat] = int(math.Round(*cat.Score * 100))

		type candidate struct {
			f      Finding
			weight float64
			score  float64
		}
		var cands []candidate
		for _, ref := range cat.AuditRefs {
			a, ok := lr.Audits[ref.ID]
			if !ok || a.Score == nil || *a.Score >= 0.9 {
				continue
			}
			switch a.ScoreDisplayMode {
			case "numeric", "binary", "metricSavings":
			default:
				continue // informative, manual, notApplicable
			}
			// Performance audits with weight 0 are opportunities ("insights");
			// keep them, other categories' weight-0 audits are noise.
			if ref.Weight == 0 && lhCat != "performance" {
				continue
			}
			cands = append(cands, candidate{
				f: Finding{
					ID:       "psi." + ref.ID,
					Category: ourCat,
					Severity: psiSeverity(lhCat, ref.Weight, *a.Score),
					Title:    a.Title,
					Detail:   a.DisplayValue,
					Fix:      cleanDescription(a.Description),
				},
				weight: ref.Weight,
				score:  *a.Score,
			})
		}
		// Heaviest, then worst-scoring audits first.
		slices.SortStableFunc(cands, func(a, b candidate) int {
			if c := cmp.Compare(b.weight, a.weight); c != 0 {
				return c
			}
			return cmp.Compare(a.score, b.score)
		})
		for i, c := range cands {
			if i == maxPSIFindingsEach {
				break
			}
			res.Findings = append(res.Findings, c.f)
		}
	}

	if len(res.Scores) == 0 {
		return nil, &SiteError{Msg: "PageSpeed Insights returned no scores for the page."}
	}
	res.Data = d
	return res, nil
}

func psiSeverity(category string, weight, score float64) string {
	if category == "performance" {
		switch {
		case weight > 0 && score < 0.5:
			return Critical
		case weight > 0 || score < 0.5:
			return Warning
		default:
			return Minor
		}
	}
	switch {
	case weight >= 7:
		return Critical
	case weight >= 3:
		return Warning
	default:
		return Minor
	}
}

var (
	mdLink    = regexp.MustCompile(`\[([^\]]+)\]\([^)]+\)`)
	learnMore = regexp.MustCompile(`(?i)\s*learn (more|how)[^.]*\.?\s*$`)
)

// cleanDescription turns Lighthouse's markdown description into plain text
// and drops the trailing "Learn more ..." link.
func cleanDescription(s string) string {
	s = mdLink.ReplaceAllString(s, "$1")
	s = learnMore.ReplaceAllString(s, "")
	s = strings.ReplaceAll(s, "`", "")
	return strings.TrimSpace(s)
}
