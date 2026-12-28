package support

import (
	"fmt"
	"strings"
)

// ComposeReportDescription builds the Kemendikdasmen-style narrative from the
// highest and lowest scoring learning objectives.
func ComposeReportDescription(highDesc, lowDesc string, highScore, lowScore float64) string {
	if highDesc == "" {
		return "Peserta didik menunjukkan capaian yang baik dalam seluruh tujuan pembelajaran."
	}
	if lowDesc == "" || highDesc == lowDesc {
		return fmt.Sprintf("Peserta didik sangat baik dalam %s.", strings.TrimSpace(highDesc))
	}
	return fmt.Sprintf(
		"Peserta didik sangat baik dalam %s (%.0f). Perlu penguatan pada %s (%.0f).",
		strings.TrimSpace(highDesc), highScore, strings.TrimSpace(lowDesc), lowScore,
	)
}

// ComposeCocurricularNarrative builds a narrative without numbers from
// strengths and improvement areas across the Profil Pelajar Pancasila dimensions.
func ComposeCocurricularNarrative(projectName, strengths, improvement string) string {
	narrative := fmt.Sprintf("Dalam projek %s, peserta didik menunjukkan kekuatan dalam %s.", projectName, strengths)
	if improvement != "" {
		narrative += fmt.Sprintf(" Area penguatan yang perlu dikembangkan adalah %s.", improvement)
	}
	return narrative
}
