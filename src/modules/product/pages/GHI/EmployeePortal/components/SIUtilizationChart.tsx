/**
 * SIUtilizationChart Component
 *
 * SVG donut chart showing claimed vs remaining SI.
 * Green for remaining, red/orange for claimed, center text with utilization %.
 */
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

// ============================================================================
// Types
// ============================================================================

interface ISIUtilizationChartProps {
    totalSI: number
    claimedAmount: number
    remainingAmount: number
    utilizationPercent: number
}

// ============================================================================
// Constants
// ============================================================================

const SIZE = 180
const STROKE_WIDTH = 22
const RADIUS = (SIZE - STROKE_WIDTH) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

// ============================================================================
// Component
// ============================================================================

export const SIUtilizationChart: React.FC<ISIUtilizationChartProps> = ({
    totalSI,
    claimedAmount,
    remainingAmount,
    utilizationPercent,
}) => {
    const { t } = useTranslation()

    const claimedOffset = useMemo(() => {
        const pct = Math.min(utilizationPercent, 100)
        return CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE
    }, [utilizationPercent])

    // Color based on utilization level
    const claimedColor = useMemo(() => {
        if (utilizationPercent >= 80)
            return {
                stroke: '#ef4444',
                label: 'text-rose-600 dark:text-rose-400',
            }
        if (utilizationPercent >= 50)
            return {
                stroke: '#f59e0b',
                label: 'text-amber-600 dark:text-amber-400',
            }
        return {
            stroke: '#f97316',
            label: 'text-orange-600 dark:text-orange-400',
        }
    }, [utilizationPercent])

    return (
        <div className="flex flex-col items-center gap-4">
            {/* Donut chart */}
            <div className="relative">
                <svg width={SIZE} height={SIZE} className="-rotate-90">
                    {/* Background ring (remaining - green) */}
                    <circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth={STROKE_WIDTH}
                        opacity={0.2}
                    />
                    {/* Remaining arc */}
                    <circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth={STROKE_WIDTH}
                        strokeDasharray={CIRCUMFERENCE}
                        strokeDashoffset={0}
                        strokeLinecap="round"
                        className="transition-all duration-700"
                    />
                    {/* Claimed arc */}
                    <circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        fill="none"
                        stroke={claimedColor.stroke}
                        strokeWidth={STROKE_WIDTH}
                        strokeDasharray={CIRCUMFERENCE}
                        strokeDashoffset={claimedOffset}
                        strokeLinecap="round"
                        className="transition-all duration-700"
                    />
                </svg>

                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                        className={`text-2xl font-bold ${claimedColor.label}`}
                    >
                        {utilizationPercent}%
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {t('ghi.employeePortal.utilized', 'Utilized')}
                    </span>
                </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-5">
                <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-orange-500" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('ghi.employeePortal.claimed', 'Claimed')}
                        </p>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {formatAmount(claimedAmount)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-green-500" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('ghi.employeePortal.remaining', 'Remaining')}
                        </p>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {formatAmount(remainingAmount)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full border-2 border-slate-300 dark:border-slate-500" />
                    <div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {t('ghi.employeePortal.totalSI', 'Total SI')}
                        </p>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {formatAmount(totalSI)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
