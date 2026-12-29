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

// OnboardSchool creates a tenant unit, applies the per-jenjang configuration
// profile, binds it to the founder user, and creates a first academic year.
func OnboardSchool(ctx context.Context, user *models.User, name string, jenjang models.Jenjang, npsn string, adminPassword string) (*models.SchoolUnit, error) {
	if existing, err := model.Query[models.SchoolUnit]().WhereEq("npsn", npsn).First(ctx); err == nil {
		return nil, &NPSNConflictError{Existing: existing}
	}

	now := date.Now(ctx)

	code := support.RegistrationCode(jenjang, npsn, now)
	unit := models.SchoolUnit{
		Name:                  name,
		NPSN:                  npsn,
		Jenjang:               jenjang,
		ConfigFlags:           support.FlagsFor(jenjang),
		RegistrationCode:      &code,
		OnboardingCompletedAt: &now,
	}
	if err := model.Create(ctx, &unit); err != nil {
		return nil, fmt.Errorf("create school unit: %w", err)
	}

	updates := db.Values{
		"unit_id": unit.ID,
		"role":    founderRole(user.Role),
	}
	if adminPassword != "" {
		hashed, err := hashPassword(ctx, adminPassword)
		if err != nil {
			return nil, err
		}
		updates["password"] = hashed
		updates["password_changed_at"] = now
	}
	if _, err := db.Table("users").WhereEq("id", user.ID).Update(ctx, updates); err != nil {
		return nil, fmt.Errorf("bind founder to unit: %w", err)
	}

	year := models.AcademicYear{
		UnitID:   unit.ID,
		Name:     fmt.Sprintf("%d/%d", now.Year(), now.Year()+1),
		StartsOn: time.Date(now.Year(), time.July, 1, 0, 0, 0, 0, time.UTC),
		EndsOn:   time.Date(now.Year()+1, time.June, 30, 0, 0, 0, 0, time.UTC),
		Semester: "ganjil",
		IsActive: true,
	}
	if err := model.Create(ctx, &year); err != nil {
		return nil, fmt.Errorf("create academic year: %w", err)
	}

	if err := seedWhatsAppTemplates(ctx, unit.ID); err != nil {
		return nil, err
	}

	_ = rbac.Audit(ctx, &unit.ID, user, "create", "onboarding", "school_unit", &unit.ID,
		"Registrasi unit sekolah "+name+" (NPSN "+npsn+", kode "+code+")", nil, map[string]any{
			"npsn": npsn, "jenjang": string(jenjang), "registration_code": code,
		})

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
	return models.RoleAdminUnit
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
