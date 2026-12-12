package handler

import (
	"net/http"
	"time"

	"webaudit/pkg/checks"
)

// Psi answers POST /api/checks/psi: PageSpeed Insights (Lighthouse, mobile): performance, accessibility, SEO, best practices.
// Called only by the Next.js app (lib/audit/run.ts) with x-internal-secret.
func Psi(w http.ResponseWriter, r *http.Request) {
	checks.Serve(w, r, checks.PSICheck, 50*time.Second)
}
