/**
 * MortalityAnalysisPanel
 *
 * GTL-specific: Age-band mortality analysis, occupation class mortality
 * breakdown, and comparison to industry standard mortality table.
 * Uses div-based horizontal bar chart (no charting library).
 */
import { Activity, Users } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { IChartDataItem } from '../../services/gtlClaimsAnalyticsService'
import { CHART_COLORS } from '../utils/chartUtils'

import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IMortalityAnalysisPanelProps {
    byAgeBand: IChartDataItem[]
    byOccupationClass: IChartDataItem[]
    overallPM: number
}

// Industry standard mortality rates per mille by age band (approximate LIC table)
const INDUSTRY_MORTALITY: Record<string, number> = {
    '18-25': 0.8,
    '26-35': 1.0,
    '36-45': 1.8,
    '46-55': 3.5,
    '56-60': 5.5,
    '60+': 8.0,
}

// ============================================================================
// Sub-components
// ============================================================================

const MortalityBar: React.FC<{
    label: string
    value: number
    maxValue: number
    count?: number
    industryRate?: number
    color: string
}> = ({ label, value, maxValue, count, industryRate, color }) => {
    const width = maxValue > 0 ? Math.max((value / maxValue) * 100, 2) : 0
    const industryWidth =
        industryRate && maxValue > 0
            ? Math.max((industryRate / maxValue) * 100, 2)
            : 0

    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {label}
                </span>
                <div className="flex items-center gap-2">
                    {count !== undefined && (
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            {count} death{count !== 1 ? 's' : ''}
                        </span>
                    )}
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {value.toFixed(2)}/1000
                    </span>
                </div>
            </div>
            <div className="relative h-5 w-full rounded bg-slate-100 dark:bg-slate-700">
                {/* Actual bar */}
                <div
                    className="absolute left-0 top-0 h-full rounded transition-all duration-500"
                    style={{ width: `${width}%`, backgroundColor: color }}
                />
                {/* Industry benchmark marker */}
                {industryRate !== undefined && industryWidth > 0 && (
                    <div
                        className="absolute top-0 h-full w-0.5 bg-slate-900/40 dark:bg-white/40"
                        style={{ left: `${Math.min(industryWidth, 100)}%` }}
                        title={`Industry: ${industryRate.toFixed(2)}/1000`}
                    />
                )}
            </div>
        </div>
    )
}

// ============================================================================
// Component
// ============================================================================

export const MortalityAnalysisPanel: React.FC<IMortalityAnalysisPanelProps> = ({
    byAgeBand,
    byOccupationClass,
    overallPM,
}) => {
    const { t } = useTranslation()

    // Find max value for consistent bar scaling
    const maxAgeBandValue = useMemo(() => {
        const allValues = [
            ...byAgeBand.map((d) => d.value),
            ...Object.values(INDUSTRY_MORTALITY),
        ]
        return Math.max(...allValues, 1)
    }, [byAgeBand])

    const maxOccClassValue = useMemo(() => {
        return Math.max(...byOccupationClass.map((d) => d.value), 1)
    }, [byOccupationClass])

    if (byAgeBand.length === 0 && byOccupationClass.length === 0) return null

    return (
        <div className="space-y-4">
            {/* Age-band mortality */}
            {byAgeBand.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-50 dark:bg-rose-900/30">
                                <Activity className="h-3 w-3 text-rose-500" />
                            </div>
                            <MetricWithTooltip
                                metricKey="mortalityRate"
                                label={t(
                                    'gtl.claimsAnalytics.ageBandMortality',
                                    'Mortality by Age Band'
                                )}
                                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                            />
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {t('gtl.claimsAnalytics.overallRate', 'Overall')}:{' '}
                            {overallPM.toFixed(2)}/1000
                        </span>
                    </div>

                    {/* Legend */}
                    <div className="mb-3 flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                            <div className="h-2.5 w-4 rounded bg-blue-500" />
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                {t('gtl.claimsAnalytics.actual', 'Actual')}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="h-4 w-0.5 bg-slate-900/40 dark:bg-white/40" />
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.claimsAnalytics.industryBenchmark',
                                    'Industry benchmark'
                                )}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {byAgeBand.map((item, idx) => (
                            <MortalityBar
                                key={item.name}
                                label={item.name}
                                value={item.value}
                                count={item.count}
                                maxValue={maxAgeBandValue}
                                industryRate={INDUSTRY_MORTALITY[item.name]}
                                color={CHART_COLORS[idx % CHART_COLORS.length]}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Occupation class mortality */}
            {byOccupationClass.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="mb-3 flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-50 dark:bg-violet-900/30">
                            <Users className="h-3 w-3 text-violet-500" />
                        </div>
                        <MetricWithTooltip
                            metricKey="occupationRisk"
                            label={t(
                                'gtl.claimsAnalytics.occupationMortality',
                                'Mortality by Occupation Class'
                            )}
                            className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                        />
                    </div>
                    <div className="space-y-3">
                        {byOccupationClass.map((item, idx) => (
                            <MortalityBar
                                key={item.name}
                                label={item.name}
                                value={item.value}
                                count={item.count}
                                maxValue={maxOccClassValue}
                                color={
                                    CHART_COLORS[
                                        (idx + 4) % CHART_COLORS.length
                                    ]
                                }
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
