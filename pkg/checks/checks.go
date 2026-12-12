// Package checks holds the four audit checks (psi, page, links, security) that
// the Vercel Go functions in /api/checks expose, and the plumbing they share.
//
// Contract with the Next.js side (lib/audit/run.ts):
//
//	POST /api/checks/<kind>
//	x-internal-secret: $INTERNAL_SECRET
//	{"url": "https://example.com/"}
//
//	200 {"result": Result}       the check ran
//	422 {"error": "<message>"}   the site couldn't be checked; message is shown in the report
//	400/401/405/500 {"error"}    caller or server problem
//
// The checks don't touch the database: the caller stores the result. That
// keeps database credentials out of the Go functions.
package checks

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"time"

	"webaudit/pkg/ssrf"
)

// Categories, as weighted by the score model (architecture doc, section 4).
const (
	Performance   = "performance"
	SEO           = "seo"
	Accessibility = "accessibility"
	Security      = "security"
)

// Severities, worst first.
const (
	Critical = "critical"
	Warning  = "warning"
	Minor    = "minor"
)

// Finding is one problem in the report.
type Finding struct {
	ID       string `json:"id"`
	Category string `json:"category"`
	Severity string `json:"severity"`
	Title    string `json:"title"`
	Detail   string `json:"detail,omitempty"` // the measured value: "5.2 s", "3 images"
	Fix      string `json:"fix,omitempty"`    // what to do about it
}

// Result is what a check answers with.
type Result struct {
	Scores   map[string]int `json:"scores"` // category -> 0..100
	Findings []Finding      `json:"findings"`
	Data     any            `json:"data,omitempty"` // raw facts the report may show
}

// SiteError is a failure caused by the audited site (unreachable, not HTML,
// ...). Its message is shown to the user, so keep it plain.
type SiteError struct{ Msg string }

func (e *SiteError) Error() string { return e.Msg }

func siteErrf(format string, a ...any) error { return &SiteError{Msg: fmt.Sprintf(format, a...)} }

// Check runs one check against an already validated URL.
type Check func(ctx context.Context, u *url.URL) (*Result, error)

// Serve handles one check request: method, secret, body, timeout, response.
func Serve(w http.ResponseWriter, r *http.Request, check Check, timeout time.Duration) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		reply(w, http.StatusMethodNotAllowed, map[string]string{"error": "POST only"})
		return
	}

	// Fail closed: no secret configured means nobody gets in.
	secret := os.Getenv("INTERNAL_SECRET")
	if secret == "" {
		log.Print("INTERNAL_SECRET is not set")
		reply(w, http.StatusInternalServerError, map[string]string{"error": "not configured"})
		return
	}
	given := r.Header.Get("x-internal-secret")
	if subtle.ConstantTimeCompare([]byte(given), []byte(secret)) != 1 {
		reply(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var body struct {
		URL string `json:"url"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&body); err != nil {
		reply(w, http.StatusBadRequest, map[string]string{"error": "invalid body"})
		return
	}
	u, err := ssrf.ParseURL(body.URL)
	if err != nil {
		reply(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), timeout)
	defer cancel()

	result, err := check(ctx, u)
	if err != nil {
		var se *SiteError
		if errors.As(err, &se) {
			reply(w, http.StatusUnprocessableEntity, map[string]string{"error": se.Msg})
			return
		}
		log.Printf("check failed for %s: %v", u.Host, err)
		reply(w, http.StatusInternalServerError, map[string]string{"error": "The check failed unexpectedly."})
		return
	}
	if result.Findings == nil {
		result.Findings = []Finding{}
	}
	reply(w, http.StatusOK, map[string]any{"result": result})
}

func reply(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

// penalty per severity when a check scores its own findings.
var penalty = map[string]int{Critical: 30, Warning: 12, Minor: 4}

// scoreFor starts at 100 and takes off points for each finding in category.
func scoreFor(category string, findings []Finding) int {
	score := 100
	for _, f := range findings {
		if f.Category == category {
			score -= penalty[f.Severity]
		}
	}
	return max(score, 0)
}
