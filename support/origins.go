package support

import (
	"os"
	"strings"
)

// AllowedOrigins returns the CORS/origin allowlist from the environment:
// ALLOWED_ORIGINS (comma-separated) plus APP_ORIGIN and APP_URL. Never a
// hardcoded tunnel or third-party host.
func AllowedOrigins() []string {
	seen := make(map[string]bool)
	out := make([]string, 0, 4)
	add := func(raw string) {
		raw = strings.TrimSpace(strings.TrimRight(raw, "/"))
		if raw == "" || seen[raw] {
			return
		}
		seen[raw] = true
		out = append(out, raw)
	}

	for _, item := range strings.Split(os.Getenv("ALLOWED_ORIGINS"), ",") {
		add(item)
	}
	add(os.Getenv("APP_ORIGIN"))
	add(os.Getenv("APP_URL"))
	return out
}

// AppOrigin returns the canonical public origin of the app (APP_ORIGIN, else APP_URL).
func AppOrigin() string {
	if v := strings.TrimRight(strings.TrimSpace(os.Getenv("APP_ORIGIN")), "/"); v != "" {
		return v
	}
	return strings.TrimRight(strings.TrimSpace(os.Getenv("APP_URL")), "/")
}
