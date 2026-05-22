/**
 * GTLDQScoreBadge — Colored badge showing data quality score 0-100.
 */
import clsx from 'clsx'
import React from 'react'

interface GTLDQScoreBadgeProps {
    score: number
    label: 'excellent' | 'good' | 'fair' | 'poor'
    size?: 'sm' | 'md'
}

const BADGE_COLORS: Record<string, string> = {
    excellent:
        'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    good: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    fair: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    poor: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

export const GTLDQScoreBadge: React.FC<GTLDQScoreBadgeProps> = ({
    score,
    label,
    size = 'md',
}) => {
    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1 rounded-full font-semibold',
                BADGE_COLORS[label] || BADGE_COLORS.poor,
                size === 'sm'
                    ? 'px-2 py-0.5 text-[10px]'
                    : 'px-2.5 py-1 text-xs'
            )}
        >
            {Math.round(score)}
            <span className="font-normal capitalize">{label}</span>
        </span>
    )
}
