// Command checks-dev serves the Go check functions locally, because `next dev`
// doesn't run the Vercel Go functions in /api. It reads INTERNAL_SECRET and
// PSI_API_KEY from .env.local (like Next does), so from the project root:
//
//	go run ./cmd/checks-dev
//
// and set CHECKS_URL=http://localhost:8080 in .env.local. Variables already set
// in the shell win over the file.
package main

import (
	"bufio"
	"log"
	"net/http"
	"os"
	"strings"

	handler "webaudit/api/checks"
)

func main() {
	for _, f := range []string{".env.local", ".env"} {
		loadEnvFile(f)
	}
	if os.Getenv("INTERNAL_SECRET") == "" {
		log.Fatal("INTERNAL_SECRET is not set: add it to .env.local (run this from the project root)")
	}
	if os.Getenv("PSI_API_KEY") == "" {
		log.Print("warning: PSI_API_KEY is not set, so PageSpeed calls share Google's anonymous quota and usually fail")
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/checks/psi", handler.Psi)
	mux.HandleFunc("/api/checks/page", handler.Page)
	mux.HandleFunc("/api/checks/links", handler.Links)
	mux.HandleFunc("/api/checks/security", handler.Security)

	addr := "localhost:8080"
	if p := os.Getenv("CHECKS_PORT"); p != "" {
		addr = "localhost:" + p
	}
	log.Printf("checks listening on http://%s/api/checks/{psi,page,links,security}", addr)
	log.Fatal(http.ListenAndServe(addr, mux))
}

// loadEnvFile sets KEY=value lines from a dotenv file, skipping keys that are
// already set. Handles comments, `export`, and single or double quotes.
func loadEnvFile(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, val, ok := strings.Cut(strings.TrimPrefix(line, "export "), "=")
		if !ok {
			continue
		}
		key, val = strings.TrimSpace(key), strings.TrimSpace(val)
		if len(val) >= 2 && (val[0] == '"' || val[0] == '\'') && strings.LastIndexByte(val, val[0]) > 0 {
			val = val[1:strings.LastIndexByte(val, val[0])]
		} else if i := strings.Index(val, " #"); i >= 0 {
			val = strings.TrimSpace(val[:i]) // inline comment
		}
		if _, set := os.LookupEnv(key); !set {
			os.Setenv(key, val)
		}
	}
}
