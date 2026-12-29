package rbac

import "app/models"

// TransitionMode determines how an E-Rapor card moves from draft to locked.
type TransitionMode string

const (
	// TransitionTwoStep is the default: guru_mapel -> wali_kelas -> kepala_sekolah.
	TransitionTwoStep TransitionMode = "two_step"
	// TransitionDirectClassTeacher is used for SD / single-teacher rombel:
	// guru_kelas verifies directly, then kepala_sekolah locks.
	TransitionDirectClassTeacher TransitionMode = "direct_class_teacher"
)

// TransitionModeFor returns the E-Rapor transition mode for a unit.
// SD defaults to direct_class_teacher (guru kelas); other jenjang use two_step.
func TransitionModeFor(unit *models.SchoolUnit) TransitionMode {
	if unit == nil {
		return TransitionTwoStep
	}
	if unit.Jenjang == models.JenjangSD {
		return TransitionDirectClassTeacher
	}
	return TransitionTwoStep
}

// EffectiveRoleCodes expands a set of assignment role codes with the implicit
// fallbacks that apply per jenjang, returning the union in stable order.
//
//   - SD: guru_kelas acts as guru_mapel + wali_kelas + koordinator_kokurikuler;
//     waka roles are optional and fall back to kepala_sekolah (kurikulum falls
//     back to koordinator_kokurikuler).
//   - SMP: pkl_bkk is hidden; no implicit role expansion.
//   - SMA: peminatan/mapel pilihan active; pkl_bkk hidden.
//   - SMK: all modules active.
func EffectiveRoleCodes(unit *models.SchoolUnit, codes []string) []string {
	if unit == nil {
		return codes
	}
	has := make(map[string]bool, len(codes))
	out := make([]string, 0, len(codes)+4)
	add := func(code string) {
		if code == "" || has[code] {
			return
		}
		has[code] = true
		out = append(out, code)
	}

	canonical := make([]models.Role, 0, len(codes))
	for _, code := range codes {
		resolved := models.ResolveRole(models.Role(code))
		canonical = append(canonical, resolved)
		add(string(resolved))
	}

	if unit.Jenjang == models.JenjangSD {
		for _, role := range canonical {
			switch role {
			case models.RoleGuruKelas:
				// Guru Kelas on SD carries mapel + wali kelas + kokurikuler duties.
				add(string(models.RoleGuruMapel))
				add(string(models.RoleWaliKelas))
				add(string(models.RoleKoordinatorKoku))
			case models.RoleKepalaSekolah:
				// Waka roles are optional on SD; the principal covers them.
				add(string(models.RoleKurikulumLead))
				add(string(models.RoleKesiswaanLead))
				add(string(models.RoleSarprasLead))
			case models.RoleKurikulumLead:
				add(string(models.RoleKoordinatorKoku))
			}
		}
	}
	return out
}

// RoleLabelFor returns the display label for a role in this unit's jenjang.
func RoleLabelFor(unit *models.SchoolUnit, role models.Role) string {
	if unit == nil {
		return models.RoleLabelsFor(role, "")
	}
	return models.RoleLabelsFor(role, unit.Jenjang)
}

// ModulesForJenjang returns the modules visible for a jenjang.
// pkl_bkk is SMK-only; majors follow ConfigFlags (SMK enabled, SD/SMP hidden).
func ModulesForJenjang(unit *models.SchoolUnit) []models.ModuleKey {
	out := make([]models.ModuleKey, 0, len(AllModules))
	for _, module := range AllModules {
		if module == models.ModulePKLBKK && (unit == nil || unit.Jenjang != models.JenjangSMK) {
			continue
		}
		out = append(out, module)
	}
	return out
}

// MajorsEnabled reports whether the majors/Konsentrasi Keahlian module is shown.
// SMK always; SMA only for peminatan; SD/SMP hidden unless a local curriculum
// flag is explicitly turned on.
func MajorsEnabled(unit *models.SchoolUnit) bool {
	if unit == nil {
		return false
	}
	switch unit.Jenjang {
	case models.JenjangSMK:
		return true
	case models.JenjangSMA:
		return unit.ConfigFlags.PeminatanEnabled
	case models.JenjangSMP:
		return unit.ConfigFlags.JurusanEnabled
	case models.JenjangSD:
		return unit.ConfigFlags.JurusanEnabled
	default:
		return false
	}
}

// RolesForJenjang returns the assignable staff roles for a unit's jenjang (label-adapted).
func RolesForJenjang(unit *models.SchoolUnit) []models.Role {
	roles := []models.Role{
		models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKurikulumLead, models.RoleKesiswaanLead,
		models.RoleSarprasLead, models.RoleHumasPKL, models.RoleOperatorUnit, models.RoleBendahara,
		models.RoleKoordinatorKoku, models.RoleGuruBK, models.RoleKepalaLabPerpus,
	}
	if unit == nil {
		return roles
	}
	switch unit.Jenjang {
	case models.JenjangSD:
		roles = append(roles, models.RoleGuruKelas)
	default:
		roles = append(roles, models.RoleGuruMapel, models.RoleWaliKelas)
	}
	return roles
}
