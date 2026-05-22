/**
 * BankDetailsStep — Step 3 of Health Proposal Wizard
 *
 * Bank account repeater with "is primary" toggle.
 * Uses DynamicSectionRenderer which auto-detects BANKREPEATER
 * and renders DynamicRepeater with child fields.
 */
import React, { useCallback, useMemo } from 'react'
import { Building2, Info } from 'lucide-react'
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

interface BankDetailsStepProps {
    formData: Record<string, unknown>
    updateFormData: (updates: Record<string, unknown>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

const SECTION_KEY = 'BANKDETAILSSECTION'

export const BankDetailsStep: React.FC<BankDetailsStepProps> = ({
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

    // Repeater data from formData.repeaters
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
                title={t('proposal.steps.bankDetails', 'Bank Details')}
                subtitle={t(
                    'proposal.steps.bankDetailsSubtitle',
                    'Add bank accounts for premium payment and claim settlement'
                )}
            />

            <Section
                title={t('proposal.sections.bankDetails', 'Bank Details')}
                subtitle={t(
                    'proposal.sections.bankDetailsSubtitle',
                    'You can add multiple bank accounts and mark one as primary'
                )}
                icon={<Building2 className="w-5 h-5" />}
                iconColor="text-emerald-600 dark:text-emerald-400"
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
                />
            </Section>

            {/* Info Banner */}
            {!readOnly && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 dark:bg-slate-800 dark:border-emerald-800">
                    <div className="flex items-start gap-3">
                        <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 dark:text-emerald-400" />
                        <div>
                            <h4 className="font-medium text-emerald-800 dark:text-emerald-300">
                                {t(
                                    'proposal.bankInfo.title',
                                    'Bank Account Information'
                                )}
                            </h4>
                            <p className="text-sm text-emerald-700 mt-1 dark:text-emerald-400">
                                {t(
                                    'proposal.bankInfo.text',
                                    'The primary bank account will be used for claim settlements and premium refunds. Ensure the account details are accurate and belong to the proposer.'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
