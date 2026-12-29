package feature_test

import (
	"encoding/json"
	"net/url"
	"testing"
	"time"

	"go.laravel.com/model"

	"app/actions"
	"app/models"
	"app/support"
	"app/tests"
)

func TestRegistrationCodeIsPermanent(t *testing.T) {
	code1 := support.RegistrationCode(models.JenjangSD, "01234567", time.Now())
	code2 := support.RegistrationCodeForUnit(&models.SchoolUnit{
		Jenjang:          models.JenjangSMK,
		NPSN:             "00000001",
		RegistrationCode: &code1,
	})
	if code2 != code1 {
		t.Fatalf("existing registration code must be reused, got %q want %q", code2, code1)
	}
	if len(code1) < len("SIMS-SD-01234567-XXXXXX") {
		t.Fatalf("unexpected code shape: %q", code1)
	}
}

func TestOnboardingIssuesRegistrationCode(t *testing.T) {
	client := tests.New(t)
	user := models.User{Name: "Ops", Email: "reg@example.com", Password: "password"}
	if err := model.Create(client.Context(), &user); err != nil {
		t.Fatal(err)
	}

	client.PostJSON("/api/registrations/school", map[string]any{
		"name":           "SD Negeri 9",
		"jenjang":        "SD",
		"npsn":           "01999999",
		"operator_email": "operator9@example.com",
		"admin_password": "rahasia123",
	}).AssertStatus(201)

	unit, err := model.Query[models.SchoolUnit]().WhereEq("npsn", "01999999").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if unit.RegistrationCode == nil || *unit.RegistrationCode == "" {
		t.Fatal("registration_code not issued")
	}
	if got := *unit.RegistrationCode; len(got) < 20 || got[:8] != "SIMS-SD-" {
		t.Fatalf("unexpected registration code: %q", got)
	}
}

func TestDuplicateNPSNReturnsConflict(t *testing.T) {
	client := tests.New(t)
	user := models.User{Name: "Ops", Email: "dup@example.com", Password: "password"}
	_ = model.Create(client.Context(), &user)

	existing := models.SchoolUnit{Name: "SMK 1", NPSN: "01234567", Jenjang: models.JenjangSMK}
	_ = model.Create(client.Context(), &existing)

	res := client.ActingAs(&user).Post("/api/onboarding/school", url.Values{
		"name":           {"SMK Lain"},
		"jenjang":        {"SMK"},
		"npsn":           {"01234567"},
		"admin_password": {"rahasia123"},
	})
	if res.Status != 409 {
		t.Fatalf("expected 409 for duplicate NPSN, got %d", res.Status)
	}
	var body map[string]any
	_ = json.Unmarshal([]byte(res.Body), &body)
	if body["action"] != "login_or_claim" {
		t.Fatalf("expected login_or_claim action, got %v", body["action"])
	}
}

func TestOperatorResetPasswordWithinUnitAndCrossUnitBlocked(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	unitA := models.SchoolUnit{Name: "SD A", NPSN: "02000001", Jenjang: models.JenjangSD}
	_ = model.Create(ctx, &unitA)
	unitB := models.SchoolUnit{Name: "SD B", NPSN: "02000002", Jenjang: models.JenjangSD}
	_ = model.Create(ctx, &unitB)

	operatorA := models.User{Name: "Ops A", Email: "opsa@example.com", Password: "password", Role: models.RoleOperatorUnit, UnitID: &unitA.ID}
	_ = model.Create(ctx, &operatorA)
	guruA := models.User{Name: "Guru A", Email: "gurua@example.com", Password: "password", Role: models.RoleGuruKelas, UnitID: &unitA.ID}
	_ = model.Create(ctx, &guruA)
	guruB := models.User{Name: "Guru B", Email: "gurub@example.com", Password: "password", Role: models.RoleGuruKelas, UnitID: &unitB.ID}
	_ = model.Create(ctx, &guruB)

	// same unit: allowed, temp password returned, must_change_password set
	temp, err := actions.ResetPassword(ctx, &operatorA, &unitA, guruA.ID, "uji")
	if err != nil {
		t.Fatalf("reset within unit should succeed: %v", err)
	}
	if temp == "" {
		t.Fatal("expected a temporary password")
	}
	updated, _ := model.Find[models.User](ctx, guruA.ID)
	if !updated.MustChangePassword {
		t.Fatal("must_change_password should be set")
	}
	logs, _ := model.Query[models.PasswordResetLog]().WhereEq("target_user_id", guruA.ID).Get(ctx)
	if len(logs) == 0 {
		t.Fatal("password_reset_logs row missing")
	}

	// cross unit: blocked
	if _, err := actions.ResetPassword(ctx, &operatorA, &unitA, guruB.ID, "uji"); err == nil {
		t.Fatal("cross-unit reset must be blocked")
	} else if err != actions.ErrCrossUnit {
		t.Fatalf("expected ErrCrossUnit, got %v", err)
	}

	// old token_version bumped
	if updated.TokenVersion == 0 {
		t.Fatal("token_version should be bumped")
	}
}

func TestStudentAndParentCannotBeCreatedAsLogin(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()
	unit := models.SchoolUnit{Name: "SMA 2", NPSN: "02100001", Jenjang: models.JenjangSMA}
	_ = model.Create(ctx, &unit)
	operator := models.User{Name: "Ops", Email: "ops2@example.com", Password: "password", Role: models.RoleOperatorUnit, UnitID: &unit.ID}
	_ = model.Create(ctx, &operator)

	for _, role := range []models.Role{models.RoleMurid, models.RoleOrangTua} {
		if _, _, err := actions.CreateStaffAccount(ctx, &operator, &unit, "X", "x"+string(role)+"@example.com", "", role, models.Scope{}, 0); err != actions.ErrNotStaffRole {
			t.Fatalf("role %s should be rejected, got %v", role, err)
		}
	}

	// Wali kelas (SD guru_kelas) is allowed
	_, temp, err := actions.CreateStaffAccount(ctx, &operator, &unit, "Guru", "guru3@example.com", "", models.RoleGuruMapel, models.Scope{}, 0)
	if err != nil {
		t.Fatalf("staff account should be created: %v", err)
	}
	if temp == "" {
		t.Fatal("temporary password missing")
	}
}
