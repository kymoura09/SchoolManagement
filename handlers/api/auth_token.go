package api

import (
	"go.laravel.com/auth"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type LoginTokenForm struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (f *LoginTokenForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required),
	)
}

// LoginToken issues a personal access token from a same-origin email/password
// sign-in. It replaces the old external /connect tunnel handshake: the token is
// minted by the SIMS backend itself and no third-party origin is involved.
func LoginToken(r *web.Request) *web.Response {
	form, err := r.Validate[LoginTokenForm]()
	if err != nil {
		return web.Fail(err)
	}

	user, err := auth.Validate[models.User](r, form.Email, form.Password)
	if err != nil || user == nil {
		return web.JSON(map[string]any{"message": "Email atau kata sandi tidak sesuai."}).WithStatus(401)
	}
	if !user.IsActive {
		return web.JSON(map[string]any{"message": "Akun dinonaktifkan. Hubungi Operator Sekolah."}).WithStatus(403)
	}

	token, err := auth.CreateToken(r, user, "sims-web")
	if err != nil {
		return web.JSON(map[string]any{"message": "Gagal membuat token."}).WithStatus(500)
	}

	return web.JSON(map[string]any{
		"token":                token.PlainText(),
		"must_change_password": user.MustChangePassword,
		"token_version":        user.TokenVersion,
	})
}
