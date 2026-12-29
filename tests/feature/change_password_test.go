package feature_test

import (
	"testing"

	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
	"app/tests"
)

func TestMustChangePasswordRedirectsToGantiPassword(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	unit := models.SchoolUnit{Name: "SMA M", NPSN: "04000001", Jenjang: models.JenjangSMA}
	_ = model.Create(ctx, &unit)
	year := models.AcademicYear{UnitID: unit.ID, Name: "2026/2027", Semester: "ganjil", IsActive: true}
	_ = model.Create(ctx, &year)

	user := models.User{Name: "Baru", Email: "baru@example.com", Password: "password", Role: models.RoleGuruMapel, UnitID: &unit.ID, MustChangePassword: true, IsActive: true}
	if err := model.Create(ctx, &user); err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&user).Get("/dashboard").AssertRedirect("/ganti-password")
	client.ActingAs(&user).Get("/pengaturan").AssertRedirect("/ganti-password")
}

func TestChangePasswordClearsFlagAndBumpsVersion(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	unit := models.SchoolUnit{Name: "SMP M", NPSN: "04000002", Jenjang: models.JenjangSMP}
	_ = model.Create(ctx, &unit)
	year := models.AcademicYear{UnitID: unit.ID, Name: "2026/2027", Semester: "ganjil", IsActive: true}
	_ = model.Create(ctx, &year)

	hashed, err := hash.Make(ctx, "temp1234")
	if err != nil {
		t.Fatal(err)
	}
	user := models.User{Name: "Guru", Email: "gurum@example.com", Password: hashed, Role: models.RoleGuruMapel, UnitID: &unit.ID, MustChangePassword: true, TokenVersion: 1, IsActive: true}
	if err := model.Create(ctx, &user); err != nil {
		t.Fatal(err)
	}

	res := client.ActingAs(&user).PostJSON("/api/auth/change-password", map[string]any{
		"old_password": "temp1234",
		"new_password": "newpassword1",
	})
	if res.Status != 200 {
		t.Fatalf("expected 200, got %d: %s", res.Status, res.Body)
	}

	updated, _ := model.Find[models.User](ctx, user.ID)
	if updated.MustChangePassword {
		t.Fatal("must_change_password must be cleared")
	}
	if updated.TokenVersion != 2 {
		t.Fatalf("token_version should bump to 2, got %d", updated.TokenVersion)
	}
	if !hash.Check("newpassword1", updated.Password) {
		t.Fatal("password should be updated to new hash")
	}

	// wrong old password rejected
	bad := client.ActingAs(&updated).PostJSON("/api/auth/change-password", map[string]any{
		"old_password": "wrong",
		"new_password": "anotherpass1",
	})
	if bad.Status != 422 {
		t.Fatalf("expected 422 for wrong old password, got %d", bad.Status)
	}
}

func TestPengaturanBlockedForInvalidSession(t *testing.T) {
	client := tests.New(t)
	res := client.Get("/pengaturan")
	if res.Status != 302 && res.Status != 401 && res.Status != 403 {
		t.Fatalf("unauthenticated /pengaturan should be blocked, got %d", res.Status)
	}
}
