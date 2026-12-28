package tenancy

import (
	"context"
	"strconv"

	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/support"
)

// SessionKey holds the active unit id in the session for the current user.
const SessionKey = "active_unit_id"

// ResolveUnit loads the active unit for the signed-in user and stores its id on
// the request context. Guests and users without a unit pass through untouched.
func ResolveUnit(r *web.Request, next web.Next) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return next(r)
	}

	id := activeUnitIDFor(r, user)
	if id == 0 {
		return next(r)
	}

	if _, err := model.Find[models.SchoolUnit](r, id); err != nil {
		return next(r)
	}

	return next(r.WithContext(support.WithActiveUnitID(r, id)))
}

// ActiveUnit returns the unit bound to the request context, or nil.
func ActiveUnit(ctx context.Context) *models.SchoolUnit {
	id, ok := support.ActiveUnitID(ctx)
	if !ok {
		return nil
	}

	unit, err := model.Find[models.SchoolUnit](ctx, id)
	if err != nil {
		return nil
	}

	return &unit
}

// SetActiveUnit stores the unit in the session and binds it to the context.
func SetActiveUnit(r *web.Request, unit *models.SchoolUnit) {
	if r.HasSession() {
		r.Session().Put(SessionKey, unit.ID)
	}
}

// RequireUnit sends signed-in users who have not completed onboarding to the
// setup wizard.
type RequireUnit struct{}

func (RequireUnit) Handle(r *web.Request, next web.Next) *web.Response {
	if ActiveUnit(r) != nil {
		return next(r)
	}

	return web.Redirect("/onboarding")
}

// GuestOnboarding lets the onboarding wizard run only while no unit is active.
type GuestOnboarding struct{}

func (GuestOnboarding) Handle(r *web.Request, next web.Next) *web.Response {
	if ActiveUnit(r) != nil {
		return web.Redirect("/dashboard")
	}

	return next(r)
}

func activeUnitIDFor(r *web.Request, user *models.User) int64 {
	if user.IsSuperAdmin() {
		if id, ok := sessionInt64(r); ok {
			return id
		}
		if id, ok := queryUnitID(r); ok {
			return id
		}
		if units, err := model.Query[models.SchoolUnit]().Oldest().Limit(1).Get(r); err == nil && len(units) > 0 {
			return units[0].ID
		}
	}

	if user.UnitID != nil && *user.UnitID > 0 {
		return *user.UnitID
	}

	if id, ok := sessionInt64(r); ok {
		return id
	}

	return 0
}

func queryUnitID(r *web.Request) (int64, bool) {
	raw := r.Header.Get("X-Unit-Id")
	if raw == "" {
		return 0, false
	}
	id, err := strconv.ParseInt(raw, 10, 64)
	return id, err == nil && id > 0
}

func sessionInt64(r *web.Request) (int64, bool) {
	if !r.HasSession() {
		return 0, false
	}
	s := r.Session()
	if s == nil {
		return 0, false
	}
	raw := s.Get(SessionKey)
	switch v := raw.(type) {
	case int64:
		return v, v > 0
	case int:
		return int64(v), v > 0
	case float64:
		return int64(v), v > 0
	case string:
		id, err := strconv.ParseInt(v, 10, 64)
		return id, err == nil && id > 0
	default:
		return 0, false
	}
}
