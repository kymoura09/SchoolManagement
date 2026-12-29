package rbac

import (
	"fmt"
	"strings"

	"app/models"
)

// Action is the normalized CRUD/approval verb used by the permission matrix.
type Action string

const (
	ActionCreate  Action = "create"
	ActionRead    Action = "read"
	ActionUpdate  Action = "update"
	ActionDelete  Action = "delete"
	ActionApprove Action = "approve"
	ActionLock    Action = "lock"
	ActionExport  Action = "export"
)

// AllActions is the ordered verb set used by the matrix and seeder.
var AllActions = []Action{
	ActionCreate, ActionRead, ActionUpdate, ActionDelete, ActionApprove, ActionLock, ActionExport,
}

// AllModules is the ordered module set from the RBAC/ABAC spec.
var AllModules = []models.ModuleKey{
	models.ModuleOnboarding,
	models.ModuleMasterData,
	models.ModuleSPMB,
	models.ModuleKesiswaan,
	models.ModuleERaporIntra,
	models.ModuleERaporKoku,
	models.ModulePKLBKK,
	models.ModuleSarpras,
	models.ModuleBK,
	models.ModuleKeuanganWA,
	models.ModuleAuditLog,
}

// Scope is the optional narrowing of an assignment/request within one unit.
type Scope struct {
	UnitID         int64 `json:"unit_id"`
	AcademicYearID int64 `json:"academic_year_id,omitempty"`
	RombelID       int64 `json:"rombel_id,omitempty"`
	MajorID        int64 `json:"major_id,omitempty"`
	MapelID        int64 `json:"mapel_id,omitempty"`
	StudentID      int64 `json:"student_id,omitempty"`
	// Grade is only used by the SPMB calistung gate (grade 1 SD is blocked).
	Grade int `json:"grade,omitempty"`
}

// PermissionCode is the stable identifier stored in permissions.code.
func PermissionCode(module models.ModuleKey, action Action) string {
	return fmt.Sprintf("%s.%s", module, action)
}

// Catalog is the canonical role -> module -> action matrix.
// Every entry maps a module and verb to the roles allowed to perform it.
var Catalog = map[models.ModuleKey]map[Action][]models.Role{
	models.ModuleOnboarding: {
		ActionCreate: {models.RoleSuperAdmin},
		ActionRead:   {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKTUOperator},
		ActionUpdate: {models.RoleSuperAdmin, models.RoleKepalaSekolah},
	},
	models.ModuleMasterData: {
		ActionCreate: {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleKepalaSekolah},
		ActionRead:   {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleWakaKesiswaan, models.RoleWakaSarpras, models.RoleWakaHumas, models.RoleKTUOperator, models.RoleBendahara, models.RoleWaliKelas, models.RoleGuruMapel, models.RoleKoordinatorKoku, models.RoleGuruBK, models.RoleKepalaLabPerpus},
		ActionUpdate: {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleWakaKesiswaan, models.RoleWakaSarpras},
		ActionDelete: {models.RoleSuperAdmin, models.RoleKTUOperator},
		ActionExport: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKTUOperator, models.RoleWakaKurikulum},
	},
	models.ModuleSPMB: {
		ActionCreate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaHumas},
		ActionRead:    {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKTUOperator, models.RoleWakaKurikulum, models.RoleWakaHumas, models.RoleMurid, models.RoleOrangTua},
		ActionUpdate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaHumas},
		ActionDelete:  {models.RoleSuperAdmin, models.RoleKTUOperator},
		ActionApprove: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKTUOperator, models.RoleWakaHumas},
		ActionExport:  {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKTUOperator, models.RoleWakaHumas},
	},
	models.ModuleKesiswaan: {
		ActionCreate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaKesiswaan, models.RoleWaliKelas, models.RoleGuruMapel, models.RoleGuruBK},
		ActionRead:    {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleWakaKesiswaan, models.RoleKTUOperator, models.RoleWaliKelas, models.RoleGuruMapel, models.RoleGuruBK, models.RoleMurid, models.RoleOrangTua},
		ActionUpdate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaKesiswaan, models.RoleWaliKelas, models.RoleGuruMapel, models.RoleGuruBK},
		ActionDelete:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaKesiswaan},
		ActionApprove: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKesiswaan},
		ActionExport:  {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKesiswaan, models.RoleWaliKelas},
	},
	models.ModuleERaporIntra: {
		ActionCreate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleGuruMapel, models.RoleKoordinatorKoku},
		ActionRead:    {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleKTUOperator, models.RoleWaliKelas, models.RoleGuruMapel, models.RoleKoordinatorKoku, models.RoleGuruBK, models.RoleMurid, models.RoleOrangTua},
		ActionUpdate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaKurikulum, models.RoleGuruMapel},
		ActionDelete:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaKurikulum},
		ActionApprove: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleWaliKelas},
		ActionLock:    {models.RoleSuperAdmin, models.RoleKepalaSekolah},
		ActionExport:  {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleWaliKelas},
	},
	models.ModuleERaporKoku: {
		ActionCreate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleKoordinatorKoku, models.RoleWaliKelas},
		ActionRead:    {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleWakaKesiswaan, models.RoleKTUOperator, models.RoleWaliKelas, models.RoleKoordinatorKoku, models.RoleGuruBK, models.RoleMurid, models.RoleOrangTua},
		ActionUpdate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaKurikulum, models.RoleKoordinatorKoku, models.RoleWaliKelas},
		ActionDelete:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaKurikulum, models.RoleKoordinatorKoku},
		ActionApprove: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleWaliKelas},
		ActionExport:  {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKurikulum, models.RoleWaliKelas, models.RoleKoordinatorKoku},
	},
	models.ModulePKLBKK: {
		ActionCreate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaHumas},
		ActionRead:    {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaHumas, models.RoleWakaKurikulum, models.RoleKTUOperator, models.RoleWaliKelas, models.RoleGuruMapel, models.RoleMurid, models.RoleOrangTua},
		ActionUpdate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaHumas},
		ActionDelete:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaHumas},
		ActionApprove: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaHumas},
		ActionExport:  {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaHumas, models.RoleKTUOperator},
	},
	models.ModuleSarpras: {
		ActionCreate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaSarpras, models.RoleKepalaLabPerpus},
		ActionRead:    {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaSarpras, models.RoleKTUOperator, models.RoleKepalaLabPerpus, models.RoleWakaKurikulum},
		ActionUpdate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaSarpras, models.RoleKepalaLabPerpus},
		ActionDelete:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleWakaSarpras},
		ActionApprove: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaSarpras},
		ActionExport:  {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaSarpras, models.RoleKTUOperator},
	},
	models.ModuleBK: {
		ActionCreate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleGuruBK},
		ActionRead:    {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKesiswaan, models.RoleKTUOperator, models.RoleGuruBK, models.RoleWaliKelas},
		ActionUpdate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleGuruBK},
		ActionDelete:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleGuruBK},
		ActionApprove: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleWakaKesiswaan},
		ActionExport:  {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleGuruBK, models.RoleWakaKesiswaan},
	},
	models.ModuleKeuanganWA: {
		ActionCreate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleBendahara},
		ActionRead:    {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKTUOperator, models.RoleBendahara, models.RoleMurid, models.RoleOrangTua},
		ActionUpdate:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleBendahara, models.RoleOrangTua},
		ActionDelete:  {models.RoleSuperAdmin, models.RoleKTUOperator, models.RoleBendahara},
		ActionApprove: {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleBendahara},
		ActionExport:  {models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleBendahara, models.RoleKTUOperator},
	},
	models.ModuleAuditLog: {
		ActionRead:   {models.RoleSuperAdmin, models.RoleKepalaSekolah},
		ActionExport: {models.RoleSuperAdmin, models.RoleKepalaSekolah},
	},
}

// PermissionDescription is human-readable text seeded into permissions.description.
func PermissionDescription(module models.ModuleKey, action Action) string {
	return fmt.Sprintf("%s pada modul %s", strings.Title(string(action)), module)
}
