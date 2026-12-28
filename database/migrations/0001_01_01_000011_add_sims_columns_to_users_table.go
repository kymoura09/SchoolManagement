package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addSimsColumnsToUsersTable(ctx context.Context) error {
	return schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.ForeignID("unit_id").Nullable().References("school_units").NullOnDelete()
		table.String("phone").Nullable()
		table.String("role").Default("admin_unit")
		table.Index("unit_id", "role")
	})
}
