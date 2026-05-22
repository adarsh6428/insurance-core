/**
 * TrendLineChart
 *
 * Simple trend line chart using div-based rendering (no charting library).
 * Shows monthly claim trend and cumulative claims as a connected-dot chart.
 */
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { IMonthlyTrendItem } from '../../../services/gtlClaimsAnalyticsService'
import { formatCurrencyShort } from '../../utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

interface ITrendLineChartProps {
    data: IMonthlyTrendItem[]
}

// ============================================================================
// Helpers
// ============================================================================

const MONTH_NAMES = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
]

function formatMonthLabel(monthKey: string): string {
    const parts = monthKey.split('-')
    if (parts.length !== 2) return monthKey
    const monthIdx = parseInt(parts[1], 10) - 1
    const year = parts[0].slice(2)
    return `${MONTH_NAMES[monthIdx] || parts[1]}'${year}`
}

// ============================================================================
// Component
// ============================================================================

export const TrendLineChart: React.FC<ITrendLineChartProps> = ({ data }) => {
    const { t } = useTranslation()

    const { maxCount, maxAmount } = useMemo(() => {
        return {
            maxCount: Math.max(...data.map((d) => d.claimsCount), 1),
            maxAmount: Math.max(...data.map((d) => d.paidAmount), 1),
        }
    }, [data])

    if (!data.length) {
        return (
            <div className="flex items-center justify-center py-12">
                <p className="text-sm text-slate-400 dark:text-slate-500">
                    {t(
                        'gtl.claimsAnalytics.noTrendData',
                        'No trend data available'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h4 className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('gtl.claimsAnalytics.monthlyTrend', 'Monthly Claims Trend')}
            </h4>
            <p className="mb-4 text-xs text-slate-400 dark:text-slate-500">
                {t(
                    'gtl.claimsAnalytics.trendSubtitle',
                    'Claims count and paid amount by month'
                )}
            </p>

            {/* Legend */}
            <div className="mb-3 flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                    <div className="h-2.5 w-4 rounded bg-blue-500" />
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {t('gtl.claimsAnalytics.claimsCount', 'Claims Count')}
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="h-2.5 w-4 rounded bg-emerald-500" />
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {t('gtl.claimsAnalytics.paidAmount', 'Paid Amount')}
                    </span>
                </div>
            </div>

            {/* Chart area - dual bar chart */}
            <div className="space-y-2">
                {data.map((item) => {
                    const countWidth = (item.claimsCount / maxCount) * 100
                    const amountWidth = (item.paidAmount / maxAmount) * 100

                    return (
                        <div key={item.month} className="group">
                            <div className="mb-0.5 flex items-center justify-between">
                                <span className="w-12 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                                    {formatMonthLabel(item.month)}
                                </span>
                                <div className="flex items-center gap-3 text-[10px]">
                                    <span className="text-blue-600 dark:text-blue-400">
                                        {item.claimsCount} claims
                                    </span>
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                        {formatCurrencyShort(item.paidAmount)}
                                    </span>
                                </div>
                            </div>

                            {/* Claims count bar */}
                            <div className="mb-0.5 h-3 w-full rounded bg-slate-100 dark:bg-slate-700">
                                <div
                                    className="flex h-full items-center rounded bg-blue-500 transition-all duration-500"
                                    style={{
                                        width: `${Math.max(countWidth, 2)}%`,
                                    }}
                                >
                                    {countWidth > 12 && (
                                        <span className="px-1 text-[9px] font-medium text-white">
                                            {item.claimsCount}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Paid amount bar */}
                            <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-700">
                                <div
                                    className="flex h-full items-center rounded bg-emerald-500 transition-all duration-500"
                                    style={{
                                        width: `${Math.max(amountWidth, 2)}%`,
                                    }}
                                >
                                    {amountWidth > 15 && (
                                        <span className="px-1 text-[9px] font-medium text-white">
                                            {formatCurrencyShort(
                                                item.paidAmount
                                            )}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
