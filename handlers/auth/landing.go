package auth

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// ShowLanding renders the public landing page (Hero + AuthEntryPortal). Signed-in
// users are sent straight to the dashboard.
func ShowLanding(r *web.Request) *web.Response {
	if models.CurrentUser(r) != nil {
		return web.Redirect("/dashboard")
	}
	units, _ := model.Query[models.SchoolUnit]().Get(r)
	return inertia.Render("Landing", inertia.Props{
		"units":   len(units),
		"jenjang": []string{"SD", "SMP", "SMA", "SMK"},
	})
}
