package bootstrap

import (
	"os"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/inertia"
	"go.laravel.com/middleware"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/models"
	"app/rbac"
	"app/resources"
	"app/routes"
	"app/services"
	"app/tenancy"
)

func Options() laravel.Options {
	return laravel.Options{
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Web.Append(auth.Session[models.User]{})

			m.Web.Append(inertia.Middleware{
				Share:     share,
				ErrorPage: "Error",
			})

			// Cross-origin SPA support for the GitHub Pages portal.
			m.Tokens = true
			m.TokenPrefix = "sims-"
			_, _ = os.Stderr.WriteString("MW_CALLED\n")
			m.Replace(middleware.HandleCORS{
				Paths:            []string{"api/*", "csrf-cookie", "login", "logout"},
				AllowedOrigins:   []string{"https://kymoura09.github.io"},
				AllowCredentials: true,
			})
		},
		Views: resources.Views,

		Drivers:    []db.Driver{postgres.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}

func share(r *web.Request) (inertia.Props, error) {
	props := inertia.Props{
		"name":   config.From(r).App.Name,
		"status": r.Session().Get("status"),
	}

	unit := tenancy.ActiveUnit(r)
	if unit != nil {
		props["sharedUnit"] = unit
		props["students"] = studentsForPalette(r, unit.ID)
	}

	if user := models.CurrentUser(r); user != nil {
		roleLabel := models.RoleLabels[user.Role]
		if unit != nil {
			roleLabel = models.RoleLabelsFor(user.Role, unit.Jenjang)
		}
		props["auth"] = map[string]any{
			"id":        user.ID,
			"name":      user.Name,
			"email":     user.Email,
			"role":      user.Role,
			"roleLabel": roleLabel,
		}
		if unit != nil {
			shared := rbac.SharedProps(r, user, unit)
			props["abilities"] = shared["abilities"]
			props["menu"] = shared["menu"]
			props["roles"] = shared["roles"]
			props["roleLabels"] = shared["roleLabels"]
		}
	}

	return props, nil
}

func studentsForPalette(r *web.Request, unitID int64) []models.Student {
	students, err := model.Query[models.Student]().WhereEq("unit_id", unitID).Limit(60).Get(r)
	if err != nil {
		return nil
	}
	return students
}
