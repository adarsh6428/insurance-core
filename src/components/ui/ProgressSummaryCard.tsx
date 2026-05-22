/**
 * ProgressSummaryCard - Premium progress/allocation summary card
 *
 * Design: Refined fintech aesthetic for financial dashboards
 * Features: Animated progress bar, stat items, theme support
 */
import React from 'react'
import { clsx } from 'clsx'
import { formatCurrency } from '@/constants/currency'

interface ProgressSegment {
    value: number
    color: 'primary' | 'secondary' | 'success' | 'warning' | 'danger'
    label?: string
}

interface StatItem {
    label: string
    value: number
    variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
    prefix?: string
}

interface ProgressSummaryCardProps {
    /** Card title */
    title: string
    /** Icon to display */
    icon: React.ReactNode
    /** Total amount for percentage calculation */
    total: number
    /** Progress segments (can have multiple stacked) */
    segments: ProgressSegment[]
    /** Stat items to display */
    stats: StatItem[]
    /** Show percentage badge */
    showPercentage?: boolean
    className?: string
}

const segmentColors = {
    primary: 'bg-primary-500 dark:bg-primary-400',
    secondary: 'bg-secondary-500 dark:bg-secondary-400',
    success: 'bg-emerald-500 dark:bg-emerald-400',
    warning: 'bg-amber-500 dark:bg-amber-400',
    danger: 'bg-rose-500 dark:bg-rose-400',
}

const statVariants = {
    default: {
        bg: 'bg-slate-50 dark:bg-slate-800/50',
        border: 'border-slate-100 dark:border-slate-700',
        label: 'text-slate-500 dark:text-slate-400',
        value: 'text-slate-900 dark:text-slate-100',
    },
    primary: {
        bg: 'bg-primary-50 dark:bg-slate-800/50',
        border: 'border-primary-100 dark:border-slate-700',
        label: 'text-primary-600 dark:text-primary-400',
        value: 'text-primary-700 dark:text-primary-300',
    },
    success: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/20',
        border: 'border-emerald-100 dark:border-emerald-800/30',
        label: 'text-emerald-600 dark:text-emerald-400',
        value: 'text-emerald-700 dark:text-emerald-300',
    },
    warning: {
        bg: 'bg-amber-50 dark:bg-amber-900/20',
        border: 'border-amber-100 dark:border-amber-800/30',
        label: 'text-amber-600 dark:text-amber-400',
        value: 'text-amber-700 dark:text-amber-300',
    },
    danger: {
        bg: 'bg-rose-50 dark:bg-rose-900/20',
        border: 'border-rose-100 dark:border-rose-800/30',
        label: 'text-rose-600 dark:text-rose-400',
        value: 'text-rose-700 dark:text-rose-300',
    },
}

export const ProgressSummaryCard: React.FC<ProgressSummaryCardProps> = ({
    title,
    icon,
    total,
    segments,
    stats,
    showPercentage = true,
    className,
}) => {
    const totalProgress = segments.reduce((sum, seg) => sum + seg.value, 0)
    const percentage =
        total > 0 ? Math.min(100, (totalProgress / total) * 100) : 0

    // Calculate cumulative widths for stacked segments
    let cumulativePercent = 0
    const segmentStyles = segments.map((seg) => {
        const width = total > 0 ? (seg.value / total) * 100 : 0
        const left = cumulativePercent
        cumulativePercent += width
        return { width, left }
    })

    return (
        <div
            className={clsx(
                'bg-white dark:bg-slate-900',
                'rounded-2xl border border-slate-200 dark:border-slate-800',
                'shadow-xl shadow-slate-200/50 dark:shadow-black/20',
                'overflow-hidden',
                className
            )}
        >
            {/* Header */}
            <div className="p-4 pb-3">
                <div className="flex items-center gap-3">
                    <div
                        className={clsx(
                            'w-10 h-10 rounded-xl',
                            'bg-linear-to-br from-primary-500 to-primary-600',
                            'dark:from-primary-400 dark:to-primary-500',
                            'flex items-center justify-center',
                            'text-white',
                            'shadow-lg shadow-primary-500-30 dark:shadow-slate-500/20'
                        )}
                    >
                        {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-xs font-semibold font-body text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                            {title}
                        </h3>
                    </div>
                    {showPercentage && (
                        <div
                            className={clsx(
                                'text-xl font-semibold font-body tabular-nums',
                                percentage >= 100
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-primary-600 dark:text-primary-400'
                            )}
                        >
                            {Math.round(percentage)}%
                        </div>
                    )}
                </div>
            </div>

            {/* Progress bar */}
            <div className="px-4 pb-4">
                <div
                    className={clsx(
                        'relative h-2 w-full rounded-full overflow-hidden',
                        'bg-slate-100 dark:bg-slate-800'
                    )}
                >
                    {segments.map((segment, index) => (
                        <div
                            key={index}
                            className={clsx(
                                'absolute top-0 h-full',
                                'transition-all duration-500 ease-out',
                                segmentColors[segment.color]
                            )}
                            style={{
                                left: `${segmentStyles[index].left}%`,
                                width: `${segmentStyles[index].width}%`,
                            }}
                        />
                    ))}
                </div>
            </div>

            {/* Stats */}
            <div className="px-4 pb-4 space-y-2">
                {stats.map((stat, index) => {
                    const variant = statVariants[stat.variant || 'default']
                    return (
                        <div
                            key={index}
                            className={clsx(
                                'px-4 py-3 rounded-xl border',
                                variant.bg,
                                variant.border
                            )}
                        >
                            <div
                                className={clsx(
                                    'text-[9px] font-semibold font-body uppercase tracking-wider mb-1',
                                    variant.label
                                )}
                            >
                                {stat.label}
                            </div>
                            <div
                                className={clsx(
                                    'text-lg font-semibold font-body tabular-nums',
                                    variant.value
                                )}
                            >
                                {stat.prefix}
                                {formatCurrency(stat.value)}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export default ProgressSummaryCard
