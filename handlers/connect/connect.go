package connect

import (
	"bytes"
	"html/template"
	"net/url"

	"go.laravel.com/auth"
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

type connectQuery struct {
	ReturnTo string `json:"return_to"`
}

var connectTemplate = template.Must(template.New("connect").Parse(`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{{if .Token}}Token API Anda — SIMS{{else}}Hubungkan Portal — SIMS{{end}}</title>
<link rel="icon" type="image/png" href="/logo-sims-64.png">
<style>
body{margin:0;font-family:ui-sans-serif,system-ui,'Segoe UI',Roboto,sans-serif;background:linear-gradient(135deg,#0f2744,#1e293b 45%,#2e7d32);min-height:100vh;display:flex;align-items:center;justify-content:center;padding:16px}
.box{width:100%;max-width:420px;background:#fff;border-radius:24px;padding:32px;box-shadow:0 25px 50px rgba(15,23,42,.25)}
h1{margin:0;font-size:20px;color:#1e293b}
p{color:#64748b;font-size:13px;margin:6px 0 18px}
label{display:block;font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px}
input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:10px;font-size:14px;margin-bottom:14px;outline:none}
input:focus{border-color:#2e7d32;box-shadow:0 0 0 3px rgba(46,125,50,.15)}
button{width:100%;border:0;border-radius:12px;padding:11px;background:#2e7d32;color:#fff;font-weight:700;font-size:14px;cursor:pointer}
button:hover{background:#256628}
.err{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:10px;padding:8px 10px;font-size:13px;margin-bottom:12px}
code{display:block;word-break:break-all;background:#f1f5f9;border-radius:12px;padding:14px;font-size:13px;color:#1e293b;user-select:all}
a{display:block;text-align:center;margin-top:14px;color:#2e7d32;font-weight:700;font-size:13px;text-decoration:none}
.brand{display:flex;align-items:center;gap:10px;margin-bottom:18px}
.brand img{width:46px;height:46px;object-fit:contain;background:#fff;border-radius:12px;box-shadow:0 0 0 1px #e2e8f0;padding:3px}
.brand strong{display:block;font-size:16px;color:#1e293b}
.brand small{font-size:11px;color:#64748b}
</style>
</head>
<body>
<div class="box">
<div class="brand"><img src="/logo-sims-192.png" alt="Logo SIMS" /><div><strong>SIMS</strong><small>Sistem Informasi Manajemen Sekolah</small></div></div>
{{if .Token}}
  <h1>Token API Anda</h1>
  <p>Halo {{.Name}}, salin token ini lalu kembali ke portal SIMS di GitHub Pages.</p>
  <code>{{.Token}}</code>
  <a href="{{.ReturnTo}}">Buka Portal SIMS</a>
{{else}}
  <h1>Hubungkan Portal SIMS</h1>
  <p>Masuk untuk mendapatkan token akses portal GitHub Pages.</p>
  {{if .Error}}<div class="err">{{.Error}}</div>{{end}}
  <form method="post" action="/connect">
    <label>Email</label><input type="email" name="email" value="{{.Email}}" required />
    <label>Kata Sandi</label><input type="password" name="password" required />
    <input type="hidden" name="return_to" value="{{.ReturnTo}}" />
    <button type="submit">Masuk &amp; Dapatkan Token</button>
  </form>
{{end}}
</div>
</body>
</html>`))

type connectData struct {
	Email    string
	ReturnTo string
	Token    string
	Name     string
	Error    string
}

func renderConnect(_ *web.Request, data connectData, status int) *web.Response {
	var buf bytes.Buffer
	_ = connectTemplate.Execute(&buf, data)
	return web.HTML(buf.String()).WithStatus(status)
}

// Show renders the connect page (plain HTML, no Inertia) used by the GitHub
// Pages portal to obtain a personal access token through a normal session.
func Show(r *web.Request) *web.Response {
	params, _ := r.Query[connectQuery]()
	return renderConnect(r, connectData{ReturnTo: params.ReturnTo}, 200)
}

// Store authenticates and redirects back to the portal with the token in the
// URL fragment (never sent to the server).
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[ConnectForm]()
	if err != nil {
		return web.Redirect("/connect?return_to=" + url.QueryEscape(form.ReturnTo))
	}

	if err := auth.Attempt(r, form.Email, form.Password, false); err != nil {
		return renderConnect(r, connectData{Email: form.Email, ReturnTo: form.ReturnTo, Error: "Email atau kata sandi tidak sesuai."}, 200)
	}

	user := models.CurrentUser(r)
	token, err := auth.CreateToken(r, user, "github-pages-spa")
	if err != nil {
		return renderConnect(r, connectData{Email: form.Email, ReturnTo: form.ReturnTo, Error: "Gagal membuat token."}, 500)
	}

	if form.ReturnTo != "" && isAllowedReturn(form.ReturnTo) {
		return web.Redirect(form.ReturnTo + "#token=" + url.QueryEscape(token.PlainText()))
	}

	return renderConnect(r, connectData{ReturnTo: "/", Token: token.PlainText(), Name: user.Name}, 200)
}

func isAllowedReturn(raw string) bool {
	u, err := url.Parse(raw)
	if err != nil {
		return false
	}
	return u.Scheme == "https" && u.Host == "kymoura09.github.io"
}
