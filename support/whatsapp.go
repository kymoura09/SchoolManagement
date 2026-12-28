package support

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"strings"
)

// NormalizePhone converts Indonesian numbers to the canonical 628... form.
func NormalizePhone(phone string) string {
	digits := make([]byte, 0, len(phone))
	for i := 0; i < len(phone); i++ {
		c := phone[i]
		if c >= '0' && c <= '9' {
			digits = append(digits, c)
		}
	}
	p := string(digits)
	switch {
	case strings.HasPrefix(p, "62"):
		return p
	case strings.HasPrefix(p, "0"):
		return "62" + strings.TrimLeft(p, "0")
	case strings.HasPrefix(p, "8"):
		return "62" + p
	default:
		return p
	}
}

// MaskPhone hides all but the last four digits for UI logs.
func MaskPhone(phone string) string {
	n := NormalizePhone(phone)
	if len(n) <= 4 {
		return n
	}
	return strings.Repeat("*", len(n)-4) + n[len(n)-4:]
}

// Sign computes the hex HMAC-SHA256 signature of payload using secret.
func Sign(secret, payload string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(payload))
	return hex.EncodeToString(mac.Sum(nil))
}

// VerifySignature reports whether signature matches the HMAC of payload.
func VerifySignature(secret, payload, signature string) bool {
	if secret == "" || signature == "" {
		return false
	}
	expected := Sign(secret, payload)
	return hmac.Equal([]byte(expected), []byte(strings.ToLower(signature)))
}
