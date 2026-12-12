package handler

import (
	"net/http"
	"time"

	"webaudit/pkg/checks"
)

// Page answers POST /api/checks/page: on-page SEO and accessibility basics, robots.txt and sitemap.
// Called only by the Next.js app (lib/audit/run.ts) with x-internal-secret.
func Page(w http.ResponseWriter, r *http.Request) {
	checks.Serve(w, r, checks.PageCheck, 20*time.Second)
}
