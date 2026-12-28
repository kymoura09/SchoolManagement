package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createEraporTables(ctx context.Context) error {
	if err := schema.Create(ctx, "learning_objectives", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("subject_id").References("subjects").CascadeOnDelete()
		table.String("phase").Default("")
		table.String("code")
		table.Text("description")
		table.Timestamps()

		table.Index("unit_id", "subject_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "assessment_scores", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("student_id").References("students").CascadeOnDelete()
		table.ForeignID("learning_objective_id").References("learning_objectives").CascadeOnDelete()
		table.ForeignID("subject_id").References("subjects").CascadeOnDelete()
		table.Decimal("formative", 5, 2).Default(0)
		table.Decimal("summative", 5, 2).Default(0)
		table.Decimal("final_score", 5, 2).Default(0)
		table.Text("description").Nullable()
		table.Timestamps()

		table.Unique("student_id", "learning_objective_id")
		table.Index("unit_id", "subject_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "cocurricular_records", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("student_id").References("students").CascadeOnDelete()
		table.String("theme")
		table.String("project_name")
		table.String("dimensions").Default("")
		table.Text("strengths").Nullable()
		table.Text("improvement_areas").Nullable()
		table.Text("narrative")
		table.Timestamps()

		table.Index("unit_id", "student_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "extracurricular_records", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("student_id").References("students").CascadeOnDelete()
		table.String("name")
		table.String("predicate").Default("A")
		table.Text("description").Nullable()
		table.Timestamps()

		table.Index("unit_id", "student_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "report_cards", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("student_id").References("students").CascadeOnDelete()
		table.ForeignID("classroom_id").Nullable().References("classrooms").NullOnDelete()
		table.ForeignID("academic_year_id").References("academic_years").CascadeOnDelete()
		table.String("semester").Default("ganjil")
		table.Text("homeroom_note").Nullable()
		table.String("status").Default("draft")
		table.Integer("sick_days").Default(0)
		table.Integer("permission_days").Default(0)
		table.Integer("absent_days").Default(0)
		table.Timestamp("submitted_at").Nullable()
		table.Timestamp("verified_at").Nullable()
		table.Timestamp("locked_at").Nullable()
		table.Timestamps()

		table.Unique("student_id", "academic_year_id", "semester")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "report_card_subjects", func(table *schema.Blueprint) {
		table.ID()
		unitFK(table)
		table.ForeignID("report_card_id").References("report_cards").CascadeOnDelete()
		table.ForeignID("subject_id").References("subjects").CascadeOnDelete()
		table.Decimal("final_score", 5, 2).Default(0)
		table.Text("description").Nullable()
		table.String("status").Default("draft")
		table.Timestamps()

		table.Unique("report_card_id", "subject_id")
	})
}
