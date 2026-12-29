package finance

import (
	"fmt"
	"strconv"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/numeric"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/rbac"
	"app/tenancy"
)

func Index(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	if err := rbac.Guard(r, unit, models.ModuleKeuanganWA, rbac.ActionRead, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	invoices, _ := model.Query[models.Invoice]().WhereEq("unit_id", unit.ID).Latest("id").Get(r)
	payments, _ := model.Query[models.Payment]().WhereEq("unit_id", unit.ID).With("invoice").Latest("id").Get(r)
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Get(r)

	return inertia.Render("Finance/Index", inertia.Props{
		"unit":       unit,
		"invoices":   invoices,
		"payments":   payments,
		"classrooms": classrooms,
	})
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

func Generate(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[GenerateForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := rbac.Guard(r, unit, models.ModuleKeuanganWA, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID, RombelID: form.ClassroomID}); err != nil {
		return rbac.Fail(err)
	}

	due, err := time.Parse("2006-01-02", form.DueDate)
	if err != nil {
		return web.Invalid("due_date", "Format tanggal harus YYYY-MM-DD.")
	}

	amount := numeric.MustParse(fmt.Sprintf("%.2f", form.Amount))
	created, err := actions.GenerateMonthlyInvoices(r, unit.ID, form.ClassroomID, form.Title, amount, due)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Tagihan massal dibuat untuk "+strconv.Itoa(len(created))+" murid.")
	return web.Redirect("/finance")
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
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[PaymentForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := rbac.Guard(r, unit, models.ModuleKeuanganWA, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	payment := models.Payment{
		UnitID:    unit.ID,
		InvoiceID: form.InvoiceID,
		Amount:    numeric.MustParse(fmt.Sprintf("%.2f", form.Amount)),
		Method:    form.Method,
		Reference: form.Reference,
		ProofURL:  form.ProofURL,
		Status:    models.PaymentPending,
	}
	if err := model.Create(r, &payment); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Bukti pembayaran masuk antrean verifikasi bendahara.")
	return web.Redirect("/finance")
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

	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	if err := rbac.Guard(r, unit, models.ModuleKeuanganWA, rbac.ActionApprove, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[VerifyPaymentForm]()
	if err != nil {
		return web.Fail(err)
	}

	if form.Action == "reject" {
		if _, err := db.Table("payments").WhereEq("id", payment.ID).Update(r, db.Values{
			"status": models.PaymentRejected,
		}); err != nil {
			return web.Fail(err)
		}
		inertia.Flash(r, "toast", "Pembayaran ditolak.")
		return web.Redirect("/finance")
	}

	if err := actions.VerifyPayment(r, &payment); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Pembayaran terverifikasi dan kwitansi terkirim.")
	return web.Redirect("/finance")
}

var _ = date.Now
