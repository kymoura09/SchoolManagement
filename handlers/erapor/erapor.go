package erapor

import (
	"fmt"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/numeric"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/rbac"
	"app/tenancy"
)

func Index(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	if err := rbac.Guard(r, unit, models.ModuleERaporIntra, rbac.ActionRead, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).With("major").Get(r)
	subjects, _ := model.Query[models.Subject]().WhereEq("unit_id", unit.ID).Get(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Get(r)
	objectives, _ := model.Query[models.LearningObjective]().WhereEq("unit_id", unit.ID).Get(r)
	scores, _ := model.Query[models.AssessmentScore]().WhereEq("unit_id", unit.ID).Get(r)
	reports, _ := model.Query[models.ReportCard]().WhereEq("unit_id", unit.ID).Get(r)

	return inertia.Render("Erapor/Index", inertia.Props{
		"unit":       unit,
		"years":      years,
		"classrooms": classrooms,
		"subjects":   subjects,
		"students":   students,
		"objectives": objectives,
		"scores":     scores,
		"reports":    reports,
	})
}

type ObjectiveForm struct {
	SubjectID   int64  `json:"subject_id"`
	Phase       string `json:"phase"`
	Code        string `json:"code"`
	Description string `json:"description"`
}

func (f *ObjectiveForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.SubjectID, rule.Required),
		rule.Field(&f.Code, rule.Required, rule.Max(40)),
		rule.Field(&f.Description, rule.Required),
	)
}

func StoreObjective(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[ObjectiveForm]()
	if err != nil {
		return web.Fail(err)
	}

	objective := models.LearningObjective{
		UnitID:      unit.ID,
		SubjectID:   form.SubjectID,
		Phase:       form.Phase,
		Code:        form.Code,
		Description: form.Description,
	}
	if err := rbac.Guard(r, unit, models.ModuleERaporIntra, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID, MapelID: form.SubjectID}); err != nil {
		return rbac.Fail(err)
	}
	if err := model.Create(r, &objective); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Tujuan pembelajaran ditambahkan.")
	return web.Redirect("/erapor")
}

type ScoreForm struct {
	StudentID           int64   `json:"student_id"`
	SubjectID           int64   `json:"subject_id"`
	LearningObjectiveID int64   `json:"learning_objective_id"`
	Formative           float64 `json:"formative"`
	Summative           float64 `json:"summative"`
}

func (f *ScoreForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.StudentID, rule.Required),
		rule.Field(&f.SubjectID, rule.Required),
		rule.Field(&f.LearningObjectiveID, rule.Required),
		rule.Field(&f.Formative, rule.Between(0, 100)),
		rule.Field(&f.Summative, rule.Between(0, 100)),
	)
}

func StoreScore(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[ScoreForm]()
	if err != nil {
		return web.Fail(err)
	}

	final := (form.Formative + form.Summative) / 2
	if err := rbac.Guard(r, unit, models.ModuleERaporIntra, rbac.ActionUpdate, rbac.Scope{UnitID: unit.ID, MapelID: form.SubjectID}); err != nil {
		return rbac.Fail(err)
	}
	score := models.AssessmentScore{
		UnitID:              unit.ID,
		StudentID:           form.StudentID,
		LearningObjectiveID: form.LearningObjectiveID,
		SubjectID:           form.SubjectID,
		Formative:           numeric.MustParse(fmt.Sprintf("%.2f", form.Formative)),
		Summative:           numeric.MustParse(fmt.Sprintf("%.2f", form.Summative)),
		FinalScore:          numeric.MustParse(fmt.Sprintf("%.2f", final)),
	}

	if existing, err := model.Query[models.AssessmentScore]().
		WhereEq("student_id", form.StudentID).
		WhereEq("learning_objective_id", form.LearningObjectiveID).First(r); err == nil {
		if _, err := db.Table("assessment_scores").WhereEq("id", existing.ID).Update(r, db.Values{
			"formative":   form.Formative,
			"summative":   form.Summative,
			"final_score": final,
		}); err != nil {
			return web.Fail(err)
		}
	} else if err := model.Create(r, &score); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Nilai tersimpan.")
	return web.Redirect("/erapor")
}

type TransitionForm struct {
	Action string `json:"action"`
}

func (f *TransitionForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Action, rule.Required, rule.In("submit", "verify", "lock", "publish")),
	)
}

func Transition(r *web.Request) *web.Response {
	id, err := r.PathInt("report")
	if err != nil {
		return web.Fail(err)
	}

	report, err := model.Find[models.ReportCard](r, id)
	if err != nil {
		return web.Fail(err)
	}

	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	if report.UnitID != unit.ID {
		return web.Abort(404)
	}

	form, err := r.Validate[TransitionForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := actions.TransitionReportCard(r, &report, form.Action); err != nil {
		return web.Invalid("action", err.Error())
	}

	inertia.Flash(r, "toast", "Status rapor menjadi "+string(report.Status)+".")
	return web.Redirect("/erapor")
}
