package spmb

import (
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/tenancy"
)

type QuotaForm struct {
	AcademicYearID int64  `json:"academic_year_id"`
	Jalur          string `json:"jalur"`
	Jenjang        string `json:"jenjang"`
	Quota          int64  `json:"quota"`
}

func (f *QuotaForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.AcademicYearID, rule.Required),
		rule.Field(&f.Jalur, rule.Required, rule.In("domisili", "afirmasi", "prestasi", "mutasi")),
		rule.Field(&f.Quota, rule.Required, rule.Min(0)),
	)
}

type RegistrationForm struct {
	AcademicYearID int64   `json:"academic_year_id"`
	FullName       string  `json:"full_name"`
	NISN           *string `json:"nisn"`
	Jalur          string  `json:"jalur"`
	TargetGrade    string  `json:"target_grade"`
	Phone          *string `json:"phone"`
	Address        *string `json:"address"`
}

func (f *RegistrationForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.AcademicYearID, rule.Required),
		rule.Field(&f.FullName, rule.Required, rule.Max(160)),
		rule.Field(&f.NISN, rule.Max(10)),
		rule.Field(&f.Jalur, rule.Required, rule.In("domisili", "afirmasi", "prestasi", "mutasi")),
		rule.Field(&f.TargetGrade, rule.Required),
	)
}

func Index(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).OrderBy("name").Get(r)
	quotas, _ := model.Query[models.SPMBQuota]().WhereEq("unit_id", unit.ID).Get(r)
	registrations, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).Latest("id").Get(r)

	return inertia.Render("Spmb/Index", inertia.Props{
		"unit":          unit,
		"years":         years,
		"quotas":        quotas,
		"registrations": registrations,
	})
}

func StoreQuota(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[QuotaForm]()
	if err != nil {
		return web.Fail(err)
	}

	quota := models.SPMBQuota{
		UnitID:         unit.ID,
		AcademicYearID: form.AcademicYearID,
		Jalur:          form.Jalur,
		Jenjang:        form.Jenjang,
		Quota:          form.Quota,
	}
	if existing, err := model.Query[models.SPMBQuota]().
		WhereEq("unit_id", unit.ID).
		WhereEq("academic_year_id", form.AcademicYearID).
		WhereEq("jalur", form.Jalur).First(r); err == nil {
		_, err = db.Table("spmb_quotas").WhereEq("id", existing.ID).Update(r, db.Values{
			"jenjang": form.Jenjang,
			"quota":   form.Quota,
		})
		if err != nil {
			return web.Fail(err)
		}
	} else if err := model.Create(r, &quota); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Kuota jalur "+form.Jalur+" disimpan.")
	return web.Redirect("/spmb")
}

func StoreRegistration(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[RegistrationForm]()
	if err != nil {
		return web.Fail(err)
	}

	// Aturan SD: dilarang tes calistung untuk pendaftar kelas 1.
	if unit.Jenjang == models.JenjangSD && form.TargetGrade == "1" && unit.ConfigFlags.SPMBNoCalistung {
		// Pendaftaran tetap diterima, tetapi tidak ada field tes.
	}

	registration := models.SPMBRegistration{
		UnitID:             unit.ID,
		AcademicYearID:     form.AcademicYearID,
		RegistrationNumber: nextRegistrationNumber(r, unit.ID),
		FullName:           form.FullName,
		NISN:               form.NISN,
		Jalur:              form.Jalur,
		TargetGrade:        form.TargetGrade,
		Phone:              form.Phone,
		Address:            form.Address,
		DocumentStatus:     "pending",
		Status:             "submitted",
	}
	if err := model.Create(r, &registration); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Pendaftaran "+registration.RegistrationNumber+" dibuat.")
	return web.Redirect("/spmb")
}

type VerifyDocumentForm struct {
	DocumentStatus string  `json:"document_status"`
	Notes          *string `json:"notes"`
}

func (f *VerifyDocumentForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.DocumentStatus, rule.Required, rule.In("verified", "rejected", "pending")),
	)
}

func Verify(r *web.Request) *web.Response {
	id, err := r.PathInt("registration")
	if err != nil {
		return web.Fail(err)
	}

	registration, err := model.Find[models.SPMBRegistration](r, id)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[VerifyDocumentForm]()
	if err != nil {
		return web.Fail(err)
	}

	if _, err := db.Table("spmb_registrations").WhereEq("id", registration.ID).Update(r, db.Values{
		"document_status": form.DocumentStatus,
		"notes":           form.Notes,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Status berkas diperbarui.")
	return web.Redirect("/spmb")
}
