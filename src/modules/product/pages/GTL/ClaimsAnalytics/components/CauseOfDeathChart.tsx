/**
 * CauseOfDeathChart
 *
 * GTL-specific: Donut chart showing cause of death distribution.
 * Categories: Natural, Accidental, Suicide (excluded), Other.
 * Uses div-based CSS chart (no charting library dependency).
 */
import { clsx } from 'clsx'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { ICauseOfDeathBreakdown } from '../../services/gtlClaimsAnalyticsService'
import {
    formatCurrencyShort,
    formatPercentage,
    CAUSE_OF_DEATH_COLORS,
} from '../utils/chartUtils'

import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface ICauseOfDeathChartProps {
    data: ICauseOfDeathBreakdown
    totalClaims: number
}

interface ISegment {
    key: string
    label: string
    count: number
    amount: number
    percentage: number
    color: string
    tooltipKey: string
}

// ============================================================================
// Component
// ============================================================================

export const CauseOfDeathChart: React.FC<ICauseOfDeathChartProps> = ({
    data,
    totalClaims,
}) => {
    const { t } = useTranslation()

    const segments: ISegment[] = useMemo(() => {
        return [
            {
                key: 'natural',
                label: t('gtl.claimsAnalytics.natural', 'Natural'),
                count: data.natural.count,
                amount: data.natural.amount,
                percentage: data.natural.percentage,
                color: CAUSE_OF_DEATH_COLORS.NATURAL,
                tooltipKey: 'naturalCauses',
            },
            {
                key: 'accidental',
                label: t('gtl.claimsAnalytics.accidental', 'Accidental'),
                count: data.accidental.count,
                amount: data.accidental.amount,
                percentage: data.accidental.percentage,
                color: CAUSE_OF_DEATH_COLORS.ACCIDENTAL,
                tooltipKey: 'accidentalCauses',
            },
            {
                key: 'suicide',
                label: t('gtl.claimsAnalytics.suicide', 'Suicide'),
                count: data.suicide.count,
                amount: data.suicide.amount,
                percentage: data.suicide.percentage,
                color: CAUSE_OF_DEATH_COLORS.SUICIDE,
                tooltipKey: 'suicideCases',
            },
            {
                key: 'other',
                label: t('gtl.claimsAnalytics.other', 'Other'),
                count: data.other.count,
                amount: data.other.amount,
                percentage: data.other.percentage,
                color: CAUSE_OF_DEATH_COLORS.OTHER,
                tooltipKey: 'naturalCauses',
            },
        ].filter((s) => s.count > 0)
    }, [data, t])

    // Build CSS conic-gradient for donut
    const gradientStops = useMemo(() => {
        let cumulative = 0
        const stops: string[] = []
        for (const seg of segments) {
            const start = cumulative
            cumulative += seg.percentage
            stops.push(`${seg.color} ${start}% ${cumulative}%`)
        }
        return stops.join(', ')
    }, [segments])

    if (totalClaims === 0 || segments.length === 0) return null

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <MetricWithTooltip
                metricKey="naturalCauses"
                label={t(
                    'gtl.claimsAnalytics.causeOfDeath',
                    'Cause of Death Distribution'
                )}
                className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300"
            />

            <div className="flex flex-col items-center gap-6 sm:flex-row">
                {/* Donut chart (CSS-based) */}
                <div className="relative flex shrink-0 items-center justify-center">
                    <div
                        className="h-40 w-40 rounded-full"
                        style={{
                            background: `conic-gradient(${gradientStops})`,
                        }}
                    />
                    {/* Inner circle (donut hole) */}
                    <div className="absolute flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white dark:bg-slate-800">
                        <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {totalClaims}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('gtl.claimsAnalytics.totalLabel', 'Total')}
                        </span>
                    </div>
                </div>

                {/* Legend */}
                <div className="flex-1 space-y-2.5">
                    {segments.map((seg) => (
                        <div key={seg.key} className="flex items-center gap-3">
                            <div
                                className="h-3 w-3 shrink-0 rounded-sm"
                                style={{ backgroundColor: seg.color }}
                            />
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between">
                                    <MetricWithTooltip
                                        metricKey={seg.tooltipKey}
                                        label={seg.label}
                                        className="text-xs font-medium text-slate-700 dark:text-slate-300"
                                    />
                                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                        {seg.count}{' '}
                                        <span className="font-normal text-slate-500 dark:text-slate-400">
                                            ({formatPercentage(seg.percentage)})
                                        </span>
                                    </span>
                                </div>
                                <div className="mt-0.5 flex items-center gap-2">
                                    {/* Mini progress bar */}
                                    <div className="h-1.5 flex-1 rounded-full bg-slate-100 dark:bg-slate-700">
                                        <div
                                            className={clsx(
                                                'h-1.5 rounded-full transition-all duration-500'
                                            )}
                                            style={{
                                                width: `${seg.percentage}%`,
                                                backgroundColor: seg.color,
                                            }}
                                        />
                                    </div>
                                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                        {formatCurrencyShort(seg.amount)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
