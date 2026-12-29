package bootstrap

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/inertia"
	"go.laravel.com/middleware"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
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

			if cfg.App.Env != config.Local && cfg.App.Env != config.Testing {
				m.Replace(middleware.TrustHosts{
					Hosts: []string{"localhost", "127.0.0.1", "*.trycloudflare.com", "*.loca.lt", "*.onrender.com", "*.fly.dev", "*.railway.app"},
				})
			}

			// Cross-origin SPA support for the GitHub Pages portal.
			m.Tokens = true
			m.TokenPrefix = "sims-"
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

	if user := models.CurrentUser(r); user != nil {
		props["auth"] = map[string]any{
			"id":        user.ID,
			"name":      user.Name,
			"email":     user.Email,
			"role":      user.Role,
			"roleLabel": models.RoleLabels[user.Role],
		}
	}

	return props, nil
}
