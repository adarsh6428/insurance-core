/**
 * HRClaimsCharts Component (GTL)
 *
 * Visual claims breakdown cards showing status distribution,
 * type breakdown, and department distribution.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { IGTLClaimsAnalytics } from '../hooks/useHRAnalytics'

// ============================================================================
// Types
// ============================================================================

interface IHRClaimsChartsProps {
    analytics: IGTLClaimsAnalytics
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_COLORS: Record<string, string> = {
    FILED: 'bg-blue-500',
    UNDER_REVIEW: 'bg-purple-500',
    INVESTIGATION: 'bg-amber-500',
    APPROVED: 'bg-emerald-500',
    PAID: 'bg-green-500',
    DENIED: 'bg-rose-500',
}

const TYPE_COLORS: Record<string, string> = {
    DEATH: 'bg-slate-500',
    ADB: 'bg-rose-500',
    CI: 'bg-amber-500',
    ATPD: 'bg-violet-500',
}

// ============================================================================
// Component
// ============================================================================

export const HRClaimsCharts: React.FC<IHRClaimsChartsProps> = ({
    analytics,
}) => {
    const { t } = useTranslation()
    const total = analytics.totalClaims || 1

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Status Breakdown */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <h4 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('gtl.hrAnalytics.statusBreakdown', 'Claims by Status')}
                </h4>
                <div className="mb-3 flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                    {Object.entries(analytics.statusBreakdown).map(
                        ([status, count]) => (
                            <div
                                key={status}
                                className={`${STATUS_COLORS[status] || 'bg-slate-400'} transition-all`}
                                style={{ width: `${(count / total) * 100}%` }}
                                title={`${status}: ${count}`}
                            />
                        )
                    )}
                </div>
                <div className="space-y-1">
                    {Object.entries(analytics.statusBreakdown).map(
                        ([status, count]) => (
                            <div
                                key={status}
                                className="flex items-center justify-between text-xs"
                            >
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className={`h-2 w-2 rounded-full ${STATUS_COLORS[status] || 'bg-slate-400'}`}
                                    />
                                    <span className="text-slate-600 dark:text-slate-400">
                                        {status.replace(/_/g, ' ')}
                                    </span>
                                </div>
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                    {count}
                                </span>
                            </div>
                        )
                    )}
                </div>
            </div>

            {/* Type Breakdown */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <h4 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('gtl.hrAnalytics.typeBreakdown', 'Claims by Type')}
                </h4>
                <div className="mb-3 flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                    {Object.entries(analytics.typeBreakdown).map(
                        ([type, count]) => (
                            <div
                                key={type}
                                className={`${TYPE_COLORS[type] || 'bg-slate-400'} transition-all`}
                                style={{ width: `${(count / total) * 100}%` }}
                                title={`${type}: ${count}`}
                            />
                        )
                    )}
                </div>
                <div className="space-y-1">
                    {Object.entries(analytics.typeBreakdown).map(
                        ([type, count]) => (
                            <div
                                key={type}
                                className="flex items-center justify-between text-xs"
                            >
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className={`h-2 w-2 rounded-full ${TYPE_COLORS[type] || 'bg-slate-400'}`}
                                    />
                                    <span className="text-slate-600 dark:text-slate-400">
                                        {type}
                                    </span>
                                </div>
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                    {count}
                                </span>
                            </div>
                        )
                    )}
                </div>
            </div>
        </div>
    )
}
