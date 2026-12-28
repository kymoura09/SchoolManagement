package models

import (
	"time"

	"go.laravel.com/model"
)

const (
	WAStatusQueued    = "queued"
	WAStatusSent      = "sent"
	WAStatusDelivered = "delivered"
	WAStatusRead      = "read"
	WAStatusFailed    = "failed"

	WAEventInvoiceCreated  = "invoice_created"
	WAEventInvoiceDueSoon  = "invoice_due_soon"
	WAEventInvoiceOverdue  = "invoice_overdue"
	WAEventPaymentVerified = "payment_verified"
	WAEventReceipt         = "receipt"
)

type WAGatewayConfig struct {
	model.Model

	ID                 int64     `json:"id"`
	UnitID             int64     `json:"unit_id"`
	Provider           string    `json:"provider" db:",default"`
	PhoneNumberID      *string   `json:"phone_number_id"`
	AccessToken        *string   `json:"-"`
	WebhookVerifyToken *string   `json:"-"`
	WebhookSecret      *string   `json:"-"`
	IsActive           bool      `json:"is_active" db:",default"`
	CreatedAt          time.Time `json:"created_at"`
	UpdatedAt          time.Time `json:"updated_at"`
}

type WAMessageTemplate struct {
	model.Model

	ID        int64     `json:"id"`
	UnitID    int64     `json:"unit_id"`
	EventType string    `json:"event_type"`
	Name      string    `json:"name"`
	Language  string    `json:"language" db:",default"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type WAMessageLog struct {
	model.Model

	ID                int64      `json:"id"`
	UnitID            int64      `json:"unit_id"`
	IdempotencyKey    string     `json:"idempotency_key"`
	EventType         string     `json:"event_type"`
	Recipient         string     `json:"recipient"`
	Message           string     `json:"message"`
	Provider          string     `json:"provider" db:",default"`
	Status            string     `json:"status" db:",default"`
	ProviderMessageID *string    `json:"provider_message_id"`
	Attempts          int64      `json:"attempts" db:",default"`
	LastError         *string    `json:"last_error"`
	SentAt            *time.Time `json:"sent_at"`
	DeliveredAt       *time.Time `json:"delivered_at"`
	ReadAt            *time.Time `json:"read_at"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`
}
