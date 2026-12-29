package api

import (
	"go.laravel.com/date"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/rbac"
	"app/tenancy"
)

type ChangePasswordForm struct {
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
	Confirm     string `json:"confirm_password"`
}

func (f *ChangePasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.OldPassword, rule.Required),
		rule.Field(&f.NewPassword, rule.Required, rule.Min(8)),
	)
}

// ChangePassword verifies the old password, stores a new hash, clears
// mustChangePass, bumps token_version, and re-issues the session so the caller
// stays signed in with the new credential.
func ChangePassword(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return web.JSON(map[string]any{"message": "Anda harus masuk terlebih dahulu."}).WithStatus(401)
	}
	form, err := r.Validate[ChangePasswordForm]()
	if err != nil {
		return web.Fail(err)
	}
	if form.Confirm != "" && form.Confirm != form.NewPassword {
		return web.JSON(map[string]any{"message": "Konfirmasi kata sandi baru tidak sama."}).WithStatus(422)
	}
	if !hash.Check(form.OldPassword, user.Password) {
		return web.JSON(map[string]any{"message": "Kata sandi lama tidak sesuai."}).WithStatus(422)
	}
	if err := actions.ChangePassword(r, user, form.OldPassword, form.NewPassword); err != nil {
		return web.JSON(map[string]any{"message": err.Error()}).WithStatus(422)
	}

	// Refresh the session with the new token_version so this device stays valid.
	fresh, err := model.Find[models.User](r, user.ID)
	if err == nil {
		tenancy.StampTokenVersion(r, &fresh)
	}

	_, _ = date.Now, rbac.ErrNoUnit
	return web.JSON(map[string]any{
		"changed":              true,
		"must_change_password": false,
		"token_version":        fresh.TokenVersion,
	})
}
