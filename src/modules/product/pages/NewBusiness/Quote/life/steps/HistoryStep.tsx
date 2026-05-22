/**
 * HistoryStep - Previous policy and medical history for Life LOB
 *
 * ARCHITECTURE:
 * - Uses DynamicSectionRenderer for dynamic field rendering
 * - Section names from API: PREVIOUSPOLICYSECTION, MEDICALHISTORY
 * - All fields come dynamically from GetProductInitialData API
 * - NO HARDCODED FIELDS - everything from API
 */
import React from 'react'
import { History, Heart, AlertCircle } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { LifeFormData } from '../../../Shared/types'

// Section names from API (update when API is configured)
const PREVIOUS_POLICY_SECTION = 'PREVIOUSPOLICYSECTION'
const MEDICAL_HISTORY_SECTION = 'MEDICALHISTORY'

interface HistoryStepProps {
    formData?: LifeFormData
    updateFormData?: (updates: Partial<LifeFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const HistoryStep: React.FC<HistoryStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields } = useProductConfig()

    // Props mode — receives formData from CRC QuotationWizard's renderStep
    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Get fields from API sections
    const previousPolicyFields = getSectionFields(PREVIOUS_POLICY_SECTION)
    const medicalHistoryFields = getSectionFields(MEDICAL_HISTORY_SECTION)

    const hasPreviousPolicyFields = previousPolicyFields.length > 0
    const hasMedicalHistoryFields = medicalHistoryFields.length > 0

    return (
        <div className="space-y-4">
            <StepHeader
                title={t(
                    'steps.history.title',
                    'Previous Policy & Medical History'
                )}
                subtitle={t(
                    'steps.history.subtitle',
                    'Provide details about existing policies and medical conditions'
                )}
            />

            {/* Previous Policy Information - only show when fields are configured */}
            {hasPreviousPolicyFields && (
                <Section
                    title={t(
                        'steps.history.previousPolicy',
                        'Existing Insurance Policies'
                    )}
                    icon={<History className="w-5 h-5" />}
                    iconColor="text-blue-600 dark:text-blue-400"
                >
                    <DynamicSectionRenderer
                        sections={PREVIOUS_POLICY_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Medical History - only show when fields are configured */}
            {hasMedicalHistoryFields && (
                <Section
                    title={t('steps.history.medicalHistory', 'Medical History')}
                    icon={<Heart className="w-5 h-5" />}
                    iconColor="text-rose-600 dark:text-rose-400"
                >
                    <DynamicSectionRenderer
                        sections={MEDICAL_HISTORY_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Medical Underwriting Note - only show when medical history section exists */}
            {hasMedicalHistoryFields && (
                <div className="bg-linear-to-r from-rose-50 to-amber-50 border border-rose-200 rounded-xl p-4 dark:from-slate-800 dark:to-slate-700 dark:border-rose-800">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5 dark:text-rose-400" />
                        <div>
                            <h4 className="font-medium text-rose-800 dark:text-rose-300">
                                {t(
                                    'steps.history.importantNote',
                                    'Important Note'
                                )}
                            </h4>
                            <p className="text-sm text-rose-700 mt-1 dark:text-rose-400">
                                {t(
                                    'steps.history.medicalDisclosureNote',
                                    'Please disclose all pre-existing medical conditions accurately. Non-disclosure may result in claim rejection. Medical examination may be required based on age and sum assured.'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Continuity Benefit Note */}
            {hasPreviousPolicyFields && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 dark:bg-slate-800 dark:border-emerald-800">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                        <svg
                            className="w-5 h-5"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                        >
                            <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                clipRule="evenodd"
                            />
                        </svg>
                        <span className="font-medium">
                            {t(
                                'steps.history.continuityBenefit',
                                'Continuity benefits may be available if you have existing life insurance policies'
                            )}
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}

export default HistoryStep
