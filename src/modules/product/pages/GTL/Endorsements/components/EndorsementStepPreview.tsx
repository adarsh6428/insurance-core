/**
 * EndorsementStepPreview - Review endorsement before submission
 * Shows member changes, validation status, and premium impact summary
 */
import { clsx } from 'clsx'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type {
    IGTLEndorsementMember,
    IGTLEndorsementPremiumImpact,
} from '../../services/gtlEndorsementService'
import type { GTLEndorsementType } from '../../types/gtl.types'
import { GTL_ENDORSEMENT_TYPE_LABELS } from '../hooks/useGTLEndorsement'

import { EndorsementPremiumPreview } from './EndorsementPremiumPreview'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementStepPreviewProps {
    selectedType: GTLEndorsementType | null
    effectiveDate: string
    members: IGTLEndorsementMember[]
    premiumImpact: IGTLEndorsementPremiumImpact | null
    isLoading: boolean
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementStepPreview: React.FC<IEndorsementStepPreviewProps> = ({
    selectedType,
    effectiveDate,
    members,
    premiumImpact,
    isLoading,
}) => {
    const { t } = useTranslation()

    const membersWithErrors = members.filter(
        (m) => m.validationErrors && m.validationErrors.length > 0
    )
    const hasValidationIssues = membersWithErrors.length > 0

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('gtl.endorsement.type', 'Type')}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                        {selectedType
                            ? GTL_ENDORSEMENT_TYPE_LABELS[selectedType]
                            : '-'}
                    </p>
                </div>
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('gtl.endorsement.effectiveDate', 'Effective Date')}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                        {effectiveDate || '-'}
                    </p>
                </div>
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('gtl.endorsement.memberCount', 'Members')}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                        {members.length}
                    </p>
                </div>
            </div>

            {/* Validation Status */}
            <div
                className={clsx(
                    'flex items-center gap-2 p-3 rounded-lg border',
                    hasValidationIssues
                        ? 'bg-rose-50 dark:bg-rose-900/10 border-rose-200 dark:border-rose-800'
                        : 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800'
                )}
            >
                {hasValidationIssues ? (
                    <>
                        <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                        <span className="text-sm text-rose-700 dark:text-rose-400">
                            {t(
                                'gtl.endorsement.validationIssues',
                                '{{count}} member(s) have validation issues'
                            ).replace(
                                '{{count}}',
                                String(membersWithErrors.length)
                            )}
                        </span>
                    </>
                ) : (
                    <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        <span className="text-sm text-emerald-700 dark:text-emerald-400">
                            {t(
                                'gtl.endorsement.validationPassed',
                                'All members validated successfully'
                            )}
                        </span>
                    </>
                )}
            </div>

            {/* Premium Impact */}
            <EndorsementPremiumPreview
                premiumImpact={premiumImpact}
                isLoading={isLoading}
            />

            {/* Members Summary */}
            {members.length > 0 && (
                <div>
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        {t('gtl.endorsement.memberSummary', 'Members Summary')}
                    </h4>
                    <div className="space-y-1">
                        {members.map((m) => (
                            <div
                                key={m.serialNo}
                                className="flex items-center justify-between py-1.5 text-sm"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="text-gray-700 dark:text-gray-300">
                                        {m.serialNo}.{' '}
                                        {m.memberData.insuredName ||
                                            t(
                                                'gtl.endorsement.unnamed',
                                                'Unnamed'
                                            )}
                                    </span>
                                    {m.memberData.sumAssured ? (
                                        <span className="text-xs text-gray-400 dark:text-gray-500">
                                            SA:{' '}
                                            {formatAmount(
                                                m.memberData.sumAssured
                                            )}
                                        </span>
                                    ) : null}
                                </div>
                                <span
                                    className={clsx(
                                        'text-xs px-2 py-0.5 rounded-full font-medium',
                                        m.action === 'ADD'
                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                            : m.action === 'DELETE'
                                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                                              : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                    )}
                                >
                                    {m.action}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
