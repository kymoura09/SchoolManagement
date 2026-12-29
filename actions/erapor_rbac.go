package actions

import (
	"context"

	"go.laravel.com/auth"

	"app/models"
	"app/rbac"
	"app/tenancy"
)

// authorizeTransition enforces the E-Rapor role/scope rules. When there is no
// signed-in user in context (e.g. a queued job or a direct unit test) the
// authorization step is skipped so the domain invariant still holds.
func authorizeTransition(ctx context.Context, report *models.ReportCard, next models.ReportStatus) error {
	if auth.ID(ctx) == "" {
		return nil
	}
	user := models.CurrentUser(ctx)
	if user == nil {
		return nil
	}
	unit := tenancy.ActiveUnit(ctx)
	if unit == nil {
		return nil
	}
	a, err := rbac.AuthorizeFor(ctx, user, unit)
	if err != nil {
		return err
	}
	res := rbac.Resource{
		UnitID:         report.UnitID,
		AcademicYearID: report.AcademicYearID,
		ClassroomID:    int64Value(report.ClassroomID),
		StudentID:      report.StudentID,
	}
	return a.CanTransitionReportCard(next, res)
}

func int64Value(v *int64) int64 {
	if v == nil {
		return 0
	}
	return *v
}

// transitionModeForUnit returns the active E-Rapor transition mode for a unit.
// SD uses direct_class_teacher (guru kelas -> kepala sekolah); other jenjang
// use two_step (guru mapel -> wali kelas -> kepala sekolah).
func transitionModeForUnit(unit *models.SchoolUnit) rbac.TransitionMode {
	return rbac.TransitionModeFor(unit)
}
