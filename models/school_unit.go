package models

import (
	"time"

	"go.laravel.com/model"
)

type Jenjang string

const (
	JenjangSD  Jenjang = "SD"
	JenjangSMP Jenjang = "SMP"
	JenjangSMA Jenjang = "SMA"
	JenjangSMK Jenjang = "SMK"
)

// Fases returns the Kurikulum Merdeka phases for a school level.
func (j Jenjang) Fases() []string {
	switch j {
	case JenjangSD:
		return []string{"A", "B", "C"}
	case JenjangSMP:
		return []string{"D"}
	case JenjangSMA, JenjangSMK:
		return []string{"E", "F"}
	default:
		return nil
	}
}

type ConfigFlags struct {
	Fases               []string `json:"fases"`
	JurusanEnabled      bool     `json:"jurusan_enabled"`
	PKLEnabled          bool     `json:"pkl_enabled"`
	BKKEnabled          bool     `json:"bkk_enabled"`
	PeminatanEnabled    bool     `json:"peminatan_enabled"`
	PilihanMapelEnabled bool     `json:"pilihan_mapel_enabled"`
	SPMBNoCalistung     bool     `json:"spmb_no_calistung"`
}

// SchoolUnit adalah tenant sekolah (satu NPSN satu unit).
type SchoolUnit struct {
	model.Model

	ID                    int64       `json:"id"`
	Name                  string      `json:"name"`
	NPSN                  string      `json:"npsn"`
	Jenjang               Jenjang     `json:"jenjang"`
	ConfigFlags           ConfigFlags `json:"config_flags"`
	RegistrationCode      *string     `json:"registration_code"`
	TransitionMode        string      `json:"transition_mode" db:",default"`
	OnboardingCompletedAt *time.Time  `json:"onboarding_completed_at"`
	CreatedAt             time.Time   `json:"created_at"`
	UpdatedAt             time.Time   `json:"updated_at"`
}
