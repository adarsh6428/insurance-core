/**
 * CollapsibleReviewSection - Shared collapsible section for review steps
 * Design: Refined corporate fintech aesthetic with smooth animations
 */
import React, { useState, useId } from 'react'
import { ChevronDown, Edit2 } from 'lucide-react'
import { clsx } from 'clsx'

/** Review section color variants */
export type ReviewSectionVariant =
    | 'primary'
    | 'blue'
    | 'emerald'
    | 'amber'
    | 'violet'
    | 'rose'
    | 'slate'

const REVIEW_SECTION_THEMES: Record<
    ReviewSectionVariant,
    {
        headerBg: string
        headerBgExpanded: string
        iconBg: string
        leftBar: string
    }
> = {
    primary: {
        headerBg: 'bg-primary-50/50 dark:bg-slate-700',
        headerBgExpanded:
            'bg-linear-to-r from-primary-50/80 to-primary-100/50 dark:from-slate-700 dark:to-slate-700',
        iconBg: 'bg-primary-50 dark:bg-primary-900/30 border-primary-200/50 dark:border-primary-700/50',
        leftBar: 'bg-primary-400/50 dark:bg-primary-500/30',
    },
    blue: {
        headerBg: 'bg-blue-50/50 dark:bg-slate-700',
        headerBgExpanded:
            'bg-linear-to-r from-blue-50/80 to-blue-100/50 dark:from-slate-700 dark:to-slate-700',
        iconBg: 'bg-blue-50 dark:bg-blue-900/30 border-blue-200/50 dark:border-blue-700/50',
        leftBar: 'bg-blue-400/50 dark:bg-blue-500/30',
    },
    emerald: {
        headerBg: 'bg-emerald-50/50 dark:bg-slate-700',
        headerBgExpanded:
            'bg-linear-to-r from-emerald-50/80 to-emerald-100/50 dark:from-slate-700 dark:to-slate-700',
        iconBg: 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200/50 dark:border-emerald-700/50',
        leftBar: 'bg-emerald-400/50 dark:bg-emerald-500/30',
    },
    amber: {
        headerBg: 'bg-amber-50/50 dark:bg-slate-700',
        headerBgExpanded:
            'bg-linear-to-r from-amber-50/80 to-amber-100/50 dark:from-slate-700 dark:to-slate-700',
        iconBg: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200/50 dark:border-amber-700/50',
        leftBar: 'bg-amber-400/50 dark:bg-amber-500/30',
    },
    violet: {
        headerBg: 'bg-violet-50/50 dark:bg-slate-700',
        headerBgExpanded:
            'bg-linear-to-r from-violet-50/80 to-violet-100/50 dark:from-slate-700 dark:to-slate-700',
        iconBg: 'bg-violet-50 dark:bg-violet-900/30 border-violet-200/50 dark:border-violet-700/50',
        leftBar: 'bg-violet-400/50 dark:bg-violet-500/30',
    },
    rose: {
        headerBg: 'bg-rose-50/50 dark:bg-slate-700',
        headerBgExpanded:
            'bg-linear-to-r from-rose-50/80 to-rose-100/50 dark:from-slate-700 dark:to-slate-700',
        iconBg: 'bg-rose-50 dark:bg-rose-900/30 border-rose-200/50 dark:border-rose-700/50',
        leftBar: 'bg-rose-400/50 dark:bg-rose-500/30',
    },
    slate: {
        headerBg: 'bg-gray-50/50 dark:bg-slate-700',
        headerBgExpanded:
            'bg-linear-to-r from-gray-50/80 to-gray-100/50 dark:from-slate-700 dark:to-slate-700',
        iconBg: 'bg-white dark:bg-slate-800 border-gray-200/50 dark:border-slate-600/50',
        leftBar: 'bg-slate-300/50 dark:bg-slate-600/30',
    },
}

interface CollapsibleReviewSectionProps {
    /** Section title */
    title: string
    /** Icon to display before the title */
    icon?: React.ReactNode
    /** Color class for the icon (e.g., 'text-primary-600 dark:text-primary-400') */
    iconColor?: string
    /** Whether the section is expanded by default */
    defaultExpanded?: boolean
    /** Callback when the edit button is clicked */
    onEdit?: () => void
    /** Content to render inside the collapsible section */
    children: React.ReactNode
    /** Additional CSS classes */
    className?: string
    /** Color variant for themed header + accent bar. Default (omitted): original gray behavior. */
    variant?: ReviewSectionVariant
}

const CollapsibleReviewSectionComponent: React.FC<
    CollapsibleReviewSectionProps
> = ({
    title,
    icon,
    iconColor = 'text-primary-600 dark:text-primary-400',
    defaultExpanded = true,
    onEdit,
    children,
    className = '',
    variant,
}) => {
    const [isExpanded, setIsExpanded] = useState(defaultExpanded)
    const contentId = useId()
    const themeConfig = variant ? REVIEW_SECTION_THEMES[variant] : null

    return (
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl',
                'bg-white/90 dark:bg-slate-800',
                'backdrop-blur-xs',
                'border border-gray-200/60 dark:border-slate-700/60',
                'shadow-lg shadow-gray-200/30 dark:shadow-slate-900/30',
                'transition-shadow duration-300',
                isExpanded &&
                    'shadow-xl shadow-gray-200/40 dark:shadow-slate-900/40',
                className
            )}
        >
            {/* Header */}
            <button
                type="button"
                className={clsx(
                    'group flex items-center justify-between w-full',
                    'px-5 py-4 sm:px-6',
                    'text-left cursor-pointer',
                    'transition-colors duration-200',
                    isExpanded
                        ? themeConfig?.headerBgExpanded ||
                              'bg-linear-to-r from-gray-50/80 to-gray-100/50 dark:from-slate-700 dark:to-slate-700'
                        : clsx(
                              themeConfig?.headerBg ||
                                  'bg-gray-50/50 dark:bg-slate-700',
                              'hover:bg-gray-100/60 dark:hover:bg-slate-600'
                          )
                )}
                onClick={() => setIsExpanded(!isExpanded)}
                aria-expanded={isExpanded}
                aria-controls={contentId}
            >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Icon container */}
                    {icon && (
                        <div
                            className={clsx(
                                'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
                                themeConfig
                                    ? themeConfig.iconBg
                                    : 'bg-white dark:bg-slate-800 border-gray-200/50 dark:border-slate-600/50',
                                'border',
                                'shadow-xs',
                                'transition-transform duration-300',
                                isExpanded && 'scale-105'
                            )}
                        >
                            <span className={iconColor}>{icon}</span>
                        </div>
                    )}

                    {/* Title */}
                    <h3 className="font-semibold text-gray-800 dark:text-gray-100 tracking-tight truncate min-w-0">
                        {title}
                    </h3>

                    {/* Chevron with rotation animation */}
                    <div
                        className={clsx(
                            'ml-1 transition-transform duration-300 ease-out',
                            isExpanded ? 'rotate-180' : 'rotate-0'
                        )}
                    >
                        <ChevronDown
                            className="w-5 h-5 text-gray-500 dark:text-gray-400"
                            aria-hidden="true"
                        />
                    </div>
                </div>

                {/* Edit button */}
                {onEdit && (
                    <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                            e.stopPropagation()
                            onEdit()
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.stopPropagation()
                                e.preventDefault()
                                onEdit()
                            }
                        }}
                        className={clsx(
                            'flex items-center gap-1.5',
                            'px-3 py-1.5 rounded-lg',
                            'text-sm font-medium',
                            'text-primary-600 dark:text-primary-400',
                            'bg-primary-50-80 dark:bg-primary-900',
                            'border border-primary-200-50 dark:border-primary-700-30',
                            'hover:bg-primary-100 dark:hover:bg-primary-800',
                            'hover:border-primary-300 dark:hover:border-primary-600-50',
                            'transition-all duration-200',
                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500-40'
                        )}
                        aria-label={`Edit ${title}`}
                    >
                        <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Edit</span>
                    </span>
                )}
            </button>

            {/* Divider line with gradient */}
            <div
                className={clsx(
                    'h-px',
                    'bg-linear-to-r from-transparent via-gray-200 to-transparent',
                    'dark:via-slate-600',
                    'transition-opacity duration-300',
                    isExpanded ? 'opacity-100' : 'opacity-0'
                )}
            />

            {/* Content area with smooth expand/collapse */}
            <div
                id={contentId}
                role="region"
                aria-labelledby={contentId}
                className={clsx(
                    'overflow-hidden transition-all duration-300 ease-out',
                    isExpanded
                        ? 'max-h-[5000px] opacity-100'
                        : 'max-h-0 opacity-0'
                )}
            >
                <div className="p-4">{children}</div>
            </div>
        </div>
    )
}

export const CollapsibleReviewSection = React.memo(
    CollapsibleReviewSectionComponent
)

export default CollapsibleReviewSection
