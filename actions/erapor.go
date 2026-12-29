package actions

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
	"app/tenancy"
)

// RecalculateReportSubject recomputes the final score and auto-generated
// description from the student's assessment scores for one subject.
func RecalculateReportSubject(ctx context.Context, reportCardID, studentID, subjectID int64) error {
	scores, err := model.Query[models.AssessmentScore]().
		WhereEq("student_id", studentID).
		WhereEq("subject_id", subjectID).
		Get(ctx)
	if err != nil {
		return fmt.Errorf("load assessment scores: %w", err)
	}

	if len(scores) == 0 {
		return nil
	}

	var high, low models.AssessmentScore
	for i, s := range scores {
		if i == 0 {
			high, low = s, s
			continue
		}
		if s.FinalScore.Cmp(high.FinalScore) > 0 {
			high = s
		}
		if s.FinalScore.Cmp(low.FinalScore) < 0 {
			low = s
		}
	}

	objectives, err := model.Query[models.LearningObjective]().
		WhereEq("subject_id", subjectID).
		Get(ctx)
	if err != nil {
		return fmt.Errorf("load learning objectives: %w", err)
	}
	descriptions := make(map[int64]string, len(objectives))
	for _, o := range objectives {
		descriptions[o.ID] = o.Description
	}

	total := 0.0
	for _, s := range scores {
		total += s.FinalScore.Float64()
	}
	final := total / float64(len(scores))

	description := "Peserta didik menunjukkan capaian yang baik dalam seluruh tujuan pembelajaran."
	if high.ID != low.ID {
		description = fmt.Sprintf(
			"Peserta didik sangat baik dalam %s (%.0f). Perlu penguatan pada %s (%.0f).",
			descriptions[high.LearningObjectiveID], high.FinalScore.Float64(),
			descriptions[low.LearningObjectiveID], low.FinalScore.Float64(),
		)
	}

	_, err = db.Table("report_card_subjects").
		WhereEq("report_card_id", reportCardID).
		WhereEq("subject_id", subjectID).
		Update(ctx, db.Values{
			"final_score": final,
			"description": description,
		})
	if err != nil {
		return fmt.Errorf("update report card subject: %w", err)
	}

	return nil
}

// TransitionReportCard applies the E-Rapor state machine. Two modes exist:
//   - two_step (default): draft -> submitted (guru mapel) -> verified (wali kelas) -> locked (kepala sekolah)
//   - direct_class_teacher (SD / single-teacher rombel): draft -> verified (guru kelas) -> locked (kepala sekolah)
func TransitionReportCard(ctx context.Context, report *models.ReportCard, action string) error {
	current := report.Status
	next := models.ReportStatus("")
	direct := transitionModeForUnit(tenancy.ActiveUnit(ctx)) == "direct_class_teacher"

	switch action {
	case "submit":
		if current != models.ReportDraft {
			return fmt.Errorf("rapor berstatus %s tidak dapat diajukan", current)
		}
		next = models.ReportSubmitted
	case "verify":
		if current != models.ReportSubmitted && !(direct && current == models.ReportDraft) {
			return fmt.Errorf("rapor berstatus %s tidak dapat diverifikasi", current)
		}
		next = models.ReportVerified
	case "lock", "publish":
		if current != models.ReportVerified {
			return fmt.Errorf("rapor berstatus %s tidak dapat dikunci", current)
		}
		next = models.ReportLocked
	default:
		return fmt.Errorf("aksi %q tidak dikenal", action)
	}

	if err := authorizeTransition(ctx, report, next); err != nil {
		return err
	}

	values := db.Values{"status": next}
	now := date.Now(ctx)
	switch next {
	case models.ReportSubmitted:
		values["submitted_at"] = now
	case models.ReportVerified:
		values["verified_at"] = now
	case models.ReportLocked:
		values["locked_at"] = now
	}

	if _, err := db.Table("report_cards").WhereEq("id", report.ID).Update(ctx, values); err != nil {
		return err
	}

	report.Status = next
	report.UpdatedAt = time.Now().UTC()
	return nil
}
