package support

import (
	"context"
)

type contextKey string

const activeUnitKey contextKey = "sims.active_unit_id"

func WithActiveUnitID(ctx context.Context, id int64) context.Context {
	return context.WithValue(ctx, activeUnitKey, id)
}

func ActiveUnitID(ctx context.Context) (int64, bool) {
	id, ok := ctx.Value(activeUnitKey).(int64)
	return id, ok && id > 0
}
