/**
 * SeverityDistributionChart
 *
 * Claims by severity/amount band (SA-based brackets).
 * Horizontal bar chart using div-based rendering (no charting library).
 */
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { ISeverityBracket } from '../../services/gtlClaimsAnalyticsService'
import { CHART_COLORS, formatCurrencyShort } from '../utils/chartUtils'

import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface ISeverityDistributionChartProps {
    data: ISeverityBracket[]
}

// ============================================================================
// Component
// ============================================================================

export const SeverityDistributionChart: React.FC<
    ISeverityDistributionChartProps
> = ({ data }) => {
    const { t } = useTranslation()

    const maxCount = useMemo(() => {
        return Math.max(...data.map((d) => d.count), 1)
    }, [data])

    const totalClaims = useMemo(() => {
        return data.reduce((sum, d) => sum + d.count, 0)
    }, [data])

    if (!data.length || data.every((d) => d.count === 0)) {
        return null
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="mb-4 flex items-center justify-between">
                <MetricWithTooltip
                    metricKey="avgClaimSize"
                    label={t(
                        'gtl.claimsAnalytics.severityDistribution',
                        'Severity Distribution (SA Bands)'
                    )}
                    className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                />
                <span className="text-xs text-slate-400 dark:text-slate-500">
                    {totalClaims}{' '}
                    {t('gtl.claimsAnalytics.claimsLabel', 'claims')}
                </span>
            </div>

            <div className="space-y-3">
                {data
                    .filter((bracket) => bracket.count > 0)
                    .map((bracket, idx) => {
                        const width = (bracket.count / maxCount) * 100
                        const color = CHART_COLORS[idx % CHART_COLORS.length]

                        return (
                            <div key={bracket.bracket} className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                        {bracket.bracket}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                            {formatCurrencyShort(
                                                bracket.totalAmount
                                            )}
                                        </span>
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                            {bracket.count}
                                            <span className="ml-0.5 font-normal text-slate-400">
                                                (
                                                {bracket.percentOfTotal.toFixed(
                                                    1
                                                )}
                                                %)
                                            </span>
                                        </span>
                                    </div>
                                </div>
                                <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-700">
                                    <div
                                        className="flex h-full items-center rounded transition-all duration-500"
                                        style={{
                                            width: `${Math.max(width, 3)}%`,
                                            backgroundColor: color,
                                        }}
                                    >
                                        {width > 15 && (
                                            <span className="px-1.5 text-[10px] font-medium text-white">
                                                {bracket.count}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
            </div>

            {/* Summary chips */}
            <div className="mt-3 flex flex-wrap gap-2">
                {data
                    .filter((d) => d.count > 0)
                    .map((bracket) => (
                        <div
                            key={bracket.bracket}
                            className="flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 dark:bg-slate-700/50"
                        >
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                {bracket.bracket}
                            </span>
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                {formatCurrencyShort(bracket.totalAmount)}
                            </span>
                        </div>
                    ))}
            </div>
        </div>
    )
}
