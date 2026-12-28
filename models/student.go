package models

import (
	"time"

	"go.laravel.com/model"
)

type Teacher struct {
	model.Model

	ID        int64     `json:"id"`
	UnitID    int64     `json:"unit_id"`
	UserID    *int64    `json:"user_id"`
	Name      string    `json:"name"`
	NIP       *string   `json:"nip"`
	Position  string    `json:"position" db:",default"`
	Phone     *string   `json:"phone"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Student struct {
	model.Model

	ID          int64      `json:"id"`
	UnitID      int64      `json:"unit_id"`
	ClassroomID *int64     `json:"classroom_id"`
	Name        string     `json:"name"`
	NISN        *string    `json:"nisn"`
	NIPD        *string    `json:"nipd"`
	Gender      string     `json:"gender" db:",default"`
	BirthDate   *time.Time `json:"birth_date"`
	Phone       *string    `json:"phone"`
	Status      string     `json:"status" db:",default"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	Classroom *Classroom `json:"classroom,omitzero" model:"belongs_to"`
}
