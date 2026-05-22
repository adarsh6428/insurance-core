/**
 * HorizontalBarChart Component
 * Renders a horizontal bar chart using recharts BarChart with layout="vertical".
 */
import React from 'react'
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts'

import { useTranslation } from '@/context/LanguageContext'
import { CHART_COLORS, formatCurrencyShort } from '../../utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

export interface IHorizontalBarChartItem {
    name: string
    value: number
    color?: string
}

interface IHorizontalBarChartProps {
    data: IHorizontalBarChartItem[]
    title?: string
    height?: number
    color?: string
    valueFormatter?: (value: number) => string
}

// ============================================================================
// Custom tooltip
// ============================================================================

interface ITooltipPayload {
    name: string
    value: number
    payload: IHorizontalBarChartItem
}

const CustomTooltip: React.FC<{
    active?: boolean
    payload?: ITooltipPayload[]
    label?: string
    formatter: (v: number) => string
}> = ({ active, payload, label, formatter }) => {
    if (!active || !payload?.length) return null
    return (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md dark:border-slate-700 dark:bg-slate-800">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {label}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
                {formatter(payload[0].value)}
            </p>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const HorizontalBarChart: React.FC<IHorizontalBarChartProps> = ({
    data,
    title,
    height = 300,
    color = CHART_COLORS[2],
    valueFormatter = formatCurrencyShort,
}) => {
    const { t } = useTranslation()

    if (!data.length) {
        return (
            <div
                className="flex items-center justify-center"
                style={{ height }}
            >
                <p className="text-sm text-slate-400 dark:text-slate-500">
                    {t('ghi.charts.noData', 'No data available')}
                </p>
            </div>
        )
    }

    // Truncate long labels
    const chartData = data.map((item) => ({
        ...item,
        shortName:
            item.name.length > 20 ? `${item.name.slice(0, 18)}...` : item.name,
    }))

    return (
        <div>
            {title && (
                <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {title}
                </h4>
            )}
            <ResponsiveContainer width="100%" height={height}>
                <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 80, bottom: 5 }}
                >
                    <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-slate-200 dark:stroke-slate-700"
                    />
                    <XAxis
                        type="number"
                        tick={{ fontSize: 11 }}
                        tickFormatter={valueFormatter}
                        className="text-slate-600 dark:text-slate-400"
                    />
                    <YAxis
                        type="category"
                        dataKey="shortName"
                        tick={{ fontSize: 11 }}
                        width={75}
                        className="text-slate-600 dark:text-slate-400"
                    />
                    <Tooltip
                        content={<CustomTooltip formatter={valueFormatter} />}
                    />
                    <Bar
                        dataKey="value"
                        fill={color}
                        radius={[0, 4, 4, 0]}
                        maxBarSize={24}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    )
}
