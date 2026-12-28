package support

import (
	"app/models"
)

// FlagsFor returns the default per-jenjang configuration profile applied at onboarding.
func FlagsFor(jenjang models.Jenjang) models.ConfigFlags {
	switch jenjang {
	case models.JenjangSD:
		return models.ConfigFlags{
			Fases:           jenjang.Fases(),
			SPMBNoCalistung: true,
		}
	case models.JenjangSMP:
		return models.ConfigFlags{
			Fases: jenjang.Fases(),
		}
	case models.JenjangSMA:
		return models.ConfigFlags{
			Fases:               jenjang.Fases(),
			PeminatanEnabled:    true,
			PilihanMapelEnabled: true,
		}
	case models.JenjangSMK:
		return models.ConfigFlags{
			Fases:               jenjang.Fases(),
			JurusanEnabled:      true,
			PKLEnabled:          true,
			BKKEnabled:          true,
			PeminatanEnabled:    true,
			PilihanMapelEnabled: true,
		}
	default:
		return models.ConfigFlags{}
	}
}
