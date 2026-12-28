package dashboard

import (
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/tenancy"
)

type Summary struct {
	Classrooms      int `json:"classrooms"`
	Students        int `json:"students"`
	Teachers        int `json:"teachers"`
	Registrations   int `json:"registrations"`
	Invoices        int `json:"invoices"`
	UnpaidInvoices  int `json:"unpaid_invoices"`
	ReportCards     int `json:"report_cards"`
	AttendanceToday int `json:"attendance_today"`
	PendingPayments int `json:"pending_payments"`
	PendingDocs     int `json:"pending_docs"`
	PendingReports  int `json:"pending_reports"`
}

type QueueItem struct {
	ID     int64  `json:"id"`
	Title  string `json:"title"`
	Detail string `json:"detail"`
	Href   string `json:"href"`
	Kind   string `json:"kind"`
	Badge  string `json:"badge"`
	Tone   string `json:"tone"`
}

func Show(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	user := models.CurrentUser(r)

	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Count(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Count(r)
	teachers, _ := model.Query[models.Teacher]().WhereEq("unit_id", unit.ID).Count(r)
	registrations, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).Count(r)
	invoices, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).Count(r)
	unpaid, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).WhereEq("status", models.InvoiceUnpaid).Count(r)
	reportCards, _ := model.Query[models.ReportCard]().WhereEq("unit_id", unit.ID).Count(r)
	pendingPayments, _ := model.Query[models.Payment]().WhereEq("unit_id", unit.ID).WhereEq("status", models.PaymentPending).Count(r)
	pendingDocs, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).WhereEq("document_status", "pending").Count(r)

	today := date.Now(r)
	dayStart := time.Date(today.Year(), today.Month(), today.Day(), 0, 0, 0, 0, time.UTC)
	attendanceToday, _ := model.Query[models.Attendance]().WhereEq("unit_id", unit.ID).Where("date", ">=", dayStart).Count(r)

	draftReports, _ := model.Query[models.ReportCard]().WhereEq("unit_id", unit.ID).WhereEq("status", models.ReportDraft).Count(r)

	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)

	// Action queue — progressive disclosure: hanya item yang butuh tindakan.
	queue := make([]QueueItem, 0, 8)
	if pendingDocs > 0 {
		queue = append(queue, QueueItem{ID: 1, Title: fmt.Sprintf("%d berkas SPMB menunggu verifikasi", pendingDocs), Detail: "Periksa kelengkapan dokumen pendaftar", Href: "/spmb", Kind: "spmb", Badge: "Verifikasi", Tone: "gold"})
	}
	if pendingPayments > 0 {
		queue = append(queue, QueueItem{ID: 2, Title: fmt.Sprintf("%d bukti transfer menunggu rekonsiliasi", pendingPayments), Detail: "Verifikasi pembayaran SPP masuk", Href: "/finance", Kind: "finance", Badge: "Rekonsiliasi", Tone: "gold"})
	}
	if draftReports > 0 {
		queue = append(queue, QueueItem{ID: 3, Title: fmt.Sprintf("%d rapor masih berstatus Draft", draftReports), Detail: "Lengkapi nilai lalu submit ke wali kelas", Href: "/erapor", Kind: "erapor", Badge: "Input Nilai", Tone: "navy"})
	}
	if unpaid > 0 {
		queue = append(queue, QueueItem{ID: 4, Title: fmt.Sprintf("%d tagihan SPP belum lunas", unpaid), Detail: "Kirim pengingat WhatsApp atau periksa tunggakan", Href: "/finance", Kind: "finance", Badge: "Tunggakan", Tone: "red"})
	}
	if len(years) == 0 {
		queue = append(queue, QueueItem{ID: 5, Title: "Tahun ajaran belum dibuat", Detail: "Tambahkan tahun ajaran aktif untuk mulai operasional", Href: "/master-data", Kind: "master", Badge: "Setup", Tone: "gold"})
	}

	// AI-native executive summary (dihitung dari data nyata).
	aiLines := make([]string, 0, 4)
	if attendanceToday < students && students > 0 {
		aiLines = append(aiLines, fmt.Sprintf("%d dari %d murid belum tercatat presensinya hari ini.", students-attendanceToday, students))
	} else if students > 0 {
		aiLines = append(aiLines, "Presensi hari ini sudah lengkap untuk seluruh murid.")
	}
	if unpaid > 0 {
		aiLines = append(aiLines, fmt.Sprintf("%d tagihan SPP belum lunas dan siap diingatkan via WhatsApp.", unpaid))
	}
	if pendingPayments > 0 {
		aiLines = append(aiLines, fmt.Sprintf("%d bukti transfer menunggu verifikasi bendahara.", pendingPayments))
	}
	if pendingDocs > 0 {
		aiLines = append(aiLines, fmt.Sprintf("%d pendaftar SPMB menunggu verifikasi berkas.", pendingDocs))
	}
	if draftReports > 0 {
		aiLines = append(aiLines, fmt.Sprintf("%d rapor berstatus draft menunggu input nilai.", draftReports))
	}
	if len(aiLines) == 0 {
		aiLines = append(aiLines, "Semua operasional berjalan lancar. Mulai tambahkan murid, rombel, dan tahun ajaran untuk insight otomatis.")
	}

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

	role := models.RoleAdminUnit
	roleLabel := models.RoleLabels[role]
	if user != nil {
		role = user.Role
		roleLabel = models.RoleLabels[user.Role]
	}

	// Role-aware widget priorities.
	widgets := widgetsFor(role, unit)

	return inertia.Render("Dashboard", inertia.Props{
		"unit":  unit,
		"years": years,
		"summary": Summary{
			Classrooms:      classrooms,
			Students:        students,
			Teachers:        teachers,
			Registrations:   registrations,
			Invoices:        invoices,
			UnpaidInvoices:  unpaid,
			ReportCards:     reportCards,
			AttendanceToday: attendanceToday,
			PendingPayments: pendingPayments,
			PendingDocs:     pendingDocs,
			PendingReports:  draftReports,
		},
		"queue":     queue,
		"aiLines":   aiLines,
		"role":      role,
		"roleLabel": roleLabel,
		"widgets":   widgets,
		"setup":     setup,
		"setupDone": setupDone,
	})
}

func widgetsFor(role models.Role, unit *models.SchoolUnit) []string {
	switch role {
	case models.RoleBendahara:
		return []string{"kolektibilitas", "tunggakan", "kpi_invoices", "action_queue"}
	case models.RoleGuruMapel, models.RoleWaliKelas:
		return []string{"kehadiran", "status_rapor", "action_queue"}
	case models.RoleKoordinator:
		return []string{"kehadiran", "status_rapor", "action_queue"}
	case models.RoleGuruBK:
		return []string{"kehadiran", "action_queue", "spmb"}
	case models.RoleMurid, models.RoleOrangTua:
		return []string{"kehadiran", "tagihan", "rapor"}
	default:
		_ = unit
		return []string{"kehadiran", "status_rapor", "kuota_spmb", "kolektibilitas", "action_queue"}
	}
}
