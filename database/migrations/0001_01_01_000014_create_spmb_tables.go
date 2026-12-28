package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createSpmbTables(ctx context.Context) error {
	if err := schema.Create(ctx, "spmb_quotas", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("academic_year_id").References("academic_years").CascadeOnDelete()
		table.String("jalur")
		table.String("jenjang").Default("")
		table.Integer("quota").Default(0)
		table.Timestamps()

		table.Unique("unit_id", "academic_year_id", "jalur")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "spmb_registrations", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("academic_year_id").References("academic_years").CascadeOnDelete()
		table.String("registration_number")
		table.String("full_name")
		table.String("nisn").Nullable()
		table.String("jalur")
		table.String("target_grade").Default("1")
		table.String("phone").Nullable()
		table.String("address").Nullable()
		table.String("document_status").Default("pending")
		table.String("status").Default("submitted")
		table.Text("notes").Nullable()
		table.Timestamp("announced_at").Nullable()
		table.Timestamp("promoted_at").Nullable()
		table.Timestamps()

		table.Unique("unit_id", "registration_number")
		table.Index("unit_id", "status")
		table.Index("unit_id", "jalur")
	})
}
