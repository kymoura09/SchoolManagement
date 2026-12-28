package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createFinanceWaTables(ctx context.Context) error {
	if err := schema.Create(ctx, "invoices", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("student_id").References("students").CascadeOnDelete()
		table.String("invoice_number")
		table.String("title")
		table.Decimal("amount", 12, 2).Default(0)
		table.Decimal("paid_amount", 12, 2).Default(0)
		table.Date("due_date")
		table.String("status").Default("unpaid")
		table.Timestamps()

		table.Unique("unit_id", "invoice_number")
		table.Index("unit_id", "status")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "payments", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("invoice_id").References("invoices").CascadeOnDelete()
		table.Decimal("amount", 12, 2).Default(0)
		table.String("method").Default("transfer")
		table.String("reference").Nullable()
		table.String("proof_url").Nullable()
		table.String("status").Default("pending")
		table.Timestamp("verified_at").Nullable()
		table.Timestamps()

		table.Index("unit_id", "status")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "wa_gateway_configs", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.String("provider").Default("official_cloud_api")
		table.String("phone_number_id").Nullable()
		table.String("access_token").Nullable()
		table.String("webhook_verify_token").Nullable()
		table.String("webhook_secret").Nullable()
		table.Boolean("is_active").Default(true)
		table.Timestamps()

		table.Unique("unit_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "wa_message_templates", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.String("event_type")
		table.String("name")
		table.String("language").Default("id")
		table.Text("body")
		table.Timestamps()

		table.Unique("unit_id", "event_type")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "wa_message_logs", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.String("idempotency_key").Unique()
		table.String("event_type")
		table.String("recipient")
		table.Text("message")
		table.String("provider").Default("official_cloud_api")
		table.String("status").Default("queued")
		table.String("provider_message_id").Nullable()
		table.Integer("attempts").Default(0)
		table.Text("last_error").Nullable()
		table.Timestamp("sent_at").Nullable()
		table.Timestamp("delivered_at").Nullable()
		table.Timestamp("read_at").Nullable()
		table.Timestamps()

		table.Index("unit_id", "status")
		table.Index("unit_id", "event_type")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "pkl_placements", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("student_id").References("students").CascadeOnDelete()
		table.ForeignID("major_id").Nullable().References("majors").NullOnDelete()
		table.String("company_name")
		table.String("company_address").Nullable()
		table.String("supervisor_name").Nullable()
		table.Date("starts_on").Nullable()
		table.Date("ends_on").Nullable()
		table.String("status").Default("planned")
		table.Timestamps()

		table.Index("unit_id", "student_id")
	})
}
