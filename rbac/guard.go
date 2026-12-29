package rbac

import (
	"context"
	"time"

	"app/models"
)

// Assignment is a loaded user_role_assignments row (joined with its role).
type Assignment struct {
	ID             int64
	RoleCode       string
	UnitID         int64
	Scope          Scope
	AcademicYearID int64
	ValidFrom      *time.Time
	ValidUntil     *time.Time
}

// Request is the ABAC context for one authorization check.
// Every field on Scope is optional: a zero value means "not narrowed".
type Request struct {
	Module models.ModuleKey
	Action Action
	Scope  Scope
}

// Resource is the metadata of a specific record being acted on.
type Resource struct {
	UnitID         int64
	AcademicYearID int64
	RombelID       int64
	ClassroomID    int64
	MajorID        int64
	MapelID        int64
	SubjectID      int64
	StudentID      int64
	OwnerUserID    int64
}

// Authorizer evaluates permissions (RBAC), scope/ownership (ABAC), and the
// jenjang/state gates for one user in one unit.
type Authorizer struct {
	user    *models.User
	unit    *models.SchoolUnit
	assigns []Assignment
	now     func() time.Time
}

// New builds an authorizer for a user in a unit context. loadAssignments is
// injected by the caller so the core logic stays testable without a DB.
func New(ctx context.Context, user *models.User, unit *models.SchoolUnit, load func(context.Context, *models.User, int64) ([]Assignment, error)) (*Authorizer, error) {
	a := &Authorizer{user: user, unit: unit, now: time.Now}
	if user == nil {
		return a, nil
	}
	if unit != nil {
		if load != nil {
			assigns, err := load(ctx, user, unit.ID)
			if err != nil {
				return nil, err
			}
			a.assigns = assigns
		}
		if len(a.assigns) == 0 {
			a.assigns = append(a.assigns, legacyAssignment(user, unit))
		}
	}
	return a, nil
}

// legacyAssignment keeps pre-RBAC rows (users.role) working without a backfill.
func legacyAssignment(user *models.User, unit *models.SchoolUnit) Assignment {
	return Assignment{RoleCode: string(models.ResolveRole(user.Role)), UnitID: unit.ID}
}

// EffectiveRoles returns the active, distinct role codes for this unit, with
// per-jenjang expansions applied (SD: guru_kelas -> guru_mapel + wali_kelas +
// koordinator_kokurikuler; kepala_sekolah covers the optional waka roles).
func (a *Authorizer) EffectiveRoles() []string {
	seen := make(map[string]bool, len(a.assigns))
	raw := make([]string, 0, len(a.assigns))
	for _, as := range a.assigns {
		if as.RoleCode == "" {
			continue
		}
		if a.unit != nil && as.UnitID != 0 && as.UnitID != a.unit.ID && !a.user.IsSuperAdmin() {
			continue
		}
		code := string(models.ResolveRole(models.Role(as.RoleCode)))
		if seen[code] {
			continue
		}
		seen[code] = true
		raw = append(raw, code)
	}
	return EffectiveRoleCodes(a.unit, raw)
}

// HasRole reports whether the user holds any of the given role codes.
func (a *Authorizer) HasRole(roles ...models.Role) bool {
	for _, code := range a.EffectiveRoles() {
		for _, want := range roles {
			if code == string(models.ResolveRole(want)) {
				return true
			}
		}
	}
	return false
}

// IsSuperAdmin reports whether the user holds the tenant-wide super admin role.
func (a *Authorizer) IsSuperAdmin() bool {
	return a.HasRole(models.RoleSuperAdmin, models.RoleSuperAdminLegacy)
}

// ModuleEnabled applies the jenjang/class gates to a module.
func (a *Authorizer) ModuleEnabled(module models.ModuleKey, req Scope) error {
	switch module {
	case models.ModulePKLBKK:
		if a.unit == nil || a.unit.Jenjang != models.JenjangSMK {
			return ErrModuleBlocked
		}
	case models.ModuleMasterData:
		// majors (Konsentrasi Keahlian) are hidden on SD/SMP unless a local
		// curriculum flag is explicitly enabled.
		if req.MajorID != 0 && !MajorsEnabled(a.unit) {
			return ErrModuleBlocked
		}
	case models.ModuleSPMB:
		// SPMB calistung test is blocked for grade 1 of SD.
		if a.unit != nil && a.unit.Jenjang == models.JenjangSD && req.Grade == 1 {
			return ErrModuleBlocked
		}
	}
	return nil
}

// Can checks RBAC permission + ABAC scope + jenjang gates for one request.
func (a *Authorizer) Can(_ context.Context, req Request) error {
	if a.user == nil {
		return ErrUnauthenticated
	}
	if a.unit == nil {
		return ErrNoUnit
	}
	if req.Scope.UnitID != 0 && req.Scope.UnitID != a.unit.ID && !a.IsSuperAdmin() {
		return ErrScopeDenied
	}
	if err := a.ModuleEnabled(req.Module, req.Scope); err != nil {
		return err
	}
	if !a.permissionGrants(req.Module, req.Action) {
		return ErrPermissionDenied
	}
	if !a.scopeAllows(req.Scope, req.Module, req.Action) {
		return ErrScopeDenied
	}
	return nil
}

// CanResource checks a permission against a concrete record's attributes.
func (a *Authorizer) CanResource(ctx context.Context, req Request, res Resource) error {
	if a.user == nil {
		return ErrUnauthenticated
	}
	if a.unit == nil {
		return ErrNoUnit
	}
	if res.UnitID != 0 && res.UnitID != a.unit.ID && !a.IsSuperAdmin() {
		return ErrScopeDenied
	}
	scope := req.Scope
	if scope.AcademicYearID == 0 {
		scope.AcademicYearID = res.AcademicYearID
	}
	if scope.RombelID == 0 {
		if res.RombelID != 0 {
			scope.RombelID = res.RombelID
		} else {
			scope.RombelID = res.ClassroomID
		}
	}
	if scope.MajorID == 0 {
		scope.MajorID = res.MajorID
	}
	if scope.MapelID == 0 {
		if res.MapelID != 0 {
			scope.MapelID = res.MapelID
		} else {
			scope.MapelID = res.SubjectID
		}
	}
	if scope.StudentID == 0 {
		scope.StudentID = res.StudentID
	}
	return a.Can(ctx, Request{Module: req.Module, Action: req.Action, Scope: scope})
}

// permissionGrants consults the role->module->action catalog.
func (a *Authorizer) permissionGrants(module models.ModuleKey, action Action) bool {
	byAction, ok := Catalog[module]
	if !ok {
		return false
	}
	roles := byAction[action]
	if len(roles) == 0 {
		return false
	}
	for _, granted := range roles {
		if a.HasRole(granted) {
			return true
		}
	}
	return false
}

// scopeAllows matches the request scope against active assignments that grant
// the requested module+action. A narrow assignment (non-empty narrowing) only
// matches a request that names that attribute; a request that leaves it zero
// is not proven to be inside the assignment, so it is denied there.
func (a *Authorizer) scopeAllows(want Scope, module models.ModuleKey, action Action) bool {
	if a.IsSuperAdmin() {
		return true
	}
	today := a.now()
	for _, as := range a.assigns {
		if !a.assignmentActive(as, today) {
			continue
		}
		expanded := EffectiveRoleCodes(a.unit, []string{string(models.ResolveRole(models.Role(as.RoleCode)))})
		granted := false
		for _, code := range expanded {
			if roleGrants(code, module, action) {
				granted = true
				break
			}
		}
		if !granted {
			continue
		}
		if assignmentMatches(as.Scope, want) {
			return true
		}
	}
	return false
}

func roleGrants(roleCode string, module models.ModuleKey, action Action) bool {
	byAction, ok := Catalog[module]
	if !ok {
		return false
	}
	for _, granted := range byAction[action] {
		if string(granted) == roleCode {
			return true
		}
	}
	return false
}

// assignmentMatches reports whether want falls inside as.Narrowing. A zero
// narrowing on the assignment means the whole unit.
func assignmentMatches(narrow, want Scope) bool {
	if narrow.AcademicYearID == 0 && narrow.RombelID == 0 && narrow.MajorID == 0 && narrow.MapelID == 0 && narrow.StudentID == 0 {
		return true
	}
	if narrow.AcademicYearID != 0 && narrow.AcademicYearID != want.AcademicYearID {
		return false
	}
	if narrow.RombelID != 0 && narrow.RombelID != want.RombelID {
		return false
	}
	if narrow.MajorID != 0 && narrow.MajorID != want.MajorID {
		return false
	}
	if narrow.MapelID != 0 && narrow.MapelID != want.MapelID {
		return false
	}
	if narrow.StudentID != 0 && narrow.StudentID != want.StudentID {
		return false
	}
	return true
}

// assignmentActive enforces the SK validity window and unit ownership.
func (a *Authorizer) assignmentActive(as Assignment, now time.Time) bool {
	if a.unit == nil {
		return false
	}
	if as.UnitID != 0 && as.UnitID != a.unit.ID && !a.IsSuperAdmin() {
		return false
	}
	if as.ValidFrom != nil && now.Before(*as.ValidFrom) {
		return false
	}
	if as.ValidUntil != nil && now.After(*as.ValidUntil) {
		return false
	}
	return true
}

// CanTransitionReportCard enforces the E-Rapor state machine per role, scope,
// and jenjang transition mode:
//   - two_step (default): draft->submitted (guru_mapel) ->verified (wali_kelas) ->locked (kepala_sekolah)
//   - direct_class_teacher (SD): guru_kelas moves draft->verified directly, then kepala_sekolah locks.
func (a *Authorizer) CanTransitionReportCard(next models.ReportStatus, res Resource) error {
	mode := TransitionModeFor(a.unit)
	direct := mode == TransitionDirectClassTeacher

	switch next {
	case models.ReportSubmitted:
		if direct {
			// SD single-teacher flow skips the submission step.
			return ErrPermissionDenied
		}
		if !a.HasRole(models.RoleGuruMapel, models.RoleKoordinatorKoku, models.RoleKTUOperator, models.RoleSuperAdmin) {
			return ErrPermissionDenied
		}
	case models.ReportVerified:
		allowed := []models.Role{models.RoleWaliKelas, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleKTUOperator, models.RoleSuperAdmin}
		if direct {
			allowed = append(allowed, models.RoleGuruKelas, models.RoleGuruMapel)
		}
		if !a.HasRole(allowed...) {
			return ErrPermissionDenied
		}
	case models.ReportLocked:
		if !a.HasRole(models.RoleKepalaSekolah, models.RoleSuperAdmin) {
			return ErrPermissionDenied
		}
	default:
		return ErrUnknownAction
	}
	if _, ok := a.matchScopeFor(next, res); !ok {
		return ErrScopeDenied
	}
	return nil
}

// matchScopeFor checks each role that is allowed to make this transition
// during that role's own assignment scope.
func (a *Authorizer) matchScopeFor(next models.ReportStatus, res Resource) (string, bool) {
	scope := Scope{
		AcademicYearID: res.AcademicYearID,
		RombelID:       res.ClassroomID,
		MajorID:        res.MajorID,
		MapelID:        res.SubjectID,
		StudentID:      res.StudentID,
	}
	if res.RombelID != 0 {
		scope.RombelID = res.RombelID
	}
	if res.MapelID != 0 {
		scope.MapelID = res.MapelID
	}
	if a.IsSuperAdmin() {
		return "super_admin_yayasan", true
	}
	today := a.now()
	direct := TransitionModeFor(a.unit) == TransitionDirectClassTeacher
	for _, as := range a.assigns {
		if !a.assignmentActive(as, today) {
			continue
		}
		if as.RoleCode == string(models.RoleGuruKelas) && direct && next == models.ReportVerified {
			if assignmentMatches(as.Scope, scope) {
				return as.RoleCode, true
			}
		}
		if as.RoleCode == string(models.RoleKepalaSekolah) || as.RoleCode == string(models.RoleWakaKurikulum) || as.RoleCode == string(models.RoleKTUOperator) {
			if next == models.ReportVerified || next == models.ReportLocked {
				if assignmentMatches(as.Scope, scope) {
					return as.RoleCode, true
				}
			}
			continue
		}
		if !transitionRoleGrants(as.RoleCode, next) {
			continue
		}
		if assignmentMatches(as.Scope, scope) {
			return as.RoleCode, true
		}
	}
	return "", false
}

func transitionRoleGrants(roleCode string, next models.ReportStatus) bool {
	switch next {
	case models.ReportSubmitted:
		return roleCode == string(models.RoleGuruMapel) || roleCode == string(models.RoleKoordinatorKoku)
	case models.ReportVerified:
		return roleCode == string(models.RoleWaliKelas)
	case models.ReportLocked:
		return roleCode == string(models.RoleKepalaSekolah)
	default:
		return false
	}
}
