package checks

import "testing"

func TestParseRobots(t *testing.T) {
	maps, all := parseRobots("User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin\nSitemap: https://x.com/s.xml")
	if all || len(maps) != 1 {
		t.Fatalf("got %v %v", maps, all)
	}
	if _, all := parseRobots("User-agent: *\nDisallow: / # everything"); !all {
		t.Fatal("expected blocks all")
	}
}

func TestCleanDescription(t *testing.T) {
	got := cleanDescription("Images need `alt` text. [Learn more about alt](https://web.dev/x).")
	if got != "Images need alt text." {
		t.Fatalf("got %q", got)
	}
}
