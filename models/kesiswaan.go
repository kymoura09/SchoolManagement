package models

import (
	"time"

	"go.laravel.com/model"
)

type Attendance struct {
	model.Model

	ID          int64     `json:"id"`
	UnitID      int64     `json:"unit_id"`
	StudentID   int64     `json:"student_id"`
	ClassroomID *int64    `json:"classroom_id"`
	Date        time.Time `json:"date"`
	Status      string    `json:"status" db:",default"`
	Method      string    `json:"method" db:",default"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type TeachingJournal struct {
	model.Model

	ID          int64     `json:"id"`
	UnitID      int64     `json:"unit_id"`
	ClassroomID *int64    `json:"classroom_id"`
	SubjectID   *int64    `json:"subject_id"`
	TeacherID   *int64    `json:"teacher_id"`
	Date        time.Time `json:"date"`
	Topic       string    `json:"topic"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}
