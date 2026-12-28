package policies

import (
	"context"

	"go.laravel.com/auth"

	"app/models"
)

// ManageSchool lets super admins and unit operators manage unit data.
func ManageSchool(unitID int64) auth.Ability[models.User] {
	return func(_ context.Context, user *models.User) error {
		if user.IsSuperAdmin() {
			return nil
		}
		if user.UnitID != nil && *user.UnitID == unitID && user.HasAnyRole(models.RoleAdminUnit, models.RoleWaliKelas, models.RoleGuruMapel, models.RoleBendahara, models.RoleKoordinator, models.RoleGuruBK) {
			return nil
		}
		return auth.Deny("Anda tidak berwenang mengelola unit ini.")
	}
}

// ManageFinance lets super admins, unit operators, and bendahara manage billing.
func ManageFinance(unitID int64) auth.Ability[models.User] {
	return func(_ context.Context, user *models.User) error {
		if user.IsSuperAdmin() {
			return nil
		}
		if user.UnitID != nil && *user.UnitID == unitID && user.HasAnyRole(models.RoleAdminUnit, models.RoleBendahara) {
			return nil
		}
		return auth.Deny("Hanya bendahara atau operator unit yang dapat mengakses keuangan.")
	}
}

// ManageGateway lets super admins and unit operators configure WhatsApp.
func ManageGateway(unitID int64) auth.Ability[models.User] {
	return func(_ context.Context, user *models.User) error {
		if user.IsSuperAdmin() {
			return nil
		}
		if user.UnitID != nil && *user.UnitID == unitID && user.HasAnyRole(models.RoleAdminUnit) {
			return nil
		}
		return auth.Deny("Hanya operator unit yang dapat mengatur gateway WhatsApp.")
	}
}

// ManageErapor lets super admins, guru mapel, wali kelas, and coordinators work
// on report cards.
func ManageErapor(unitID int64) auth.Ability[models.User] {
	return func(_ context.Context, user *models.User) error {
		if user.IsSuperAdmin() {
			return nil
		}
		if user.UnitID != nil && *user.UnitID == unitID && user.HasAnyRole(
			models.RoleAdminUnit, models.RoleGuruMapel, models.RoleWaliKelas, models.RoleKoordinator,
		) {
			return nil
		}
		return auth.Deny("Anda tidak berwenang mengelola E-Rapor.")
	}
}

// ManageSPMB lets super admins and unit operators process registrations.
func ManageSPMB(unitID int64) auth.Ability[models.User] {
	return func(_ context.Context, user *models.User) error {
		if user.IsSuperAdmin() {
			return nil
		}
		if user.UnitID != nil && *user.UnitID == unitID && user.HasAnyRole(models.RoleAdminUnit) {
			return nil
		}
		return auth.Deny("Anda tidak berwenang mengelola SPMB.")
	}
}
