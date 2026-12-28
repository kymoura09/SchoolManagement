package dashboard

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/tenancy"
)

type Summary struct {
	Classrooms     int `json:"classrooms"`
	Students       int `json:"students"`
	Teachers       int `json:"teachers"`
	Registrations  int `json:"registrations"`
	Invoices       int `json:"invoices"`
	UnpaidInvoices int `json:"unpaid_invoices"`
	ReportCards    int `json:"report_cards"`
}

func Show(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Count(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Count(r)
	teachers, _ := model.Query[models.Teacher]().WhereEq("unit_id", unit.ID).Count(r)
	registrations, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).Count(r)
	invoices, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).Count(r)
	unpaid, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).WhereEq("status", models.InvoiceUnpaid).Count(r)
	reportCards, _ := model.Query[models.ReportCard]().WhereEq("unit_id", unit.ID).Count(r)

	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)

	setup := []map[string]any{
		{"key": "academic_year", "label": "Tahun Ajaran & Semester", "done": len(years) > 0},
		{"key": "classrooms", "label": "Rombel & Jurusan", "done": classrooms > 0},
		{"key": "teachers", "label": "Akun Guru / Operator", "done": teachers > 0},
		{"key": "students", "label": "Data Induk Murid", "done": students > 0},
		{"key": "spmb", "label": "Kuota & Pendaftaran SPMB", "done": registrations > 0},
		{"key": "whatsapp", "label": "Gateway WhatsApp & Template", "done": false},
	}
	setupDone := 0
	for _, item := range setup {
		if done, _ := item["done"].(bool); done {
			setupDone++
		}
	}

	return inertia.Render("Dashboard", inertia.Props{
		"unit":  unit,
		"years": years,
		"summary": Summary{
			Classrooms:     classrooms,
			Students:       students,
			Teachers:       teachers,
			Registrations:  registrations,
			Invoices:       invoices,
			UnpaidInvoices: unpaid,
			ReportCards:    reportCards,
		},
		"setup":     setup,
		"setupDone": setupDone,
	})
}
