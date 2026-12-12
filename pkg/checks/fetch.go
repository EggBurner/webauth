package checks

import (
	"bytes"
	"context"
	"fmt"
	"mime"
	"net/http"
	"net/url"
	"strings"

	"golang.org/x/net/html"

	"webaudit/pkg/ssrf"
)

// Page is a fetched and parsed HTML page.
type Page struct {
	URL       *url.URL // after redirects
	Status    int
	Header    http.Header
	Doc       *html.Node
	Truncated bool // body was over the 2 MB cap
}

// FetchPage GETs u through the SSRF-safe client and parses it as HTML.
func FetchPage(ctx context.Context, u *url.URL) (*Page, error) {
	req, err := ssrf.NewRequest(ctx, http.MethodGet, u.String())
	if err != nil {
		return nil, err
	}
	resp, err := ssrf.Client(true).Do(req)
	if err != nil {
		return nil, &SiteError{Msg: ssrf.Describe(err)}
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return nil, siteErrf("The page answered with HTTP %d, so it couldn't be checked.", resp.StatusCode)
	}
	if ct := resp.Header.Get("Content-Type"); ct != "" {
		mt, _, _ := mime.ParseMediaType(ct)
		if mt != "text/html" && mt != "application/xhtml+xml" {
			return nil, siteErrf("The address returned %s, not a web page.", mt)
		}
	}

	body, truncated, err := ssrf.ReadBody(resp.Body)
	if err != nil {
		return nil, &SiteError{Msg: ssrf.Describe(err)}
	}
	doc, err := html.Parse(bytes.NewReader(body))
	if err != nil {
		return nil, fmt.Errorf("parse html: %w", err)
	}
	return &Page{URL: resp.Request.URL, Status: resp.StatusCode, Header: resp.Header, Doc: doc, Truncated: truncated}, nil
}

// walk calls fn for every element node, depth first.
func walk(n *html.Node, fn func(*html.Node)) {
	if n.Type == html.ElementNode {
		fn(n)
	}
	for c := n.FirstChild; c != nil; c = c.NextSibling {
		walk(c, fn)
	}
}

// attr returns an attribute's value and whether it is present.
func attr(n *html.Node, name string) (string, bool) {
	for _, a := range n.Attr {
		if strings.EqualFold(a.Key, name) {
			return a.Val, true
		}
	}
	return "", false
}

// text returns the trimmed, whitespace-collapsed text inside n.
func text(n *html.Node) string {
	var b strings.Builder
	var rec func(*html.Node)
	rec = func(n *html.Node) {
		if n.Type == html.TextNode {
			b.WriteString(n.Data)
			b.WriteByte(' ')
		}
		for c := n.FirstChild; c != nil; c = c.NextSibling {
			rec(c)
		}
	}
	rec(n)
	return strings.Join(strings.Fields(b.String()), " ")
}

// fetchSmall GETs a small text resource (robots.txt) and returns its status
// and body. Errors are reported as status 0.
func fetchSmall(ctx context.Context, rawURL string) (int, string) {
	req, err := ssrf.NewRequest(ctx, http.MethodGet, rawURL)
	if err != nil {
		return 0, ""
	}
	req.Header.Set("Accept", "text/plain,*/*;q=0.5")
	resp, err := ssrf.Client(true).Do(req)
	if err != nil {
		return 0, ""
	}
	defer resp.Body.Close()
	body, _, _ := ssrf.ReadBody(resp.Body)
	return resp.StatusCode, string(body)
}
