package actions

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/numeric"
	"go.laravel.com/queue"

	"app/jobs"
	"app/models"
)

// GenerateMonthlyInvoices creates one SPP invoice per active student in a
// classroom for the given month, then queues WhatsApp notifications.
func GenerateMonthlyInvoices(ctx context.Context, unitID, classroomID int64, title string, amount numeric.Decimal, dueDate time.Time) ([]models.Invoice, error) {
	students, err := model.Query[models.Student]().
		WhereEq("unit_id", unitID).
		WhereEq("classroom_id", classroomID).
		WhereEq("status", "active").
		Get(ctx)
	if err != nil {
		return nil, fmt.Errorf("load students: %w", err)
	}

	var created []models.Invoice
	month := dueDate.Format("200601")
	for _, student := range students {
		number := fmt.Sprintf("INV-%s-%d", month, student.ID)
		if _, err := model.Query[models.Invoice]().
			WhereEq("unit_id", unitID).
			WhereEq("invoice_number", number).
			First(ctx); err == nil {
			continue
		}

		invoice := models.Invoice{
			UnitID:        unitID,
			StudentID:     student.ID,
			InvoiceNumber: number,
			Title:         title,
			Amount:        amount,
			DueDate:       dueDate,
			Status:        models.InvoiceUnpaid,
		}
		if err := model.Create(ctx, &invoice); err != nil {
			return nil, fmt.Errorf("create invoice: %w", err)
		}
		created = append(created, invoice)

		if student.Phone != nil && *student.Phone != "" {
			_, _ = queue.Dispatch(ctx, jobs.SendWhatsAppMessage{
				UnitID:         unitID,
				EventType:      models.WAEventInvoiceCreated,
				Recipient:      *student.Phone,
				IdempotencyKey: fmt.Sprintf("spp:%d:%d:invoice_created", unitID, invoice.ID),
				Message:        fmt.Sprintf("Tagihan %s untuk %s sebesar Rp%s jatuh tempo %s.", invoice.Title, student.Name, amount.String(), dueDate.Format("02-01-2006")),
			})
		}
	}

	return created, nil
}

// VerifyPayment approves a pending payment, updates the invoice, and queues the
// digital receipt notification.
func VerifyPayment(ctx context.Context, payment *models.Payment) error {
	if payment.Status == models.PaymentVerified {
		return nil
	}

	now := date.Now(ctx)
	if _, err := db.Table("payments").WhereEq("id", payment.ID).Update(ctx, db.Values{
		"status":      models.PaymentVerified,
		"verified_at": now,
	}); err != nil {
		return fmt.Errorf("verify payment: %w", err)
	}

	invoice, err := model.Find[models.Invoice](ctx, payment.InvoiceID)
	if err != nil {
		return fmt.Errorf("load invoice: %w", err)
	}

	paid := invoice.PaidAmount.Add(payment.Amount)
	status := models.InvoicePartial
	if paid.Cmp(invoice.Amount) >= 0 {
		status = models.InvoicePaid
	}
	if _, err := db.Table("invoices").WhereEq("id", invoice.ID).Update(ctx, db.Values{
		"paid_amount": paid,
		"status":      status,
	}); err != nil {
		return fmt.Errorf("update invoice: %w", err)
	}

	student, err := model.Find[models.Student](ctx, invoice.StudentID)
	if err == nil && student.Phone != nil && *student.Phone != "" {
		_, _ = queue.Dispatch(ctx, jobs.SendWhatsAppMessage{
			UnitID:         payment.UnitID,
			EventType:      models.WAEventPaymentVerified,
			Recipient:      *student.Phone,
			IdempotencyKey: fmt.Sprintf("spp:%d:%d:payment_verified:%d", payment.UnitID, invoice.ID, payment.ID),
			Message:        fmt.Sprintf("Pembayaran %s sebesar Rp%s telah diverifikasi. Kwitansi digital terlampir.", invoice.InvoiceNumber, payment.Amount.String()),
		})
	}

	return nil
}
