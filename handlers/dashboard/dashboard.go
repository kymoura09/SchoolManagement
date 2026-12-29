package dashboard

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/rbac"
	"app/support/dashsummary"
	"app/tenancy"
)

func Show(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	user := models.CurrentUser(r)

	data := dashsummary.Build(r, unit)

	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)

	setup := []map[string]any{
		{"key": "academic_year", "label": "Tahun Ajaran & Semester", "done": len(years) > 0},
		{"key": "classrooms", "label": "Rombel & Jurusan", "done": data.Summary.Classrooms > 0},
		{"key": "teachers", "label": "Akun Guru / Operator", "done": data.Summary.Teachers > 0},
		{"key": "students", "label": "Data Induk Murid", "done": data.Summary.Students > 0},
		{"key": "spmb", "label": "Kuota & Pendaftaran SPMB", "done": data.Summary.Registrations > 0},
		{"key": "whatsapp", "label": "Gateway WhatsApp & Template", "done": false},
	}
	setupDone := 0
	for _, item := range setup {
		if done, _ := item["done"].(bool); done {
			setupDone++
		}
	}

	role := models.RoleAdminUnit
	roleLabel := models.RoleLabelsFor(role, unit.Jenjang)
	if user != nil {
		role = user.Role
		roleLabel = models.RoleLabelsFor(user.Role, unit.Jenjang)
	}

	props := inertia.Props{
		"unit":      unit,
		"years":     years,
		"summary":   data.Summary,
		"queue":     data.Queue,
		"aiLines":   data.AiLines,
		"role":      role,
		"roleLabel": roleLabel,
		"widgets":   dashsummary.WidgetsFor(role),
		"setup":     setup,
		"setupDone": setupDone,
	}
	if user != nil {
		for k, v := range rbac.SharedProps(r, user, unit) {
			props[k] = v
		}
	}
	return inertia.Render("Dashboard", props)
}
