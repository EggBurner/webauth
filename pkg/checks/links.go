package checks

import (
	"context"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"strings"
	"sync"

	"golang.org/x/net/html"

	"webaudit/pkg/ssrf"
)

const (
	maxLinks         = 50
	linkConcurrency  = 10
	maxLinkFindings  = 10
	internalLinkCost = 10 // score points per broken internal link
	externalLinkCost = 5
)

type linkResult struct {
	URL      string `json:"url"`
	Status   int    `json:"status,omitempty"` // 0 when there was no answer
	Error    string `json:"error,omitempty"`
	Internal bool   `json:"internal"`
}

type linksData struct {
	Found   int          `json:"found"`   // unique links on the page
	Checked int          `json:"checked"` // at most maxLinks
	Blocked int          `json:"blocked"` // 401/403/429/999 or timed out: likely bot protection, not counted as broken
	Broken  []linkResult `json:"broken"`
}

// LinksCheck collects the links on the page and checks up to 50 of them in
// parallel (HEAD, falling back to GET), reporting 4xx/5xx and dead hosts.
func LinksCheck(ctx context.Context, u *url.URL) (*Result, error) {
	page, err := FetchPage(ctx, u)
	if err != nil {
		return nil, err
	}

	links := collectLinks(page)
	d := linksData{Found: len(links), Broken: []linkResult{}}
	if len(links) > maxLinks {
		links = links[:maxLinks]
	}
	d.Checked = len(links)

	client := ssrf.Client(true)
	results := make([]linkResult, len(links))
	sem := make(chan struct{}, linkConcurrency)
	var wg sync.WaitGroup
	for i, link := range links {
		wg.Add(1)
		go func() {
			defer wg.Done()
			sem <- struct{}{}
			defer func() { <-sem }()
			status, err := probe(ctx, client, link)
			results[i] = linkResult{URL: link, Status: status, Internal: sameSite(link, page.URL)}
			switch {
			case err != nil && ctx.Err() != nil:
				// The whole check ran out of time; that says nothing about the link.
				results[i].Error = "skip"
			case err != nil:
				results[i].Error = describeLinkErr(err)
			}
		}()
	}
	wg.Wait()

	var f []Finding
	score := 100
	skipped := 0
	for _, r := range results {
		switch {
		case r.Error == "skip":
			skipped++
			continue
		case r.Error == "slow" || r.Status == 401 || r.Status == 403 || r.Status == 429 || r.Status == 999:
			d.Blocked++
			continue
		case r.Error == "" && r.Status < 400:
			continue
		}
		d.Broken = append(d.Broken, r)
		cost, sev, where := externalLinkCost, Minor, "External"
		if r.Internal {
			cost, sev, where = internalLinkCost, Warning, "Internal"
		}
		score -= cost
		if len(f) < maxLinkFindings {
			detail := r.Error
			if r.Status != 0 {
				detail = fmt.Sprintf("HTTP %d", r.Status)
			}
			f = append(f, Finding{
				ID:       "links.broken." + fmt.Sprint(len(f)),
				Category: SEO,
				Severity: sev,
				Title:    fmt.Sprintf("%s link is broken: %s", where, shorten(r.URL)),
				Detail:   detail,
				Fix:      "Update or remove the link. Broken links frustrate visitors and waste search crawl budget.",
			})
		}
	}
	d.Checked -= skipped
	if extra := len(d.Broken) - len(f); extra > 0 {
		f = append(f, Finding{
			ID:       "links.broken.more",
			Category: SEO,
			Severity: Minor,
			Title:    fmt.Sprintf("%d more broken links", extra),
			Fix:      "See the full list of broken links in the report data.",
		})
	}

	return &Result{Scores: map[string]int{SEO: max(score, 0)}, Findings: f, Data: d}, nil
}

// collectLinks returns the unique http(s) links on the page, in page order,
// without fragments.
func collectLinks(page *Page) []string {
	base := page.URL
	seen := map[string]bool{}
	var out []string
	walk(page.Doc, func(n *html.Node) {
		if n.Data == "base" {
			if href, ok := attr(n, "href"); ok {
				if b, err := page.URL.Parse(strings.TrimSpace(href)); err == nil {
					base = b
				}
			}
			return
		}
		if n.Data != "a" {
			return
		}
		href, ok := attr(n, "href")
		if !ok {
			return
		}
		ref, err := base.Parse(strings.TrimSpace(href))
		if err != nil || (ref.Scheme != "http" && ref.Scheme != "https") {
			return // mailto:, tel:, javascript:, broken hrefs
		}
		ref.Fragment = ""
		s := ref.String()
		if s == page.URL.String() || seen[s] {
			return
		}
		seen[s] = true
		out = append(out, s)
	})
	return out
}

// probe answers with the link's status. Some servers refuse HEAD, so a 405,
// 501 or 404 on HEAD is retried with GET (body not read).
func probe(ctx context.Context, client *http.Client, link string) (int, error) {
	u, err := url.Parse(link)
	if err != nil {
		return 0, err
	}
	if err := ssrf.CheckURL(u); err != nil {
		return 0, err
	}
	status, err := do(ctx, client, http.MethodHead, link)
	if err == nil && (status == 405 || status == 501 || status == 404 || status == 403) {
		return do(ctx, client, http.MethodGet, link)
	}
	return status, err
}

func do(ctx context.Context, client *http.Client, method, link string) (int, error) {
	req, err := ssrf.NewRequest(ctx, method, link)
	if err != nil {
		return 0, err
	}
	resp, err := client.Do(req)
	if err != nil {
		return 0, err
	}
	resp.Body.Close()
	return resp.StatusCode, nil
}

func describeLinkErr(err error) string {
	if errors.Is(err, ssrf.ErrBlocked) {
		return "skip" // private addresses and odd ports are not ours to check
	}
	var ne net.Error
	if errors.As(err, &ne) && ne.Timeout() {
		return "slow" // often bot protection holding the request; not proof the link is dead
	}
	return strings.TrimSuffix(ssrf.Describe(err), ".")
}

func sameSite(link string, page *url.URL) bool {
	u, err := url.Parse(link)
	if err != nil {
		return false
	}
	strip := func(h string) string { return strings.TrimPrefix(strings.ToLower(h), "www.") }
	return strip(u.Hostname()) == strip(page.Hostname())
}

func shorten(s string) string {
	s = strings.TrimPrefix(strings.TrimPrefix(s, "https://"), "http://")
	if r := []rune(s); len(r) > 70 {
		return string(r[:67]) + "..."
	}
	return s
}
