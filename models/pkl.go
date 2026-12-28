package models

import (
	"time"

	"go.laravel.com/model"
)

type PKLPlacement struct {
	model.Model

	ID             int64      `json:"id"`
	UnitID         int64      `json:"unit_id"`
	StudentID      int64      `json:"student_id"`
	MajorID        *int64     `json:"major_id"`
	CompanyName    string     `json:"company_name"`
	CompanyAddress *string    `json:"company_address"`
	SupervisorName *string    `json:"supervisor_name"`
	StartsOn       *time.Time `json:"starts_on"`
	EndsOn         *time.Time `json:"ends_on"`
	Status         string     `json:"status" db:",default"`
	CreatedAt      time.Time  `json:"created_at"`
	UpdatedAt      time.Time  `json:"updated_at"`
}
