package users

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/rbac"
	"app/tenancy"
)

// Index renders the teacher/staff account management panel for the active unit.
// Only operator/kepala/yayasan can manage accounts.
func Index(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	a, err := rbac.AuthorizeFor(r, models.CurrentUser(r), unit)
	if err != nil || !a.HasRole(models.RoleSuperAdmin, models.RoleOperatorUnit, models.RoleKepalaSekolah) {
		return web.Abort(403)
	}

	users, _ := model.Query[models.User]().WhereEq("unit_id", unit.ID).OrderBy("name").Get(r)
	assignments, _ := model.Query[models.UserRoleAssignment]().WhereEq("unit_id", unit.ID).WhereEq("is_active", true).With("role").Get(r)
	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Get(r)
	subjects, _ := model.Query[models.Subject]().WhereEq("unit_id", unit.ID).Get(r)
	majors, _ := model.Query[models.Major]().WhereEq("unit_id", unit.ID).Get(r)

	// Roles available for this jenjang (multi-role assignment drawer filter).
	available := rbac.RolesForJenjang(unit)

	return inertia.Render("Users/Index", inertia.Props{
		"unit":        unit,
		"units":       []models.SchoolUnit{*unit},
		"users":       users,
		"assignments": assignments,
		"years":       years,
		"classrooms":  classrooms,
		"subjects":    subjects,
		"majors":      majors,
		"roles":       available,
	})
}
