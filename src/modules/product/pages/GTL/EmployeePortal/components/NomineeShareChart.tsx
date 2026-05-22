/**
 * NomineeShareChart Component (GTL)
 *
 * Visual percentage breakdown of nominee share allocation.
 * Shows a horizontal stacked bar and legend with validation status.
 */
import { CheckCircle2, AlertTriangle } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { IGTLNomineeRecord } from '../hooks/useNominationManagement'

// ============================================================================
// Types
// ============================================================================

interface INomineeShareChartProps {
    nominees: IGTLNomineeRecord[]
    totalSharePercent: number
    isShareValid: boolean
}

// ============================================================================
// Constants
// ============================================================================

const BAR_COLORS = [
    'bg-blue-500 dark:bg-blue-400',
    'bg-emerald-500 dark:bg-emerald-400',
    'bg-violet-500 dark:bg-violet-400',
    'bg-amber-500 dark:bg-amber-400',
    'bg-rose-500 dark:bg-rose-400',
    'bg-cyan-500 dark:bg-cyan-400',
]

const DOT_COLORS = [
    'bg-blue-500',
    'bg-emerald-500',
    'bg-violet-500',
    'bg-amber-500',
    'bg-rose-500',
    'bg-cyan-500',
]

// ============================================================================
// Component
// ============================================================================

export const NomineeShareChart: React.FC<INomineeShareChartProps> = ({
    nominees,
    totalSharePercent,
    isShareValid,
}) => {
    const { t } = useTranslation()

    if (nominees.length === 0) return null

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            {/* Header */}
            <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('gtl.nomination.shareAllocation', 'Share Allocation')}
                </h3>
                <div className="flex items-center gap-1.5">
                    {isShareValid ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                    ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                    )}
                    <span
                        className={
                            'text-sm font-bold ' +
                            (isShareValid
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400')
                        }
                    >
                        {totalSharePercent}%
                    </span>
                </div>
            </div>

            {/* Stacked bar */}
            <div className="mb-3 flex h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                {nominees.map((nominee, idx) => (
                    <div
                        key={nominee.id}
                        className={`${BAR_COLORS[idx % BAR_COLORS.length]} transition-all`}
                        style={{ width: `${nominee.sharePercent}%` }}
                        title={`${nominee.name}: ${nominee.sharePercent}%`}
                    />
                ))}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-x-4 gap-y-1">
                {nominees.map((nominee, idx) => (
                    <div key={nominee.id} className="flex items-center gap-1.5">
                        <span
                            className={`h-2.5 w-2.5 rounded-full ${DOT_COLORS[idx % DOT_COLORS.length]}`}
                        />
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                            {nominee.name} ({nominee.sharePercent}%)
                        </span>
                    </div>
                ))}
            </div>

            {/* Validation message */}
            {!isShareValid && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                    {totalSharePercent < 100
                        ? t(
                              'gtl.nomination.shareUnder',
                              'Total share is under 100%. Please allocate remaining share.'
                          )
                        : t(
                              'gtl.nomination.shareOver',
                              'Total share exceeds 100%. Please adjust allocations.'
                          )}
                </p>
            )}
        </div>
    )
}
