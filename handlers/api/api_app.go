package api

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/tenancy"
)

// Units lists accessible units for the switcher (super admins see all).
func Units(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(401)
	}

	if user.IsSuperAdmin() {
		units, err := model.Query[models.SchoolUnit]().OrderBy("name").Get(r)
		if err != nil {
			return web.Fail(err)
		}
		return web.JSON(units)
	}
	if user.UnitID == nil {
		return web.JSON([]models.SchoolUnit{})
	}
	unit, err := model.Find[models.SchoolUnit](r, *user.UnitID)
	if err != nil {
		return web.JSON([]models.SchoolUnit{})
	}
	return web.JSON([]models.SchoolUnit{unit})
}

type switchForm struct {
	UnitID int64 `json:"unit_id"`
}

// SwitchUnit sets the active unit for the session (super admins only).
func SwitchUnit(r *web.Request) *web.Response {
	id, err := r.PathInt("unit")
	if err != nil {
		return web.Fail(err)
	}
	unit, err := model.Find[models.SchoolUnit](r, id)
	if err != nil {
		return web.Fail(err)
	}
	tenancy.SetActiveUnit(r, &unit)
	return web.JSON(unit)
}

// Dashboard returns the summary for the active unit.
func Dashboard(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"unit": nil, "needs_onboarding": true})
	}

	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Count(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Count(r)
	teachers, _ := model.Query[models.Teacher]().WhereEq("unit_id", unit.ID).Count(r)
	registrations, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).Count(r)
	invoices, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).Count(r)
	unpaid, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).WhereEq("status", models.InvoiceUnpaid).Count(r)
	reportCards, _ := model.Query[models.ReportCard]().WhereEq("unit_id", unit.ID).Count(r)
	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)

	return web.JSON(map[string]any{
		"unit": unit,
		"summary": map[string]any{
			"classrooms":      classrooms,
			"students":        students,
			"teachers":        teachers,
			"registrations":   registrations,
			"invoices":        invoices,
			"unpaid_invoices": unpaid,
			"report_cards":    reportCards,
		},
		"years": years,
	})
}

// MasterData returns the reference tables for a unit.
func MasterData(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)
	majors, _ := model.Query[models.Major]().WhereEq("unit_id", unit.ID).Get(r)
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).With("major").Get(r)
	subjects, _ := model.Query[models.Subject]().WhereEq("unit_id", unit.ID).Get(r)
	teachers, _ := model.Query[models.Teacher]().WhereEq("unit_id", unit.ID).Get(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).With("classroom").Get(r)

	return web.JSON(map[string]any{
		"unit":       unit,
		"years":      years,
		"majors":     majors,
		"classrooms": classrooms,
		"subjects":   subjects,
		"teachers":   teachers,
		"students":   students,
	})
}

// Spmb returns quotas and registrations for the active unit.
func Spmb(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)
	quotas, _ := model.Query[models.SPMBQuota]().WhereEq("unit_id", unit.ID).Get(r)
	registrations, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).Latest("id").Get(r)
	return web.JSON(map[string]any{"unit": unit, "years": years, "quotas": quotas, "registrations": registrations})
}

// Kesiswaan returns attendance and teaching journals.
func Kesiswaan(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Get(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Get(r)
	attendances, _ := model.Query[models.Attendance]().WhereEq("unit_id", unit.ID).Latest("date").Limit(50).Get(r)
	journals, _ := model.Query[models.TeachingJournal]().WhereEq("unit_id", unit.ID).Latest("date").Get(r)
	return web.JSON(map[string]any{"unit": unit, "classrooms": classrooms, "students": students, "attendances": attendances, "journals": journals})
}
