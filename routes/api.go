package routes

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/api"
	"app/tenancy"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", version)

	// Public: school registration + email/password token sign-in (backend-issued
	// tokens only; no external /connect tunnel handshake or third-party origin).
	route.Post("/registrations/school", api.RegisterSchool)
	route.Post("/auth/token", api.LoginToken)

	// Bearer-token authentication for the same-origin web client.
	route.Get("/me", api.Me).Middleware(auth.Authenticate{})
	route.Post("/auth/change-password", api.ChangePassword).Middleware(auth.Authenticate{})

	route.Post("/webhooks/whatsapp/{unit}", api.WhatsAppWebhook)

	routes := route.Middleware(auth.Authenticate{}, web.MiddlewareFunc(tenancy.ResolveUnit))
	routes.Get("/dashboard", api.Dashboard)
	routes.Get("/units", api.Units)
	routes.Post("/units/{unit}/switch", api.SwitchUnit)
	routes.Post("/onboarding/school", api.OnboardSchool)
	routes.Get("/users", api.Users)
	routes.Post("/users", api.StoreUser)
	routes.Post("/users/{user}/reset-password", api.ResetPassword)
	routes.Post("/users/roles/assign", api.AssignRole)
	routes.Post("/users/roles/{assignment}/revoke", api.RevokeRole)
	routes.Get("/master-data", api.MasterData)
	routes.Post("/master-data/years", api.StoreYear)
	routes.Post("/master-data/majors", api.StoreMajor)
	routes.Post("/master-data/classrooms", api.StoreClassroom)
	routes.Post("/master-data/subjects", api.StoreSubject)
	routes.Post("/master-data/teachers", api.StoreTeacher)
	routes.Post("/master-data/students", api.StoreStudent)
	routes.Get("/spmb", api.Spmb)
	routes.Post("/spmb/quotas", api.StoreQuota)
	routes.Post("/spmb/registrations", api.StoreRegistration)
	routes.Post("/spmb/registrations/{registration}/verify", api.VerifyRegistration)
	routes.Post("/spmb/registrations/{registration}/promote", api.PromoteRegistration)
	routes.Get("/kesiswaan", api.Kesiswaan)
	routes.Post("/kesiswaan/attendances", api.StoreAttendance)
	routes.Post("/kesiswaan/journals", api.StoreJournal)
	routes.Get("/erapor", api.Erapor)
	routes.Post("/erapor/objectives", api.StoreObjective)
	routes.Post("/erapor/scores", api.StoreScore)
	routes.Post("/erapor/reports/{report}/transition", api.TransitionReportCard)
	routes.Get("/finance", api.Finance)
	routes.Post("/finance/invoices/generate", api.GenerateInvoices)
	routes.Post("/finance/payments", api.StorePayment)
	routes.Post("/finance/payments/{payment}/verify", api.VerifyPayment)
	routes.Post("/finance/invoices/{invoice}/notify", api.NotifyInvoice)
	routes.Get("/whatsapp", api.WhatsApp)
	routes.Post("/whatsapp/config", api.StoreWhatsAppConfig)
	routes.Post("/whatsapp/logs/resend", api.ResendWhatsAppLog)
	routes.Get("/whatsapp/logs", api.WhatsAppLogs)
	routes.Get("/smk", api.Smk)
	routes.Post("/smk/placements", api.StorePlacement)
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
