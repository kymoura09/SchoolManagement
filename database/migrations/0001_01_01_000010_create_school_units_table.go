package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createSchoolUnitsTable(ctx context.Context) error {
	return schema.Create(ctx, "school_units", func(table *schema.Blueprint) {
		table.ID()
		table.String("name")
		table.String("npsn").Unique()
		table.String("jenjang")
		table.JSONB("config_flags").Default("{}")
		table.Timestamp("onboarding_completed_at").Nullable()
		table.Timestamps()

		table.Index("jenjang")
	})
}
