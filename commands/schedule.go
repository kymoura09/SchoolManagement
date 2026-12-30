package commands

import (
	"context"

	"go.laravel.com/schedule"
)

func Schedule(ctx context.Context, s *schedule.Schedule) {
	s.Command("auth:prune-tokens").Daily()
	s.Command("cache:prune").Hourly()
	s.Command("queue:prune-batches").Daily()
	s.Command("workflow:prune").Daily()
	s.Command("feature:purge").Daily()
}
