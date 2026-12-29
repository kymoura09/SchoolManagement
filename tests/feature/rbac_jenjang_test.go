package feature_test

import (
	"context"
	"testing"

	"app/models"
	"app/rbac"
)

func authorizerFor(t *testing.T, user *models.User, unit *models.SchoolUnit, roles ...models.Role) *rbac.Authorizer {
	t.Helper()
	assigns := make([]rbac.Assignment, 0, len(roles))
	for _, r := range roles {
		assigns = append(assigns, rbac.Assignment{RoleCode: string(r), UnitID: unit.ID})
	}
	a, err := rbac.New(context.Background(), user, unit, func(context.Context, *models.User, int64) ([]rbac.Assignment, error) {
		return assigns, nil
	})
	if err != nil {
		t.Fatal(err)
	}
	return a
}

func TestAliasResolvesToCanonicalRole(t *testing.T) {
	if got := models.ResolveRole("waka_kurikulum"); got != models.RoleKurikulumLead {
		t.Fatalf("waka_kurikulum should resolve to kurikulum_lead, got %q", got)
	}
	if got := models.ResolveRole("waka_humas"); got != models.RoleHumasPKL {
		t.Fatalf("waka_humas should resolve to humas_pkl_lead, got %q", got)
	}
	if got := models.ResolveRole("ktu_operator"); got != models.RoleOperatorUnit {
		t.Fatalf("ktu_operator should resolve to operator_unit, got %q", got)
	}
}

func TestSDLabelAdaptation(t *testing.T) {
	if got := models.RoleLabelsFor(models.RoleHumasPKL, models.JenjangSMK); got == "" || got == "Koordinator Humas (opsional)" {
		t.Fatalf("SMK humas label should stay Waka Humas/PKL, got %q", got)
	}
	if got := models.RoleLabelsFor(models.RoleHumasPKL, models.JenjangSD); got != "Koordinator Humas (opsional)" {
		t.Fatalf("SD humas label = %q", got)
	}
	if got := models.RoleLabelsFor(models.RoleKepalaSekolah, models.JenjangSD); got != "Kepala Sekolah / Koordinator Fase" {
		t.Fatalf("SD kepsek label = %q", got)
	}
	if got := models.RoleLabelsFor(models.RoleKepalaLabPerpus, models.JenjangSMK); got != "Kepala Bengkel / Lab / TEFA / UKK" {
		t.Fatalf("SMK lab label = %q", got)
	}
	if got := models.RoleLabelsFor(models.RoleHumasPKL, models.JenjangSMA); got != "Koordinator Magang & Riset (opsional)" {
		t.Fatalf("SMA humas label = %q", got)
	}
}

func TestGuruKelasSDGetsThreeRoles(t *testing.T) {
	sd := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSD}
	user := &models.User{ID: 9, Role: models.RoleGuruKelas}
	a := authorizerFor(t, user, sd, models.RoleGuruKelas)

	roles := a.EffectiveRoles()
	want := map[string]bool{
		string(models.RoleGuruKelas):       true,
		string(models.RoleGuruMapel):       true,
		string(models.RoleWaliKelas):       true,
		string(models.RoleKoordinatorKoku): true,
	}
	for code := range want {
		found := false
		for _, r := range roles {
			if r == code {
				found = true
			}
		}
		if !found {
			t.Fatalf("guru_kelas SD should expand to %q, got %v", code, roles)
		}
	}
	if err := a.Can(context.Background(), rbac.Request{Module: models.ModuleERaporKoku, Action: rbac.ActionCreate, Scope: rbac.Scope{UnitID: sd.ID}}); err != nil {
		t.Fatalf("guru_kelas should create kokurikuler: %v", err)
	}
	if err := a.Can(context.Background(), rbac.Request{Module: models.ModuleERaporIntra, Action: rbac.ActionUpdate, Scope: rbac.Scope{UnitID: sd.ID}}); err != nil {
		t.Fatalf("guru_kelas should update intra: %v", err)
	}
}

func TestSDKepalaSekolahCoversOptionalWaka(t *testing.T) {
	sd := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSD}
	user := &models.User{ID: 10, Role: models.RoleKepalaSekolah}
	a := authorizerFor(t, user, sd, models.RoleKepalaSekolah)

	for _, module := range []models.ModuleKey{models.ModuleSarpras, models.ModuleKesiswaan, models.ModuleERaporKoku} {
		if err := a.Can(context.Background(), rbac.Request{Module: module, Action: rbac.ActionRead, Scope: rbac.Scope{UnitID: sd.ID}}); err != nil {
			t.Fatalf("SD kepala sekolah should read %s (waka fallback): %v", module, err)
		}
	}
}

func TestSDDirectClassTeacherTransition(t *testing.T) {
	sd := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSD}
	if rbac.TransitionModeFor(sd) != rbac.TransitionDirectClassTeacher {
		t.Fatalf("SD should use direct_class_teacher")
	}
	sma := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSMA}
	if rbac.TransitionModeFor(sma) != rbac.TransitionTwoStep {
		t.Fatalf("SMA should use two_step")
	}

	guru := &models.User{ID: 11, Role: models.RoleGuruKelas}
	a := authorizerFor(t, guru, sd, models.RoleGuruKelas)
	// Sole teacher on SD verifies directly from draft -> verified.
	if err := a.CanTransitionReportCard(models.ReportVerified, rbac.Resource{UnitID: sd.ID, ClassroomID: 1}); err != nil {
		t.Fatalf("guru_kelas SD should verify directly: %v", err)
	}
	if err := a.CanTransitionReportCard(models.ReportSubmitted, rbac.Resource{UnitID: sd.ID, ClassroomID: 1}); err == nil {
		t.Fatal("direct_class_teacher should skip submitted step")
	}
	if err := a.CanTransitionReportCard(models.ReportLocked, rbac.Resource{UnitID: sd.ID, ClassroomID: 1}); err == nil {
		t.Fatal("guru_kelas must not lock report cards")
	}
}

func TestMajorsHiddenForSD(t *testing.T) {
	sd := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSD}
	if rbac.MajorsEnabled(sd) {
		t.Fatal("majors must be hidden for SD by default")
	}
	smk := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSMK}
	if !rbac.MajorsEnabled(smk) {
		t.Fatal("majors must be enabled for SMK")
	}
	smp := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSMP}
	if rbac.MajorsEnabled(smp) {
		t.Fatal("majors must be hidden for SMP by default")
	}
	smpLocal := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSMP, ConfigFlags: models.ConfigFlags{JurusanEnabled: true}}
	if !rbac.MajorsEnabled(smpLocal) {
		t.Fatal("SMP local curriculum flag should enable majors")
	}
}

func TestMenuVisibilityByJenjang(t *testing.T) {
	sd := &models.SchoolUnit{ID: 1, Jenjang: models.JenjangSD}
	user := &models.User{ID: 12, Role: models.RoleKepalaSekolah}
	a := authorizerFor(t, user, sd, models.RoleKepalaSekolah)
	for _, item := range a.MenuFor(context.Background()) {
		if item.Href == "/smk" {
			t.Fatal("SD menu must not expose /smk")
		}
		if item.Href == "/master-data" && item.Label != "Data Induk & Rombel" {
			t.Fatalf("SD master-data label = %q", item.Label)
		}
	}

	smk := &models.SchoolUnit{ID: 2, Jenjang: models.JenjangSMK}
	user2 := &models.User{ID: 13, Role: models.RoleKepalaSekolah}
	b := authorizerFor(t, user2, smk, models.RoleKepalaSekolah)
	found := false
	for _, item := range b.MenuFor(context.Background()) {
		if item.Href == "/smk" {
			found = true
			if item.Label != "PKL, BKK & Magang" {
				t.Fatalf("SMK /smk label = %q", item.Label)
			}
		}
	}
	if !found {
		t.Fatal("SMK menu should expose /smk")
	}
}
