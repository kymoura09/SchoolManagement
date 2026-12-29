package api

import (
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/rbac"
	"app/tenancy"
)

// Users lists staff accounts of the active unit (operator/yayasan only).
func Users(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	users, _ := model.Query[models.User]().WhereEq("unit_id", unit.ID).OrderBy("name").Get(r)
	return web.JSON(map[string]any{"unit": unit, "users": users})
}

type CreateStaffForm struct {
	Name      string  `json:"name"`
	Email     string  `json:"email"`
	Phone     *string `json:"phone"`
	Role      string  `json:"role"`
	RombelID  int64   `json:"rombel_id"`
	MapelID   int64   `json:"mapel_id"`
	MajorID   int64   `json:"major_id"`
	StudentID int64   `json:"student_id"`
	SKNumber  string  `json:"sk_number"`
}

func (f *CreateStaffForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(160)),
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Role, rule.Required),
	)
}

// StoreUser provisions a staff account inside the operator's unit. Murid and
// orang_tua are rejected (no self-signup, no student/parent login).
func StoreUser(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	actor := models.CurrentUser(r)
	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[CreateStaffForm]()
	if err != nil {
		return web.Fail(err)
	}

	phone := ""
	if form.Phone != nil {
		phone = *form.Phone
	}
	user, tempPassword, err := actions.CreateStaffAccount(
		r, actor, unit, form.Name, form.Email, phone, models.Role(form.Role),
		models.Scope{RombelID: form.RombelID, MapelID: form.MapelID, MajorID: form.MajorID, StudentID: form.StudentID},
		0,
	)
	if err != nil {
		if err == actions.ErrNotStaffRole || err == actions.ErrCrossUnit || err == rbac.ErrPermissionDenied {
			return web.JSON(map[string]any{"message": err.Error()}).WithStatus(403)
		}
		return web.Invalid("email", err.Error())
	}

	return web.JSON(map[string]any{
		"user":                 user,
		"temporary_password":   tempPassword,
		"must_change_password": true,
	}).WithStatus(201)
}

type AssignForm struct {
	UserID    int64  `json:"user_id"`
	Role      string `json:"role"`
	RombelID  int64  `json:"rombel_id"`
	MapelID   int64  `json:"mapel_id"`
	MajorID   int64  `json:"major_id"`
	StudentID int64  `json:"student_id"`
	SKNumber  string `json:"sk_number"`
}

func (f *AssignForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.UserID, rule.Required),
		rule.Field(&f.Role, rule.Required),
	)
}

// AssignRole attaches (multi-)role with scope to a unit member.
func AssignRole(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionUpdate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}
	form, err := r.Validate[AssignForm]()
	if err != nil {
		return web.Fail(err)
	}
	if err := actions.AssignRole(r, models.CurrentUser(r), unit, form.UserID, models.Role(form.Role),
		models.Scope{RombelID: form.RombelID, MapelID: form.MapelID, MajorID: form.MajorID, StudentID: form.StudentID},
		form.SKNumber, 0, nil); err != nil {
		if err == actions.ErrCrossUnit || err == actions.ErrNotStaffRole {
			return web.JSON(map[string]any{"message": err.Error()}).WithStatus(403)
		}
		return web.Fail(err)
	}
	return web.JSON(map[string]any{"assigned": true})
}

// RevokeRole deactivates a role assignment inside the unit.
func RevokeRole(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	id, err := r.PathInt("assignment")
	if err != nil {
		return web.Fail(err)
	}
	if err := actions.RevokeRole(r, models.CurrentUser(r), unit, id); err != nil {
		if err == actions.ErrCrossUnit {
			return web.JSON(map[string]any{"message": err.Error()}).WithStatus(403)
		}
		return rbac.Fail(err)
	}
	return web.JSON(map[string]any{"revoked": true})
}

// ResetPassword resets a unit user's password with a temporary value, revokes
// old sessions via token_version, and sets must_change_password.
func ResetPassword(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.JSON(map[string]any{"needs_onboarding": true})
	}
	id, err := r.PathInt("user")
	if err != nil {
		return web.Fail(err)
	}
	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionUpdate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	tempPassword, err := actions.ResetPassword(r, models.CurrentUser(r), unit, id, "")
	if err != nil {
		if err == actions.ErrCrossUnit || err == rbac.ErrPermissionDenied {
			return web.JSON(map[string]any{"message": "Reset lintas unit (NPSN) diblokir."}).WithStatus(403)
		}
		return web.Fail(err)
	}
	return web.JSON(map[string]any{
		"temporary_password":   tempPassword,
		"must_change_password": true,
		"session_revoked":      true,
	})
}
