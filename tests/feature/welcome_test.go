package feature_test

import (
	"testing"

	"app/tests"
)

func TestGuestsSeeLandingWithAuthPortal(t *testing.T) {
	client := tests.New(t)

	// Guests land on the public Landing page (Hero + AuthEntryPortal), not a redirect.
	client.Get("/").AssertOK().AssertInertia("Landing")
	client.Get("/login").AssertOK().AssertInertia("Auth/Login")
}
