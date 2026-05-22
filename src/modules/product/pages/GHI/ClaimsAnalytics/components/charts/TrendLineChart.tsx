/**
 * TrendLineChart
 *
 * Monthly claims trend line chart using Recharts.
 * Dual Y-axis: left (count), right (amount in lakhs).
 * Two lines: Claims Count (blue) and Paid Amount (green).
 */
import React from 'react'
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyShort } from '../../../utils/chartUtils'
import type { IMonthlyTrendItem } from '../../../services/ghiClaimsAnalyticsService'

// ============================================================================
// Types
// ============================================================================

interface ITrendLineChartProps {
    data: IMonthlyTrendItem[]
    height?: number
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
    // monthKey format: YYYY-MM
    const parts = monthKey.split('-')
    if (parts.length !== 2) return monthKey
    const monthIdx = parseInt(parts[1], 10) - 1
    const year = parts[0].slice(2) // Last 2 digits
    return `${MONTH_NAMES[monthIdx] || parts[1]}'${year}`
}

// ============================================================================
// Custom tooltip
// ============================================================================

interface ITooltipPayload {
    name: string
    value: number
    color: string
    dataKey: string
}

const CustomTooltip: React.FC<{
    active?: boolean
    payload?: ITooltipPayload[]
    label?: string
}> = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md dark:border-slate-700 dark:bg-slate-800">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-1">
                {label ? formatMonthLabel(label) : ''}
            </p>
            {payload.map((entry) => (
                <p
                    key={entry.dataKey}
                    className="text-xs text-slate-600 dark:text-slate-400"
                >
                    <span style={{ color: entry.color }}>●</span> {entry.name}:{' '}
                    {entry.dataKey === 'paidAmount'
                        ? formatCurrencyShort(entry.value)
                        : entry.value}
                </p>
            ))}
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const TrendLineChart: React.FC<ITrendLineChartProps> = ({
    data,
    height = 280,
}) => {
    const { t } = useTranslation()

    if (!data.length) {
        return (
            <div
                className="flex items-center justify-center"
                style={{ height }}
            >
                <p className="text-sm text-slate-400 dark:text-slate-500">
                    {t('ghi.charts.noTrendData', 'No trend data available')}
                </p>
            </div>
        )
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h4 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('ghi.analytics.monthlyTrend', 'Monthly Claims Trend')}
            </h4>
            <ResponsiveContainer width="100%" height={height}>
                <LineChart
                    data={data}
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                    <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-slate-200 dark:stroke-slate-700"
                    />
                    <XAxis
                        dataKey="month"
                        tickFormatter={formatMonthLabel}
                        tick={{ fontSize: 11 }}
                        className="text-slate-600 dark:text-slate-400"
                    />
                    <YAxis
                        yAxisId="left"
                        tick={{ fontSize: 11 }}
                        className="text-slate-600 dark:text-slate-400"
                        label={{
                            value: 'Count',
                            angle: -90,
                            position: 'insideLeft',
                            fontSize: 10,
                        }}
                    />
                    <YAxis
                        yAxisId="right"
                        orientation="right"
                        tickFormatter={formatCurrencyShort}
                        tick={{ fontSize: 11 }}
                        className="text-slate-600 dark:text-slate-400"
                        label={{
                            value: 'Amount',
                            angle: 90,
                            position: 'insideRight',
                            fontSize: 10,
                        }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                    <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="claimsCount"
                        name="Claims Count"
                        stroke="#3B82F6"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                    />
                    <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="paidAmount"
                        name="Paid Amount"
                        stroke="#10B981"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    )
}
