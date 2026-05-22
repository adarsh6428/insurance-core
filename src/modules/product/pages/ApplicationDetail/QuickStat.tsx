import React from 'react'
import { clsx } from 'clsx'
import { TrendingUp } from 'lucide-react'
import type { QuickStatProps } from './types'

/**
 * Quick stat card for sidebar
 */
export const QuickStat: React.FC<QuickStatProps> = React.memo(
    ({
        icon,
        label,
        value,
        subValue,
        trend,
        accentColor = 'from-primary-500 to-primary-600',
    }) => (
        <div
            className={clsx(
                'relative p-4 rounded-xl overflow-hidden',
                'bg-linear-to-br from-slate-50 to-white',
                'dark:from-slate-800 dark:to-slate-800/50',
                'border border-slate-200/60 dark:border-slate-700/60',
                'group hover:border-slate-300 dark:hover:border-slate-600',
                'transition-all duration-200'
            )}
        >
            <div className="flex items-start justify-between">
                <div className="space-y-1">
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        {label}
                    </p>
                    <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                        {value}
                    </p>
                    {subValue && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {subValue}
                        </p>
                    )}
                </div>
                <div
                    className={clsx(
                        'w-10 h-10 rounded-xl flex items-center justify-center',
                        'bg-linear-to-br',
                        accentColor,
                        'text-white shadow-lg',
                        'transition-transform duration-200 group-hover:scale-110'
                    )}
                >
                    {icon}
                </div>
            </div>
            {trend && (
                <div className="absolute bottom-2 right-2">
                    <TrendingUp
                        className={clsx(
                            'w-4 h-4',
                            trend === 'up' && 'text-emerald-500',
                            trend === 'down' && 'text-rose-500 rotate-180',
                            trend === 'neutral' && 'text-slate-400'
                        )}
                    />
                </div>
            )}
        </div>
    )
)

QuickStat.displayName = 'QuickStat'
