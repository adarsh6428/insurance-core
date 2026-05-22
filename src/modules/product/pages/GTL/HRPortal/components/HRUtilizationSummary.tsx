/**
 * HRUtilizationSummary Component (GTL)
 *
 * Summary card showing claim amounts, settlement ratio,
 * and average turnaround time.
 */
import { IndianRupee, Clock, Percent } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IGTLClaimsAnalytics } from '../hooks/useHRAnalytics'

// ============================================================================
// Types
// ============================================================================

interface IHRUtilizationSummaryProps {
    analytics: IGTLClaimsAnalytics
}

// ============================================================================
// Component
// ============================================================================

export const HRUtilizationSummary: React.FC<IHRUtilizationSummaryProps> = ({
    analytics,
}) => {
    const { t } = useTranslation()

    const settlementRate =
        analytics.totalClaimedAmount > 0
            ? Math.round(
                  (analytics.totalSettledAmount /
                      analytics.totalClaimedAmount) *
                      100
              )
            : 0

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('gtl.hrAnalytics.utilization', 'Claims Utilization Summary')}
            </h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <IndianRupee className="h-3.5 w-3.5" />
                        {t('gtl.hrAnalytics.totalClaimed', 'Total Claimed')}
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                        {formatAmount(analytics.totalClaimedAmount)}
                    </p>
                </div>
                <div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <IndianRupee className="h-3.5 w-3.5" />
                        {t('gtl.hrAnalytics.totalSettled', 'Total Settled')}
                    </div>
                    <p className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {formatAmount(analytics.totalSettledAmount)}
                    </p>
                </div>
                <div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Percent className="h-3.5 w-3.5" />
                        {t('gtl.hrAnalytics.settlementRate', 'Settlement Rate')}
                    </div>
                    <p className="mt-1 text-sm font-bold text-blue-600 dark:text-blue-400">
                        {settlementRate}%
                    </p>
                </div>
                <div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        {t('gtl.hrAnalytics.avgTAT', 'Avg. Turnaround')}
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                        {analytics.avgTurnaroundDays}{' '}
                        {t('gtl.hrAnalytics.days', 'days')}
                    </p>
                </div>
            </div>
        </div>
    )
}
