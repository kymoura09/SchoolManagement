package smk

import (
	"time"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/rbac"
	"app/tenancy"
)

func Index(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	placements, _ := model.Query[models.PKLPlacement]().WhereEq("unit_id", unit.ID).Get(r)
	majors, _ := model.Query[models.Major]().WhereEq("unit_id", unit.ID).Get(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Get(r)

	if err := rbac.Guard(r, unit, models.ModulePKLBKK, rbac.ActionRead, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	return inertia.Render("Smk/Index", inertia.Props{
		"unit":       unit,
		"placements": placements,
		"majors":     majors,
		"students":   students,
	})
}

type PlacementForm struct {
	StudentID      int64   `json:"student_id"`
	MajorID        *int64  `json:"major_id"`
	CompanyName    string  `json:"company_name"`
	CompanyAddress *string `json:"company_address"`
	SupervisorName *string `json:"supervisor_name"`
	StartsOn       *string `json:"starts_on"`
	EndsOn         *string `json:"ends_on"`
}

func (f *PlacementForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.StudentID, rule.Required),
		rule.Field(&f.CompanyName, rule.Required, rule.Max(160)),
	)
}

func StorePlacement(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	if !unit.ConfigFlags.PKLEnabled {
		return web.Abort(404)
	}
	if err := rbac.Guard(r, unit, models.ModulePKLBKK, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[PlacementForm]()
	if err != nil {
		return web.Fail(err)
	}

	placement := models.PKLPlacement{
		UnitID:         unit.ID,
		StudentID:      form.StudentID,
		MajorID:        form.MajorID,
		CompanyName:    form.CompanyName,
		CompanyAddress: form.CompanyAddress,
		SupervisorName: form.SupervisorName,
		Status:         "planned",
	}

	if form.StartsOn != nil && *form.StartsOn != "" {
		if d, err := time.Parse("2006-01-02", *form.StartsOn); err == nil {
			placement.StartsOn = &d
		}
	}
	if form.EndsOn != nil && *form.EndsOn != "" {
		if d, err := time.Parse("2006-01-02", *form.EndsOn); err == nil {
			placement.EndsOn = &d
		}
	}

	if err := model.Create(r, &placement); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Penempatan PKL ditambahkan.")
	return web.Redirect("/smk")
}
