package feature_test

import (
	"net/url"
	"testing"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/models"
	"app/tests"
)

func fixtureUnit(t *testing.T, client *laraveltest.Client, jenjang models.Jenjang, npsn string) models.SchoolUnit {
	t.Helper()
	unit := models.SchoolUnit{Name: "Unit " + string(jenjang), NPSN: npsn, Jenjang: jenjang}
	if err := model.Create(client.Context(), &unit); err != nil {
		t.Fatal(err)
	}
	year := models.AcademicYear{UnitID: unit.ID, Name: "2026/2027", Semester: "ganjil", IsActive: true}
	if err := model.Create(client.Context(), &year); err != nil {
		t.Fatal(err)
	}
	return unit
}

func fixtureUser(t *testing.T, client *laraveltest.Client, unitID int64, role models.Role, scope models.Scope) models.User {
	t.Helper()
	email := string(role) + ".rbac@example.com"
	user := models.User{Name: string(role), Email: email, Password: "password", Role: role, UnitID: &unitID}
	if err := model.Create(client.Context(), &user); err != nil {
		t.Fatal(err)
	}

	roleRow, err := model.Query[models.RoleRecord]().WhereEq("code", string(role)).First(client.Context())
	if err != nil {
		roleRow = models.RoleRecord{Code: string(role), Name: models.RoleLabels[role], IsSystem: true}
		if err := model.Create(client.Context(), &roleRow); err != nil {
			t.Fatal(err)
		}
	}

	assignment := models.UserRoleAssignment{
		UserID:    user.ID,
		RoleID:    roleRow.ID,
		UnitID:    unitID,
		ScopeJSON: db.NewJSON(scope),
		IsActive:  true,
	}
	if err := model.Create(client.Context(), &assignment); err != nil {
		t.Fatal(err)
	}
	return user
}

func TestHTTPGuruMapelCannotCreateMasterData(t *testing.T) {
	client := tests.New(t)
	unit := fixtureUnit(t, client, models.JenjangSMA, "91110001")
	user := fixtureUser(t, client, unit.ID, models.RoleGuruMapel, models.Scope{MapelID: 1})

	client.ActingAs(&user).Post("/master-data/years", url.Values{
		"name":      {"2027/2028"},
		"starts_on": {"2027-07-01"},
		"ends_on":   {"2028-06-30"},
		"semester":  {"ganjil"},
	}).AssertForbidden()
}

func TestHTTPKTUCanCreateMasterData(t *testing.T) {
	client := tests.New(t)
	unit := fixtureUnit(t, client, models.JenjangSMK, "91110004")
	user := fixtureUser(t, client, unit.ID, models.RoleKTUOperator, models.Scope{})

	client.ActingAs(&user).Post("/master-data/years", url.Values{
		"name":      {"2027/2028"},
		"starts_on": {"2027-07-01"},
		"ends_on":   {"2028-06-30"},
		"semester":  {"ganjil"},
	}).AssertRedirect("/master-data")
}

func TestHTTPPKLPlacementBlockedForNonSMK(t *testing.T) {
	client := tests.New(t)
	unit := fixtureUnit(t, client, models.JenjangSMA, "91110002")
	user := fixtureUser(t, client, unit.ID, models.RoleWakaHumas, models.Scope{})

	client.ActingAs(&user).Post("/smk/placements", url.Values{
		"student_id":   {"1"},
		"company_name": {"PT Maju"},
	}).AssertNotFound()
}

func TestHTTPOrangTuaCannotVerifyPayment(t *testing.T) {
	client := tests.New(t)
	unit := fixtureUnit(t, client, models.JenjangSD, "91110005")
	student := models.Student{UnitID: unit.ID, Name: "Anak", Status: "active"}
	if err := model.Create(client.Context(), &student); err != nil {
		t.Fatal(err)
	}
	invoice := models.Invoice{UnitID: unit.ID, StudentID: student.ID, InvoiceNumber: "INV-1", Title: "SPP", DueDate: time.Now(), Status: models.InvoiceUnpaid}
	if err := model.Create(client.Context(), &invoice); err != nil {
		t.Fatal(err)
	}
	payment := models.Payment{UnitID: unit.ID, InvoiceID: invoice.ID, Method: "transfer", Status: models.PaymentPending}
	if err := model.Create(client.Context(), &payment); err != nil {
		t.Fatal(err)
	}

	user := fixtureUser(t, client, unit.ID, models.RoleOrangTua, models.Scope{StudentID: student.ID})
	client.ActingAs(&user).Post("/finance/payments/"+itoa(payment.ID)+"/verify", url.Values{"action": {"verify"}}).AssertForbidden()
}

func TestHTTPDashboardMenuFilteredForOrangTua(t *testing.T) {
	client := tests.New(t)
	unit := fixtureUnit(t, client, models.JenjangSD, "91110003")
	user := fixtureUser(t, client, unit.ID, models.RoleOrangTua, models.Scope{StudentID: 1})

	client.ActingAs(&user).Get("/dashboard").AssertInertia("Dashboard").AssertInertiaMatches(func(props *webtest.JSON) {
		props.Equals("abilities", map[string]any{
			"e_rapor_intra.read": true,
			"e_rapor_koku.read":  true,
			"kesiswaan.read":     true,
			"keuangan_wa.read":   true,
			"keuangan_wa.update": true,
			"spmb.read":          true,
		})
		props.Equals("menu", []any{
			map[string]any{"href": "/dashboard", "label": "Dashboard", "module": "master_data"},
		})
		props.Etc()
	})
}

func itoa(v int64) string {
	if v == 0 {
		return "0"
	}
	neg := v < 0
	if neg {
		v = -v
	}
	var b [20]byte
	i := len(b)
	for v > 0 {
		i--
		b[i] = byte('0' + v%10)
		v /= 10
	}
	if neg {
		i--
		b[i] = '-'
	}
	return string(b[i:])
}
