/**
 * PageHeader - Premium header with geometric decorative elements
 *
 * Used across dashboards, listing pages, and detail views for consistent branding.
 * Features gradient background with decorative circles and blur effects.
 */
import React from 'react'
import { clsx } from 'clsx'
import type { LucideIcon } from 'lucide-react'

export interface PageHeaderProps {
    /** Main title */
    title: string
    /** Subtitle/description below title */
    subtitle?: React.ReactNode
    /** Small label above title (e.g., "Financial operations overview") */
    label?: string
    /** Icon component */
    icon?: LucideIcon
    /** Gradient colors - default is primary blue */
    gradient?: 'primary' | 'emerald' | 'amber' | 'violet' | 'rose'
    /** Action buttons or elements on the right side */
    actions?: React.ReactNode
    /** Additional content below title section */
    children?: React.ReactNode
    /** Custom className */
    className?: string
}

const GRADIENT_CLASSES = {
    primary:
        'from-primary-800 via-primary-700 to-primary-900 dark:from-primary-900 dark:via-primary-800 dark:to-primary-950',
    emerald:
        'from-emerald-700 via-emerald-600 to-emerald-800 dark:from-emerald-900 dark:via-emerald-800 dark:to-slate-900',
    amber: 'from-amber-600 via-amber-500 to-orange-600 dark:from-amber-800 dark:via-amber-700 dark:to-slate-900',
    violet: 'from-violet-700 via-violet-600 to-purple-800 dark:from-violet-900 dark:via-violet-800 dark:to-slate-900',
    rose: 'from-rose-700 via-rose-600 to-pink-800 dark:from-rose-900 dark:via-rose-800 dark:to-slate-900',
}

export const PageHeader: React.FC<PageHeaderProps> = ({
    title,
    subtitle,
    label,
    icon: Icon,
    gradient = 'primary',
    actions,
    children,
    className,
}) => {
    return (
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl p-6 md:p-8',
                `bg-linear-to-br ${GRADIENT_CLASSES[gradient]}`,
                className
            )}
        >
            {/* Decorative geometric circles - matches KnowledgeHub style */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full translate-y-1/2 -translate-x-1/2" />
            </div>

            {/* Content */}
            <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div>
                    {/* Icon + Label row */}
                    {(Icon || label) && (
                        <div className="flex items-center gap-3 mb-2">
                            {Icon && (
                                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg shadow-white/10">
                                    <Icon className="w-5 h-5 text-white" />
                                </div>
                            )}
                            {label && (
                                <span className="text-white/70 text-sm font-medium">
                                    {label}
                                </span>
                            )}
                        </div>
                    )}

                    {/* Title */}
                    <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight font-display">
                        {title}
                    </h1>

                    {/* Subtitle - using div since subtitle can contain block elements like Tooltip */}
                    {subtitle && (
                        <div className="text-white/80 mt-2 text-base md:text-lg max-w-lg">
                            {subtitle}
                        </div>
                    )}
                </div>

                {/* Actions */}
                {actions && (
                    <div className="flex items-center gap-3">{actions}</div>
                )}
            </div>

            {/* Additional children content */}
            {children && <div className="relative z-10 mt-6">{children}</div>}
        </div>
    )
}

export default PageHeader
