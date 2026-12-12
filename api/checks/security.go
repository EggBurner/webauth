package handler

import (
	"net/http"
	"time"

	"webaudit/pkg/checks"
)

// Security answers POST /api/checks/security: HTTPS, TLS certificate, redirects and security headers.
// Called only by the Next.js app (lib/audit/run.ts) with x-internal-secret.
func Security(w http.ResponseWriter, r *http.Request) {
	checks.Serve(w, r, checks.SecurityCheck, 20*time.Second)
}
