package models

import (
	"time"

	"go.laravel.com/model"
)

// PasswordResetLog records every operator-initiated password reset. There is no
// email/SMS OTP flow: the unit operator resets with a temporary password and the
// target user is forced to change it on next login.
type PasswordResetLog struct {
	model.Model

	ID                 int64     `json:"id"`
	UnitID             *int64    `json:"unit_id"`
	TargetUserID       int64     `json:"target_user_id"`
	ActorUserID        *int64    `json:"actor_user_id"`
	ActorRole          *string   `json:"actor_role"`
	Mode               string    `json:"mode" db:",default"`
	MustChangePassword bool      `json:"must_change_password" db:",default"`
	TokenVersion       int64     `json:"token_version" db:",default"`
	Reason             *string   `json:"reason"`
	IPAddress          *string   `json:"ip_address"`
	CreatedAt          time.Time `json:"created_at"`
	UpdatedAt          time.Time `json:"updated_at"`

	TargetUser *User `json:"target_user,omitzero" model:"belongs_to"`
	ActorUser  *User `json:"actor_user,omitzero" model:"belongs_to"`
}

func (p PasswordResetLog) TableName() string { return "password_reset_logs" }
