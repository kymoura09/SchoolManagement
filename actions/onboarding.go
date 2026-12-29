package actions

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
	"app/rbac"
	"app/support"
)

// RegisterSchoolInput is the public school-registration payload (Dapodik style).
type RegisterSchoolInput struct {
	Name          string
	Jenjang       models.Jenjang
	NPSN          string
	OperatorEmail string
	OperatorName  string
	AdminPassword string
}

// RegisterSchoolResult is the outcome of a successful registration.
type RegisterSchoolResult struct {
	Unit             models.SchoolUnit
	Operator         models.User
	RegistrationCode string
}

// RegisterSchool atomically registers a new school unit: it issues the permanent
// registration code, creates the primary operator account bound to the unit,
// enables the per-jenjang module gates, and writes the audit log. A duplicate
// NPSN returns NPSNConflictError so the caller responds 409 and points to
// login/claim instead of creating a new code.
func RegisterSchool(ctx context.Context, input RegisterSchoolInput) (*RegisterSchoolResult, error) {
	if existing, err := model.Query[models.SchoolUnit]().WhereEq("npsn", input.NPSN).First(ctx); err == nil {
		return nil, &NPSNConflictError{Existing: existing}
	}
	if input.AdminPassword == "" {
		return nil, fmt.Errorf("password admin wajib diisi")
	}

	hashed, err := hash.Make(ctx, input.AdminPassword)
	if err != nil {
		return nil, err
	}

	now := date.Now(ctx)
	code := support.RegistrationCode(input.Jenjang, input.NPSN, now)

	var result RegisterSchoolResult
	err = db.Transaction(ctx, func(tx context.Context) error {
		unit := models.SchoolUnit{
			Name:                  input.Name,
			NPSN:                  input.NPSN,
			Jenjang:               input.Jenjang,
			ConfigFlags:           support.FlagsFor(input.Jenjang),
			RegistrationCode:      &code,
			OnboardingCompletedAt: &now,
		}
		if err := model.Create(tx, &unit); err != nil {
			return fmt.Errorf("create school unit: %w", err)
		}

		operatorName := input.OperatorName
		if operatorName == "" {
			operatorName = "Operator " + input.Name
		}
		operator := models.User{
			Name:               operatorName,
			Email:              input.OperatorEmail,
			Password:           hashed,
			Role:               models.RoleOperatorUnit,
			UnitID:             &unit.ID,
			MustChangePassword: false,
			TokenVersion:       1,
			IsActive:           true,
			AccountScope:       "unit",
			PasswordChangedAt:  &now,
		}
		if err := model.Create(tx, &operator); err != nil {
			return fmt.Errorf("create operator account: %w", err)
		}
		if err := bindOperatorRole(tx, &operator, &unit, code); err != nil {
			return err
		}

		year := models.AcademicYear{
			UnitID:   unit.ID,
			Name:     fmt.Sprintf("%d/%d", now.Year(), now.Year()+1),
			StartsOn: time.Date(now.Year(), time.July, 1, 0, 0, 0, 0, time.UTC),
			EndsOn:   time.Date(now.Year()+1, time.June, 30, 0, 0, 0, 0, time.UTC),
			Semester: "ganjil",
			IsActive: true,
		}
		if err := model.Create(tx, &year); err != nil {
			return fmt.Errorf("create academic year: %w", err)
		}

		if err := seedWhatsAppTemplates(tx, unit.ID); err != nil {
			return err
		}

		if err := rbac.Audit(tx, &unit.ID, &operator, "create", "onboarding", "school_unit", &unit.ID,
			"Registrasi sekolah "+input.Name+" (NPSN "+input.NPSN+", kode "+code+")", nil, map[string]any{
				"npsn": input.NPSN, "jenjang": string(input.Jenjang), "registration_code": code,
			}); err != nil {
			return fmt.Errorf("write audit log: %w", err)
		}

		result = RegisterSchoolResult{Unit: unit, Operator: operator, RegistrationCode: code}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return &result, nil
}

func bindOperatorRole(ctx context.Context, operator *models.User, unit *models.SchoolUnit, code string) error {
	roleRow, err := model.Query[models.RoleRecord]().WhereEq("code", string(models.RoleOperatorUnit)).First(ctx)
	if err != nil {
		roleRow = models.RoleRecord{Code: string(models.RoleOperatorUnit), Name: models.RoleLabels[models.RoleOperatorUnit], IsSystem: true}
		if err := model.Create(ctx, &roleRow); err != nil {
			return fmt.Errorf("ensure operator role: %w", err)
		}
	}
	validFrom := time.Now().UTC()
	validUntil := time.Date(validFrom.Year()+1, time.June, 30, 0, 0, 0, 0, time.UTC)
	sk := "SK-REG/" + code
	assignment := models.UserRoleAssignment{
		UserID:     operator.ID,
		RoleID:     roleRow.ID,
		UnitID:     unit.ID,
		ScopeJSON:  db.NewJSON(models.Scope{}),
		SKNumber:   &sk,
		ValidFrom:  &validFrom,
		ValidUntil: &validUntil,
		IsActive:   true,
		AssignedBy: &operator.ID,
	}
	if err := model.Create(ctx, &assignment); err != nil {
		return fmt.Errorf("assign operator role: %w", err)
	}
	return nil
}

// OnboardSchool is the legacy entry used by the onboarding wizard for an
// already-signed-in user: it binds that user to the new unit as the operator.
func OnboardSchool(ctx context.Context, user *models.User, name string, jenjang models.Jenjang, npsn string, adminPassword string) (*models.SchoolUnit, error) {
	if existing, err := model.Query[models.SchoolUnit]().WhereEq("npsn", npsn).First(ctx); err == nil {
		return nil, &NPSNConflictError{Existing: existing}
	}

	now := date.Now(ctx)
	code := support.RegistrationCode(jenjang, npsn, now)

	var unit models.SchoolUnit
	err := db.Transaction(ctx, func(tx context.Context) error {
		unit = models.SchoolUnit{
			Name:                  name,
			NPSN:                  npsn,
			Jenjang:               jenjang,
			ConfigFlags:           support.FlagsFor(jenjang),
			RegistrationCode:      &code,
			OnboardingCompletedAt: &now,
		}
		if err := model.Create(tx, &unit); err != nil {
			return fmt.Errorf("create school unit: %w", err)
		}

		updates := db.Values{
			"unit_id": unit.ID,
			"role":    founderRole(user.Role),
		}
		if adminPassword != "" {
			hashed, err := hashPassword(tx, adminPassword)
			if err != nil {
				return err
			}
			updates["password"] = hashed
			updates["password_changed_at"] = now
		}
		if _, err := db.Table("users").WhereEq("id", user.ID).Update(tx, updates); err != nil {
			return fmt.Errorf("bind founder to unit: %w", err)
		}

		year := models.AcademicYear{
			UnitID:   unit.ID,
			Name:     fmt.Sprintf("%d/%d", now.Year(), now.Year()+1),
			StartsOn: time.Date(now.Year(), time.July, 1, 0, 0, 0, 0, time.UTC),
			EndsOn:   time.Date(now.Year()+1, time.June, 30, 0, 0, 0, 0, time.UTC),
			Semester: "ganjil",
			IsActive: true,
		}
		if err := model.Create(tx, &year); err != nil {
			return fmt.Errorf("create academic year: %w", err)
		}

		if err := seedWhatsAppTemplates(tx, unit.ID); err != nil {
			return err
		}

		return rbac.Audit(tx, &unit.ID, user, "create", "onboarding", "school_unit", &unit.ID,
			"Registrasi unit sekolah "+name+" (NPSN "+npsn+", kode "+code+")", nil, map[string]any{
				"npsn": npsn, "jenjang": string(jenjang), "registration_code": code,
			})
	})
	if err != nil {
		return nil, err
	}
	return &unit, nil
}

// NPSNConflictError signals a duplicate NPSN; callers return 409 and route the
// user to login/claim instead of issuing a new registration code.
type NPSNConflictError struct {
	Existing models.SchoolUnit
}

func (e *NPSNConflictError) Error() string {
	return fmt.Sprintf("NPSN %s sudah terdaftar pada unit %s", e.Existing.NPSN, e.Existing.Name)
}

func hashPassword(ctx context.Context, plain string) (string, error) {
	return hash.Make(ctx, plain)
}

func founderRole(current models.Role) models.Role {
	if current == models.RoleSuperAdmin {
		return models.RoleSuperAdmin
	}
	return models.RoleOperatorUnit
}

func seedWhatsAppTemplates(ctx context.Context, unitID int64) error {
	templates := []models.WAMessageTemplate{
		{EventType: models.WAEventInvoiceCreated, Name: "Tagihan Baru", Body: "Halo {nama}, tagihan {judul} sebesar {nominal} jatuh tempo {tanggal}."},
		{EventType: models.WAEventInvoiceDueSoon, Name: "Pengingat Jatuh Tempo H-3", Body: "Halo {nama}, tagihan {judul} akan jatuh tempo pada {tanggal}."},
		{EventType: models.WAEventInvoiceOverdue, Name: "Tagihan Terlambat", Body: "Halo {nama}, tagihan {judul} telah melewati jatuh tempo {tanggal}. Mohon segera diselesaikan."},
		{EventType: models.WAEventPaymentVerified, Name: "Konfirmasi Pembayaran", Body: "Terima kasih {nama}, pembayaran {nominal} telah diverifikasi."},
		{EventType: models.WAEventReceipt, Name: "Kwitansi Digital", Body: "Kwitansi digital untuk {nomor} telah tersedia."},
	}

	for _, t := range templates {
		t.UnitID = unitID
		t.Language = "id"
		if err := model.Create(ctx, &t); err != nil {
			return fmt.Errorf("seed wa template %s: %w", t.EventType, err)
		}
	}

	return nil
}
