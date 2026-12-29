package feature_test

import (
	"bytes"
	"testing"

	"go.laravel.com/hash"

	"go.laravel.com/model"

	"app/actions"
	"app/models"
	"app/tests"
)

func TestRegistrationCreatesOperatorAndCodeAtomically(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	res := client.PostJSON("/api/registrations/school", map[string]any{
		"name":           "SMA Negeri 3",
		"jenjang":        "SMA",
		"npsn":           "03000001",
		"operator_email": "ops3@example.com",
		"operator_name":  "Ops 3",
		"admin_password": "rahasia123",
	})
	if res.Status != 201 {
		t.Fatalf("expected 201, got %d: %s", res.Status, res.Body)
	}

	unit, err := model.Query[models.SchoolUnit]().WhereEq("npsn", "03000001").First(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if unit.RegistrationCode == nil || *unit.RegistrationCode == "" {
		t.Fatal("registration_code must be issued")
	}
	if unit.ConfigFlags.PKLEnabled || unit.ConfigFlags.JurusanEnabled || !unit.ConfigFlags.PeminatanEnabled {
		t.Fatalf("unexpected SMA flags: %+v", unit.ConfigFlags)
	}

	operator, err := model.Query[models.User]().WhereEq("email", "ops3@example.com").First(ctx)
	if err != nil {
		t.Fatal("operator account should be created")
	}
	if operator.UnitID == nil || *operator.UnitID != unit.ID {
		t.Fatalf("operator not bound to unit: %v", operator.UnitID)
	}
	if operator.Role != models.RoleOperatorUnit {
		t.Fatalf("operator role = %q", operator.Role)
	}

	audits, _ := model.Query[models.AuditLog]().WhereEq("entity_type", "school_unit").WhereEq("entity_id", unit.ID).Get(ctx)
	if len(audits) == 0 {
		t.Fatal("audit log not written")
	}
}

func TestDuplicateNPSNConflictAndNoNewCode(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	existing := models.SchoolUnit{Name: "SMP 1", NPSN: "03000002", Jenjang: models.JenjangSMP}
	if err := model.Create(ctx, &existing); err != nil {
		t.Fatal(err)
	}
	if _, err := actions.RegisterSchool(ctx, actions.RegisterSchoolInput{
		Name: "SMP Lain", Jenjang: models.JenjangSMP, NPSN: "03000002",
		OperatorEmail: "x@example.com", AdminPassword: "secret123",
	}); err == nil {
		t.Fatal("expected NPSNConflictError")
	} else if _, ok := err.(*actions.NPSNConflictError); !ok {
		t.Fatalf("expected NPSNConflictError, got %T", err)
	}

	units, _ := model.Query[models.SchoolUnit]().WhereEq("npsn", "03000002").Get(ctx)
	if len(units) != 1 {
		t.Fatalf("duplicate unit must not be created, got %d", len(units))
	}
}

func TestLoginTokenIssuesBackendToken(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	unit := models.SchoolUnit{Name: "SD 9", NPSN: "03000009", Jenjang: models.JenjangSD}
	_ = model.Create(ctx, &unit)
	hashed, herr := hash.Make(ctx, "password")
	if herr != nil {
		t.Fatal(herr)
	}
	user := models.User{Name: "Guru", Email: "guru9@example.com", Password: hashed, Role: models.RoleGuruKelas, UnitID: &unit.ID, IsActive: true}
	if err := model.Create(ctx, &user); err != nil {
		t.Fatal(err)
	}

	res := client.PostJSON("/api/auth/token", map[string]any{
		"email":    "guru9@example.com",
		"password": "password",
	})
	if res.Status != 200 {
		t.Fatalf("expected 200, got %d: %s", res.Status, res.Body)
	}
	if !bytes.Contains([]byte(res.Body), []byte("sims-")) {
		t.Fatalf("token should be backend-issued with prefix sims-, body: %s", res.Body)
	}

	bad := client.PostJSON("/api/auth/token", map[string]any{
		"email":    "guru9@example.com",
		"password": "wrong",
	})
	if bad.Status != 401 {
		t.Fatalf("expected 401 for bad credentials, got %d", bad.Status)
	}
}

func TestConnectRouteIsGone(t *testing.T) {
	client := tests.New(t)
	res := client.Get("/connect")
	if res.Status != 404 {
		t.Fatalf("legacy /connect must be removed, got %d", res.Status)
	}
}
