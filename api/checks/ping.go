// Package handler is a throwaway test that the Vercel Go runtime deploys
// next to the Next.js app. It answers GET /api/checks/ping. Delete it once
// the real checks (psi, page, links, security) are in place.
package handler

import (
	"encoding/json"
	"net/http"
	"os"
	"runtime"
	"time"
)

func Handler(w http.ResponseWriter, r *http.Request) {
	// Outbound HTTP is what the real checks need, so test it here too.
	start := time.Now()
	outbound := "ok"
	client := &http.Client{Timeout: 5 * time.Second}
	if resp, err := client.Head("https://example.com"); err != nil {
		outbound = err.Error()
	} else {
		resp.Body.Close()
	}

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(map[string]any{
		"ok":         true,
		"runtime":    "go",
		"goVersion":  runtime.Version(),
		"method":     r.Method,
		"path":       r.URL.Path,
		"region":     os.Getenv("VERCEL_REGION"),
		"outbound":   outbound,
		"outboundMs": time.Since(start).Milliseconds(),
		"serverTime": time.Now().UTC().Format(time.RFC3339),
	})
}
