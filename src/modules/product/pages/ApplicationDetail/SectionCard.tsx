import React from 'react'
import { clsx } from 'clsx'
import type { SectionCardProps } from './types'

/**
 * Premium section card component
 */
export const SectionCard: React.FC<SectionCardProps> = React.memo(
    ({
        icon,
        iconColor = 'text-primary-600 dark:text-primary-400',
        title,
        subtitle,
        children,
        className,
        action,
    }) => (
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl',
                'bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl',
                'border border-slate-200/60 dark:border-slate-700/60',
                'shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]',
                'transition-all duration-300',
                'hover:shadow-[0_8px_32px_rgba(15,23,42,0.08)] dark:hover:shadow-[0_8px_32px_rgba(0,0,0,0.3)]',
                'hover:border-slate-300/60 dark:hover:border-slate-600/60',
                className
            )}
        >
            {/* Subtle gradient accent */}
            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400-40 to-transparent pointer-events-none" />

            <div className="p-5 sm:p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-5">
                    <div className="flex items-center gap-3.5">
                        <div
                            className={clsx(
                                'w-11 h-11 rounded-xl flex items-center justify-center',
                                'bg-linear-to-br from-primary-50 to-primary-100-50',
                                'dark:from-slate-700 dark:to-slate-800',
                                'border border-primary-100-50 dark:border-slate-600/50',
                                'shadow-xs',
                                iconColor
                            )}
                        >
                            {icon}
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                {title}
                            </h3>
                            {subtitle && (
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>
                    {action}
                </div>

                {children}
            </div>
        </div>
    )
)

SectionCard.displayName = 'SectionCard'
