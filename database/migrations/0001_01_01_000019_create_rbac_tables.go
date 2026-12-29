package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createRbacTables(ctx context.Context) error {
	if err := schema.Create(ctx, "roles", func(table *schema.Blueprint) {
		table.ID()
		table.String("code").Unique()
		table.String("name")
		table.Text("description").Nullable()
		table.Boolean("is_system").Default(true)
		table.Timestamps()
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "permissions", func(table *schema.Blueprint) {
		table.ID()
		table.String("code").Unique()
		table.String("module")
		table.String("action")
		table.Text("description").Nullable()
		table.Timestamps()

		table.Index("module", "action")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "role_permissions", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("role_id").References("roles").CascadeOnDelete()
		table.ForeignID("permission_id").References("permissions").CascadeOnDelete()
		table.Timestamps()

		table.Unique("role_id", "permission_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "user_role_assignments", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").References("users").CascadeOnDelete()
		table.ForeignID("role_id").References("roles").CascadeOnDelete()
		table.ForeignID("unit_id").References("school_units").CascadeOnDelete()
		table.JSONB("scope_json").Default("{}")
		table.String("sk_number").Nullable()
		table.String("sk_document_url").Nullable()
		table.ForeignID("academic_year_id").Nullable().References("academic_years").NullOnDelete()
		table.Date("valid_from").Nullable()
		table.Date("valid_until").Nullable()
		table.Boolean("is_active").Default(true)
		table.ForeignID("assigned_by").Nullable().References("users").NullOnDelete()
		table.Timestamps()

		table.Index("user_id", "unit_id", "is_active")
		table.Index("scope_json").Algorithm("gin")
		table.Unique("user_id", "role_id", "unit_id", "academic_year_id")
	}); err != nil {
		return err
	}

	if err := schema.Create(ctx, "audit_logs", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("unit_id").Nullable().References("school_units").NullOnDelete()
		table.ForeignID("user_id").Nullable().References("users").NullOnDelete()
		table.String("role_code").Nullable()
		table.String("action")
		table.String("module")
		table.String("entity_type")
		table.BigInteger("entity_id").Nullable()
		table.Text("summary").Nullable()
		table.JSONB("before_json").Default("{}")
		table.JSONB("after_json").Default("{}")
		table.String("ip_address").Nullable()
		table.String("user_agent").Nullable()
		table.String("request_id").Nullable()
		table.Timestamps()

		table.Index("unit_id", "module", "created_at")
		table.Index("entity_type", "entity_id")
	}); err != nil {
		return err
	}

	return schema.Create(ctx, "otp_verifications", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").References("users").CascadeOnDelete()
		table.ForeignID("unit_id").Nullable().References("school_units").NullOnDelete()
		table.String("purpose")
		table.String("target")
		table.String("code_hash")
		table.Timestamp("expires_at")
		table.Timestamp("verified_at").Nullable()
		table.Timestamps()

		table.Index("user_id", "purpose")
	})
}
