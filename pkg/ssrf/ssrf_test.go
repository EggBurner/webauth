package ssrf

import (
	"net/netip"
	"net/url"
	"testing"
)

func TestPublicIP(t *testing.T) {
	blocked := []string{"127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254",
		"0.0.0.0", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1", "::ffff:127.0.0.1", "64:ff9b::a00:1"}
	for _, s := range blocked {
		if PublicIP(netip.MustParseAddr(s)) {
			t.Errorf("%s should be blocked", s)
		}
	}
	for _, s := range []string{"8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"} {
		if !PublicIP(netip.MustParseAddr(s)) {
			t.Errorf("%s should be allowed", s)
		}
	}
}

func TestCheckURL(t *testing.T) {
	bad := []string{"ftp://example.com", "http://example.com:8080", "http://localhost/", "http://127.0.0.1/",
		"http://[::1]/", "http://user:pw@example.com/", "file:///etc/passwd", "http://169.254.169.254/latest/meta-data"}
	for _, s := range bad {
		u, _ := url.Parse(s)
		if CheckURL(u) == nil {
			t.Errorf("%s should be refused", s)
		}
	}
	for _, s := range []string{"https://example.com/", "http://example.com:80/x", "https://example.com:443"} {
		u, _ := url.Parse(s)
		if err := CheckURL(u); err != nil {
			t.Errorf("%s: %v", s, err)
		}
	}
}
