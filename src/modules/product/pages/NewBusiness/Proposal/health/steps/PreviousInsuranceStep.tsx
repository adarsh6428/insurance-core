/**
 * PreviousInsuranceStep — Step 4 of Health Proposal Wizard
 *
 * PREVIOUSPOLICYSECTION:
 *   PP_EXISTINGPOLICY toggle → PP_POLICYREPEATER (insurer, policy#, expiry, SI, claims)
 *   PP_PORTABILITY, PP_CONTCOVYEARS, PP_CUMBONUS (under PP_EXISTINGPOLICY)
 */
import React, { useCallback, useMemo } from 'react'
import { FileText, Info, CheckCircle } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { RepeaterRecord } from '../../../Shared/components'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'

interface PreviousInsuranceStepProps {
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

const SECTION_KEY = 'PREVIOUSPOLICYSECTION'

export const PreviousInsuranceStep: React.FC<PreviousInsuranceStepProps> = ({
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

    const repeaters = useMemo(
        () => (formData.repeaters as Record<string, RepeaterRecord[]>) || {},
        [formData.repeaters]
    )

    const handleRepeaterChange = useCallback(
        (keyword: string, records: RepeaterRecord[]) => {
            updateFormData({ repeaters: { [keyword]: records } })
        },
        [updateFormData]
    )

    if (!config) return <ConfigLoadingSpinner />
    if (sectionFields.length === 0) return null

    return (
        <div className="space-y-4">
            <StepHeader
                title={t(
                    'proposal.steps.previousInsurance',
                    'Previous Insurance'
                )}
                subtitle={t(
                    'proposal.steps.previousInsuranceSubtitle',
                    'Existing health insurance policies and portability details'
                )}
            />

            <Section
                title={t(
                    'proposal.sections.previousPolicy',
                    'Previous Policy Details'
                )}
                subtitle={t(
                    'proposal.sections.previousPolicySubtitle',
                    'Details of existing health insurance coverage'
                )}
                icon={<FileText className="w-5 h-5" />}
                iconColor="text-amber-600 dark:text-amber-400"
            >
                <DynamicSectionRenderer
                    sections={SECTION_KEY}
                    values={values}
                    onChange={handleFieldChange}
                    columns={4}
                    errorFields={errorFields}
                    readOnly={readOnly}
                    repeaters={repeaters}
                    onRepeaterChange={handleRepeaterChange}
                    nestedYesNoMode
                />
            </Section>

            {/* Portability Info — shown when existing policy = Y */}
            {values.PP_EXISTINGPOLICY === 'Y' && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 dark:bg-slate-800 dark:border-blue-800">
                    <div className="flex items-start gap-3">
                        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5 dark:text-blue-400" />
                        <div>
                            <h4 className="font-medium text-blue-800 dark:text-blue-300">
                                {t(
                                    'proposal.portabilityInfo.title',
                                    'Portability Benefits'
                                )}
                            </h4>
                            <p className="text-sm text-blue-700 mt-1 dark:text-blue-400">
                                {t(
                                    'proposal.portabilityInfo.text',
                                    'Existing policy holders may be eligible for portability benefits including waiting period credit and cumulative bonus transfer. Ensure previous policy details are accurate for seamless processing.'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* No Previous Policy — green confirmation */}
            {values.PP_EXISTINGPOLICY === 'N' && !readOnly && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 dark:bg-slate-800 dark:border-green-800">
                    <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-medium">
                            {t(
                                'proposal.noPreviousPolicy',
                                'Fresh policy — no previous insurance history to declare'
                            )}
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}
