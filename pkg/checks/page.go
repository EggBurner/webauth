package checks

import (
	"bufio"
	"context"
	"fmt"
	"net/url"
	"strings"

	"golang.org/x/net/html"
)

type pageData struct {
	FinalURL         string `json:"finalUrl"`
	Title            string `json:"title"`
	Description      string `json:"description"`
	H1Count          int    `json:"h1Count"`
	Lang             string `json:"lang"`
	Canonical        string `json:"canonical"`
	Images           int    `json:"images"`
	ImagesMissingAlt int    `json:"imagesMissingAlt"`
	RobotsTxt        bool   `json:"robotsTxt"`
	Sitemap          string `json:"sitemap"`
}

// PageCheck fetches the HTML and checks the on-page SEO and accessibility basics:
// title, meta description, robots, h1, lang, viewport, canonical, Open Graph,
// image alt text, robots.txt and sitemap.
func PageCheck(ctx context.Context, u *url.URL) (*Result, error) {
	page, err := FetchPage(ctx, u)
	if err != nil {
		return nil, err
	}

	d := pageData{FinalURL: page.URL.String()}
	var hasViewport, noindex bool
	og := map[string]bool{}

	walk(page.Doc, func(n *html.Node) {
		switch n.Data {
		case "html":
			d.Lang, _ = attr(n, "lang")
		case "title":
			if d.Title == "" {
				d.Title = text(n)
			}
		case "h1":
			d.H1Count++
		case "img":
			d.Images++
			// alt="" is fine (decorative image); a missing alt is not.
			if _, ok := attr(n, "alt"); !ok {
				d.ImagesMissingAlt++
			}
		case "link":
			rel, _ := attr(n, "rel")
			if strings.EqualFold(strings.TrimSpace(rel), "canonical") {
				d.Canonical, _ = attr(n, "href")
			}
		case "meta":
			name, _ := attr(n, "name")
			prop, _ := attr(n, "property")
			content, _ := attr(n, "content")
			switch strings.ToLower(name) {
			case "description":
				d.Description = strings.TrimSpace(content)
			case "viewport":
				hasViewport = true
			case "robots":
				noindex = noindex || strings.Contains(strings.ToLower(content), "noindex")
			}
			if p := strings.ToLower(prop); strings.HasPrefix(p, "og:") && strings.TrimSpace(content) != "" {
				og[p] = true
			}
		}
	})
	if strings.Contains(strings.ToLower(page.Header.Get("X-Robots-Tag")), "noindex") {
		noindex = true
	}

	var f []Finding
	add := func(id, cat, sev, title, detail, fix string) {
		f = append(f, Finding{ID: "page." + id, Category: cat, Severity: sev, Title: title, Detail: detail, Fix: fix})
	}

	if noindex {
		add("noindex", SEO, Critical, "The page tells search engines not to index it",
			"noindex is set", "Remove noindex from the robots meta tag or X-Robots-Tag header if this page should appear in search.")
	}

	switch n := len([]rune(d.Title)); {
	case n == 0:
		add("title-missing", SEO, Critical, "The page has no title",
			"", "Add a <title> of 30 to 60 characters that names the page and the business.")
	case n > 60:
		add("title-long", SEO, Minor, "The page title is too long for search results",
			fmt.Sprintf("%d characters", n), "Keep the title under 60 characters so Google doesn't cut it off.")
	case n < 10:
		add("title-short", SEO, Minor, "The page title is very short",
			fmt.Sprintf("%d characters", n), "Use 30 to 60 characters that describe the page.")
	}

	switch n := len([]rune(d.Description)); {
	case n == 0:
		add("description-missing", SEO, Warning, "No meta description",
			"", "Add a meta description of 70 to 160 characters. Search engines show it under your link.")
	case n > 160:
		add("description-long", SEO, Minor, "Meta description is too long",
			fmt.Sprintf("%d characters", n), "Keep it under 160 characters so it isn't cut off.")
	case n < 50:
		add("description-short", SEO, Minor, "Meta description is very short",
			fmt.Sprintf("%d characters", n), "Use 70 to 160 characters that sell the page.")
	}

	switch {
	case d.H1Count == 0:
		add("h1-missing", SEO, Warning, "The page has no main heading (h1)",
			"", "Add one <h1> that says what the page is about.")
	case d.H1Count > 1:
		add("h1-multiple", SEO, Minor, "The page has more than one main heading (h1)",
			fmt.Sprintf("%d h1 elements", d.H1Count), "Use a single <h1> and <h2>-<h6> for sections.")
	}

	if !hasViewport {
		add("viewport", SEO, Warning, "The page isn't set up for mobile screens",
			"No viewport meta tag", `Add <meta name="viewport" content="width=device-width, initial-scale=1">.`)
	}
	if strings.TrimSpace(d.Lang) == "" {
		add("lang", Accessibility, Warning, "The page doesn't declare its language",
			"No lang on <html>", `Add a lang attribute, e.g. <html lang="en">, so screen readers pronounce it correctly.`)
	}
	if d.ImagesMissingAlt > 0 {
		sev := Warning
		if d.ImagesMissingAlt > 5 {
			sev = Critical
		}
		add("img-alt", Accessibility, sev, "Images are missing alt text",
			fmt.Sprintf("%d of %d images", d.ImagesMissingAlt, d.Images),
			`Describe each image in an alt attribute. Use alt="" for purely decorative images.`)
	}
	if d.Canonical == "" {
		add("canonical", SEO, Minor, "No canonical URL",
			"", `Add <link rel="canonical" href="..."> so duplicate URLs don't split your ranking.`)
	}
	var missingOG []string
	for _, p := range []string{"og:title", "og:description", "og:image"} {
		if !og[p] {
			missingOG = append(missingOG, p)
		}
	}
	if len(missingOG) > 0 {
		add("open-graph", SEO, Minor, "Links shared on social media won't show a proper preview",
			"Missing "+strings.Join(missingOG, ", "), "Add the missing Open Graph meta tags.")
	}

	// robots.txt and sitemap live at the site root.
	root := &url.URL{Scheme: page.URL.Scheme, Host: page.URL.Host}
	status, robots := fetchSmall(ctx, root.JoinPath("robots.txt").String())
	d.RobotsTxt = status == 200
	var sitemaps []string
	blocksAll := false
	if d.RobotsTxt {
		sitemaps, blocksAll = parseRobots(robots)
	} else {
		add("robots-txt", SEO, Minor, "No robots.txt file",
			"", "Add a robots.txt that allows crawling and lists your sitemap.")
	}
	if blocksAll {
		add("robots-blocks-all", SEO, Critical, "robots.txt blocks search engines from the whole site",
			"Disallow: / for all crawlers", "Remove the blanket Disallow: / rule unless the site should stay out of search.")
	}
	if len(sitemaps) > 0 {
		d.Sitemap = sitemaps[0]
	} else if s, _ := fetchSmall(ctx, root.JoinPath("sitemap.xml").String()); s == 200 {
		d.Sitemap = root.JoinPath("sitemap.xml").String()
	} else {
		add("sitemap", SEO, Minor, "No XML sitemap found",
			"", "Publish /sitemap.xml and list it in robots.txt so new pages get found faster.")
	}

	return &Result{
		Scores:   map[string]int{SEO: scoreFor(SEO, f), Accessibility: scoreFor(Accessibility, f)},
		Findings: f,
		Data:     d,
	}, nil
}

// parseRobots returns the Sitemap lines and whether the "*" group disallows
// everything.
func parseRobots(body string) (sitemaps []string, blocksAll bool) {
	inStar, groupHasRules := false, false
	sc := bufio.NewScanner(strings.NewReader(body))
	for sc.Scan() {
		line := sc.Text()
		if i := strings.IndexByte(line, '#'); i >= 0 {
			line = line[:i]
		}
		key, val, ok := strings.Cut(line, ":")
		if !ok {
			continue
		}
		key, val = strings.ToLower(strings.TrimSpace(key)), strings.TrimSpace(val)
		switch key {
		case "sitemap":
			if val != "" {
				sitemaps = append(sitemaps, val)
			}
		case "user-agent":
			// Consecutive user-agent lines share one group.
			if groupHasRules {
				inStar, groupHasRules = false, false
			}
			if val == "*" {
				inStar = true
			}
		case "disallow", "allow":
			groupHasRules = true
			if inStar && key == "disallow" && val == "/" {
				blocksAll = true
			}
		}
	}
	return sitemaps, blocksAll
}
