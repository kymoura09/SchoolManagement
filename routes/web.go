package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	authh "app/handlers/auth"
	"app/handlers/dashboard"
	"app/handlers/erapor"
	"app/handlers/finance"
	"app/handlers/kesiswaan"
	"app/handlers/masterdata"
	"app/handlers/onboarding"
	"app/handlers/smk"
	"app/handlers/spmb"
	"app/handlers/users"
	"app/handlers/whatsapp"
	"app/models"
	"app/tenancy"
)

func Web(route *routing.Router, cfg *config.Config) {
	// Seeds the session + XSRF cookie for the same-origin web client.
	route.Get("/csrf-cookie", func(r *web.Request) *web.Response {
		return web.NoContent()
	})

	route.Get("/", func(r *web.Request) *web.Response {
		if models.CurrentUser(r) == nil {
			return web.Redirect("/login")
		}
		return web.Redirect("/dashboard")
	})

	guest := route.Middleware(auth.RedirectIfAuthenticated{})
	guest.Get("/login", authh.ShowLogin)
	guest.Post("/login", authh.Login)
	guest.Get("/onboarding", onboarding.Show)
	guest.Post("/onboarding", onboarding.Store)

	authed := route.Middleware(auth.Authenticate{}, web.MiddlewareFunc(tenancy.CheckTokenVersion))
	authed.Post("/logout", authh.Logout)
	authed.Get("/ganti-password", authh.ShowChangePassword)
	authed.Post("/ganti-password", authh.ChangePassword)
	authed.Get("/change-password", authh.ShowChangePassword)
	authed.Post("/change-password", authh.ChangePassword)
	authed.Get("/units/new", onboarding.Show)
	authed.Post("/units/{unit}/switch", onboarding.Switch)

	app := authed.Middleware(tenancy.MustChangePasswordRedirect{}, web.MiddlewareFunc(tenancy.ResolveUnit), tenancy.RequireUnit{})
	app.Get("/dashboard", dashboard.Show).Name("dashboard")
	app.Get("/users", users.Index)
	app.Get("/pengaturan", users.Index)
	app.Post("/users", users.Store)
	app.Post("/users/roles/assign", users.Assign)
	app.Post("/users/roles/{assignment}/revoke", users.Revoke)
	app.Post("/users/{user}/reset-password", users.ResetPassword)
	app.Get("/master-data", masterdata.Index)
	app.Post("/master-data/years", masterdata.StoreYear)
	app.Post("/master-data/majors", masterdata.StoreMajor)
	app.Post("/master-data/classrooms", masterdata.StoreClassroom)
	app.Post("/master-data/subjects", masterdata.StoreSubject)
	app.Post("/master-data/teachers", masterdata.StoreTeacher)
	app.Post("/master-data/students", masterdata.StoreStudent)
	app.Get("/spmb", spmb.Index)
	app.Post("/spmb/quotas", spmb.StoreQuota)
	app.Post("/spmb/registrations", spmb.StoreRegistration)
	app.Post("/spmb/registrations/{registration}/verify", spmb.Verify)
	app.Post("/spmb/registrations/{registration}/promote", spmb.Promote)
	app.Get("/kesiswaan", kesiswaan.Index)
	app.Post("/kesiswaan/attendances", kesiswaan.StoreAttendance)
	app.Post("/kesiswaan/journals", kesiswaan.StoreJournal)
	app.Get("/erapor", erapor.Index)
	app.Post("/erapor/objectives", erapor.StoreObjective)
	app.Post("/erapor/scores", erapor.StoreScore)
	app.Post("/erapor/reports/{report}/transition", erapor.Transition)
	app.Get("/finance", finance.Index)
	app.Post("/finance/invoices/generate", finance.Generate)
	app.Post("/finance/payments", finance.StorePayment)
	app.Post("/finance/payments/{payment}/verify", finance.VerifyPayment)
	app.Get("/whatsapp", whatsapp.Index)
	app.Post("/whatsapp/config", whatsapp.StoreConfig)
	app.Post("/whatsapp/logs/resend", whatsapp.Resend)
	app.Get("/smk", smk.Index)
	app.Post("/smk/placements", smk.StorePlacement)

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
