package auth

import (
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/tenancy"
)

type LoginForm struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Remember bool   `json:"remember"`
}

func (f *LoginForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required),
	)
}

func ShowLogin(r *web.Request) *web.Response {
	return inertia.Render("Auth/Login")
}

func Login(r *web.Request) *web.Response {
	form, err := r.Validate[LoginForm]()
	if err != nil {
		return web.Fail(err)
	}

	user, lookupErr := model.Query[models.User]().WhereEq("email", form.Email).First(r)
	if lookupErr == nil && !user.IsActive {
		return web.Invalid("email", "Akun dinonaktifkan. Hubungi Operator Sekolah.")
	}

	if err := auth.Attempt(r, form.Email, form.Password, form.Remember); err != nil {
		return web.Fail(err)
	}

	signedIn := models.CurrentUser(r)
	if signedIn != nil {
		tenancy.StampTokenVersion(r, signedIn)
		if signedIn.MustChangePassword {
			// Send to change-password page first; rotate temporary password.
			return web.Redirect("/change-password")
		}
		_ = updateLastLogin(r, signedIn.ID)
	}

	return web.Redirect("/dashboard")
}

func updateLastLogin(r *web.Request, userID int64) error {
	_, err := db.Table("users").WhereEq("id", userID).Update(r, db.Values{"last_login_at": date.Now(r)})
	return err
}

func Logout(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	return web.Redirect("/login")
}
