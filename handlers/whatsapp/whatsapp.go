package whatsapp

import (
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/queue"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/jobs"
	"app/models"
	"app/support"
	"app/tenancy"
)

func Index(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	cfg, _ := model.Query[models.WAGatewayConfig]().WhereEq("unit_id", unit.ID).First(r)
	templates, _ := model.Query[models.WAMessageTemplate]().WhereEq("unit_id", unit.ID).Get(r)
	logs, _ := model.Query[models.WAMessageLog]().WhereEq("unit_id", unit.ID).Latest("id").Get(r)

	type maskedLog struct {
		models.WAMessageLog
		MaskedRecipient string `json:"masked_recipient"`
	}
	masked := make([]maskedLog, 0, len(logs))
	for _, l := range logs {
		masked = append(masked, maskedLog{WAMessageLog: l, MaskedRecipient: support.MaskPhone(l.Recipient)})
	}

	return inertia.Render("WhatsApp/Index", inertia.Props{
		"unit":      unit,
		"config":    cfg,
		"templates": templates,
		"logs":      masked,
	})
}

type ConfigForm struct {
	Provider           string  `json:"provider"`
	PhoneNumberID      *string `json:"phone_number_id"`
	AccessToken        *string `json:"access_token"`
	WebhookVerifyToken *string `json:"webhook_verify_token"`
	WebhookSecret      *string `json:"webhook_secret"`
	IsActive           bool    `json:"is_active"`
}

func (f *ConfigForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Provider, rule.Required, rule.In("official_cloud_api", "unofficial")),
	)
}

func StoreConfig(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[ConfigForm]()
	if err != nil {
		return web.Fail(err)
	}

	existing, err := model.Query[models.WAGatewayConfig]().WhereEq("unit_id", unit.ID).First(r)
	if err == nil {
		if _, err := db.Table("wa_gateway_configs").WhereEq("id", existing.ID).Update(r, db.Values{
			"provider":             form.Provider,
			"phone_number_id":      form.PhoneNumberID,
			"access_token":         form.AccessToken,
			"webhook_verify_token": form.WebhookVerifyToken,
			"webhook_secret":       form.WebhookSecret,
			"is_active":            form.IsActive,
		}); err != nil {
			return web.Fail(err)
		}
	} else {
		cfg := models.WAGatewayConfig{
			UnitID:             unit.ID,
			Provider:           form.Provider,
			PhoneNumberID:      form.PhoneNumberID,
			AccessToken:        form.AccessToken,
			WebhookVerifyToken: form.WebhookVerifyToken,
			WebhookSecret:      form.WebhookSecret,
			IsActive:           form.IsActive,
		}
		if err := model.Create(r, &cfg); err != nil {
			return web.Fail(err)
		}
	}

	inertia.Flash(r, "toast", "Konfigurasi gateway WhatsApp disimpan.")
	return web.Redirect("/whatsapp")
}

type ResendForm struct {
	LogID int64 `json:"log_id"`
}

func (f *ResendForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.LogID, rule.Required),
	)
}

// Resend re-queues a failed or previously sent log entry under a new attempts
// counter while preserving the original idempotency key namespace.
func Resend(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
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

	if _, err := db.Table("wa_message_logs").WhereEq("id", entry.ID).Update(r, db.Values{
		"status":     models.WAStatusQueued,
		"last_error": nil,
	}); err != nil {
		return web.Fail(err)
	}

	_, err = queue.Dispatch(r, jobs.SendWhatsAppMessage{
		UnitID:         entry.UnitID,
		EventType:      entry.EventType,
		Recipient:      entry.Recipient,
		Message:        entry.Message,
		IdempotencyKey: entry.IdempotencyKey,
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Pesan dimasukkan ulang ke antrean.")
	return web.Redirect("/whatsapp")
}
