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
	Name            string `json:"name"`
	Jenjang         string `json:"jenjang"`
	NPSN            string `json:"npsn"`
	OperatorName    string `json:"operator_name"`
	OperatorEmail   string `json:"operator_email"`
	AdminPassword   string `json:"admin_password"`
	PasswordConfirm string `json:"password_confirmation"`
}

func (f *OnboardSchoolForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(160)),
		rule.Field(&f.Jenjang, rule.Required, rule.In("SD", "SMP", "SMA", "SMK")),
		rule.Field(&f.NPSN, rule.Required, rule.Regex(`^[0-9]{8}$`)),
		rule.Field(&f.AdminPassword, rule.Required, rule.Min(8)),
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

	if form.PasswordConfirm != "" && form.PasswordConfirm != form.AdminPassword {
		return web.Invalid("admin_password", "Konfirmasi kata sandi tidak sama.")
	}

	user := models.CurrentUser(r)
	var unit *models.SchoolUnit

	// Signed-out flow: atomic public registration creates the primary operator.
	if user == nil {
		email := form.OperatorEmail
		if email == "" {
			email = form.NPSN + "@operator.sims.sch.id"
		}
		if exists, err := model.Query[models.User]().WhereEq("email", email).First(r); err == nil && exists.ID > 0 {
			inertia.Flash(r, "toast", "Email operator sudah dipakai. Silakan masuk terlebih dahulu.")
			return web.Redirect("/login")
		}
		result, regErr := actions.RegisterSchool(r, actions.RegisterSchoolInput{
			Name:          form.Name,
			Jenjang:       models.Jenjang(form.Jenjang),
			NPSN:          form.NPSN,
			OperatorEmail: email,
			OperatorName:  form.OperatorName,
			AdminPassword: form.AdminPassword,
		})
		if regErr != nil {
			if conflict, ok := regErr.(*actions.NPSNConflictError); ok {
				inertia.Flash(r, "toast", "NPSN "+conflict.Existing.NPSN+" sudah terdaftar. Silakan masuk atau klaim unit yang ada.")
				return web.Redirect("/login")
			}
			return web.Invalid("npsn", regErr.Error())
		}
		unit = &result.Unit
		operator := result.Operator
		_ = auth.Login[models.User](r, &operator, false)
	} else {
		unit, err = actions.OnboardSchool(r, user, form.Name, models.Jenjang(form.Jenjang), form.NPSN, form.AdminPassword)
		if err != nil {
			if conflict, ok := err.(*actions.NPSNConflictError); ok {
				inertia.Flash(r, "toast", "NPSN "+conflict.Existing.NPSN+" sudah terdaftar. Silakan masuk atau klaim unit yang ada.")
				return web.Redirect("/login")
			}
			return web.Invalid("npsn", err.Error())
		}
	}

	tenancy.SetActiveUnit(r, unit)
	if unit.RegistrationCode != nil {
		inertia.Flash(r, "registration_code", *unit.RegistrationCode)
	}
	inertia.Flash(r, "toast", "Unit sekolah dibuat. Kode Registrasi Permanen: "+*unit.RegistrationCode)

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
