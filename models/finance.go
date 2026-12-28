package models

import (
	"time"

	"go.laravel.com/model"
	"go.laravel.com/numeric"
)

const (
	InvoiceUnpaid    = "unpaid"
	InvoicePartial   = "partial"
	InvoicePaid      = "paid"
	InvoiceCancelled = "cancelled"

	PaymentPending  = "pending"
	PaymentVerified = "verified"
	PaymentRejected = "rejected"
)

type Invoice struct {
	model.Model

	ID            int64           `json:"id"`
	UnitID        int64           `json:"unit_id"`
	StudentID     int64           `json:"student_id"`
	InvoiceNumber string          `json:"invoice_number"`
	Title         string          `json:"title"`
	Amount        numeric.Decimal `json:"amount" db:",default"`
	PaidAmount    numeric.Decimal `json:"paid_amount" db:",default"`
	DueDate       time.Time       `json:"due_date"`
	Status        string          `json:"status" db:",default"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
}

type Payment struct {
	model.Model

	ID         int64           `json:"id"`
	UnitID     int64           `json:"unit_id"`
	InvoiceID  int64           `json:"invoice_id"`
	Amount     numeric.Decimal `json:"amount" db:",default"`
	Method     string          `json:"method" db:",default"`
	Reference  *string         `json:"reference"`
	ProofURL   *string         `json:"proof_url"`
	Status     string          `json:"status" db:",default"`
	VerifiedAt *time.Time      `json:"verified_at"`
	CreatedAt  time.Time       `json:"created_at"`
	UpdatedAt  time.Time       `json:"updated_at"`

	Invoice *Invoice `json:"invoice,omitzero" model:"belongs_to"`
}
