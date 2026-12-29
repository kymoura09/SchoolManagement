package rbac

import (
	"context"
	"go.laravel.com/db"
	"sort"

	"go.laravel.com/date"
	"go.laravel.com/model"

	"app/models"
)

// MenuItem is a sidebar entry filtered by permission + jenjang.
type MenuItem struct {
	Href   string `json:"href"`
	Label  string `json:"label"`
	Module string `json:"module"`
}

type menuEntry struct {
	href   string
	label  string
	module models.ModuleKey
	action Action
	always bool
}

var menuEntries = []menuEntry{
	{href: "/dashboard", label: "Dashboard", module: models.ModuleMasterData, action: ActionRead, always: true},
	{href: "/master-data", label: "Master Data & Rombel", module: models.ModuleMasterData, action: ActionRead},
	{href: "/users", label: "Akun Guru & Staf", module: models.ModuleMasterData, action: ActionUpdate},
	{href: "/kesiswaan", label: "Kesiswaan & Presensi", module: models.ModuleKesiswaan, action: ActionRead},
	{href: "/spmb", label: "SPMB", module: models.ModuleSPMB, action: ActionRead},
	{href: "/erapor", label: "E-Rapor", module: models.ModuleERaporIntra, action: ActionRead},
	{href: "/smk", label: "PKL & BKK", module: models.ModulePKLBKK, action: ActionRead},
	{href: "/finance", label: "Keuangan / SPP", module: models.ModuleKeuanganWA, action: ActionRead},
	{href: "/whatsapp", label: "WhatsApp Gateway", module: models.ModuleKeuanganWA, action: ActionRead},
	{href: "/audit-log", label: "Audit Log", module: models.ModuleAuditLog, action: ActionRead},
}

// menuLabelFor adapts a menu label to the unit's jenjang.
func menuLabelFor(unit *models.SchoolUnit, entry menuEntry) string {
	if unit == nil {
		return entry.label
	}
	switch entry.href {
	case "/smk":
		if unit.Jenjang == models.JenjangSMA {
			return "Magang & Riset (Opsional)"
		}
		if unit.Jenjang == models.JenjangSMK {
			return "PKL, BKK & Magang"
		}
	case "/master-data":
		if !MajorsEnabled(unit) {
			return "Data Induk & Rombel"
		}
	}
	return entry.label
}

// MenuFor returns the sidebar entries this user may see in this unit.
// Filtered by RBAC (module.read) and jenjang gates (PKL/BKK SMK only).
func (a *Authorizer) MenuFor(ctx context.Context) []MenuItem {
	out := make([]MenuItem, 0, len(menuEntries))
	for _, entry := range menuEntries {
		if !entry.always {
			req := Request{Module: entry.module, Action: entry.action, Scope: Scope{UnitID: a.unit.ID}}
			if err := a.Can(ctx, req); err != nil {
				continue
			}
		}
		out = append(out, MenuItem{Href: entry.href, Label: menuLabelFor(a.unit, entry), Module: string(entry.module)})
	}
	// Operator-level tools: keep visible only for staff roles.
	if !a.HasRole(models.RoleSuperAdmin, models.RoleKepalaSekolah, models.RoleKTUOperator, models.RoleBendahara) {
		out = filterMenu(out, "/whatsapp", "/audit-log")
	}
	return out
}

func filterMenu(items []MenuItem, hidden ...string) []MenuItem {
	skip := make(map[string]bool, len(hidden))
	for _, h := range hidden {
		skip[h] = true
	}
	out := make([]MenuItem, 0, len(items))
	for _, item := range items {
		if skip[item.Href] {
			continue
		}
		out = append(out, item)
	}
	return out
}

// Abilities is the flat capability map ("e_rapor_intra.update" -> true).
func (a *Authorizer) Abilities(ctx context.Context) map[string]bool {
	out := make(map[string]bool, 80)
	for _, module := range AllModules {
		for _, action := range AllActions {
			if a.Capability(module, action) {
				out[PermissionCode(module, action)] = true
			}
		}
	}
	return out
}

// Capability reports whether the user's roles grant module+action in this unit,
// ignoring resource-level scope (which is checked per request).
func (a *Authorizer) Capability(module models.ModuleKey, action Action) bool {
	if a.user == nil || a.unit == nil {
		return false
	}
	if err := a.ModuleEnabled(module, Scope{}); err != nil {
		return false
	}
	if a.IsSuperAdmin() {
		return true
	}
	today := a.now()
	for _, as := range a.assigns {
		if !a.assignmentActive(as, today) {
			continue
		}
		if roleGrants(as.RoleCode, module, action) {
			return true
		}
	}
	return false
}

// RoleLabels returns the labels for the user's effective roles.
func (a *Authorizer) RoleLabelList() []string {
	roles := a.EffectiveRoles()
	labels := make([]string, 0, len(roles))
	for _, code := range roles {
		labels = append(labels, models.RoleLabelsFor(models.Role(code), a.unit.Jenjang))
	}
	return labels
}

// SharedProps builds the `abilities` + `menu` payload for Inertia/JSON.
func SharedProps(ctx context.Context, user *models.User, unit *models.SchoolUnit) map[string]any {
	if user == nil || unit == nil {
		return map[string]any{"abilities": map[string]bool{}, "menu": []MenuItem{}, "roles": []string{}, "roleLabels": []string{}}
	}
	a, err := New(ctx, user, unit, LoadAssignment)
	if err != nil {
		return map[string]any{"abilities": map[string]bool{}, "menu": []MenuItem{}, "roles": []string{}, "roleLabels": []string{}}
	}
	roles := a.EffectiveRoles()
	sort.Strings(roles)
	return map[string]any{
		"abilities":  a.Abilities(ctx),
		"menu":       a.MenuFor(ctx),
		"roles":      roles,
		"roleLabels": a.RoleLabelList(),
	}
}

// Audit appends an audit_logs row (nil user/unit safe).
func Audit(ctx context.Context, unitID *int64, user *models.User, action, module, entityType string, entityID *int64, summary string, before, after map[string]any) error {
	entry := models.AuditLog{
		UnitID:     unitID,
		Action:     action,
		Module:     module,
		EntityType: entityType,
		EntityID:   entityID,
		Summary:    summary,
		CreatedAt:  date.Now(ctx),
		UpdatedAt:  date.Now(ctx),
	}
	if user != nil {
		entry.UserID = &user.ID
		entry.RoleCode = string(user.Role)
	}
	if before != nil {
		entry.Before = db.NewJSON(before)
	}
	if after != nil {
		entry.After = db.NewJSON(after)
	}
	return model.Create(ctx, &entry)
}
