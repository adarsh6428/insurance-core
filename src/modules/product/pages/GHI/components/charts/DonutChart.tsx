/**
 * DonutChart Component
 * Renders a donut/pie chart using recharts PieChart.
 */
import React from 'react'
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts'

import { useTranslation } from '@/context/LanguageContext'
import { CHART_COLORS, formatCurrencyShort } from '../../utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

export interface IDonutChartItem {
    name: string
    value: number
    color?: string
}

interface IDonutChartProps {
    data: IDonutChartItem[]
    title?: string
    height?: number
    valueFormatter?: (value: number) => string
    showLegend?: boolean
    innerRadius?: number
    outerRadius?: number
}

// ============================================================================
// Custom tooltip
// ============================================================================

interface ITooltipPayload {
    name: string
    value: number
    payload: IDonutChartItem
}

const CustomTooltip: React.FC<{
    active?: boolean
    payload?: ITooltipPayload[]
    formatter: (v: number) => string
}> = ({ active, payload, formatter }) => {
    if (!active || !payload?.length) return null
    const item = payload[0]
    return (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md dark:border-slate-700 dark:bg-slate-800">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {item.name}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
                {formatter(item.value)}
            </p>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const DonutChart: React.FC<IDonutChartProps> = ({
    data,
    title,
    height = 280,
    valueFormatter = formatCurrencyShort,
    showLegend = true,
    innerRadius = 55,
    outerRadius = 90,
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

    return (
        <div>
            {title && (
                <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {title}
                </h4>
            )}
            <ResponsiveContainer width="100%" height={height}>
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        innerRadius={innerRadius}
                        outerRadius={outerRadius}
                        paddingAngle={2}
                        dataKey="value"
                        nameKey="name"
                    >
                        {data.map((entry, idx) => (
                            <Cell
                                key={`cell-${entry.name}`}
                                fill={
                                    entry.color ||
                                    CHART_COLORS[idx % CHART_COLORS.length]
                                }
                            />
                        ))}
                    </Pie>
                    <Tooltip
                        content={<CustomTooltip formatter={valueFormatter} />}
                    />
                    {showLegend && (
                        <Legend
                            verticalAlign="bottom"
                            iconType="circle"
                            iconSize={8}
                            wrapperStyle={{ fontSize: '12px' }}
                        />
                    )}
                </PieChart>
            </ResponsiveContainer>
        </div>
    )
}
