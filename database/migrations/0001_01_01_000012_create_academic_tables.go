package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func unitFK(table *schema.Blueprint) {
	table.ForeignID("unit_id").References("school_units").CascadeOnDelete()
}

func createAcademicTables(ctx context.Context) error {
	if err := schema.Create(ctx, "academic_years", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.String("name")
		table.Date("starts_on")
		table.Date("ends_on")
		table.String("semester").Default("ganjil")
		table.Boolean("is_active").Default(false)
		table.Timestamps()

		table.Unique("unit_id", "name")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "majors", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.String("code")
		table.String("name")
		table.String("program_type").Default("umum")
		table.Timestamps()

		table.Unique("unit_id", "code")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "classrooms", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("academic_year_id").References("academic_years").CascadeOnDelete()
		table.ForeignID("major_id").Nullable().References("majors").NullOnDelete()
		table.String("name")
		table.String("phase").Default("")
		table.String("grade").Default("")
		table.Timestamps()

		table.Index("unit_id", "academic_year_id")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "subjects", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.String("code")
		table.String("name")
		table.String("phase").Default("")
		table.Integer("hours_per_week").Default(2)
		table.Timestamps()

		table.Unique("unit_id", "code")
	})
}
