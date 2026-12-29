package seeders

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
	"app/rbac"
)

// seedRBAC installs the 15 roles, the module x action permission catalog, the
// role_permissions matrix, and a demo unit-user assignment set that exercises
// multi-role stacking (guru_mapel + wali_kelas + koordinator_kokurikuler).
func seedRBAC(ctx context.Context) error {
	if err := seedRoles(ctx); err != nil {
		return err
	}
	perms, err := seedPermissions(ctx)
	if err != nil {
		return err
	}
	if err := seedRolePermissions(ctx, perms); err != nil {
		return err
	}
	return seedDemoAssignments(ctx)
}

func seedRoles(ctx context.Context) error {
	codes := []models.Role{
		models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKurikulumLead,
		models.RoleKesiswaanLead, models.RoleSarprasLead, models.RoleHumasPKL,
		models.RoleOperatorUnit, models.RoleBendahara, models.RoleWaliKelas,
		models.RoleGuruMapel, models.RoleGuruKelas, models.RoleKoordinatorKoku,
		models.RoleGuruBK, models.RoleKepalaLabPerpus, models.RoleMurid, models.RoleOrangTua,
	}
	for _, code := range codes {
		if _, err := model.Query[models.RoleRecord]().WhereEq("code", string(code)).First(ctx); err == nil {
			continue
		}
		row := models.RoleRecord{Code: string(code), Name: models.RoleLabelsFor(models.ResolveRole(code), models.JenjangSMK), IsSystem: true}
		if err := model.Create(ctx, &row); err != nil {
			return fmt.Errorf("seed role %s: %w", code, err)
		}
	}
	return nil
}

func seedPermissions(ctx context.Context) (map[string]models.Permission, error) {
	out := make(map[string]models.Permission)
	for _, module := range rbac.AllModules {
		for _, action := range rbac.AllActions {
			code := rbac.PermissionCode(module, action)
			found, err := model.Query[models.Permission]().WhereEq("code", code).First(ctx)
			if err != nil {
				row := models.Permission{
					Code:        code,
					Module:      string(module),
					Action:      string(action),
					Description: rbac.PermissionDescription(module, action),
				}
				if err := model.Create(ctx, &row); err != nil {
					return nil, fmt.Errorf("seed permission %s: %w", code, err)
				}
				out[code] = row
				continue
			}
			out[code] = found
		}
	}
	return out, nil
}

func seedRolePermissions(ctx context.Context, perms map[string]models.Permission) error {
	for _, module := range rbac.AllModules {
		for _, action := range rbac.AllActions {
			roles := rbac.Catalog[module][action]
			if len(roles) == 0 {
				continue
			}
			perm, ok := perms[rbac.PermissionCode(module, action)]
			if !ok {
				continue
			}
			for _, role := range roles {
				roleRow, err := model.Query[models.RoleRecord]().WhereEq("code", string(role)).First(ctx)
				if err != nil {
					return fmt.Errorf("find role %s: %w", role, err)
				}
				if _, err := model.Query[models.RolePermission]().
					WhereEq("role_id", roleRow.ID).WhereEq("permission_id", perm.ID).First(ctx); err == nil {
					continue
				}
				if err := model.Create(ctx, &models.RolePermission{RoleID: roleRow.ID, PermissionID: perm.ID}); err != nil {
					return fmt.Errorf("seed role_permission %s/%s: %w", role, perm.Code, err)
				}
			}
		}
	}
	return nil
}

type demoAccount struct {
	Email string
	Name  string
	Role  models.Role
	Scope models.Scope
}

// seedDemoAssignments creates demo accounts for every role on the first SMK
// unit that completed onboarding and stacks three roles on one teacher.
func seedDemoAssignments(ctx context.Context) error {
	unit, err := model.Query[models.SchoolUnit]().WhereEq("npsn", "00000001").First(ctx)
	if err != nil {
		return nil // demo unit is optional; catalog is still fully seeded
	}
	year, err := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).WhereEq("is_active", true).First(ctx)
	if err != nil {
		return nil
	}
	if _, err := model.Query[models.User]().WhereEq("email", "demo.kepsek@sims.sch.id").First(ctx); err == nil {
		return nil
	}

	hashed, err := hash.Make(ctx, "password")
	if err != nil {
		return err
	}

	specs := []demoAccount{
		{"demo.kepsek@sims.sch.id", "Dr. Hj. Siti Aminah", models.RoleKepalaSekolah, models.Scope{}},
		{"demo.wakakur@sims.sch.id", "Budi Santoso, M.Pd", models.RoleWakaKurikulum, models.Scope{}},
		{"demo.wakasis@sims.sch.id", "Rina Kusuma, S.Pd", models.RoleWakaKesiswaan, models.Scope{}},
		{"demo.wakasarpras@sims.sch.id", "Agus Setiawan, S.T", models.RoleWakaSarpras, models.Scope{}},
		{"demo.wakahumas@sims.sch.id", "Dewi Lestari, S.Pd", models.RoleWakaHumas, models.Scope{}},
		{"demo.ktu@sims.sch.id", "Hendra Gunawan", models.RoleKTUOperator, models.Scope{}},
		{"demo.bendahara@sims.sch.id", "Yuni Astuti", models.RoleBendahara, models.Scope{}},
		{"demo.guru@sims.sch.id", "Andi Pratama, S.Pd", models.RoleGuruMapel, models.Scope{}},
		{"demo.wali@sims.sch.id", "Maya Sari, S.Pd", models.RoleWaliKelas, models.Scope{}},
		{"demo.koku@sims.sch.id", "Panitia Projek", models.RoleKoordinatorKoku, models.Scope{}},
		{"demo.bk@sims.sch.id", "Drs. Wahyudi", models.RoleGuruBK, models.Scope{}},
		{"demo.lab@sims.sch.id", "Teguh Prasetyo, S.T", models.RoleKepalaLabPerpus, models.Scope{}},
		{"demo.murid@sims.sch.id", "Ahmad Fauzi", models.RoleMurid, models.Scope{}},
		{"demo.ortu@sims.sch.id", "Ibu Fauzi", models.RoleOrangTua, models.Scope{}},
	}

	for _, spec := range specs {
		user, err := model.Query[models.User]().WhereEq("email", spec.Email).First(ctx)
		if err != nil {
			created := models.User{
				Name:     spec.Name,
				Email:    spec.Email,
				Password: hashed,
				Role:     spec.Role,
				UnitID:   &unit.ID,
			}
			if err := model.Create(ctx, &created); err != nil {
				return fmt.Errorf("create demo user %s: %w", spec.Email, err)
			}
			user = created
		}
		if err := assignRole(ctx, user.ID, unit.ID, spec.Role, spec.Scope, year.ID); err != nil {
			return err
		}
	}

	// Multi-role stacking: one teacher holds guru_mapel + wali_kelas + koordinator.
	multi, err := model.Query[models.User]().WhereEq("email", "demo.guru@sims.sch.id").First(ctx)
	if err == nil {
		for _, extra := range []models.Role{models.RoleWaliKelas, models.RoleKoordinatorKoku} {
			if err := assignRole(ctx, multi.ID, unit.ID, extra, models.Scope{}, year.ID); err != nil {
				return err
			}
		}
	}
	return nil
}

func assignRole(ctx context.Context, userID, unitID int64, role models.Role, scope models.Scope, yearID int64) error {
	roleRow, err := model.Query[models.RoleRecord]().WhereEq("code", string(role)).First(ctx)
	if err != nil {
		return fmt.Errorf("find role %s: %w", role, err)
	}
	existing, err := model.Query[models.UserRoleAssignment]().
		WhereEq("user_id", userID).WhereEq("role_id", roleRow.ID).WhereEq("unit_id", unitID).First(ctx)
	if err == nil && existing.ID > 0 {
		return nil
	}

	now := date.Now(ctx)
	validFrom := time.Date(now.Year(), time.July, 1, 0, 0, 0, 0, time.UTC)
	validUntil := time.Date(now.Year()+1, time.June, 30, 0, 0, 0, 0, time.UTC)
	sk := fmt.Sprintf("SK/%d/%d/%s", now.Year(), userID, role)
	row := models.UserRoleAssignment{
		UserID:         userID,
		RoleID:         roleRow.ID,
		UnitID:         unitID,
		ScopeJSON:      db.NewJSON(models.Scope{RombelID: scope.RombelID, MajorID: scope.MajorID, MapelID: scope.MapelID, StudentID: scope.StudentID}),
		SKNumber:       &sk,
		AcademicYearID: &yearID,
		ValidFrom:      &validFrom,
		ValidUntil:     &validUntil,
		IsActive:       true,
	}
	if err := model.Create(ctx, &row); err != nil {
		return fmt.Errorf("assign role %s: %w", role, err)
	}
	return nil
}
