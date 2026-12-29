package feature_test

import (
	"context"
	"testing"
	"time"

	"app/models"
	"app/rbac"
)

type assignSpec struct {
	role       models.Role
	scope      rbac.Scope
	validUntil *time.Time
}

func testUnit(jenjang models.Jenjang) *models.SchoolUnit {
	return &models.SchoolUnit{ID: 1, Name: "Unit Uji", NPSN: "00000001", Jenjang: jenjang}
}

func testUser(role models.Role) *models.User {
	return &models.User{ID: 7, Name: "Uji", Email: "uji@example.com", Role: role}
}

func authorizer(t *testing.T, user *models.User, unit *models.SchoolUnit, specs ...assignSpec) *rbac.Authorizer {
	t.Helper()
	a, err := rbac.New(context.Background(), user, unit, func(context.Context, *models.User, int64) ([]rbac.Assignment, error) {
		out := make([]rbac.Assignment, 0, len(specs))
		for _, s := range specs {
			out = append(out, rbac.Assignment{
				RoleCode:   string(s.role),
				UnitID:     unit.ID,
				Scope:      s.scope,
				ValidUntil: s.validUntil,
			})
		}
		return out, nil
	})
	if err != nil {
		t.Fatal(err)
	}
	return a
}

func TestSuperAdminHasAllModules(t *testing.T) {
	u := testUnit(models.JenjangSMK)
	a := authorizer(t, testUser(models.RoleSuperAdmin), u)
	for _, module := range rbac.AllModules {
		req := rbac.Request{Module: module, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: u.ID}}
		if err := a.Can(context.Background(), req); err != nil {
			t.Fatalf("super admin should read %s: %v", module, err)
		}
	}
}

func TestGuruMapelCannotLockReportCard(t *testing.T) {
	u := testUnit(models.JenjangSMA)
	a := authorizer(t, testUser(models.RoleGuruMapel), u, assignSpec{role: models.RoleGuruMapel})

	if err := a.CanTransitionReportCard(models.ReportSubmitted, rbac.Resource{UnitID: u.ID}); err != nil {
		t.Fatalf("guru_mapel should submit: %v", err)
	}
	if err := a.CanTransitionReportCard(models.ReportLocked, rbac.Resource{UnitID: u.ID}); err == nil {
		t.Fatal("guru_mapel must not lock report cards")
	}
}

func TestWaliKelasVerifiesOnlyOwnRombel(t *testing.T) {
	u := testUnit(models.JenjangSMP)
	a := authorizer(t, testUser(models.RoleWaliKelas), u, assignSpec{role: models.RoleWaliKelas, scope: rbac.Scope{RombelID: 11}})

	if err := a.CanTransitionReportCard(models.ReportVerified, rbac.Resource{UnitID: u.ID, ClassroomID: 11}); err != nil {
		t.Fatalf("wali kelas should verify own rombel: %v", err)
	}
	if err := a.CanTransitionReportCard(models.ReportVerified, rbac.Resource{UnitID: u.ID, ClassroomID: 99}); err == nil {
		t.Fatal("wali kelas must not verify another rombel")
	}
}

func TestKepalaSekolahLocksVerifiedReportCard(t *testing.T) {
	u := testUnit(models.JenjangSMA)
	a := authorizer(t, testUser(models.RoleKepalaSekolah), u, assignSpec{role: models.RoleKepalaSekolah})

	if err := a.CanTransitionReportCard(models.ReportLocked, rbac.Resource{UnitID: u.ID}); err != nil {
		t.Fatalf("kepala sekolah should lock: %v", err)
	}
	if err := a.CanTransitionReportCard(models.ReportSubmitted, rbac.Resource{UnitID: u.ID}); err == nil {
		t.Fatal("kepala sekolah must not submit as guru mapel")
	}
}

func TestPKLOnlyEnabledForSMK(t *testing.T) {
	user := testUser(models.RoleWakaHumas)

	smk := testUnit(models.JenjangSMK)
	a := authorizer(t, user, smk, assignSpec{role: models.RoleWakaHumas})
	if err := a.Can(context.Background(), rbac.Request{Module: models.ModulePKLBKK, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: smk.ID}}); err != nil {
		t.Fatalf("PKL should be enabled for SMK: %v", err)
	}

	smp := testUnit(models.JenjangSMP)
	b := authorizer(t, user, smp, assignSpec{role: models.RoleWakaHumas})
	if err := b.Can(context.Background(), rbac.Request{Module: models.ModulePKLBKK, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: smp.ID}}); err == nil {
		t.Fatal("PKL must be blocked for non-SMK units")
	}
}

func TestSPMBCalistungBlockedForSDGradeOne(t *testing.T) {
	sd := testUnit(models.JenjangSD)
	a := authorizer(t, testUser(models.RoleKTUOperator), sd, assignSpec{role: models.RoleKTUOperator})

	if err := a.Can(context.Background(), rbac.Request{
		Module: models.ModuleSPMB, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: sd.ID, Grade: 1},
	}); err == nil {
		t.Fatal("SPMB calistung test must be blocked for SD grade 1")
	}
	if err := a.Can(context.Background(), rbac.Request{
		Module: models.ModuleSPMB, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: sd.ID, Grade: 4},
	}); err != nil {
		t.Fatalf("SPMB should be allowed for SD grade 4: %v", err)
	}
}

func TestMultiRoleStackingGrantsUnionOfPermissions(t *testing.T) {
	u := testUnit(models.JenjangSMK)
	a := authorizer(t, testUser(models.RoleGuruMapel), u,
		assignSpec{role: models.RoleGuruMapel, scope: rbac.Scope{MapelID: 5}},
		assignSpec{role: models.RoleWaliKelas, scope: rbac.Scope{RombelID: 11}},
		assignSpec{role: models.RoleKoordinatorKoku, scope: rbac.Scope{RombelID: 11}},
	)

	if !a.HasRole(models.RoleWaliKelas) || !a.HasRole(models.RoleKoordinatorKoku) || !a.HasRole(models.RoleGuruMapel) {
		t.Fatalf("expected three stacked roles, got %v", a.EffectiveRoles())
	}
	if err := a.Can(context.Background(), rbac.Request{
		Module: models.ModuleERaporKoku, Action: rbac.ActionCreate,
		Scope: rbac.Scope{UnitID: u.ID, RombelID: 11},
	}); err != nil {
		t.Fatalf("stacked roles should allow kokurikuler create: %v", err)
	}
	if err := a.Can(context.Background(), rbac.Request{
		Module: models.ModuleERaporIntra, Action: rbac.ActionUpdate,
		Scope: rbac.Scope{UnitID: u.ID, MapelID: 5},
	}); err != nil {
		t.Fatalf("guru mapel scope should allow intra update: %v", err)
	}
}

func TestExpiredAssignmentGrantsNothing(t *testing.T) {
	u := testUnit(models.JenjangSMA)
	expired := time.Now().AddDate(0, 0, -30)
	a := authorizer(t, testUser(models.RoleBendahara), u, assignSpec{role: models.RoleBendahara, validUntil: &expired})

	if err := a.Can(context.Background(), rbac.Request{
		Module: models.ModuleKeuanganWA, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: u.ID},
	}); err == nil {
		t.Fatal("expired assignment must not grant access")
	}
}

func TestOrangTuaSeesOnlyOwnFinancialScope(t *testing.T) {
	u := testUnit(models.JenjangSD)
	a := authorizer(t, testUser(models.RoleOrangTua), u, assignSpec{role: models.RoleOrangTua, scope: rbac.Scope{StudentID: 42}})

	if err := a.Can(context.Background(), rbac.Request{
		Module: models.ModuleKeuanganWA, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: u.ID, StudentID: 42},
	}); err != nil {
		t.Fatalf("orang tua should read own child invoice: %v", err)
	}
	if err := a.Can(context.Background(), rbac.Request{
		Module: models.ModuleKeuanganWA, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: u.ID, StudentID: 99},
	}); err == nil {
		t.Fatal("orang tua must not read another child's invoice")
	}
	if err := a.Can(context.Background(), rbac.Request{
		Module: models.ModuleKeuanganWA, Action: rbac.ActionApprove, Scope: rbac.Scope{UnitID: u.ID, StudentID: 42},
	}); err == nil {
		t.Fatal("orang tua must not verify payments")
	}
}

func TestMenuHidesModulesByRoleAndJenjang(t *testing.T) {
	u := testUnit(models.JenjangSD)
	a := authorizer(t, testUser(models.RoleOrangTua), u, assignSpec{role: models.RoleOrangTua})

	for _, item := range a.MenuFor(context.Background()) {
		if item.Href == "/smk" {
			t.Fatal("SD unit must not expose PKL/BKK menu")
		}
		if item.Href == "/master-data" || item.Href == "/audit-log" || item.Href == "/whatsapp" {
			t.Fatalf("orang_tua must not see %s", item.Href)
		}
	}
}
