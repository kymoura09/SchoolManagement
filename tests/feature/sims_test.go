package feature_test

import (
	"encoding/json/v2"
	"net/url"
	"testing"

	"go.laravel.com/model"

	"app/actions"
	"app/models"
	"app/tests"
)

func TestOnboardingCreatesTenantAndProfile(t *testing.T) {
	client := tests.New(t)

	user := models.User{Name: "Operator", Email: "operator@example.com", Password: "password", Role: models.RoleAdminUnit}
	if err := model.Create(client.Context(), &user); err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&user).Post("/onboarding", url.Values{
		"name":           {"SD Negeri 1 Nusantara"},
		"jenjang":        {"SD"},
		"npsn":           {"01234567"},
		"admin_password": {"secret123"},
	}).AssertRedirect("/dashboard")

	unit, err := model.Query[models.SchoolUnit]().WhereEq("npsn", "01234567").First(client.Context())
	if err != nil {
		t.Fatalf("expected unit: %v", err)
	}
	if unit.Jenjang != models.JenjangSD {
		t.Fatalf("jenjang = %q", unit.Jenjang)
	}
	if !unit.ConfigFlags.SPMBNoCalistung || unit.ConfigFlags.PKLEnabled || unit.ConfigFlags.JurusanEnabled {
		t.Fatalf("unexpected SD flags: %+v", unit.ConfigFlags)
	}
	if len(unit.ConfigFlags.Fases) != 3 {
		t.Fatalf("SD fases = %v", unit.ConfigFlags.Fases)
	}
	if unit.OnboardingCompletedAt == nil {
		t.Fatal("onboarding_completed_at not set")
	}
}

func TestOnboardingRejectsInvalidNPSN(t *testing.T) {
	client := tests.New(t)

	user := models.User{Name: "Operator", Email: "operator@example.com", Password: "password"}
	_ = model.Create(client.Context(), &user)

	client.ActingAs(&user).Post("/onboarding", url.Values{
		"name":    {"SD Negeri 1"},
		"jenjang": {"SD"},
		"npsn":    {"12345"},
	}).AssertInvalid("npsn")
}

func TestOnboardingSMKEnablesConditionalModules(t *testing.T) {
	client := tests.New(t)

	user := models.User{Name: "Operator", Email: "smk@example.com", Password: "password"}
	_ = model.Create(client.Context(), &user)

	client.ActingAs(&user).Post("/onboarding", url.Values{
		"name":           {"SMK Negeri 1"},
		"jenjang":        {"SMK"},
		"npsn":           {"00000001"},
		"admin_password": {"secret123"},
	}).AssertRedirect("/dashboard")

	unit, err := model.Query[models.SchoolUnit]().WhereEq("npsn", "00000001").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if !unit.ConfigFlags.JurusanEnabled || !unit.ConfigFlags.PKLEnabled || !unit.ConfigFlags.BKKEnabled {
		t.Fatalf("unexpected SMK flags: %+v", unit.ConfigFlags)
	}
}

func TestSpmbPromoteCreatesStudent(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	unit := models.SchoolUnit{Name: "SMP 1", NPSN: "11112222", Jenjang: models.JenjangSMP}
	_ = model.Create(ctx, &unit)
	year := models.AcademicYear{UnitID: unit.ID, Name: "2025/2026", Semester: "ganjil", IsActive: true}
	_ = model.Create(ctx, &year)
	classroom := models.Classroom{UnitID: unit.ID, AcademicYearID: year.ID, Name: "VII A"}
	_ = model.Create(ctx, &classroom)

	registration := models.SPMBRegistration{
		UnitID: unit.ID, AcademicYearID: year.ID, RegistrationNumber: "SPMB-1-0001",
		FullName: "Budi", Jalur: models.JalurPrestasi, DocumentStatus: "verified", Status: "submitted",
	}
	_ = model.Create(ctx, &registration)

	student, err := actions.PromoteRegistration(ctx, &registration, classroom.ID)
	if err != nil {
		t.Fatalf("promote: %v", err)
	}
	if student.ClassroomID == nil || *student.ClassroomID != classroom.ID {
		t.Fatal("student not assigned to classroom")
	}

	_, err = actions.PromoteRegistration(ctx, &registration, classroom.ID)
	if err == nil {
		t.Fatal("expected second promote to fail")
	}
}

func TestReportCardStateMachine(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	unit := models.SchoolUnit{Name: "SMA 1", NPSN: "44445555", Jenjang: models.JenjangSMA}
	_ = model.Create(ctx, &unit)
	year := models.AcademicYear{UnitID: unit.ID, Name: "2025/2026", Semester: "ganjil", IsActive: true}
	_ = model.Create(ctx, &year)
	student := models.Student{UnitID: unit.ID, Name: "Siti", Status: "active"}
	_ = model.Create(ctx, &student)

	report := models.ReportCard{UnitID: unit.ID, StudentID: student.ID, AcademicYearID: year.ID, Semester: "ganjil"}
	if err := model.Create(ctx, &report); err != nil {
		t.Fatal(err)
	}
	if report.Status != "draft" {
		t.Fatalf("expected draft, got %s", report.Status)
	}

	if err := actions.TransitionReportCard(ctx, &report, "submit"); err != nil {
		t.Fatal(err)
	}
	if report.Status != "submitted" {
		t.Fatalf("expected submitted, got %s", report.Status)
	}
	if err := actions.TransitionReportCard(ctx, &report, "verify"); err != nil {
		t.Fatal(err)
	}
	if err := actions.TransitionReportCard(ctx, &report, "lock"); err != nil {
		t.Fatal(err)
	}
	if report.Status != "locked" {
		t.Fatalf("expected locked, got %s", report.Status)
	}
}

var _ = json.Marshal
