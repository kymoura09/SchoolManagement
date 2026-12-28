package models

import (
	"time"

	"go.laravel.com/model"
)

type AcademicYear struct {
	model.Model

	ID        int64     `json:"id"`
	UnitID    int64     `json:"unit_id"`
	Name      string    `json:"name"`
	StartsOn  time.Time `json:"starts_on"`
	EndsOn    time.Time `json:"ends_on"`
	Semester  string    `json:"semester" db:",default"`
	IsActive  bool      `json:"is_active" db:",default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Major struct {
	model.Model

	ID          int64     `json:"id"`
	UnitID      int64     `json:"unit_id"`
	Code        string    `json:"code"`
	Name        string    `json:"name"`
	ProgramType string    `json:"program_type" db:",default"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Classroom struct {
	model.Model

	ID             int64     `json:"id"`
	UnitID         int64     `json:"unit_id"`
	AcademicYearID int64     `json:"academic_year_id"`
	MajorID        *int64    `json:"major_id"`
	Name           string    `json:"name"`
	Phase          string    `json:"phase" db:",default"`
	Grade          string    `json:"grade" db:",default"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`

	Major *Major `json:"major,omitzero" model:"belongs_to"`
}

type Subject struct {
	model.Model

	ID           int64     `json:"id"`
	UnitID       int64     `json:"unit_id"`
	Code         string    `json:"code"`
	Name         string    `json:"name"`
	Phase        string    `json:"phase" db:",default"`
	HoursPerWeek int64     `json:"hours_per_week" db:",default"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}
