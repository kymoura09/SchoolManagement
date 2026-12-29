package actions

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
	"app/rbac"
)

// ErrCrossUnit is returned when an operator tries to touch an account outside
// their own unit (NPSN isolation).
var ErrCrossUnit = fmt.Errorf("akses lintas unit (NPSN) ditolak")

// ErrNotStaffRole is returned when someone tries to create a student/parent
// login. There are no student or guardian accounts in SIMS.
var ErrNotStaffRole = fmt.Errorf("akun murid dan orang tua tidak tersedia; data murid dikelola petugas")

// IsStaffRole reports whether a role is a system/staff account (tiered account
// model: yayasan, operator, guru). Murid and orang tua are data entities only.
func IsStaffRole(role models.Role) bool {
	switch models.ResolveRole(role) {
	case models.RoleMurid, models.RoleOrangTua:
		return false
	default:
		return true
	}
}

// CreateStaffAccount is called by an operator (or yayasan) to provision a teacher
// or staff login inside their own unit. It issues a temporary password and sets
// must_change_password so the user rotates it on first login.
func CreateStaffAccount(ctx context.Context, actor *models.User, actorUnit *models.SchoolUnit, name, email, phone string, role models.Role, scope models.Scope, academicYearID int64) (*models.User, string, error) {
	if actorUnit == nil {
		return nil, "", rbac.ErrNoUnit
	}
	if actor == nil {
		return nil, "", rbac.ErrUnauthenticated
	}
	if !IsStaffRole(role) {
		return nil, "", ErrNotStaffRole
	}
	if !canManageUnitAccounts(actor, actorUnit) {
		return nil, "", rbac.ErrPermissionDenied
	}
	if existing, err := model.Query[models.User]().WhereEq("email", email).First(ctx); err == nil && existing.ID > 0 {
		return nil, "", fmt.Errorf("email %s sudah dipakai", email)
	}

	tempPassword, err := generateTemporaryPassword()
	if err != nil {
		return nil, "", err
	}
	hashed, err := hash.Make(ctx, tempPassword)
	if err != nil {
		return nil, "", err
	}

	now := date.Now(ctx)
	user := models.User{
		Name:               name,
		Email:              email,
		Password:           hashed,
		Phone:              nonEmptyPtr(phone),
		Role:               models.ResolveRole(role),
		UnitID:             &actorUnit.ID,
		MustChangePassword: true,
		TokenVersion:       1,
		IsActive:           true,
		AccountScope:       "unit",
		PasswordChangedAt:  &now,
	}
	if err := model.Create(ctx, &user); err != nil {
		return nil, "", fmt.Errorf("create staff account: %w", err)
	}

	if err := AssignRole(ctx, actor, actorUnit, user.ID, role, scope, "", academicYearID, nil); err != nil {
		return nil, "", err
	}

	_ = rbac.Audit(ctx, &actorUnit.ID, actor, "create", "master_data", "user", &user.ID,
		"Akun staf dibuat: "+name+" ("+string(role)+")", nil, map[string]any{"email": email, "role": string(role)})

	return &user, tempPassword, nil
}

// AssignRole attaches a role with scope and SK validity to a user inside a unit.
func AssignRole(ctx context.Context, actor *models.User, unit *models.SchoolUnit, targetUserID int64, role models.Role, scope models.Scope, skNumber string, academicYearID int64, validUntil *time.Time) error {
	if unit == nil {
		return rbac.ErrNoUnit
	}
	if !canManageUnitAccounts(actor, unit) {
		return rbac.ErrPermissionDenied
	}
	target, err := model.Find[models.User](ctx, targetUserID)
	if err != nil {
		return err
	}
	if !sameUnit(actor, unit, target) {
		return ErrCrossUnit
	}
	if !IsStaffRole(role) {
		return ErrNotStaffRole
	}

	roleRow, err := ensureRoleRecord(ctx, role)
	if err != nil {
		return err
	}

	now := date.Now(ctx)
	validFrom := time.Date(now.Year(), time.July, 1, 0, 0, 0, 0, time.UTC)
	var until *time.Time
	if validUntil != nil {
		until = validUntil
	} else {
		end := time.Date(now.Year()+1, time.June, 30, 0, 0, 0, 0, time.UTC)
		until = &end
	}

	assignment := models.UserRoleAssignment{
		UserID:         targetUserID,
		RoleID:         roleRow.ID,
		UnitID:         unit.ID,
		ScopeJSON:      db.NewJSON(models.Scope{AcademicYearID: scope.AcademicYearID, RombelID: scope.RombelID, MajorID: scope.MajorID, MapelID: scope.MapelID, StudentID: scope.StudentID}),
		SKNumber:       nonEmptyPtr(skNumber),
		AcademicYearID: ptrOrNil(academicYearID),
		ValidFrom:      &validFrom,
		ValidUntil:     until,
		IsActive:       true,
	}
	if actor.ID != 0 {
		assignment.AssignedBy = &actor.ID
	}
	if err := model.Create(ctx, &assignment); err != nil {
		return fmt.Errorf("assign role %s: %w", role, err)
	}

	_ = rbac.Audit(ctx, &unit.ID, actor, "create", "master_data", "user_role_assignment", &assignment.ID,
		"Jabatan "+string(role)+" ditugaskan ke user #"+fmt.Sprint(targetUserID), nil, map[string]any{
			"role": string(role), "scope": scope,
		})
	return nil
}

// RevokeRole deactivates a role assignment (soft revoke, keeps audit history).
func RevokeRole(ctx context.Context, actor *models.User, unit *models.SchoolUnit, assignmentID int64) error {
	if unit == nil {
		return rbac.ErrNoUnit
	}
	if !canManageUnitAccounts(actor, unit) {
		return rbac.ErrPermissionDenied
	}
	assignment, err := model.Find[models.UserRoleAssignment](ctx, assignmentID)
	if err != nil {
		return err
	}
	if assignment.UnitID != unit.ID {
		return ErrCrossUnit
	}
	if _, err := db.Table("user_role_assignments").WhereEq("id", assignmentID).Update(ctx, db.Values{
		"is_active": false,
	}); err != nil {
		return err
	}
	_ = rbac.Audit(ctx, &unit.ID, actor, "delete", "master_data", "user_role_assignment", &assignmentID,
		"Jabatan dicabut (assignment #"+fmt.Sprint(assignmentID)+")", map[string]any{"is_active": true}, map[string]any{"is_active": false})
	return nil
}

// ResetPassword is the operator-only reset (no email/SMS OTP). It enforces unit
// isolation, bumps token_version to revoke old sessions, flags
// must_change_password, and writes password_reset_logs + audit_logs.
func ResetPassword(ctx context.Context, actor *models.User, unit *models.SchoolUnit, targetUserID int64, reason string) (string, error) {
	if unit == nil {
		return "", rbac.ErrNoUnit
	}
	if actor == nil {
		return "", rbac.ErrUnauthenticated
	}
	target, err := model.Find[models.User](ctx, targetUserID)
	if err != nil {
		return "", err
	}
	if !sameUnit(actor, unit, target) {
		return "", ErrCrossUnit
	}
	if !canManageUnitAccounts(actor, unit) {
		return "", rbac.ErrPermissionDenied
	}

	tempPassword, err := generateTemporaryPassword()
	if err != nil {
		return "", err
	}
	hashed, err := hash.Make(ctx, tempPassword)
	if err != nil {
		return "", err
	}

	now := date.Now(ctx)
	newVersion := target.TokenVersion + 1
	if _, err := db.Table("users").WhereEq("id", target.ID).Update(ctx, db.Values{
		"password":             hashed,
		"token_version":        newVersion,
		"must_change_password": true,
		"password_changed_at":  now,
	}); err != nil {
		return "", fmt.Errorf("update password: %w", err)
	}

	log := models.PasswordResetLog{
		UnitID:             &unit.ID,
		TargetUserID:       target.ID,
		ActorUserID:        &actor.ID,
		ActorRole:          ptrString(string(actor.Role)),
		Mode:               "operator_temporary",
		MustChangePassword: true,
		TokenVersion:       newVersion,
		Reason:             nonEmptyPtr(reason),
	}
	if err := model.Create(ctx, &log); err != nil {
		return "", fmt.Errorf("write password_reset_logs: %w", err)
	}
	// Revoke existing API tokens so old sessions cannot continue.
	_, _ = auth.RevokeAllTokens(ctx, &target)

	_ = rbac.Audit(ctx, &unit.ID, actor, "update", "master_data", "user_password_reset", &target.ID,
		"Reset password oleh operator untuk "+target.Email+" (token_version "+fmt.Sprint(newVersion)+")",
		map[string]any{"token_version": target.TokenVersion}, map[string]any{"token_version": newVersion})

	return tempPassword, nil
}

// ChangePassword lets a signed-in user rotate their own password, clearing
// must_change_password.
func ChangePassword(ctx context.Context, user *models.User, oldPassword, newPassword string) error {
	if user == nil {
		return rbac.ErrUnauthenticated
	}
	if !hash.Check(oldPassword, user.Password) {
		return fmt.Errorf("kata sandi lama tidak sesuai")
	}
	if len(newPassword) < 8 {
		return fmt.Errorf("kata sandi baru minimal 8 karakter")
	}
	hashed, err := hash.Make(ctx, newPassword)
	if err != nil {
		return err
	}
	now := date.Now(ctx)
	version := user.TokenVersion + 1
	if _, err := db.Table("users").WhereEq("id", user.ID).Update(ctx, db.Values{
		"password":             hashed,
		"must_change_password": false,
		"password_changed_at":  now,
		"token_version":        version,
	}); err != nil {
		return err
	}
	return nil
}

// canManageUnitAccounts: yayasan (super admin) or the unit operator.
func canManageUnitAccounts(actor *models.User, unit *models.SchoolUnit) bool {
	if actor == nil {
		return false
	}
	if actor.IsSuperAdmin() {
		return true
	}
	if actor.UnitID == nil || *actor.UnitID != unit.ID {
		return false
	}
	return models.ResolveRole(actor.Role) == models.RoleOperatorUnit ||
		models.ResolveRole(actor.Role) == models.RoleKepalaSekolah
}

// sameUnit enforces NPSN isolation; super admin (yayasan) may act across units.
func sameUnit(actor *models.User, unit *models.SchoolUnit, target models.User) bool {
	if actor != nil && actor.IsSuperAdmin() {
		return true
	}
	if target.IsSuperAdmin() {
		return false
	}
	return target.UnitID != nil && *target.UnitID == unit.ID
}

func ensureRoleRecord(ctx context.Context, role models.Role) (models.RoleRecord, error) {
	row, err := model.Query[models.RoleRecord]().WhereEq("code", string(role)).First(ctx)
	if err == nil {
		return row, nil
	}
	row = models.RoleRecord{Code: string(role), Name: models.RoleLabels[models.ResolveRole(role)], IsSystem: true}
	if err := model.Create(ctx, &row); err != nil {
		return row, fmt.Errorf("ensure role %s: %w", role, err)
	}
	return row, nil
}

func generateTemporaryPassword() (string, error) {
	buf := make([]byte, 6)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return "Sims-" + hex.EncodeToString(buf) + "!", nil
}

func ptrString(v string) *string { return &v }

func nonEmptyPtr(v string) *string {
	if v == "" {
		return nil
	}
	return &v
}

func ptrOrNil(v int64) *int64 {
	if v == 0 {
		return nil
	}
	return &v
}
