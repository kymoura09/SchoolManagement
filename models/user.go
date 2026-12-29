package models

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

// Legacy role values kept for rows created before the 15-role RBAC model.
const (
	RoleSuperAdminLegacy Role = "super_admin"
	RoleAdminUnitLegacy  Role = "admin_unit"
)

type User struct {
	model.Model

	ID                 int64      `json:"id"`
	UnitID             *int64     `json:"unit_id"`
	Name               string     `json:"name"`
	Email              string     `json:"email"`
	Phone              *string    `json:"phone"`
	Role               Role       `json:"role"`
	TokenVersion       int64      `json:"token_version" db:",default"`
	MustChangePassword bool       `json:"must_change_password" db:",default"`
	PasswordChangedAt  *time.Time `json:"password_changed_at"`
	LastLoginAt        *time.Time `json:"last_login_at"`
	IsActive           bool       `json:"is_active" db:",default"`
	AccountScope       string     `json:"account_scope" db:",default"`
	EmailVerifiedAt    *time.Time `json:"email_verified_at"`
	Password           string     `json:"-"`
	RememberToken      *string    `json:"-"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`
}

// IsSuperAdmin treats both the new RBAC code and the legacy seed value as tenant-wide.
func (u User) IsSuperAdmin() bool {
	return u.Role == RoleSuperAdmin || u.Role == RoleSuperAdminLegacy
}

func (u User) HasAnyRole(roles ...Role) bool {
	for _, r := range roles {
		if u.Role == r {
			return true
		}
	}
	return false
}

var _ auth.Authenticatable = User{}

func (u User) AuthIdentifier() string {
	return strconv.FormatInt(u.ID, 10)
}

func (u User) AuthPassword() string {
	return u.Password
}

func (u User) AuthRememberToken() string {
	if u.RememberToken == nil {
		return ""
	}

	return *u.RememberToken
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}
