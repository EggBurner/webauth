// Package ssrf fetches user-supplied URLs without letting them reach private
// networks. Users type any URL into WebAuth, so every request the checks make
// to a site goes through the client built here.
//
// The rules (architecture doc, section 7):
//   - http and https only, on ports 80 and 443
//   - the IP actually dialled must be public: the check runs in the dialer, after
//     DNS, so a name that resolves to 10.0.0.1 (or re-resolves to it later,
//     DNS rebinding) is refused at connect time
//   - every redirect is checked again, at most 5
//   - 8 second timeout per request, response bodies capped at 2 MB
//
// The TypeScript route handler repeats the scheme/port/DNS check before
// charging a credit (lib/audit/ssrf.ts), so users get a clear error early.
package ssrf

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strings"
	"syscall"
	"time"
)

const (
	MaxRedirects = 5
	MaxBodyBytes = 2 << 20 // 2 MB
	Timeout      = 8 * time.Second
	UserAgent    = "WebAuthBot/1.0 (+website audit)"
)

// ErrBlocked is returned (wrapped) when a URL or the address it resolves to is
// not allowed.
var ErrBlocked = errors.New("address not allowed")

// Ranges net/netip has no helper for.
var extraBlocked = []netip.Prefix{
	netip.MustParsePrefix("0.0.0.0/8"),       // "this network"
	netip.MustParsePrefix("100.64.0.0/10"),   // carrier-grade NAT
	netip.MustParsePrefix("192.0.0.0/24"),    // IETF protocol assignments
	netip.MustParsePrefix("192.0.2.0/24"),    // TEST-NET-1
	netip.MustParsePrefix("198.18.0.0/15"),   // benchmarking
	netip.MustParsePrefix("198.51.100.0/24"), // TEST-NET-2
	netip.MustParsePrefix("203.0.113.0/24"),  // TEST-NET-3
	netip.MustParsePrefix("240.0.0.0/4"),     // reserved, includes broadcast
	netip.MustParsePrefix("64:ff9b::/96"),    // NAT64, can embed private IPv4
	netip.MustParsePrefix("2001:db8::/32"),   // documentation
}

// PublicIP reports whether ip is a public unicast address.
func PublicIP(ip netip.Addr) bool {
	ip = ip.Unmap() // ::ffff:10.0.0.1 is 10.0.0.1
	if !ip.IsValid() ||
		ip.IsLoopback() ||
		ip.IsPrivate() || // 10/8, 172.16/12, 192.168/16, fc00::/7
		ip.IsLinkLocalUnicast() || // 169.254/16 (cloud metadata), fe80::/10
		ip.IsLinkLocalMulticast() ||
		ip.IsInterfaceLocalMulticast() ||
		ip.IsMulticast() ||
		ip.IsUnspecified() {
		return false
	}
	for _, p := range extraBlocked {
		if p.Contains(ip) {
			return false
		}
	}
	return true
}

// CheckURL validates the parts of a URL that can be checked without DNS.
func CheckURL(u *url.URL) error {
	if u.Scheme != "http" && u.Scheme != "https" {
		return fmt.Errorf("%w: only http and https", ErrBlocked)
	}
	if u.User != nil {
		return fmt.Errorf("%w: credentials in URL", ErrBlocked)
	}
	host := u.Hostname()
	if host == "" {
		return fmt.Errorf("%w: no host", ErrBlocked)
	}
	if port := u.Port(); port != "" && port != "80" && port != "443" {
		return fmt.Errorf("%w: port %s", ErrBlocked, port)
	}
	if strings.EqualFold(host, "localhost") || strings.HasSuffix(strings.ToLower(host), ".localhost") {
		return fmt.Errorf("%w: localhost", ErrBlocked)
	}
	if ip, err := netip.ParseAddr(host); err == nil && !PublicIP(ip) {
		return fmt.Errorf("%w: %s", ErrBlocked, ip)
	}
	return nil
}

// ParseURL parses and validates a URL the checks were asked to audit.
func ParseURL(raw string) (*url.URL, error) {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil {
		return nil, fmt.Errorf("invalid URL: %w", err)
	}
	if err := CheckURL(u); err != nil {
		return nil, err
	}
	return u, nil
}

// control runs after DNS, right before each connect, on the real address.
func control(_, address string, _ syscall.RawConn) error {
	ap, err := netip.ParseAddrPort(address)
	if err != nil {
		return fmt.Errorf("%w: %s", ErrBlocked, address)
	}
	if !PublicIP(ap.Addr()) {
		return fmt.Errorf("%w: %s", ErrBlocked, ap.Addr())
	}
	if p := ap.Port(); p != 80 && p != 443 {
		return fmt.Errorf("%w: port %d", ErrBlocked, p)
	}
	return nil
}

// Client returns an HTTP client that enforces the rules above. Redirects are
// followed (and re-checked) only when follow is true; otherwise the first
// response is returned as is, which the security check uses to read the
// redirect chain itself.
func Client(follow bool) *http.Client {
	dialer := &net.Dialer{Timeout: 5 * time.Second, Control: control}
	transport := &http.Transport{
		Proxy:                 nil, // never route through an env proxy
		DialContext:           dialer.DialContext,
		TLSHandshakeTimeout:   5 * time.Second,
		ResponseHeaderTimeout: Timeout,
		MaxIdleConnsPerHost:   4,
		IdleConnTimeout:       30 * time.Second,
	}
	return &http.Client{
		Timeout:   Timeout,
		Transport: transport,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if !follow {
				return http.ErrUseLastResponse
			}
			if len(via) > MaxRedirects {
				return fmt.Errorf("more than %d redirects", MaxRedirects)
			}
			return CheckURL(req.URL)
		},
	}
}

// NewRequest builds a request with the bot's User-Agent.
func NewRequest(ctx context.Context, method, rawURL string) (*http.Request, error) {
	req, err := http.NewRequestWithContext(ctx, method, rawURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", UserAgent)
	req.Header.Set("Accept", "text/html,application/xhtml+xml,*/*;q=0.8")
	return req, nil
}

// ReadBody reads at most MaxBodyBytes and reports whether the body was cut.
func ReadBody(r io.Reader) ([]byte, bool, error) {
	b, err := io.ReadAll(io.LimitReader(r, MaxBodyBytes+1))
	if err != nil {
		return nil, false, err
	}
	if len(b) > MaxBodyBytes {
		return b[:MaxBodyBytes], true, nil
	}
	return b, false, nil
}

// Describe turns a fetch error into a short message fit for a report.
func Describe(err error) string {
	var dnsErr *net.DNSError
	switch {
	case errors.Is(err, ErrBlocked):
		return "The address points to a private network, so it wasn't checked."
	case errors.As(err, &dnsErr):
		return "The domain name couldn't be found."
	case errors.Is(err, context.DeadlineExceeded) || isTimeout(err):
		return "The site took too long to respond."
	default:
		return "The site couldn't be reached."
	}
}

func isTimeout(err error) bool {
	var ne net.Error
	return errors.As(err, &ne) && ne.Timeout()
}
