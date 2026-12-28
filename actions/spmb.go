package actions

import (
	"context"
	"errors"
	"fmt"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

// PromoteRegistration converts an accepted SPMB registration into an active
// student in the requested classroom. Only verified documents may be promoted.
func PromoteRegistration(ctx context.Context, registration *models.SPMBRegistration, classroomID int64) (*models.Student, error) {
	if registration.PromotedAt != nil {
		return nil, errors.New("pendaftar sudah dipromosikan menjadi murid")
	}
	if registration.DocumentStatus != "verified" {
		return nil, errors.New("berkas pendaftar belum diverifikasi")
	}
	if registration.Status == "rejected" {
		return nil, errors.New("pendaftar ditolak dan tidak dapat dipromosikan")
	}

	student := models.Student{
		UnitID:      registration.UnitID,
		ClassroomID: &classroomID,
		Name:        registration.FullName,
		NISN:        registration.NISN,
		Phone:       registration.Phone,
		Status:      "active",
	}
	if err := model.Create(ctx, &student); err != nil {
		return nil, fmt.Errorf("create student: %w", err)
	}

	now := date.Now(ctx)
	if _, err := db.Table("spmb_registrations").WhereEq("id", registration.ID).Update(ctx, db.Values{
		"status":      "promoted",
		"promoted_at": now,
	}); err != nil {
		return nil, fmt.Errorf("mark registration promoted: %w", err)
	}
	registration.PromotedAt = &now
	registration.Status = "promoted"

	return &student, nil
}
