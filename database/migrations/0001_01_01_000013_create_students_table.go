package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createStudentsTable(ctx context.Context) error {
	if err := schema.Create(ctx, "teachers", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("user_id").Nullable().References("users").NullOnDelete()
		table.String("name")
		table.String("nip").Nullable()
		table.String("position").Default("guru")
		table.String("phone").Nullable()
		table.Timestamps()

		table.Index("unit_id", "name")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "students", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("classroom_id").Nullable().References("classrooms").NullOnDelete()
		table.String("name")
		table.String("nisn").Length(10).Nullable()
		table.String("nipd").Nullable()
		table.String("gender").Default("L")
		table.Date("birth_date").Nullable()
		table.String("phone").Nullable()
		table.String("status").Default("active")
		table.Timestamps()

		table.Unique("unit_id", "nisn")
		table.Index("unit_id", "classroom_id")
	})
}
