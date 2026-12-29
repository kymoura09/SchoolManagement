package rbac

import (
	"context"
	"net/http"

	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// LoadAssignment resolves user_role_assignments for one user+unit, applying
// the SK validity window and dropping expired rows.
func LoadAssignment(ctx context.Context, user *models.User, unitID int64) ([]Assignment, error) {
	rows, err := model.Query[models.UserRoleAssignment]().
		WhereEq("user_id", user.ID).
		WhereEq("unit_id", unitID).
		WhereEq("is_active", true).
		With("role").
		Get(ctx)
	if err != nil {
		return nil, err
	}

	now := date.Now(ctx)
	out := make([]Assignment, 0, len(rows))
	for _, row := range rows {
		if row.ValidFrom != nil && row.ValidFrom.After(now.AddDate(0, 0, 1)) {
			continue
		}
		if row.ValidUntil != nil && row.ValidUntil.Before(now.AddDate(0, 0, -1)) {
			continue
		}
		code := ""
		if row.Role != nil {
			code = row.Role.Code
		}
		out = append(out, Assignment{
			ID:       row.ID,
			RoleCode: code,
			UnitID:   row.UnitID,
			Scope: Scope{
				UnitID:         row.UnitID,
				AcademicYearID: row.ScopeJSON.V.AcademicYearID,
				RombelID:       row.ScopeJSON.V.RombelID,
				MajorID:        row.ScopeJSON.V.MajorID,
				MapelID:        row.ScopeJSON.V.MapelID,
				StudentID:      row.ScopeJSON.V.StudentID,
			},
			AcademicYearID: int64PtrValue(row.AcademicYearID),
			ValidFrom:      row.ValidFrom,
			ValidUntil:     row.ValidUntil,
		})
	}
	return out, nil
}

func int64PtrValue(v *int64) int64 {
	if v == nil {
		return 0
	}
	return *v
}

// AuthorizeFor builds an authorizer for a specific user and unit.
func AuthorizeFor(ctx context.Context, user *models.User, unit *models.SchoolUnit) (*Authorizer, error) {
	if user == nil {
		return nil, ErrUnauthenticated
	}
	if unit == nil {
		return nil, ErrNoUnit
	}
	return New(ctx, user, unit, LoadAssignment)
}

// ErrorStatus maps guard errors to HTTP statuses.
func ErrorStatus(err error) int {
	if err == nil {
		return http.StatusOK
	}
	if e, ok := err.(*Error); ok && e.Kind == KindUnauthenticated {
		return http.StatusUnauthorized
	}
	return http.StatusForbidden
}

// Fail converts a guard error into a web response.
func Fail(err error) *web.Response {
	if err == nil {
		return nil
	}
	return web.Fail(&web.Error{Status: ErrorStatus(err), Message: err.Error()})
}

// Guard is the one-line handler check: it resolves the current user for the
// unit the caller already holds, then checks module+action+scope.
func Guard(r *web.Request, unit *models.SchoolUnit, module models.ModuleKey, action Action, scope Scope) error {
	user := models.CurrentUser(r)
	a, err := AuthorizeFor(r, user, unit)
	if err != nil {
		return err
	}
	return a.Can(r, Request{Module: module, Action: action, Scope: scope})
}

// GuardResource checks a permission against a concrete record.
func GuardResource(r *web.Request, unit *models.SchoolUnit, module models.ModuleKey, action Action, res Resource) error {
	user := models.CurrentUser(r)
	a, err := AuthorizeFor(r, user, unit)
	if err != nil {
		return err
	}
	return a.CanResource(r, Request{Module: module, Action: action}, res)
}
