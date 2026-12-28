package connect

import (
	"net/url"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type ConnectForm struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	ReturnTo string `json:"return_to"`
}

func (f *ConnectForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required),
	)
}

// Show renders the connect page used by the GitHub Pages portal to obtain a
// personal access token through a normal browser session.
func Show(r *web.Request) *web.Response {
	params, _ := r.Query[connectQuery]()
	return inertia.Render("Auth/Connect", inertia.Props{
		"returnTo": params.ReturnTo,
	})
}

type connectQuery struct {
	ReturnTo string `json:"return_to"`
}

// Store authenticates and redirects back to the portal with the token in the
// URL fragment (never sent to the server).
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[ConnectForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Attempt(r, form.Email, form.Password, false); err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	token, err := auth.CreateToken(r, user, "github-pages-spa")
	if err != nil {
		return web.Fail(err)
	}

	if form.ReturnTo != "" && isAllowedReturn(form.ReturnTo) {
		target := form.ReturnTo + "#token=" + url.QueryEscape(token.PlainText())
		return web.Redirect(target)
	}

	return inertia.Render("Auth/Connect", inertia.Props{
		"returnTo": "",
		"token":    token.PlainText(),
		"name":     user.Name,
	})
}

func isAllowedReturn(raw string) bool {
	u, err := url.Parse(raw)
	if err != nil {
		return false
	}
	return u.Scheme == "https" && u.Host == "kymoura09.github.io"
}
