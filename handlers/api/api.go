package api

import (
	"fmt"

	"go.laravel.com/model"
	"go.laravel.com/queue"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/handlers/whatsapp"
	"app/jobs"
	"app/models"
	"app/rbac"
	"app/support"
	"app/tenancy"
)

// Me returns the signed-in user plus the RBAC abilities/menu for the active unit.
func Me(r *web.Request) *web.Response {
	payload := userPayload(models.CurrentUser(r))
	if unit := tenancy.ActiveUnit(r); unit != nil {
		shared := rbac.SharedProps(r, models.CurrentUser(r), unit)
		payload["abilities"] = shared["abilities"]
		payload["menu"] = shared["menu"]
		payload["roles"] = shared["roles"]
	}
	return web.JSON(payload)
}

func userPayload(user *models.User) map[string]any {
	return map[string]any{
		"id":        user.ID,
		"unit_id":   user.UnitID,
		"name":      user.Name,
		"email":     user.Email,
		"role":      user.Role,
		"roleLabel": models.RoleLabels[user.Role],
	}
}

type OnboardSchoolForm struct {
	Name          string `json:"name"`
	Jenjang       string `json:"jenjang"`
	NPSN          string `json:"npsn"`
	AdminPassword string `json:"admin_password"`
}

func (f *OnboardSchoolForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(160)),
		rule.Field(&f.Jenjang, rule.Required, rule.In("SD", "SMP", "SMA", "SMK")),
		rule.Field(&f.NPSN, rule.Required, rule.Regex(`^[0-9]{8}$`)),
		rule.Field(&f.AdminPassword, rule.Required, rule.Min(8)),
	)
}

type RegisterSchoolForm struct {
	Name          string `json:"name"`
	Jenjang       string `json:"jenjang"`
	NPSN          string `json:"npsn"`
	OperatorEmail string `json:"operator_email"`
	OperatorName  string `json:"operator_name"`
	AdminPassword string `json:"admin_password"`
}

func (f *RegisterSchoolForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(160)),
		rule.Field(&f.Jenjang, rule.Required, rule.In("SD", "SMP", "SMA", "SMK")),
		rule.Field(&f.NPSN, rule.Required, rule.Regex(`^[0-9]{8}$`)),
		rule.Field(&f.OperatorEmail, rule.Required, rule.Email),
		rule.Field(&f.AdminPassword, rule.Required, rule.Min(8)),
	)
}

// RegisterSchool is the atomic Dapodik-style school registration endpoint.
// It creates the unit, issues the permanent registration code, creates the
// primary operator account, enables per-jenjang module gates and writes the
// audit log in one transaction. Duplicate NPSN → 409 login_or_claim.
func RegisterSchool(r *web.Request) *web.Response {
	form, err := r.Validate[RegisterSchoolForm]()
	if err != nil {
		return web.Fail(err)
	}

	result, err := actions.RegisterSchool(r, actions.RegisterSchoolInput{
		Name:          form.Name,
		Jenjang:       models.Jenjang(form.Jenjang),
		NPSN:          form.NPSN,
		OperatorEmail: form.OperatorEmail,
		OperatorName:  form.OperatorName,
		AdminPassword: form.AdminPassword,
	})
	if err != nil {
		if conflict, ok := err.(*actions.NPSNConflictError); ok {
			return web.JSON(map[string]any{
				"message":     "NPSN sudah terdaftar. Silakan masuk atau klaim unit yang ada.",
				"npsn":        conflict.Existing.NPSN,
				"action":      "login_or_claim",
				"redirect_to": "/login",
			}).WithStatus(409)
		}
		return web.Invalid("npsn", err.Error())
	}

	return web.JSON(map[string]any{
		"unit":              result.Unit,
		"registration_code": result.RegistrationCode,
		"operator": map[string]any{
			"id":    result.Operator.ID,
			"name":  result.Operator.Name,
			"email": result.Operator.Email,
		},
	}).WithStatus(201)
}

// OnboardSchool keeps the legacy authenticated onboarding path working.
func OnboardSchool(r *web.Request) *web.Response {
	form, err := r.Validate[OnboardSchoolForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(401)
	}

	unit, err := actions.OnboardSchool(r, user, form.Name, models.Jenjang(form.Jenjang), form.NPSN, form.AdminPassword)
	if err != nil {
		if conflict, ok := err.(*actions.NPSNConflictError); ok {
			return web.JSON(map[string]any{
				"message":     "NPSN sudah terdaftar. Silakan masuk atau klaim unit yang ada.",
				"npsn":        conflict.Existing.NPSN,
				"action":      "login_or_claim",
				"redirect_to": "/login",
			}).WithStatus(409)
		}
		return web.Invalid("npsn", err.Error())
	}

	tenancy.SetActiveUnit(r, unit)
	return web.JSON(unit).WithStatus(201)
}

type PromoteForm struct {
	ClassroomID int64 `json:"classroom_id"`
}

func (f *PromoteForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.ClassroomID, rule.Required),
	)
}

// PromoteRegistration converts a verified SPMB registration into an active student.
func PromoteRegistration(r *web.Request) *web.Response {
	id, err := r.PathInt("registration")
	if err != nil {
		return web.Fail(err)
	}

	registration, err := model.Find[models.SPMBRegistration](r, id)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[PromoteForm]()
	if err != nil {
		return web.Fail(err)
	}

	student, err := actions.PromoteRegistration(r, &registration, form.ClassroomID)
	if err != nil {
		return web.Invalid("classroom_id", err.Error())
	}

	return web.JSON(student).WithStatus(201)
}

type TransitionForm struct {
	Action string `json:"action"`
}

func (f *TransitionForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Action, rule.Required, rule.In("submit", "verify", "lock", "publish")),
	)
}

// TransitionReportCard moves a report card through the E-Rapor state machine.
func TransitionReportCard(r *web.Request) *web.Response {
	id, err := r.PathInt("report")
	if err != nil {
		return web.Fail(err)
	}

	report, err := model.Find[models.ReportCard](r, id)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[TransitionForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := actions.TransitionReportCard(r, &report, form.Action); err != nil {
		return web.Invalid("action", err.Error())
	}

	return web.JSON(report)
}

// NotifyInvoice queues a WhatsApp reminder for an unpaid invoice.
func NotifyInvoice(r *web.Request) *web.Response {
	id, err := r.PathInt("invoice")
	if err != nil {
		return web.Fail(err)
	}

	invoice, err := model.Find[models.Invoice](r, id)
	if err != nil {
		return web.Fail(err)
	}

	student, err := model.Find[models.Student](r, invoice.StudentID)
	if err != nil {
		return web.Fail(err)
	}
	if student.Phone == nil || *student.Phone == "" {
		return web.Invalid("invoice", "Murid tidak memiliki nomor telepon.")
	}

	job := jobs.SendWhatsAppMessage{
		UnitID:         invoice.UnitID,
		EventType:      models.WAEventInvoiceDueSoon,
		Recipient:      *student.Phone,
		IdempotencyKey: fmt.Sprintf("spp:%d:%d:invoice_due_soon", invoice.UnitID, invoice.ID),
		Message:        fmt.Sprintf("Pengingat: tagihan %s sebesar Rp%s jatuh tempo %s.", invoice.Title, invoice.Amount.String(), invoice.DueDate.Format("02-01-2006")),
	}
	if _, err := queue.Dispatch(r, job); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{"queued": true, "idempotency_key": job.IdempotencyKey})
}

type logFilters struct {
	UnitID int64 `json:"unit_id"`
}

func (f *logFilters) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.UnitID, rule.Required),
	)
}

// WhatsAppWebhook receives delivery callbacks from the WhatsApp provider.
func WhatsAppWebhook(r *web.Request) *web.Response {
	return whatsapp.Webhook(r)
}

// WhatsAppLogs lists masked WhatsApp message logs for a unit.
func WhatsAppLogs(r *web.Request) *web.Response {
	params, err := r.Query[logFilters]()
	if err != nil {
		return web.Fail(err)
	}
	unitID := params.UnitID

	logs, err := model.Query[models.WAMessageLog]().WhereEq("unit_id", unitID).Latest("id").Limit(100).Get(r)
	if err != nil {
		return web.Fail(err)
	}

	type row struct {
		models.WAMessageLog
		MaskedRecipient string `json:"masked_recipient"`
	}
	result := make([]row, 0, len(logs))
	for _, l := range logs {
		result = append(result, row{WAMessageLog: l, MaskedRecipient: support.MaskPhone(l.Recipient)})
	}

	return web.JSON(result)
}
