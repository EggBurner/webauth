package checks

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"

	"webaudit/pkg/ssrf"
)

type hop struct {
	URL    string `json:"url"`
	Status int    `json:"status"`
}

type securityData struct {
	FinalURL      string            `json:"finalUrl"`
	HTTPS         bool              `json:"https"`
	HTTPRedirects *bool             `json:"httpRedirectsToHttps,omitempty"` // nil when port 80 didn't answer
	TLSVersion    string            `json:"tlsVersion,omitempty"`
	CertExpires   string            `json:"certExpires,omitempty"`
	CertDaysLeft  *int              `json:"certDaysLeft,omitempty"`
	RedirectChain []hop             `json:"redirectChain"`
	Headers       map[string]string `json:"headers"`
}

var watchedHeaders = []string{
	"Strict-Transport-Security", "Content-Security-Policy", "X-Frame-Options",
	"X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "Server", "X-Powered-By",
}

var versionInHeader = regexp.MustCompile(`\d+\.\d+`)

// SecurityCheck looks at HTTPS, the TLS certificate, the redirect chain and
// the security headers on the final page.
func SecurityCheck(ctx context.Context, u *url.URL) (*Result, error) {
	d := securityData{RedirectChain: []hop{}, Headers: map[string]string{}}
	var f []Finding
	add := func(id, sev, title, detail, fix string) {
		f = append(f, Finding{ID: "security." + id, Category: Security, Severity: sev, Title: title, Detail: detail, Fix: fix})
	}

	// Try HTTPS first, whatever the user typed.
	start := *u
	start.Scheme = "https"
	resp, chain, err := followChain(ctx, start.String())
	if err != nil {
		var certErr *tls.CertificateVerificationError
		var unknownAuth x509.UnknownAuthorityError
		var hostErr x509.HostnameError
		var invalid x509.CertificateInvalidError
		if errors.As(err, &certErr) || errors.As(err, &unknownAuth) || errors.As(err, &hostErr) || errors.As(err, &invalid) {
			add("cert-invalid", Critical, "The HTTPS certificate isn't valid",
				"Browsers show a security warning", "Renew or fix the certificate (it may be expired, self-signed or for another domain). Let's Encrypt certificates are free.")
			return &Result{Scores: map[string]int{Security: scoreFor(Security, f)}, Findings: f, Data: d}, nil
		}
		// No HTTPS at all: fall back to the plain HTTP site.
		plain := *u
		plain.Scheme = "http"
		resp, chain, err = followChain(ctx, plain.String())
		if err != nil {
			return nil, &SiteError{Msg: ssrf.Describe(err)}
		}
	}
	defer resp.Body.Close()
	d.RedirectChain = chain
	d.FinalURL = resp.Request.URL.String()
	d.HTTPS = resp.Request.URL.Scheme == "https"
	for _, h := range watchedHeaders {
		if v := resp.Header.Get(h); v != "" {
			d.Headers[h] = v
		}
	}

	if !d.HTTPS {
		add("no-https", Critical, "The site isn't served over HTTPS",
			"Browsers mark it \"Not secure\"", "Install a TLS certificate (free from Let's Encrypt or your host) and redirect all HTTP traffic to HTTPS.")
	} else {
		if st := resp.TLS; st != nil {
			d.TLSVersion = tls.VersionName(st.Version)
			if st.Version < tls.VersionTLS12 {
				add("tls-old", Critical, "The server uses an outdated TLS version",
					d.TLSVersion, "Turn off TLS 1.0 and 1.1 and allow only TLS 1.2 and 1.3.")
			}
			if len(st.PeerCertificates) > 0 {
				exp := st.PeerCertificates[0].NotAfter
				days := int(time.Until(exp).Hours() / 24)
				d.CertExpires, d.CertDaysLeft = exp.UTC().Format(time.DateOnly), &days
				switch {
				case days < 14:
					add("cert-expiring", Warning, "The HTTPS certificate expires very soon",
						fmt.Sprintf("%d days left", days), "Renew the certificate now and turn on automatic renewal.")
				case days < 30:
					add("cert-expiring", Minor, "The HTTPS certificate expires within a month",
						fmt.Sprintf("%d days left", days), "Check that automatic renewal is set up.")
				}
			}
		}

		// Does plain http:// send visitors to https://?
		plain := *u
		plain.Scheme = "http"
		plain.Host = resp.Request.URL.Host
		if redirects, ok := httpRedirectsToHTTPS(ctx, plain.String()); ok {
			d.HTTPRedirects = &redirects
			if !redirects {
				add("http-no-redirect", Warning, "The HTTP version of the site doesn't redirect to HTTPS",
					"", "Redirect every http:// request to https:// with a 301.")
			}
		}

		hsts := resp.Header.Get("Strict-Transport-Security")
		if hsts == "" {
			add("hsts", Warning, "No HSTS header",
				"Strict-Transport-Security is missing", "Add Strict-Transport-Security: max-age=31536000; includeSubDomains so browsers always use HTTPS.")
		} else if age := hstsMaxAge(hsts); age < 15552000 {
			add("hsts-short", Minor, "HSTS is set for less than 6 months",
				fmt.Sprintf("max-age=%d", age), "Raise max-age to at least 31536000 (one year).")
		}
	}

	csp := resp.Header.Get("Content-Security-Policy")
	if csp == "" {
		add("csp", Warning, "No Content Security Policy",
			"Content-Security-Policy is missing", "Add a Content-Security-Policy header to limit where scripts can load from. Start with Content-Security-Policy-Report-Only to test it.")
	}
	if resp.Header.Get("X-Frame-Options") == "" && !strings.Contains(strings.ToLower(csp), "frame-ancestors") {
		add("clickjacking", Warning, "The site can be embedded in other sites (clickjacking)",
			"No X-Frame-Options or frame-ancestors", "Add X-Frame-Options: SAMEORIGIN, or frame-ancestors 'self' in the CSP.")
	}
	if !strings.EqualFold(strings.TrimSpace(resp.Header.Get("X-Content-Type-Options")), "nosniff") {
		add("nosniff", Minor, "X-Content-Type-Options isn't set to nosniff",
			"", "Add X-Content-Type-Options: nosniff.")
	}
	if resp.Header.Get("Referrer-Policy") == "" {
		add("referrer-policy", Minor, "No Referrer-Policy header",
			"", "Add Referrer-Policy: strict-origin-when-cross-origin so full URLs don't leak to other sites.")
	}
	if resp.Header.Get("Permissions-Policy") == "" {
		add("permissions-policy", Minor, "No Permissions-Policy header",
			"", "Add a Permissions-Policy that turns off browser features the site doesn't use (camera, microphone, geolocation).")
	}
	for _, h := range []string{"Server", "X-Powered-By"} {
		if v := resp.Header.Get(h); versionInHeader.MatchString(v) {
			add("version-leak-"+strings.ToLower(h), Minor, "The server reveals its software version",
				h+": "+v, "Hide version numbers in the "+h+" header so attackers can't look up known bugs for it.")
		}
	}
	if len(chain) > 3 { // more than 2 redirects before the page
		add("redirect-chain", Minor, "Long redirect chain",
			fmt.Sprintf("%d redirects", len(chain)-1), "Link straight to the final URL. Every redirect adds a round trip before the page starts loading.")
	}

	return &Result{Scores: map[string]int{Security: scoreFor(Security, f)}, Findings: f, Data: d}, nil
}

// followChain follows redirects by hand (re-checking each target through the
// SSRF client) so the chain can be reported. The final response's body is
// left open for the caller to close.
func followChain(ctx context.Context, start string) (*http.Response, []hop, error) {
	client := ssrf.Client(false)
	next := start
	var chain []hop
	for i := 0; ; i++ {
		req, err := ssrf.NewRequest(ctx, http.MethodGet, next)
		if err != nil {
			return nil, chain, err
		}
		resp, err := client.Do(req)
		if err != nil {
			return nil, chain, err
		}
		chain = append(chain, hop{URL: next, Status: resp.StatusCode})
		loc := resp.Header.Get("Location")
		if resp.StatusCode < 300 || resp.StatusCode >= 400 || loc == "" {
			return resp, chain, nil
		}
		resp.Body.Close()
		if i >= ssrf.MaxRedirects {
			return nil, chain, fmt.Errorf("more than %d redirects", ssrf.MaxRedirects)
		}
		target, err := req.URL.Parse(loc)
		if err != nil {
			return nil, chain, err
		}
		if err := ssrf.CheckURL(target); err != nil {
			return nil, chain, err
		}
		next = target.String()
	}
}

// httpRedirectsToHTTPS reports whether http://host answers with a redirect to
// https. ok is false when port 80 doesn't answer at all.
func httpRedirectsToHTTPS(ctx context.Context, plain string) (redirects, ok bool) {
	req, err := ssrf.NewRequest(ctx, http.MethodGet, plain)
	if err != nil {
		return false, false
	}
	resp, err := ssrf.Client(false).Do(req)
	if err != nil {
		return false, false
	}
	resp.Body.Close()
	loc := resp.Header.Get("Location")
	return resp.StatusCode >= 300 && resp.StatusCode < 400 && strings.HasPrefix(strings.ToLower(loc), "https://"), true
}

func hstsMaxAge(v string) int {
	for _, part := range strings.Split(v, ";") {
		k, val, _ := strings.Cut(strings.TrimSpace(part), "=")
		if strings.EqualFold(k, "max-age") {
			n, _ := strconv.Atoi(strings.Trim(val, `" `))
			return n
		}
	}
	return 0
}
