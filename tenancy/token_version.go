package tenancy

import (
	"strconv"

	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// TokenVersionKey stores the user's token_version captured at the time the
// session was established. If the database value is bumped (operator reset or
// password change), the session is invalidated on the next request.
const TokenVersionKey = "auth_token_version"

// StampTokenVersion records the current token_version in the session.
func StampTokenVersion(r *web.Request, user *models.User) {
	if r.HasSession() && user != nil {
		r.Session().Put(TokenVersionKey, user.TokenVersion)
	}
}

// CheckTokenVersion rejects sessions whose token_version no longer matches the
// database (password rotated or operator reset). API bearer tokens are revoked
// via auth.RevokeAllTokens when the password is reset.
func CheckTokenVersion(r *web.Request, next web.Next) *web.Response {
	user := models.CurrentUser(r)
	if user == nil {
		return next(r)
	}
	if !r.HasSession() {
		return next(r)
	}
	raw := r.Session().Get(TokenVersionKey)
	if raw == nil {
		StampTokenVersion(r, user)
		return next(r)
	}
	sessionVersion, ok := toInt64(raw)
	if !ok {
		StampTokenVersion(r, user)
		return next(r)
	}

	fresh, err := model.Find[models.User](r, user.ID)
	if err != nil {
		return next(r)
	}
	if fresh.TokenVersion != sessionVersion || !fresh.IsActive {
		// Revoke the session; user must log in again.
		if r.HasSession() {
			r.Session().Forget(TokenVersionKey)
		}
		return web.Redirect("/login")
	}
	return next(r)
}

func toInt64(v any) (int64, bool) {
	switch t := v.(type) {
	case int64:
		return t, true
	case int:
		return int64(t), true
	case float64:
		return int64(t), true
	case string:
		n, err := strconv.ParseInt(t, 10, 64)
		return n, err == nil
	default:
		return 0, false
	}
}
