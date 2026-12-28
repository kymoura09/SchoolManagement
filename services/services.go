package services

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

type Services struct {
	WhatsApp WhatsAppGatewayAdapter
}

func New(env *config.Env, app *laravel.App) Services {
	return Services{
		WhatsApp: OfficialCloudAPIAdapter{},
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
