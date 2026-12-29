package tenancy

import (
	"go.laravel.com/web"

	"app/models"
)

// MustChangePasswordRedirect forces signed-in staff who still carry a temporary
// password (must_change_password = true) to rotate it before reaching the app.
type MustChangePasswordRedirect struct{}

func (MustChangePasswordRedirect) Handle(r *web.Request, next web.Next) *web.Response {
	user := models.CurrentUser(r)
	if user != nil && user.MustChangePassword {
		if r.Method == "GET" {
			return web.Redirect("/ganti-password")
		}
		return web.Abort(403)
	}
	return next(r)
}
