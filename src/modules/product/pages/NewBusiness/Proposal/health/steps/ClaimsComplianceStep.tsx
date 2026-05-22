/**
 * ClaimsComplianceStep — Step 5 of Health Proposal Wizard
 *
 * Sections:
 *   - Claims History (CLAIMSCOMPLIANCESECTION — claims repeater + approached other insurer)
 *   - FATCA Declaration (FATCASECTION — tax residency, TIN, US citizen)
 */
import React, { useCallback, useMemo } from 'react'
import { AlertCircle, ClipboardList, Globe } from 'lucide-react'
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

interface ClaimsComplianceStepProps {
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

const CLAIMS_SECTION_KEY = 'CLAIMSCOMPLIANCESECTION'

export const ClaimsComplianceStep: React.FC<ClaimsComplianceStepProps> = ({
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

    const claimsFields = useMemo(
        () => (config ? getSectionFields(CLAIMS_SECTION_KEY) : []),
        [config, getSectionFields]
    )
    const fatcaFields = useMemo(
        () => (config ? getSectionFields('FATCASECTION') : []),
        [config, getSectionFields]
    )

    const hasClaimsFields = claimsFields.length > 0
    const hasFatcaFields = fatcaFields.length > 0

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
    if (!hasClaimsFields && !hasFatcaFields) return null

    return (
        <div className="space-y-4">
            <StepHeader
                title={t(
                    'proposal.steps.claimsCompliance',
                    'Claims & Compliance'
                )}
                subtitle={t(
                    'proposal.steps.claimsComplianceSubtitle',
                    'Claims history, insurer declarations, and tax compliance'
                )}
            />

            {/* Claims History + Approached Other Insurer */}
            {hasClaimsFields && (
                <Section
                    title={t(
                        'proposal.sections.claimsHistory',
                        'Claims & Insurer History'
                    )}
                    subtitle={t(
                        'proposal.sections.claimsHistorySubtitle',
                        'Previous claims and interactions with other insurers'
                    )}
                    icon={<ClipboardList className="w-5 h-5" />}
                    iconColor="text-orange-600 dark:text-orange-400"
                >
                    <DynamicSectionRenderer
                        sections={CLAIMS_SECTION_KEY}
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
            )}

            {/* Warning Banner — shown when claims history or approached other insurer */}
            {hasClaimsFields &&
                (values.PP_HASCLAIMHISTORY === 'Y' ||
                    values.PP_APPROACHEDOTHER === 'Y') && (
                    <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 dark:bg-slate-800 dark:border-primary-800">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-primary-600 shrink-0 mt-0.5 dark:text-primary-400" />
                            <div>
                                <h4 className="font-medium text-primary-800 dark:text-primary-300">
                                    {t(
                                        'steps.history.importantNote',
                                        'Important Note'
                                    )}
                                </h4>
                                <p className="text-sm text-primary-700 mt-1 dark:text-primary-400">
                                    {t(
                                        'steps.history.importantNoteText',
                                        'Claims history and previous proposal status may affect premium rates and acceptance. Please ensure all information provided is accurate and complete.'
                                    )}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

            {/* FATCA Declaration */}
            {hasFatcaFields && (
                <Section
                    title={t('proposal.sections.fatca', 'FATCA Declaration')}
                    subtitle={t(
                        'proposal.sections.fatcaSubtitle',
                        'Foreign Account Tax Compliance Act declarations'
                    )}
                    icon={<Globe className="w-5 h-5" />}
                    iconColor="text-blue-600 dark:text-blue-400"
                >
                    <DynamicSectionRenderer
                        sections="FATCASECTION"
                        values={values}
                        onChange={handleFieldChange}
                        columns={3}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        nestedYesNoMode
                    />
                </Section>
            )}
        </div>
    )
}
