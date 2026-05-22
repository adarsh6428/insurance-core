/**
 * NomineeSection — NOMINEEDETAILSSECTION + APPOINTEESECTION + Total Share bar
 * Renders nominee repeater with per-insured scoping, appointee for minors,
 * and a live total nominee share summary bar (green=100%, amber=incomplete)
 */
import React from 'react'
import { UserCheck, UserPlus, CheckCircle, AlertCircle } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Section, DynamicSectionRenderer } from '../../../../Shared/components'
import type { NomineeSectionProps } from './types'

const NOMINEE_SECTION = 'NOMINEEDETAILSSECTION'
const APPOINTEE_SECTION = 'APPOINTEESECTION'

export const NomineeSection: React.FC<NomineeSectionProps> = ({
    values,
    onChange,
    errorFields,
    readOnly,
    nomineeRepeaterProps,
    appointeeRepeaterProps,
    hasAppointeeSection,
    appointeeSectionKey,
    hasMinorNominee,
    nomineeRecords,
}) => {
    const { t } = useTranslation()

    // Compute share total
    const totalShare = nomineeRecords.reduce(
        (sum, r) => sum + (parseFloat(r.NOMINEESHARE) || 0),
        0
    )
    const isShareValid = Math.abs(totalShare - 100) < 0.01
    const hasNominees = nomineeRecords.length > 0

    return (
        <>
            {/* Nominee Details */}
            <Section
                title={t(
                    'proposal.sections.NOMINEEDETAILSSECTION',
                    'Nominee Details'
                )}
                subtitle={t(
                    'proposal.sections.nomineeSubtitle',
                    'Beneficiaries who will receive the policy benefits'
                )}
                icon={<UserCheck className="w-5 h-5" />}
                iconColor="text-cyan-600 dark:text-cyan-400"
                collapsible
            >
                <DynamicSectionRenderer
                    sections={NOMINEE_SECTION}
                    values={values}
                    onChange={onChange}
                    columns={4}
                    errorFields={errorFields}
                    readOnly={readOnly}
                    includeParentedFields
                    repeaters={nomineeRepeaterProps.repeaters}
                    onRepeaterChange={nomineeRepeaterProps.onRepeaterChange}
                />
            </Section>

            {/* Total Nominee Share Bar */}
            {hasNominees && (
                <div
                    className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-colors ${
                        isShareValid
                            ? 'bg-gradient-to-r from-emerald-50 to-emerald-50/50 dark:from-emerald-900/20 dark:to-emerald-900/10 border-emerald-200 dark:border-emerald-800'
                            : 'bg-gradient-to-r from-amber-50 to-amber-50/50 dark:from-amber-900/20 dark:to-amber-900/10 border-amber-200 dark:border-amber-800'
                    }`}
                >
                    <div className="flex items-center gap-2">
                        {isShareValid ? (
                            <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        )}
                        <span
                            className={`font-medium text-sm ${
                                isShareValid
                                    ? 'text-emerald-800 dark:text-emerald-200'
                                    : 'text-amber-800 dark:text-amber-200'
                            }`}
                        >
                            {t(
                                'proposal.totalNomineeShare',
                                'Total Nominee Share'
                            )}
                        </span>
                        {!isShareValid && totalShare > 0 && (
                            <span className="text-xs text-amber-600 dark:text-amber-400">
                                ({t('proposal.mustEqual100', 'must equal 100%')}
                                )
                            </span>
                        )}
                    </div>
                    <span
                        className={`text-lg font-bold font-display tabular-nums ${
                            isShareValid
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-amber-700 dark:text-amber-300'
                        }`}
                    >
                        {totalShare.toFixed(2)}%
                    </span>
                </div>
            )}

            {/* Appointee — only if a nominee is under 18 */}
            {hasAppointeeSection &&
                appointeeSectionKey &&
                hasMinorNominee &&
                appointeeRepeaterProps && (
                    <Section
                        title={t(
                            'proposal.sections.APPOINTEESECTION',
                            'Appointee Details'
                        )}
                        subtitle={t(
                            'proposal.sections.appointeeSubtitle',
                            'Required when nominee is a minor (under 18 years)'
                        )}
                        icon={<UserPlus className="w-5 h-5" />}
                        iconColor="text-teal-600 dark:text-teal-400"
                        collapsible
                    >
                        <DynamicSectionRenderer
                            sections={APPOINTEE_SECTION}
                            values={values}
                            onChange={onChange}
                            columns={4}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            includeParentedFields
                            repeaters={appointeeRepeaterProps.repeaters}
                            onRepeaterChange={
                                appointeeRepeaterProps.onRepeaterChange
                            }
                        />
                    </Section>
                )}
        </>
    )
}
