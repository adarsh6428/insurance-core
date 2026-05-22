/**
 * MedicalExamStep — Step 6 of Health Proposal Wizard
 *
 * Pre-policy medical examination details.
 * MEDEXAM_REQUIRED (Y/N toggle) → child fields for exam details + vitals.
 * Uses DynamicSectionRenderer with nestedYesNoMode for toggle behavior.
 */
import React, { useMemo } from 'react'
import { CheckCircle, Info, Stethoscope } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'

interface MedicalExamStepProps {
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

const SECTION_KEY = 'MEDICALEXAMSECTION'

export const MedicalExamStep: React.FC<MedicalExamStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields } = useProductConfig()

    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    const sectionFields = useMemo(
        () => (config ? getSectionFields(SECTION_KEY) : []),
        [config, getSectionFields]
    )

    if (!config) return <ConfigLoadingSpinner />
    if (sectionFields.length === 0) return null

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('proposal.steps.medicalExam', 'Medical Examination')}
                subtitle={t(
                    'proposal.steps.medicalExamSubtitle',
                    'Pre-policy medical examination details and vitals'
                )}
            />

            <Section
                title={t(
                    'proposal.sections.medicalExam',
                    'Medical Examination'
                )}
                subtitle={t(
                    'proposal.sections.medicalExamSubtitle',
                    'Complete if medical examination is required for the proposal'
                )}
                icon={<Stethoscope className="w-5 h-5" />}
                iconColor="text-rose-600 dark:text-rose-400"
            >
                <DynamicSectionRenderer
                    sections={SECTION_KEY}
                    values={values}
                    onChange={handleFieldChange}
                    columns={4}
                    errorFields={errorFields}
                    readOnly={readOnly}
                    nestedYesNoMode
                />
            </Section>

            {/* Medical Exam Info — shown when exam required */}
            {values.MEDEXAM_REQUIRED === 'Y' && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 dark:bg-slate-800 dark:border-rose-800">
                    <div className="flex items-start gap-3">
                        <Info className="w-5 h-5 text-rose-600 shrink-0 mt-0.5 dark:text-rose-400" />
                        <div>
                            <h4 className="font-medium text-rose-800 dark:text-rose-300">
                                {t(
                                    'proposal.medicalExamInfo.title',
                                    'Medical Examination Required'
                                )}
                            </h4>
                            <p className="text-sm text-rose-700 mt-1 dark:text-rose-400">
                                {t(
                                    'proposal.medicalExamInfo.text',
                                    'A pre-policy medical examination is required for this proposal. The insured must visit an empaneled diagnostic center. Examination reports will be reviewed by the underwriting team before policy issuance.'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* No Medical Exam — green confirmation */}
            {values.MEDEXAM_REQUIRED === 'N' && !readOnly && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 dark:bg-slate-800 dark:border-green-800">
                    <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-medium">
                            {t(
                                'proposal.noMedicalExam',
                                'No medical examination required for this proposal'
                            )}
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}
