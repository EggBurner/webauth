package handler

import (
	"net/http"
	"time"

	"webaudit/pkg/checks"
)

// Links answers POST /api/checks/links: up to 50 links on the page, checked in parallel for 4xx/5xx.
// Called only by the Next.js app (lib/audit/run.ts) with x-internal-secret.
func Links(w http.ResponseWriter, r *http.Request) {
	checks.Serve(w, r, checks.LinksCheck, 25*time.Second)
}
