package masterdata

import (
	"time"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/rbac"
	"app/tenancy"
)

func Index(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	years, _ := model.Query[models.AcademicYear]().WhereEq("unit_id", unit.ID).Get(r)
	majors, _ := model.Query[models.Major]().WhereEq("unit_id", unit.ID).Get(r)
	classrooms, _ := model.Query[models.Classroom]().WhereEq("unit_id", unit.ID).With("major").Get(r)
	subjects, _ := model.Query[models.Subject]().WhereEq("unit_id", unit.ID).Get(r)
	teachers, _ := model.Query[models.Teacher]().WhereEq("unit_id", unit.ID).Get(r)
	students, _ := model.Query[models.Student]().WhereEq("unit_id", unit.ID).With("classroom").Get(r)

	return inertia.Render("MasterData/Index", inertia.Props{
		"unit":       unit,
		"years":      years,
		"majors":     majors,
		"classrooms": classrooms,
		"subjects":   subjects,
		"teachers":   teachers,
		"students":   students,
	})
}

type YearForm struct {
	Name     string `json:"name"`
	StartsOn string `json:"starts_on"`
	EndsOn   string `json:"ends_on"`
	Semester string `json:"semester"`
}

func (f *YearForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(60)),
		rule.Field(&f.StartsOn, rule.Required),
		rule.Field(&f.EndsOn, rule.Required),
		rule.Field(&f.Semester, rule.Required, rule.In("ganjil", "genap")),
	)
}

func StoreYear(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[YearForm]()
	if err != nil {
		return web.Fail(err)
	}

	starts, err := parseDate(form.StartsOn)
	if err != nil {
		return web.Invalid("starts_on", "Tanggal tidak valid.")
	}
	ends, err := parseDate(form.EndsOn)
	if err != nil {
		return web.Invalid("ends_on", "Tanggal tidak valid.")
	}

	year := models.AcademicYear{
		UnitID:   unit.ID,
		Name:     form.Name,
		StartsOn: starts,
		EndsOn:   ends,
		Semester: form.Semester,
	}
	if err := model.Create(r, &year); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Tahun ajaran ditambahkan.")
	return web.Redirect("/master-data")
}

type MajorForm struct {
	Code        string `json:"code"`
	Name        string `json:"name"`
	ProgramType string `json:"program_type"`
}

func (f *MajorForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Code, rule.Required, rule.Max(20)),
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.ProgramType, rule.Required, rule.In("umum", "kompetensi_keahlian", "peminatan")),
	)
}

func StoreMajor(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}
	if !unit.ConfigFlags.JurusanEnabled && !unit.ConfigFlags.PeminatanEnabled {
		return web.Invalid("code", "Jenjang ini tidak memiliki jurusan/peminatan.")
	}

	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[MajorForm]()
	if err != nil {
		return web.Fail(err)
	}

	major := models.Major{
		UnitID:      unit.ID,
		Code:        form.Code,
		Name:        form.Name,
		ProgramType: form.ProgramType,
	}
	if err := model.Create(r, &major); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Jurusan/peminatan ditambahkan.")
	return web.Redirect("/master-data")
}

type ClassroomForm struct {
	AcademicYearID int64  `json:"academic_year_id"`
	MajorID        *int64 `json:"major_id"`
	Name           string `json:"name"`
	Phase          string `json:"phase"`
	Grade          string `json:"grade"`
}

func (f *ClassroomForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.AcademicYearID, rule.Required),
		rule.Field(&f.Name, rule.Required, rule.Max(60)),
	)
}

func StoreClassroom(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[ClassroomForm]()
	if err != nil {
		return web.Fail(err)
	}

	classroom := models.Classroom{
		UnitID:         unit.ID,
		AcademicYearID: form.AcademicYearID,
		MajorID:        form.MajorID,
		Name:           form.Name,
		Phase:          form.Phase,
		Grade:          form.Grade,
	}
	if err := model.Create(r, &classroom); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Rombel ditambahkan.")
	return web.Redirect("/master-data")
}

type SubjectForm struct {
	Code         string `json:"code"`
	Name         string `json:"name"`
	Phase        string `json:"phase"`
	HoursPerWeek int64  `json:"hours_per_week"`
}

func (f *SubjectForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Code, rule.Required, rule.Max(20)),
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.Phase, rule.Required),
		rule.Field(&f.HoursPerWeek, rule.Min(1)),
	)
}

func StoreSubject(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[SubjectForm]()
	if err != nil {
		return web.Fail(err)
	}

	subject := models.Subject{
		UnitID:       unit.ID,
		Code:         form.Code,
		Name:         form.Name,
		Phase:        form.Phase,
		HoursPerWeek: form.HoursPerWeek,
	}
	if err := model.Create(r, &subject); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Mata pelajaran ditambahkan.")
	return web.Redirect("/master-data")
}

type TeacherForm struct {
	Name     string  `json:"name"`
	NIP      *string `json:"nip"`
	Position string  `json:"position"`
	Phone    *string `json:"phone"`
}

func (f *TeacherForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.Position, rule.Required),
	)
}

func StoreTeacher(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[TeacherForm]()
	if err != nil {
		return web.Fail(err)
	}

	teacher := models.Teacher{
		UnitID:   unit.ID,
		Name:     form.Name,
		NIP:      form.NIP,
		Position: form.Position,
		Phone:    form.Phone,
	}
	if err := model.Create(r, &teacher); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Data guru ditambahkan.")
	return web.Redirect("/master-data")
}

type StudentForm struct {
	ClassroomID *int64  `json:"classroom_id"`
	Name        string  `json:"name"`
	NISN        *string `json:"nisn"`
	NIPD        *string `json:"nipd"`
	Gender      string  `json:"gender"`
	Phone       *string `json:"phone"`
}

func (f *StudentForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(160)),
		rule.Field(&f.NISN, rule.Max(10)),
		rule.Field(&f.Gender, rule.Required, rule.In("L", "P")),
	)
}

func StoreStudent(r *web.Request) *web.Response {
	unit := tenancy.ActiveUnit(r)
	if unit == nil {
		return web.Redirect("/onboarding")
	}

	if err := rbac.Guard(r, unit, models.ModuleMasterData, rbac.ActionCreate, rbac.Scope{UnitID: unit.ID}); err != nil {
		return rbac.Fail(err)
	}

	form, err := r.Validate[StudentForm]()
	if err != nil {
		return web.Fail(err)
	}

	student := models.Student{
		UnitID:      unit.ID,
		ClassroomID: form.ClassroomID,
		Name:        form.Name,
		NISN:        form.NISN,
		NIPD:        form.NIPD,
		Gender:      form.Gender,
		Phone:       form.Phone,
		Status:      "active",
	}
	if err := model.Create(r, &student); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Murid ditambahkan.")
	return web.Redirect("/master-data")
}

func parseDate(v string) (time.Time, error) {
	return time.Parse("2006-01-02", v)
}
