package spmb

import (
	"fmt"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type PromoteForm struct {
	ClassroomID int64 `json:"classroom_id"`
}

func Promote(r *web.Request) *web.Response {
	id, err := r.PathInt("registration")
	if err != nil {
		return web.Fail(err)
	}

	registration, err := model.Find[models.SPMBRegistration](r, id)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[PromoteForm]()
	if err != nil {
		return web.Fail(err)
	}

	student, err := actions.PromoteRegistration(r, &registration, form.ClassroomID)
	if err != nil {
		return web.Invalid("classroom_id", err.Error())
	}

	inertia.Flash(r, "toast", "Pendaftar dipromosikan menjadi murid: "+student.Name)
	return web.Redirect("/spmb")
}

func nextRegistrationNumber(r *web.Request, unitID int64) string {
	count, _ := model.Query[models.SPMBRegistration]().WhereEq("unit_id", unitID).Count(r)
	return fmt.Sprintf("SPMB-%d-%04d", unitID, count+1)
}
