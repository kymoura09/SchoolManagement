package api

import (
	"fmt"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/numeric"
	"go.laravel.com/queue"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/jobs"
	"app/models"
	"app/support"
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
	)
}

func StoreQuota(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[QuotaForm]()
	if err != nil {
		return web.Fail(err)
	}
	jenjang := form.Jenjang
	if jenjang == "" {
		jenjang = string(unit.Jenjang)
	}
	if existing, err := model.Query[models.SPMBQuota]().WhereEq("unit_id", unit.ID).WhereEq("academic_year_id", form.AcademicYearID).WhereEq("jalur", form.Jalur).First(r); err == nil {
		if _, err := db.Table("spmb_quotas").WhereEq("id", existing.ID).Update(r, db.Values{"jenjang": jenjang, "quota": form.Quota}); err != nil {
			return web.Fail(err)
		}
		return web.JSON(map[string]any{"updated": true})
	}
	quota := models.SPMBQuota{UnitID: unit.ID, AcademicYearID: form.AcademicYearID, Jalur: form.Jalur, Jenjang: jenjang, Quota: form.Quota}
	if err := model.Create(r, &quota); err != nil {
		return web.Fail(err)
	}
	return web.JSON(quota).WithStatus(201)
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
		rule.Field(&f.Jalur, rule.Required, rule.In("domisili", "afirmasi", "prestasi", "mutasi")),
		rule.Field(&f.TargetGrade, rule.Required),
	)
}

func StoreRegistration(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[RegistrationForm]()
	if err != nil {
		return web.Fail(err)
	}
	count, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unit.ID).Count(r)
	registration := models.SPMBRegistration{
		UnitID: unit.ID, AcademicYearID: form.AcademicYearID,
		RegistrationNumber: fmt.Sprintf("SPMB-%d-%04d", unit.ID, count+1),
		FullName:           form.FullName, NISN: form.NISN, Jalur: form.Jalur,
		TargetGrade: form.TargetGrade, Phone: form.Phone, Address: form.Address,
		DocumentStatus: "pending", Status: "submitted",
	}
	if err := model.Create(r, &registration); err != nil {
		return web.Fail(err)
	}
	return web.JSON(registration).WithStatus(201)
}

type VerifyForm struct {
	DocumentStatus string  `json:"document_status"`
	Notes          *string `json:"notes"`
}

func (f *VerifyForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.DocumentStatus, rule.Required, rule.In("verified", "rejected", "pending")),
	)
}

func VerifyRegistration(r *web.Request) *web.Response {
	id, err := r.PathInt("registration")
	if err != nil {
		return web.Fail(err)
	}
	registration, err := model.Find[models.SPMBRegistration](r, id)
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[VerifyForm]()
	if err != nil {
		return web.Fail(err)
	}
	if _, err := db.Table("spmb_registrations").WhereEq("id", registration.ID).Update(r, db.Values{
		"document_status": form.DocumentStatus, "notes": form.Notes,
	}); err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"updated": true, "document_status": form.DocumentStatus})
}

type AttendanceForm struct {
	StudentID   int64  `json:"student_id"`
	ClassroomID *int64 `json:"classroom_id"`
	Date        string `json:"date"`
	Status      string `json:"status"`
	Method      string `json:"method"`
}

func (f *AttendanceForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.StudentID, rule.Required),
		rule.Field(&f.Date, rule.Required),
		rule.Field(&f.Status, rule.Required, rule.In("hadir", "sakit", "izin", "alpha")),
	)
}

func StoreAttendance(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[AttendanceForm]()
	if err != nil {
		return web.Fail(err)
	}
	parsed, err := time.Parse("2006-01-02", form.Date)
	if err != nil {
		return web.Invalid("date", "Tanggal harus YYYY-MM-DD.")
	}
	method := form.Method
	if method == "" {
		method = "manual"
	}
	if existing, err := model.Query[models.Attendance]().WhereEq("student_id", form.StudentID).WhereEq("date", parsed).First(r); err == nil {
		if _, err := db.Table("attendances").WhereEq("id", existing.ID).Update(r, db.Values{"status": form.Status, "method": method}); err != nil {
			return web.Fail(err)
		}
		return web.JSON(map[string]any{"updated": true})
	}
	attendance := models.Attendance{UnitID: unit.ID, StudentID: form.StudentID, ClassroomID: form.ClassroomID, Date: parsed, Status: form.Status, Method: method}
	if err := model.Create(r, &attendance); err != nil {
		return web.Fail(err)
	}
	return web.JSON(attendance).WithStatus(201)
}

type JournalForm struct {
	ClassroomID *int64 `json:"classroom_id"`
	SubjectID   *int64 `json:"subject_id"`
	TeacherID   *int64 `json:"teacher_id"`
	Date        string `json:"date"`
	Topic       string `json:"topic"`
}

func (f *JournalForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Date, rule.Required),
		rule.Field(&f.Topic, rule.Required, rule.Max(500)),
	)
}

func StoreJournal(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[JournalForm]()
	if err != nil {
		return web.Fail(err)
	}
	parsed, err := time.Parse("2006-01-02", form.Date)
	if err != nil {
		return web.Invalid("date", "Tanggal harus YYYY-MM-DD.")
	}
	journal := models.TeachingJournal{UnitID: unit.ID, ClassroomID: form.ClassroomID, SubjectID: form.SubjectID, TeacherID: form.TeacherID, Date: parsed, Topic: form.Topic}
	if err := model.Create(r, &journal); err != nil {
		return web.Fail(err)
	}
	return web.JSON(journal).WithStatus(201)
}

// Erapor returns the report-card workspace data.
func Erapor(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).With("major").Get(r)
	subjects, _ := model.Query[models.Subject]().WhereEq("unit_id", unit.ID).Get(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Get(r)
	objectives, _ := model.Query[models.LearningObjective]().WhereEq("unit_id", unit.ID).Get(r)
	scores, _ := model.Query[models.AssessmentScore]().WhereEq("unit_id", unit.ID).Get(r)
	reports, _ := model.Query[models.ReportCard]().WhereEq("unit_id", unit.ID).Get(r)
	return web.JSON(map[string]any{"unit": unit, "years": years, "classrooms": classrooms, "subjects": subjects, "students": students, "objectives": objectives, "scores": scores, "reports": reports})
}

type ObjectiveForm struct {
	SubjectID   int64  `json:"subject_id"`
	Phase       string `json:"phase"`
	Code        string `json:"code"`
	Description string `json:"description"`
}

func (f *ObjectiveForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.SubjectID, rule.Required),
		rule.Field(&f.Code, rule.Required, rule.Max(40)),
		rule.Field(&f.Description, rule.Required),
	)
}

func StoreObjective(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[ObjectiveForm]()
	if err != nil {
		return web.Fail(err)
	}
	objective := models.LearningObjective{UnitID: unit.ID, SubjectID: form.SubjectID, Phase: form.Phase, Code: form.Code, Description: form.Description}
	if err := model.Create(r, &objective); err != nil {
		return web.Fail(err)
	}
	return web.JSON(objective).WithStatus(201)
}

type ScoreForm struct {
	StudentID           int64   `json:"student_id"`
	SubjectID           int64   `json:"subject_id"`
	LearningObjectiveID int64   `json:"learning_objective_id"`
	Formative           float64 `json:"formative"`
	Summative           float64 `json:"summative"`
}

func (f *ScoreForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.StudentID, rule.Required),
		rule.Field(&f.SubjectID, rule.Required),
		rule.Field(&f.LearningObjectiveID, rule.Required),
		rule.Field(&f.Formative, rule.Between(0, 100)),
		rule.Field(&f.Summative, rule.Between(0, 100)),
	)
}

func StoreScore(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[ScoreForm]()
	if err != nil {
		return web.Fail(err)
	}
	final := (form.Formative + form.Summative) / 2
	score := models.AssessmentScore{
		UnitID: unit.ID, StudentID: form.StudentID, LearningObjectiveID: form.LearningObjectiveID, SubjectID: form.SubjectID,
		Formative:  numeric.MustParse(fmt.Sprintf("%.2f", form.Formative)),
		Summative:  numeric.MustParse(fmt.Sprintf("%.2f", form.Summative)),
		FinalScore: numeric.MustParse(fmt.Sprintf("%.2f", final)),
	}
	if existing, err := model.Query[models.AssessmentScore]().WhereEq("student_id", form.StudentID).WhereEq("learning_objective_id", form.LearningObjectiveID).First(r); err == nil {
		if _, err := db.Table("assessment_scores").WhereEq("id", existing.ID).Update(r, db.Values{"formative": form.Formative, "summative": form.Summative, "final_score": final}); err != nil {
			return web.Fail(err)
		}
		return web.JSON(map[string]any{"updated": true, "final_score": final})
	}
	if err := model.Create(r, &score); err != nil {
		return web.Fail(err)
	}
	return web.JSON(score).WithStatus(201)
}

// Finance returns invoices and payments.
func Finance(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	invoices, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).Latest("id").Get(r)
	payments, _ := model.Query[models.Payment]().WhereEq("unit_id", unit.ID).With("invoice").Latest("id").Get(r)
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Get(r)
	return web.JSON(map[string]any{"unit": unit, "invoices": invoices, "payments": payments, "classrooms": classrooms})
}

type GenerateForm struct {
	ClassroomID int64   `json:"classroom_id"`
	Title       string  `json:"title"`
	Amount      float64 `json:"amount"`
	DueDate     string  `json:"due_date"`
}

func (f *GenerateForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.ClassroomID, rule.Required),
		rule.Field(&f.Title, rule.Required, rule.Max(120)),
		rule.Field(&f.Amount, rule.Required, rule.Min(0)),
		rule.Field(&f.DueDate, rule.Required),
	)
}

func GenerateInvoices(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[GenerateForm]()
	if err != nil {
		return web.Fail(err)
	}
	due, err := time.Parse("2006-01-02", form.DueDate)
	if err != nil {
		return web.Invalid("due_date", "Tanggal harus YYYY-MM-DD.")
	}
	amount := numeric.MustParse(fmt.Sprintf("%.2f", form.Amount))
	created, err := actions.GenerateMonthlyInvoices(r, unit.ID, form.ClassroomID, form.Title, amount, due)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"created": len(created)}).WithStatus(201)
}

type PaymentForm struct {
	InvoiceID int64   `json:"invoice_id"`
	Amount    float64 `json:"amount"`
	Method    string  `json:"method"`
	Reference *string `json:"reference"`
	ProofURL  *string `json:"proof_url"`
}

func (f *PaymentForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.InvoiceID, rule.Required),
		rule.Field(&f.Amount, rule.Required, rule.Min(0)),
		rule.Field(&f.Method, rule.Required, rule.In("transfer", "qris", "va", "cash")),
	)
}

func StorePayment(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[PaymentForm]()
	if err != nil {
		return web.Fail(err)
	}
	payment := models.Payment{
		UnitID: unit.ID, InvoiceID: form.InvoiceID,
		Amount: numeric.MustParse(fmt.Sprintf("%.2f", form.Amount)),
		Method: form.Method, Reference: form.Reference, ProofURL: form.ProofURL, Status: models.PaymentPending,
	}
	if err := model.Create(r, &payment); err != nil {
		return web.Fail(err)
	}
	return web.JSON(payment).WithStatus(201)
}

type VerifyPaymentForm struct {
	Action string `json:"action"`
}

func (f *VerifyPaymentForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Action, rule.Required, rule.In("verify", "reject")),
	)
}

func VerifyPayment(r *web.Request) *web.Response {
	id, err := r.PathInt("payment")
	if err != nil {
		return web.Fail(err)
	}
	payment, err := model.Find[models.Payment](r, id)
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[VerifyPaymentForm]()
	if err != nil {
		return web.Fail(err)
	}
	if form.Action == "reject" {
		if _, err := db.Table("payments").WhereEq("id", payment.ID).Update(r, db.Values{"status": models.PaymentRejected}); err != nil {
			return web.Fail(err)
		}
		return web.JSON(map[string]any{"rejected": true})
	}
	if err := actions.VerifyPayment(r, &payment); err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"verified": true})
}

// WhatsApp returns gateway settings, templates, and masked logs.
func WhatsApp(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	config, _ := model.Query[models.WAGatewayConfig]().WhereEq("unit_id", unit.ID).First(r)
	templates, _ := model.Query[models.WAMessageTemplate]().WhereEq("unit_id", unit.ID).Get(r)
	logs, _ := model.Query[models.WAMessageLog]().WhereEq("unit_id", unit.ID).Latest("id").Get(r)
	type row struct {
		models.WAMessageLog
		MaskedRecipient string `json:"masked_recipient"`
	}
	result := make([]row, 0, len(logs))
	for _, l := range logs {
		result = append(result, row{WAMessageLog: l, MaskedRecipient: support.MaskPhone(l.Recipient)})
	}
	return web.JSON(map[string]any{"unit": unit, "config": config, "templates": templates, "logs": result})
}

type GatewayForm struct {
	Provider           string  `json:"provider"`
	PhoneNumberID      *string `json:"phone_number_id"`
	AccessToken        *string `json:"access_token"`
	WebhookVerifyToken *string `json:"webhook_verify_token"`
	WebhookSecret      *string `json:"webhook_secret"`
	IsActive           bool    `json:"is_active"`
}

func (f *GatewayForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Provider, rule.Required, rule.In("official_cloud_api", "unofficial")),
	)
}

func StoreWhatsAppConfig(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[GatewayForm]()
	if err != nil {
		return web.Fail(err)
	}
	if existing, err := model.Query[models.WAGatewayConfig]().WhereEq("unit_id", unit.ID).First(r); err == nil {
		if _, err := db.Table("wa_gateway_configs").WhereEq("id", existing.ID).Update(r, db.Values{
			"provider": form.Provider, "phone_number_id": form.PhoneNumberID, "access_token": form.AccessToken,
			"webhook_verify_token": form.WebhookVerifyToken, "webhook_secret": form.WebhookSecret, "is_active": form.IsActive,
		}); err != nil {
			return web.Fail(err)
		}
		return web.JSON(map[string]any{"updated": true})
	}
	cfg := models.WAGatewayConfig{UnitID: unit.ID, Provider: form.Provider, PhoneNumberID: form.PhoneNumberID, AccessToken: form.AccessToken, WebhookVerifyToken: form.WebhookVerifyToken, WebhookSecret: form.WebhookSecret, IsActive: form.IsActive}
	if err := model.Create(r, &cfg); err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"created": true}).WithStatus(201)
}

type ResendForm struct {
	LogID int64 `json:"log_id"`
}

func (f *ResendForm) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.LogID, rule.Required))
}

func ResendWhatsAppLog(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Abort(409)
	}
	form, err := r.Validate[ResendForm]()
	if err != nil {
		return web.Fail(err)
	}
	entry, err := model.Find[models.WAMessageLog](r, form.LogID)
	if err != nil {
		return web.Fail(err)
	}
	if entry.UnitID != unit.ID {
		return web.Abort(404)
	}
	if _, err := db.Table("wa_message_logs").WhereEq("id", entry.ID).Update(r, db.Values{"status": models.WAStatusQueued, "last_error": nil}); err != nil {
		return web.Fail(err)
	}
	if _, err := queue.Dispatch(r, jobs.SendWhatsAppMessage{
		UnitID: entry.UnitID, EventType: entry.EventType, Recipient: entry.Recipient, Message: entry.Message, IdempotencyKey: entry.IdempotencyKey,
	}); err != nil {
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"queued": true})
}

// Smk returns PKL placements and reference data.
func Smk(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	placements, _ := model.Query[models.PKLPlacement]().WhereEq("unit_id", unit.ID).Get(r)
	majors, _ := model.Query[models.Major]().WhereEq("unit_id", unit.ID).Get(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Get(r)
	return web.JSON(map[string]any{"unit": unit, "placements": placements, "majors": majors, "students": students})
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
		return web.Abort(409)
	}
	if !unit.ConfigFlags.PKLEnabled {
		return web.Abort(404)
	}
	form, err := r.Validate[PlacementForm]()
	if err != nil {
		return web.Fail(err)
	}
	placement := models.PKLPlacement{UnitID: unit.ID, StudentID: form.StudentID, MajorID: form.MajorID, CompanyName: form.CompanyName, CompanyAddress: form.CompanyAddress, SupervisorName: form.SupervisorName, Status: "planned"}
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
	return web.JSON(placement).WithStatus(201)
}
