import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'

import type { useCreateMedicalGrid } from '../../../../hooks/STPRules/useCreateMedicalGrid'

import { ParameterCard } from './ParameterCard'
import { MedicalsSection } from './MedicalsSection'

export function DefineGridStep({
    panel,
}: {
    panel: ReturnType<typeof useCreateMedicalGrid>
}) {
    const { t } = useTranslation()

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Grid Code + Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RHFTextInput
                    name="gridCode"
                    label={t(
                        'config.stp.medicalGrid.gridCode',
                        'Medical Grid Code'
                    )}
                    placeholder={t(
                        'config.stp.medicalGrid.enterGridCode',
                        'Enter Value'
                    )}
                    required
                    size="sm"
                    disabled={panel.isEditMode}
                />
                <RHFTextInput
                    name="gridDescription"
                    label={t(
                        'config.stp.medicalGrid.gridDescription',
                        'Medical Grid Description'
                    )}
                    placeholder={t(
                        'config.stp.medicalGrid.enterGridDescription',
                        'Enter Value'
                    )}
                    required
                    size="sm"
                />
            </div>

            {/* Parameter 01 + Parameter 02 side by side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ParameterCard paramIndex={0} panel={panel} />
                <ParameterCard paramIndex={1} panel={panel} />
            </div>

            {/* Medicals Section */}
            <MedicalsSection panel={panel} />
        </div>
    )
}
