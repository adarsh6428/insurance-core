/**
 * SeverityDistributionChart
 *
 * Displays claims severity distribution across 6 brackets
 * using VerticalBarChart with a color gradient.
 */
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { VerticalBarChart } from '../../components/charts/VerticalBarChart'
import { CHART_COLORS, formatCurrencyShort } from '../../utils/chartUtils'
import type { ISeverityBracket } from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface ISeverityDistributionChartProps {
    data: ISeverityBracket[]
    height?: number
}

// ============================================================================
// Component
// ============================================================================

export const SeverityDistributionChart: React.FC<
    ISeverityDistributionChartProps
> = ({ data, height = 280 }) => {
    const { t } = useTranslation()

    const chartData = useMemo(() => {
        return data.map((bracket, idx) => ({
            name: bracket.bracket,
            value: bracket.count,
            totalAmount: bracket.totalAmount,
            color: CHART_COLORS[idx % CHART_COLORS.length],
        }))
    }, [data])

    if (!data.length || data.every((d) => d.count === 0)) {
        return null
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <MetricWithTooltip
                metricKey="severityDistribution"
                label={t(
                    'ghi.analytics.severityDistribution',
                    'Severity Distribution'
                )}
                className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300"
            />
            <VerticalBarChart
                data={chartData}
                height={height}
                valueFormatter={(v) => String(v)}
            />
            {/* Amount summary below chart */}
            <div className="mt-3 flex flex-wrap gap-2">
                {data
                    .filter((d) => d.count > 0)
                    .map((bracket) => (
                        <div
                            key={bracket.bracket}
                            className="flex items-center gap-1.5 rounded-full bg-slate-50 dark:bg-slate-700/50 px-2.5 py-1"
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
