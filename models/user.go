package models

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/auth"
)

type Role string

const (
	RoleSuperAdmin  Role = "super_admin"
	RoleAdminUnit   Role = "admin_unit"
	RoleGuruMapel   Role = "guru_mapel"
	RoleWaliKelas   Role = "wali_kelas"
	RoleKoordinator Role = "koordinator_kokurikuler"
	RoleGuruBK      Role = "guru_bk"
	RoleBendahara   Role = "bendahara"
	RoleMurid       Role = "murid"
	RoleOrangTua    Role = "orang_tua"
)

// RoleLabels for display.
var RoleLabels = map[Role]string{
	RoleSuperAdmin:  "Super Admin Yayasan",
	RoleAdminUnit:   "Admin Unit / Operator",
	RoleGuruMapel:   "Guru Mapel",
	RoleWaliKelas:   "Wali Kelas",
	RoleKoordinator: "Koordinator Kokurikuler",
	RoleGuruBK:      "Guru BK",
	RoleBendahara:   "Bendahara / TU",
	RoleMurid:       "Murid",
	RoleOrangTua:    "Orang Tua / Wali",
}

type User struct {
	ID              int64      `json:"id"`
	UnitID          *int64     `json:"unit_id"`
	Name            string     `json:"name"`
	Email           string     `json:"email"`
	Phone           *string    `json:"phone"`
	Role            Role       `json:"role"`
	EmailVerifiedAt *time.Time `json:"email_verified_at"`
	Password        string     `json:"-"`
	RememberToken   *string    `json:"-"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

func (u User) IsSuperAdmin() bool { return u.Role == RoleSuperAdmin }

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
