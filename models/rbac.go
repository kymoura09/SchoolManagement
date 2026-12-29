package models

import (
	"time"

	"go.laravel.com/db"
	"go.laravel.com/model"
)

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

type ModuleKey string

const (
	ModuleOnboarding  ModuleKey = "onboarding"
	ModuleMasterData  ModuleKey = "master_data"
	ModuleSPMB        ModuleKey = "spmb"
	ModuleKesiswaan   ModuleKey = "kesiswaan"
	ModuleERaporIntra ModuleKey = "e_rapor_intra"
	ModuleERaporKoku  ModuleKey = "e_rapor_koku"
	ModulePKLBKK      ModuleKey = "pkl_bkk"
	ModuleSarpras     ModuleKey = "sarpras"
	ModuleBK          ModuleKey = "bk"
	ModuleKeuanganWA  ModuleKey = "keuangan_wa"
	ModuleAuditLog    ModuleKey = "audit_log"
)

type Role string

const (
	RoleSuperAdmin      Role = "super_admin_yayasan"
	RoleKepalaSekolah   Role = "kepala_sekolah"
	RoleWakaKurikulum   Role = "waka_kurikulum"
	RoleWakaKesiswaan   Role = "waka_kesiswaan"
	RoleWakaSarpras     Role = "waka_sarpras"
	RoleWakaHumas       Role = "waka_humas"
	RoleKTUOperator     Role = "ktu_operator"
	RoleBendahara       Role = "bendahara"
	RoleWaliKelas       Role = "wali_kelas"
	RoleGuruMapel       Role = "guru_mapel"
	RoleKoordinatorKoku Role = "koordinator_kokurikuler"
	RoleGuruBK          Role = "guru_bk"
	RoleKepalaLabPerpus Role = "kepala_lab_perpus"
	RoleMurid           Role = "murid"
	RoleOrangTua        Role = "orang_tua"
)

// Legacy aliases kept so existing handlers and rows keep compiling.
const (
	RoleAdminUnit   = RoleKTUOperator
	RoleKoordinator = RoleKoordinatorKoku
)

var RoleLabels = map[Role]string{
	RoleSuperAdmin:      "Super Admin Yayasan",
	RoleKepalaSekolah:   "Kepala Sekolah",
	RoleWakaKurikulum:   "Waka Kurikulum",
	RoleWakaKesiswaan:   "Waka Kesiswaan",
	RoleWakaSarpras:     "Waka Sarana & Prasarana",
	RoleWakaHumas:       "Waka Humas & HUBIN / PKL / BKK",
	RoleKTUOperator:     "Kepala TU / Operator Unit",
	RoleBendahara:       "Bendahara / Keuangan",
	RoleWaliKelas:       "Wali Kelas",
	RoleGuruMapel:       "Guru Mata Pelajaran",
	RoleKoordinatorKoku: "Koordinator Kokurikuler",
	RoleGuruBK:          "Guru BK",
	RoleKepalaLabPerpus: "Kepala Lab / Bengkel / Perpustakaan",
	RoleMurid:           "Murid",
	RoleOrangTua:        "Orang Tua / Wali Murid",
}

type RoleRecord struct {
	model.Model

	ID          int64     `json:"id"`
	Code        string    `json:"code"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	IsSystem    bool      `json:"is_system" db:",default"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

func (r RoleRecord) TableName() string { return "roles" }

func (p Permission) TableName() string { return "permissions" }

func (rp RolePermission) TableName() string { return "role_permissions" }

func (a UserRoleAssignment) TableName() string { return "user_role_assignments" }

func (a AuditLog) TableName() string { return "audit_logs" }

func (v OTPVerification) TableName() string { return "otp_verifications" }

func (r RoleRecord) Label() string {
	if label, ok := RoleLabels[Role(r.Code)]; ok {
		return label
	}
	return r.Name
}

type Permission struct {
	model.Model

	ID          int64     `json:"id"`
	Code        string    `json:"code"`
	Module      string    `json:"module"`
	Action      string    `json:"action"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type RolePermission struct {
	model.Model

	ID           int64 `json:"id"`
	RoleID       int64 `json:"role_id"`
	PermissionID int64 `json:"permission_id"`
}

type UserRoleAssignment struct {
	model.Model

	ID             int64          `json:"id"`
	UserID         int64          `json:"user_id"`
	RoleID         int64          `json:"role_id"`
	UnitID         int64          `json:"unit_id"`
	ScopeJSON      db.JSON[Scope] `json:"scope_json"`
	SKNumber       *string        `json:"sk_number"`
	SKDocumentURL  *string        `json:"sk_document_url"`
	AcademicYearID *int64         `json:"academic_year_id"`
	ValidFrom      *time.Time     `json:"valid_from"`
	ValidUntil     *time.Time     `json:"valid_until"`
	IsActive       bool           `json:"is_active" db:",default"`
	AssignedBy     *int64         `json:"assigned_by"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`

	Role *RoleRecord `json:"role,omitzero" model:"belongs_to"`
	User *User       `json:"user,omitzero" model:"belongs_to"`
}

// AssignableRoleID is the preloaded role code when loaded through Role.
func (a UserRoleAssignment) RoleCode() string {
	if a.Role != nil {
		return a.Role.Code
	}
	return ""
}

// Scope is the JSONB payload of an assignment: the unit plus optional narrowing.
type Scope struct {
	AcademicYearID int64 `json:"academic_year_id,omitempty"`
	RombelID       int64 `json:"rombel_id,omitempty"`
	MajorID        int64 `json:"major_id,omitempty"`
	MapelID        int64 `json:"mapel_id,omitempty"`
	StudentID      int64 `json:"student_id,omitempty"`
}

type AuditLog struct {
	model.Model

	ID         int64                   `json:"id"`
	UnitID     *int64                  `json:"unit_id"`
	UserID     *int64                  `json:"user_id"`
	RoleCode   string                  `json:"role_code"`
	Action     string                  `json:"action"`
	Module     string                  `json:"module"`
	EntityType string                  `json:"entity_type"`
	EntityID   *int64                  `json:"entity_id"`
	Summary    string                  `json:"summary"`
	Before     db.JSON[map[string]any] `json:"before_json"`
	After      db.JSON[map[string]any] `json:"after_json"`
	IPAddress  *string                 `json:"ip_address"`
	UserAgent  *string                 `json:"user_agent"`
	RequestID  *string                 `json:"request_id"`
	CreatedAt  time.Time               `json:"created_at"`
	UpdatedAt  time.Time               `json:"updated_at"`
}

type OTPVerification struct {
	model.Model

	ID         int64      `json:"id"`
	UserID     int64      `json:"user_id"`
	UnitID     *int64     `json:"unit_id"`
	Purpose    string     `json:"purpose"`
	Target     string     `json:"target"`
	CodeHash   string     `json:"-"`
	ExpiresAt  time.Time  `json:"expires_at"`
	VerifiedAt *time.Time `json:"verified_at"`
	CreatedAt  time.Time  `json:"created_at"`
}
