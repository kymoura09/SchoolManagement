package onboarding

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/support"
	"app/tenancy"
)

type OnboardSchoolForm struct {
	Name    string `json:"name"`
	Jenjang string `json:"jenjang"`
	NPSN    string `json:"npsn"`
}

func (f *OnboardSchoolForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(160)),
		rule.Field(&f.Jenjang, rule.Required, rule.In("SD", "SMP", "SMA", "SMK")),
		rule.Field(&f.NPSN, rule.Required, rule.Regex(`^[0-9]{8}$`), model.Unique[models.SchoolUnit]()),
	)
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	units, err := model.Query[models.SchoolUnit]().Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Onboarding/Setup", inertia.Props{
		"units":   units,
		"isSuper": user != nil && user.IsSuperAdmin(),
		"jenjang": []string{"SD", "SMP", "SMA", "SMK"},
		"flagsByLevel": map[string]models.ConfigFlags{
			"SD":  support.FlagsFor(models.JenjangSD),
			"SMP": support.FlagsFor(models.JenjangSMP),
			"SMA": support.FlagsFor(models.JenjangSMA),
			"SMK": support.FlagsFor(models.JenjangSMK),
		},
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[OnboardSchoolForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if user == nil {
		return web.Abort(401)
	}

	unit, err := actions.OnboardSchool(r, user, form.Name, models.Jenjang(form.Jenjang), form.NPSN)
	if err != nil {
		return web.Invalid("npsn", err.Error())
	}

	tenancy.SetActiveUnit(r, unit)
	inertia.Flash(r, "toast", "Unit sekolah berhasil dibuat. Lengkapi checklist setup.")

	return web.Redirect("/dashboard")
}

// Switch changes the active unit for super admins.
func Switch(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user == nil || !user.IsSuperAdmin() {
		return web.Abort(403)
	}

	id, err := r.PathInt("unit")
	if err != nil {
		return web.Fail(err)
	}

	unit, err := model.Find[models.SchoolUnit](r, id)
	if err != nil {
		return web.Fail(err)
	}

	tenancy.SetActiveUnit(r, &unit)
	inertia.Flash(r, "toast", "Unit aktif: "+unit.Name)

	return web.Redirect("/dashboard")
}

func Logout(r *web.Request) *web.Response {
	_ = auth.Logout(r)
	return web.Redirect("/login")
}
