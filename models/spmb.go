package models

import (
	"time"

	"go.laravel.com/model"
)

const (
	JalurDomisili = "domisili"
	JalurAfirmasi = "afirmasi"
	JalurPrestasi = "prestasi"
	JalurMutasi   = "mutasi"
)

type SPMBQuota struct {
	model.Model

	ID             int64     `json:"id"`
	UnitID         int64     `json:"unit_id"`
	AcademicYearID int64     `json:"academic_year_id"`
	Jalur          string    `json:"jalur"`
	Jenjang        string    `json:"jenjang" db:",default"`
	Quota          int64     `json:"quota" db:",default"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type SPMBRegistration struct {
	model.Model

	ID                 int64      `json:"id"`
	UnitID             int64      `json:"unit_id"`
	AcademicYearID     int64      `json:"academic_year_id"`
	RegistrationNumber string     `json:"registration_number"`
	FullName           string     `json:"full_name"`
	NISN               *string    `json:"nisn"`
	Jalur              string     `json:"jalur"`
	TargetGrade        string     `json:"target_grade" db:",default"`
	Phone              *string    `json:"phone"`
	Address            *string    `json:"address"`
	DocumentStatus     string     `json:"document_status" db:",default"`
	Status             string     `json:"status" db:",default"`
	Notes              *string    `json:"notes"`
	AnnouncedAt        *time.Time `json:"announced_at"`
	PromotedAt         *time.Time `json:"promoted_at"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`
}
