package dashsummary

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/model"

	"app/models"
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

type Data struct {
	Summary Summary
	Queue   []QueueItem
	AiLines []string
}

// Build computes the dashboard summary, action queue, and AI executive lines
// for a unit. Shared by the Inertia dashboard and the GitHub Pages API so both
// surfaces show identical numbers.
func Build(ctx context.Context, unit *models.SchoolUnit) Data {
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Count(ctx)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Count(ctx)
	teachers, _ := model.Query[models.Teacher]().WhereEq("unit_id", unit.ID).Count(ctx)
	registrations, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).Count(ctx)
	invoices, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).Count(ctx)
	unpaid, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).WhereEq("status", models.InvoiceUnpaid).Count(ctx)
	reportCards, _ := model.Query[models.ReportCard]().WhereEq("unit_id", unit.ID).Count(ctx)
	pendingPayments, _ := model.Query[models.Payment]().WhereEq("unit_id", unit.ID).WhereEq("status", models.PaymentPending).Count(ctx)
	pendingDocs, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).WhereEq("document_status", "pending").Count(ctx)
	draftReports, _ := model.Query[models.ReportCard]().WhereEq("unit_id", unit.ID).WhereEq("status", models.ReportDraft).Count(ctx)

	now := date.Now(ctx)
	dayStart := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	attendanceToday, _ := model.Query[models.Attendance]().WhereEq("unit_id", unit.ID).Where("date", ">=", dayStart).Count(ctx)

	data := Data{
		Summary: Summary{
			Classrooms:      int(classrooms),
			Students:        int(students),
			Teachers:        int(teachers),
			Registrations:   int(registrations),
			Invoices:        int(invoices),
			UnpaidInvoices:  int(unpaid),
			ReportCards:     int(reportCards),
			AttendanceToday: int(attendanceToday),
			PendingPayments: int(pendingPayments),
			PendingDocs:     int(pendingDocs),
			PendingReports:  int(draftReports),
		},
		Queue:   make([]QueueItem, 0, 6),
		AiLines: make([]string, 0, 4),
	}

	if pendingDocs > 0 {
		data.Queue = append(data.Queue, QueueItem{ID: 1, Title: fmt.Sprintf("%d berkas SPMB menunggu verifikasi", pendingDocs), Detail: "Periksa kelengkapan dokumen pendaftar", Href: "/spmb", Kind: "spmb", Badge: "Verifikasi", Tone: "gold"})
	}
	if pendingPayments > 0 {
		data.Queue = append(data.Queue, QueueItem{ID: 2, Title: fmt.Sprintf("%d bukti transfer menunggu rekonsiliasi", pendingPayments), Detail: "Verifikasi pembayaran SPP masuk", Href: "/finance", Kind: "finance", Badge: "Rekonsiliasi", Tone: "gold"})
	}
	if draftReports > 0 {
		data.Queue = append(data.Queue, QueueItem{ID: 3, Title: fmt.Sprintf("%d rapor masih berstatus Draft", draftReports), Detail: "Lengkapi nilai lalu submit ke wali kelas", Href: "/erapor", Kind: "erapor", Badge: "Input Nilai", Tone: "navy"})
	}
	if unpaid > 0 {
		data.Queue = append(data.Queue, QueueItem{ID: 4, Title: fmt.Sprintf("%d tagihan SPP belum lunas", unpaid), Detail: "Kirim pengingat WhatsApp atau periksa tunggakan", Href: "/finance", Kind: "finance", Badge: "Tunggakan", Tone: "red"})
	}

	if attendanceToday < students && students > 0 {
		data.AiLines = append(data.AiLines, fmt.Sprintf("%d dari %d murid belum tercatat presensinya hari ini.", students-attendanceToday, students))
	} else if students > 0 {
		data.AiLines = append(data.AiLines, "Presensi hari ini sudah lengkap untuk seluruh murid.")
	}
	if unpaid > 0 {
		data.AiLines = append(data.AiLines, fmt.Sprintf("%d tagihan SPP belum lunas dan siap diingatkan via WhatsApp.", unpaid))
	}
	if pendingPayments > 0 {
		data.AiLines = append(data.AiLines, fmt.Sprintf("%d bukti transfer menunggu verifikasi bendahara.", pendingPayments))
	}
	if pendingDocs > 0 {
		data.AiLines = append(data.AiLines, fmt.Sprintf("%d pendaftar SPMB menunggu verifikasi berkas.", pendingDocs))
	}
	if draftReports > 0 {
		data.AiLines = append(data.AiLines, fmt.Sprintf("%d rapor berstatus draft menunggu input nilai.", draftReports))
	}
	if len(data.AiLines) == 0 {
		data.AiLines = append(data.AiLines, "Semua operasional berjalan lancar. Mulai tambahkan murid, rombel, dan tahun ajaran untuk insight otomatis.")
	}

	return data
}

// WidgetsFor returns the ordered dashboard widgets for a role.
func WidgetsFor(role models.Role) []string {
	switch role {
	case models.RoleBendahara:
		return []string{"kolektibilitas", "tunggakan", "kpi_invoices", "action_queue"}
	case models.RoleGuruMapel, models.RoleWaliKelas, models.RoleKoordinator:
		return []string{"kehadiran", "status_rapor", "action_queue"}
	case models.RoleGuruBK:
		return []string{"kehadiran", "action_queue", "spmb"}
	case models.RoleMurid, models.RoleOrangTua:
		return []string{"kehadiran", "tagihan", "rapor"}
	default:
		return []string{"kehadiran", "status_rapor", "kuota_spmb", "kolektibilitas", "action_queue"}
	}
}
