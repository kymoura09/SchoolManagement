package seeders

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database, WithoutEvents: true},
	{Name: "rbac", Run: seedRBAC, WithoutEvents: true},
}

func database(ctx context.Context) error {
	if _, err := model.Query[models.User]().WhereEq("email", "admin@sims.sch.id").First(ctx); err == nil {
		return nil
	}

	hashed, err := hash.Make(ctx, "password")
	if err != nil {
		return err
	}

	_, err = factories.User.Create(ctx, func(user *models.User) {
		user.Name = "Super Admin Yayasan"
		user.Email = "admin@sims.sch.id"
		user.Password = hashed
		user.Role = models.RoleSuperAdmin
	})

	return err
}
