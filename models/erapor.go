package models

import (
	"time"

	"go.laravel.com/model"
	"go.laravel.com/numeric"
)

type ReportStatus string

const (
	ReportDraft     ReportStatus = "draft"
	ReportSubmitted ReportStatus = "submitted"
	ReportVerified  ReportStatus = "verified"
	ReportLocked    ReportStatus = "locked"
	ReportPublished ReportStatus = "published"
)

type LearningObjective struct {
	model.Model

	ID          int64     `json:"id"`
	UnitID      int64     `json:"unit_id"`
	SubjectID   int64     `json:"subject_id"`
	Phase       string    `json:"phase" db:",default"`
	Code        string    `json:"code"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type AssessmentScore struct {
	model.Model

	ID                  int64           `json:"id"`
	UnitID              int64           `json:"unit_id"`
	StudentID           int64           `json:"student_id"`
	LearningObjectiveID int64           `json:"learning_objective_id"`
	SubjectID           int64           `json:"subject_id"`
	Formative           numeric.Decimal `json:"formative" db:",default"`
	Summative           numeric.Decimal `json:"summative" db:",default"`
	FinalScore          numeric.Decimal `json:"final_score" db:",default"`
	Description         *string         `json:"description"`
	CreatedAt           time.Time       `json:"created_at"`
	UpdatedAt           time.Time       `json:"updated_at"`
}

type CocurricularRecord struct {
	model.Model

	ID               int64     `json:"id"`
	UnitID           int64     `json:"unit_id"`
	StudentID        int64     `json:"student_id"`
	Theme            string    `json:"theme"`
	ProjectName      string    `json:"project_name"`
	Dimensions       string    `json:"dimensions" db:",default"`
	Strengths        *string   `json:"strengths"`
	ImprovementAreas *string   `json:"improvement_areas"`
	Narrative        string    `json:"narrative"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`
}

type ExtracurricularRecord struct {
	model.Model

	ID          int64     `json:"id"`
	UnitID      int64     `json:"unit_id"`
	StudentID   int64     `json:"student_id"`
	Name        string    `json:"name"`
	Predicate   string    `json:"predicate" db:",default"`
	Description *string   `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type ReportCard struct {
	model.Model

	ID             int64        `json:"id"`
	UnitID         int64        `json:"unit_id"`
	StudentID      int64        `json:"student_id"`
	ClassroomID    *int64       `json:"classroom_id"`
	AcademicYearID int64        `json:"academic_year_id"`
	Semester       string       `json:"semester" db:",default"`
	HomeroomNote   *string      `json:"homeroom_note"`
	Status         ReportStatus `json:"status" db:",default"`
	SickDays       int64        `json:"sick_days" db:",default"`
	PermissionDays int64        `json:"permission_days" db:",default"`
	AbsentDays     int64        `json:"absent_days" db:",default"`
	SubmittedAt    *time.Time   `json:"submitted_at"`
	VerifiedAt     *time.Time   `json:"verified_at"`
	LockedAt       *time.Time   `json:"locked_at"`
	CreatedAt      time.Time    `json:"created_at"`
	UpdatedAt      time.Time    `json:"updated_at"`

	Subjects []ReportCardSubject `json:"subjects,omitzero" model:"has_many"`
}

type ReportCardSubject struct {
	model.Model

	ID           int64           `json:"id"`
	UnitID       int64           `json:"unit_id"`
	ReportCardID int64           `json:"report_card_id"`
	SubjectID    int64           `json:"subject_id"`
	FinalScore   numeric.Decimal `json:"final_score" db:",default"`
	Description  *string         `json:"description"`
	Status       string          `json:"status" db:",default"`
	CreatedAt    time.Time       `json:"created_at"`
	UpdatedAt    time.Time       `json:"updated_at"`

	Subject *Subject `json:"subject,omitzero" model:"belongs_to"`
}
