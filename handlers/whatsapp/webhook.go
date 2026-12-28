package whatsapp

import (
	"io"
	"net/http"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/support"
)

type webhookPayload struct {
	Statuses []struct {
		ID        string `json:"id"`
		Status    string `json:"status"`
		MessageID string `json:"message_id"`
		Recipient string `json:"recipient"`
	} `json:"statuses"`
	// Unofficial gateways send a single event.
	MessageID string `json:"message_id"`
	Status    string `json:"status"`
}

// Webhook receives delivery callbacks (queued, sent, delivered, read, failed)
// from the WhatsApp provider. Signature verification uses the unit's
// webhook_secret against the raw request body.
func Webhook(r *web.Request) *web.Response {
	body, err := io.ReadAll(r.Body)
	if err != nil {
		return web.Abort(http.StatusBadRequest)
	}

	unitID, err := r.PathInt("unit")
	if err != nil {
		return web.Fail(err)
	}

	cfg, err := model.Query[models.WAGatewayConfig]().WhereEq("unit_id", unitID).First(r)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	secret := ""
	if cfg.WebhookSecret != nil {
		secret = *cfg.WebhookSecret
	}
	if !support.VerifySignature(secret, string(body), r.Header.Get("X-Hub-Signature-256")) &&
		!support.VerifySignature(secret, string(body), r.Header.Get("X-Signature")) {
		return web.Abort(http.StatusUnauthorized)
	}

	payload := webhookPayload{}
	if err := decodeJSON(body, &payload); err != nil {
		return web.Abort(http.StatusBadRequest)
	}

	if payload.Status != "" && payload.MessageID != "" {
		applyStatus(r, unitID, payload.MessageID, payload.Status)
	}
	for _, s := range payload.Statuses {
		id := s.MessageID
		if id == "" {
			id = s.ID
		}
		applyStatus(r, unitID, id, s.Status)
	}

	return web.JSON(map[string]any{"received": true})
}

func applyStatus(r *web.Request, unitID int64, messageID, status string) {
	if messageID == "" {
		return
	}
	values := db.Values{"status": status}
	now := date.Now(r)
	switch status {
	case models.WAStatusSent:
		values["sent_at"] = now
	case models.WAStatusDelivered:
		values["delivered_at"] = now
	case models.WAStatusRead:
		values["read_at"] = now
	}
	_, _ = db.Table("wa_message_logs").
		WhereEq("unit_id", unitID).
		WhereEq("provider_message_id", messageID).
		Update(r, values)
}
