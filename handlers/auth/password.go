package auth

import (
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

// ShowChangePassword renders the forced password rotation page for staff who
// were reset by an operator (must_change_password).
func ShowChangePassword(r *web.Request) *web.Response {
	return inertia.Render("Auth/ChangePassword", inertia.Props{
		"mustChange": models.CurrentUser(r) != nil && models.CurrentUser(r).MustChangePassword,
	})
}

type ChangePasswordForm struct {
	CurrentPassword string `json:"current_password"`
	Password        string `json:"password"`
	Confirm         string `json:"password_confirmation"`
}

func (f *ChangePasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CurrentPassword, rule.Required),
		rule.Field(&f.Password, rule.Required, rule.Min(8)),
	)
}

// ChangePassword rotates the signed-in user's password and clears
// must_change_password.
func ChangePassword(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(401)
	}
	form, err := r.Validate[ChangePasswordForm]()
	if err != nil {
		return web.Fail(err)
	}
	if form.Confirm != "" && form.Confirm != form.Password {
		return web.Invalid("password", "Konfirmasi kata sandi tidak sama.")
	}
	if err := actions.ChangePassword(r, user, form.CurrentPassword, form.Password); err != nil {
		return web.Invalid("current_password", err.Error())
	}
	inertia.Flash(r, "toast", "Kata sandi berhasil diubah.")
	return web.Redirect("/dashboard")
}
