package jobs

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/queue"

	"app/models"
	"app/services"
	"app/support"
)

// SendWhatsAppMessage delivers a WhatsApp message asynchronously. The
// idempotency key guards against duplicate logs and provider sends. Retries
// use exponential backoff.
type SendWhatsAppMessage struct {
	UnitID         int64  `json:"unit_id"`
	EventType      string `json:"event_type"`
	Recipient      string `json:"recipient"`
	Message        string `json:"message"`
	IdempotencyKey string `json:"idempotency_key"`
}

func (j SendWhatsAppMessage) JobOptions() queue.Options {
	return queue.Options{
		Tries:   5,
		Backoff: []time.Duration{1 * time.Minute, 5 * time.Minute, 15 * time.Minute, 30 * time.Minute},
		Timeout: 30 * time.Second,
	}
}

func (j SendWhatsAppMessage) Handle(ctx context.Context) error {
	recipient := support.NormalizePhone(j.Recipient)
	if recipient == "" {
		return fmt.Errorf("recipient kosong")
	}

	cfg, err := model.Query[models.WAGatewayConfig]().WhereEq("unit_id", j.UnitID).First(ctx)
	if err != nil || !cfg.IsActive {
		return nil
	}

	logEntry, err := model.Query[models.WAMessageLog]().WhereEq("idempotency_key", j.IdempotencyKey).First(ctx)
	if err != nil {
		logEntry = models.WAMessageLog{
			UnitID:         j.UnitID,
			IdempotencyKey: j.IdempotencyKey,
			EventType:      j.EventType,
			Recipient:      recipient,
			Message:        j.Message,
			Provider:       cfg.Provider,
			Status:         models.WAStatusQueued,
		}
		if err := model.Create(ctx, &logEntry); err != nil {
			return err
		}
	} else if logEntry.Status == models.WAStatusSent || logEntry.Status == models.WAStatusDelivered || logEntry.Status == models.WAStatusRead {
		return nil
	}

	adapter := services.AdapterFor(cfg.Provider)
	gateway := services.GatewayConfig{
		PhoneNumberID: deref(cfg.PhoneNumberID),
		AccessToken:   deref(cfg.AccessToken),
	}
	providerID, sendErr := adapter.Send(ctx, gateway, services.OutboundMessage{
		Recipient:      recipient,
		Body:           j.Message,
		IdempotencyKey: j.IdempotencyKey,
	})

	now := date.Now(ctx)
	values := db.Values{"attempts": logEntry.Attempts + 1}
	if sendErr != nil {
		values["status"] = models.WAStatusFailed
		values["last_error"] = sendErr.Error()
		if _, err := db.Table("wa_message_logs").WhereEq("id", logEntry.ID).Update(ctx, values); err != nil {
			return err
		}
		return sendErr
	}

	values["status"] = models.WAStatusSent
	values["provider_message_id"] = providerID
	values["last_error"] = nil
	values["sent_at"] = now
	_, err = db.Table("wa_message_logs").WhereEq("id", logEntry.ID).Update(ctx, values)
	return err
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}
