package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createKesiswaanTables(ctx context.Context) error {
	if err := schema.Create(ctx, "attendances", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("student_id").References("students").CascadeOnDelete()
		table.ForeignID("classroom_id").Nullable().References("classrooms").NullOnDelete()
		table.Date("date")
		table.String("status").Default("hadir")
		table.String("method").Default("manual")
		table.Timestamps()

		table.Unique("student_id", "date")
		table.Index("unit_id", "date")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "teaching_journals", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("classroom_id").Nullable().References("classrooms").NullOnDelete()
		table.ForeignID("subject_id").Nullable().References("subjects").NullOnDelete()
		table.ForeignID("teacher_id").Nullable().References("teachers").NullOnDelete()
		table.Date("date")
		table.Text("topic")
		table.Timestamps()

		table.Index("unit_id", "date")
	})
}
