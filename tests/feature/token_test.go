package feature_test

import (
	"net/url"
	"testing"

	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
	"app/tests"
)

func TestConnectGrantsPersonalToken(t *testing.T) {
	client := tests.New(t)

	hashed, err := hash.Make(client.Context(), "password")
	if err != nil {
		t.Fatal(err)
	}
	user := models.User{Name: "Admin", Email: "connect@example.com", Password: hashed, Role: models.RoleAdminUnit}
	if err := model.Create(client.Context(), &user); err != nil {
		t.Fatal(err)
	}

	res := client.Post("/connect", url.Values{
		"email":     {"connect@example.com"},
		"password":  {"password"},
		"return_to": {"https://kymoura09.github.io/SchoolManagement/"},
	})
	if res.Status < 300 || res.Status >= 400 {
		t.Fatalf("expected redirect, got %d", res.Status)
	}
	location := res.Header.Get("Location")
	if location == "" {
		t.Fatal("no redirect location")
	}
	t.Logf("redirect: %s", location)
}
