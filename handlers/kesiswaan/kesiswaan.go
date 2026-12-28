package kesiswaan

import (
	"time"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/tenancy"
)

func Index(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).Get(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).Get(r)
	attendances, _ := model.Query[models.Attendance]().WhereEq("unit_id", unit.ID).Latest("date").Limit(50).Get(r)
	journals, _ := model.Query[models.TeachingJournal]().WhereEq("unit_id", unit.ID).Latest("date").Get(r)

	return inertia.Render("Kesiswaan/Index", inertia.Props{
		"unit":        unit,
		"classrooms":  classrooms,
		"students":    students,
		"attendances": attendances,
		"journals":    journals,
	})
}

type AttendanceForm struct {
	StudentID   int64  `json:"student_id"`
	ClassroomID *int64 `json:"classroom_id"`
	Date        string `json:"date"`
	Status      string `json:"status"`
	Method      string `json:"method"`
}

func (f *AttendanceForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.StudentID, rule.Required),
		rule.Field(&f.Date, rule.Required),
		rule.Field(&f.Status, rule.Required, rule.In("hadir", "sakit", "izin", "alpha")),
		rule.Field(&f.Method, rule.In("manual", "qr")),
	)
}

func StoreAttendance(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[AttendanceForm]()
	if err != nil {
		return web.Fail(err)
	}

	parsed, err := time.Parse("2006-01-02", form.Date)
	if err != nil {
		return web.Invalid("date", "Format tanggal harus YYYY-MM-DD.")
	}

	method := form.Method
	if method == "" {
		method = "manual"
	}

	attendance := models.Attendance{
		UnitID:      unit.ID,
		StudentID:   form.StudentID,
		ClassroomID: form.ClassroomID,
		Date:        parsed,
		Status:      form.Status,
		Method:      method,
	}

	if existing, err := model.Query[models.Attendance]().
		WhereEq("student_id", form.StudentID).
		WhereEq("date", parsed).First(r); err == nil {
		if _, err := db.Table("attendances").WhereEq("id", existing.ID).Update(r, db.Values{
			"status": form.Status,
			"method": method,
		}); err != nil {
			return web.Fail(err)
		}
	} else if err := model.Create(r, &attendance); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Presensi tersimpan.")
	return web.Redirect("/kesiswaan")
}

type JournalForm struct {
	ClassroomID *int64 `json:"classroom_id"`
	SubjectID   *int64 `json:"subject_id"`
	TeacherID   *int64 `json:"teacher_id"`
	Date        string `json:"date"`
	Topic       string `json:"topic"`
}

func (f *JournalForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Date, rule.Required),
		rule.Field(&f.Topic, rule.Required, rule.Max(500)),
	)
}

func StoreJournal(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	form, err := r.Validate[JournalForm]()
	if err != nil {
		return web.Fail(err)
	}

	parsed, err := time.Parse("2006-01-02", form.Date)
	if err != nil {
		return web.Invalid("date", "Format tanggal harus YYYY-MM-DD.")
	}

	journal := models.TeachingJournal{
		UnitID:      unit.ID,
		ClassroomID: form.ClassroomID,
		SubjectID:   form.SubjectID,
		TeacherID:   form.TeacherID,
		Date:        parsed,
		Topic:       form.Topic,
	}
	if err := model.Create(r, &journal); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Jurnal KBM tersimpan.")
	return web.Redirect("/kesiswaan")
}
