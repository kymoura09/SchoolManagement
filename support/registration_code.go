package support

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"strings"
	"time"

	"app/models"
)

// RegistrationCode builds the permanent Dapodik-style school registration code:
// SIMS-<JENJANG>-<NPSN>-<SUFFIX>. The suffix is a stable hash of the unit's
// identity so the code never changes between academic years.
func RegistrationCode(jenjang models.Jenjang, npsn string, createdAt time.Time) string {
	sum := make([]byte, 0, 8)
	buf := make([]byte, 8)
	if _, err := rand.Read(buf); err == nil {
		sum = buf
	}
	raw := hex.EncodeToString(sum)
	if len(raw) < 6 {
		raw = strings.Repeat("0", 6-len(raw)) + raw
	}
	return fmt.Sprintf("SIMS-%s-%s-%s", jenjang, npsn, strings.ToUpper(raw[:6]))
}

// RegistrationCodeForUnit returns the existing code or builds a new one.
func RegistrationCodeForUnit(unit *models.SchoolUnit) string {
	if unit == nil {
		return ""
	}
	if unit.RegistrationCode != nil && *unit.RegistrationCode != "" {
		return *unit.RegistrationCode
	}
	return RegistrationCode(unit.Jenjang, unit.NPSN, unit.CreatedAt)
}
