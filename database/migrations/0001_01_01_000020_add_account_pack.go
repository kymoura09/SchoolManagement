package migrations

import (
	"context"

	"go.laravel.com/schema"
)

// addAccountPack adds the Dapodik-style school registration code, the user
// credential-hygiene columns, and the operator password reset audit table.
// There is deliberately no student/parent login table: students and guardians
// are data entities only.
func addAccountPack(ctx context.Context) error {
	if err := schema.Alter(ctx, "school_units", func(table *schema.Blueprint) {
		table.String("registration_code").Nullable().Unique()
		table.String("transition_mode").Default("two_step")
		table.Index("registration_code")
	}); err != nil {
		return err
	}

	if err := schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.Integer("token_version").Default(1)
		table.Boolean("must_change_password").Default(false)
		table.Timestamp("password_changed_at").Nullable()
		table.Timestamp("last_login_at").Nullable()
		table.Boolean("is_active").Default(true)
		table.String("account_scope").Default("system")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "password_reset_logs", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("unit_id").Nullable().References("school_units").NullOnDelete()
		table.ForeignID("target_user_id").References("users").CascadeOnDelete()
		table.ForeignID("actor_user_id").Nullable().References("users").NullOnDelete()
		table.String("actor_role").Nullable()
		table.String("mode").Default("operator_temporary")
		table.Boolean("must_change_password").Default(true)
		table.Integer("token_version").Default(1)
		table.String("reason").Nullable()
		table.String("ip_address").Nullable()
		table.Timestamps()

		table.Index("unit_id", "target_user_id")
		table.Index("actor_user_id")
	}); err != nil {
		return err
	}

	return schema.Alter(ctx, "audit_logs", func(table *schema.Blueprint) {
		table.String("actor_role_code").Nullable()
	})
}
