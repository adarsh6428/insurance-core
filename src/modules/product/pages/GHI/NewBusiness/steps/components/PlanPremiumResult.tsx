/**
 * PlanPremiumResult - Inline premium result shown below CoverageConfigStep in edit view
 *
 * Displays total premium, GST, coverage-wise breakdown, and timestamp.
 */
import clsx from 'clsx'
import { ChevronDown, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import React, { useState } from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IGHIPlanPremiumSummary,
    IGHISTPRule,
} from '../../../types/ghi.types'

interface PlanPremiumResultProps {
    premium: IGHIPlanPremiumSummary
    lastCalculatedAt?: string
    isDirty: boolean
    stpResult?: 'PASS' | 'FAIL' | null
    stpFailedRules?: IGHISTPRule[]
    onViewSTPRules?: () => void
}

const formatTimestamp = (iso: string): string => {
    try {
        return new Date(iso).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    } catch {
        return iso
    }
}

export const PlanPremiumResult: React.FC<PlanPremiumResultProps> = ({
    premium,
    lastCalculatedAt,
    isDirty,
    stpResult,
    stpFailedRules,
    onViewSTPRules,
}) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)

    return (
        <div className="mt-4 rounded-xl border border-green-200 dark:border-green-800/40 bg-green-50/50 dark:bg-green-900/10">
            {/* Dirty warning */}
            {isDirty && (
                <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800/40 rounded-t-xl">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="text-xs text-amber-700 dark:text-amber-400">
                        {t(
                            'ghi.plans.coverageModified',
                            'Coverage modified — recalculate to see updated premium'
                        )}
                    </span>
                </div>
            )}

            {/* Summary bar */}
            <div className="flex flex-wrap items-center gap-6 px-4 py-3">
                <div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('ghi.plans.basePremium', 'Base Premium')}
                    </p>
                    <p className="text-base font-bold text-gray-900 dark:text-gray-100">
                        {formatCurrency(premium.basePremium)}
                    </p>
                </div>
                <div className="text-gray-300 dark:text-gray-600">+</div>
                <div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('ghi.plans.gst', 'GST')}
                    </p>
                    <p className="text-base font-semibold text-gray-700 dark:text-gray-300">
                        {formatCurrency(premium.gstAmount)}
                    </p>
                </div>
                <div className="text-gray-300 dark:text-gray-600">=</div>
                <div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('ghi.plans.totalPremium', 'Total Premium')}
                    </p>
                    <p className="text-lg font-bold text-green-700 dark:text-green-400">
                        {formatCurrency(premium.finalPremium)}
                    </p>
                </div>

                {/* STP Badge */}
                {stpResult && (
                    <div className="flex items-center gap-2 ml-auto">
                        <span
                            className={clsx(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                stpResult === 'PASS'
                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                            )}
                        >
                            {stpResult === 'PASS' ? (
                                <CheckCircle2 className="w-3 h-3" />
                            ) : (
                                <XCircle className="w-3 h-3" />
                            )}
                            STP {stpResult}
                        </span>
                        {stpResult === 'FAIL' &&
                            stpFailedRules &&
                            stpFailedRules.length > 0 &&
                            onViewSTPRules && (
                                <button
                                    type="button"
                                    onClick={onViewSTPRules}
                                    className="text-[10px] text-primary-600 dark:text-primary-400 hover:underline"
                                >
                                    {t('ghi.plans.viewRules', 'View Rules')} (
                                    {stpFailedRules.length})
                                </button>
                            )}
                    </div>
                )}

                {lastCalculatedAt && !stpResult && (
                    <p className="text-[11px] text-gray-400 dark:text-gray-500 ml-auto">
                        {t('ghi.plans.calculatedAt', 'Calculated at')}{' '}
                        {formatTimestamp(lastCalculatedAt)}
                    </p>
                )}
                {lastCalculatedAt && stpResult && (
                    <p className="text-[11px] text-gray-400 dark:text-gray-500">
                        {formatTimestamp(lastCalculatedAt)}
                    </p>
                )}
            </div>

            {/* Coverage breakdown (expandable) */}
            {premium.coveragePremiums.length > 0 && (
                <>
                    <button
                        type="button"
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="flex items-center gap-1 px-4 py-2 text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 w-full border-t border-green-200/50 dark:border-green-800/30"
                    >
                        <ChevronDown
                            className={clsx(
                                'w-3.5 h-3.5 transition-transform',
                                isExpanded && 'rotate-180'
                            )}
                        />
                        {t(
                            'ghi.plans.coverageBreakdown',
                            'Coverage-wise Breakdown'
                        )}
                        <span className="text-gray-400 ml-1">
                            ({premium.coveragePremiums.length})
                        </span>
                    </button>

                    {isExpanded && (
                        <div className="px-4 pb-3">
                            <div className="space-y-1">
                                {premium.coveragePremiums.map((cov) => (
                                    <div
                                        key={cov.coverageCode}
                                        className="flex items-center justify-between py-1 text-xs"
                                    >
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {cov.coverageName}
                                            <span className="text-gray-400 dark:text-gray-500 ml-1">
                                                ({cov.coverageCode})
                                            </span>
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-gray-100">
                                            {formatCurrency(cov.premium)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
