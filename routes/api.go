package routes

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/api"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", version)

	route.Post("/webhooks/whatsapp/{unit}", api.WhatsAppWebhook)

	routes := route.Middleware(auth.Authenticate{})
	routes.Post("/onboarding/school", api.OnboardSchool)
	routes.Post("/spmb/registrations/{registration}/promote", api.PromoteRegistration)
	routes.Post("/erapor/reports/{report}/transition", api.TransitionReportCard)
	routes.Post("/finance/invoices/{invoice}/notify", api.NotifyInvoice)
	routes.Get("/whatsapp/logs", api.WhatsAppLogs)
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
