package users

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/rbac"
	"app/tenancy"
)

type CreateForm struct {
	Name  string  `json:"name"`
	Email string  `json:"email"`
	Phone *string `json:"phone"`
	Role  string  `json:"role"`
}

func (f *CreateForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(160)),
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Role, rule.Required),
	)
}

// Store creates a staff account in the active unit (Inertia flow).
func Store(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}
	form, err := r.Validate[CreateForm]()
	if err != nil {
		return web.Fail(err)
	}
	phone := ""
	if form.Phone != nil {
		phone = *form.Phone
	}
	_, temp, err := actions.CreateStaffAccount(r, models.CurrentUser(r), unit, form.Name, form.Email, phone, models.Role(form.Role), models.Scope{}, 0)
	if err != nil {
		return web.Invalid("email", err.Error())
	}
	inertia.Flash(r, "toast", "Akun dibuat. Password sementara: "+temp+" (wajib diganti saat login).")
	return web.Redirect("/users")
}

type AssignForm struct {
	UserID   int64  `json:"user_id"`
	Role     string `json:"role"`
	RombelID int64  `json:"rombel_id"`
	MapelID  int64  `json:"mapel_id"`
	MajorID  int64  `json:"major_id"`
	SKNumber string `json:"sk_number"`
}

func (f *AssignForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.UserID, rule.Required),
		rule.Field(&f.Role, rule.Required),
	)
}

// Assign adds a (multi-)role assignment with scope.
func Assign(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionUpdate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}
	form, err := r.Validate[AssignForm]()
	if err != nil {
		return web.Fail(err)
	}
	if err := actions.AssignRole(r, models.CurrentUser(r), unit, form.UserID, models.Role(form.Role),
		models.Scope{RombelID: form.RombelID, MapelID: form.MapelID, MajorID: form.MajorID}, form.SKNumber, 0, nil); err != nil {
		return web.Invalid("role", err.Error())
	}
	inertia.Flash(r, "toast", "Jabatan ditambahkan.")
	return web.Redirect("/users")
}

// Revoke deactivates a role assignment.
func Revoke(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	id, err := r.PathInt("assignment")
	if err != nil {
		return web.Fail(err)
	}
	if err := actions.RevokeRole(r, models.CurrentUser(r), unit, id); err != nil {
		return rbac.Fail(err)
	}
	inertia.Flash(r, "toast", "Jabatan dicabut.")
	return web.Redirect("/users")
}

// ResetPassword resets a unit user's password (operator-only, no OTP) and flashes
// the temporary password back to the page.
func ResetPassword(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	id, err := r.PathInt("user")
	if err != nil {
		return web.Fail(err)
	}
	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionUpdate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}
	temp, err := actions.ResetPassword(r, models.CurrentUser(r), unit, id, "")
	if err != nil {
		return web.Invalid("user", err.Error())
	}
	inertia.Flash(r, "temporary_password", temp)
	inertia.Flash(r, "toast", "Password direset. Password sementara: "+temp+" (wajib diganti).")
	return web.Redirect("/users")
}

var _ = model.Query[models.User]
