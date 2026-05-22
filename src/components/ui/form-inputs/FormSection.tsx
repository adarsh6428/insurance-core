/**
 * FormSection - Clean, subtle form section wrapper
 * Features: step numbers as light watermarks, simple icons, minimal orbs
 * Supports: dark mode, theme colors, font-display/font-body, i18n
 */
import React from 'react'
import { clsx } from 'clsx'

// Subtle color themes for each section
const SECTION_THEMES = {
    blue: {
        iconBg: 'bg-blue-50 dark:bg-blue-900/30',
        iconColor: 'text-blue-600 dark:text-blue-400',
        numberColor: 'text-blue-500/[0.06] dark:text-blue-400/[0.04]',
        accentLine: 'from-blue-400/50 via-blue-300/30 to-transparent',
    },
    emerald: {
        iconBg: 'bg-emerald-50 dark:bg-emerald-900/30',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        numberColor: 'text-emerald-500/[0.06] dark:text-emerald-400/[0.04]',
        accentLine: 'from-emerald-400/50 via-emerald-300/30 to-transparent',
    },
    amber: {
        iconBg: 'bg-amber-50 dark:bg-amber-900/30',
        iconColor: 'text-amber-600 dark:text-amber-400',
        numberColor: 'text-amber-500/[0.06] dark:text-amber-400/[0.04]',
        accentLine: 'from-amber-400/50 via-amber-300/30 to-transparent',
    },
    violet: {
        iconBg: 'bg-violet-50 dark:bg-violet-900/30',
        iconColor: 'text-violet-600 dark:text-violet-400',
        numberColor: 'text-violet-500/[0.06] dark:text-violet-400/[0.04]',
        accentLine: 'from-violet-400/50 via-violet-300/30 to-transparent',
    },
    rose: {
        iconBg: 'bg-rose-50 dark:bg-rose-900/30',
        iconColor: 'text-rose-600 dark:text-rose-400',
        numberColor: 'text-rose-500/[0.06] dark:text-rose-400/[0.04]',
        accentLine: 'from-rose-400/50 via-rose-300/30 to-transparent',
    },
    primary: {
        iconBg: 'bg-slate-100 dark:bg-slate-700',
        iconColor: 'text-primary-600 dark:text-primary-400',
        numberColor: 'text-slate-400/[0.08] dark:text-slate-500/[0.06]',
        accentLine: 'from-slate-300/50 via-slate-200/30 to-transparent',
    },
    secondary: {
        iconBg: 'bg-violet-50 dark:bg-violet-900/30',
        iconColor: 'text-secondary-600 dark:text-secondary-400',
        numberColor: 'text-violet-500/[0.06] dark:text-violet-400/[0.04]',
        accentLine: 'from-violet-400/50 via-violet-300/30 to-transparent',
    },
} as const

type ThemeColor = keyof typeof SECTION_THEMES

export interface FormSectionProps {
    /** Step number displayed as watermark (01, 02, etc.) */
    step?: number
    /** Section icon */
    icon: React.ReactNode
    /** Section title */
    title?: string
    /** Section subtitle/description */
    subtitle?: string
    /** Color theme for the section */
    theme?: ThemeColor
    /** Section content */
    children: React.ReactNode
    /** Optional action element (button, link, etc.) */
    action?: React.ReactNode
    /** Additional className */
    className?: string
    /** Compact mode — reduces internal padding and header spacing */
    compact?: boolean
}

export const FormSection: React.FC<FormSectionProps> = ({
    step,
    icon,
    title,
    subtitle,
    theme = 'primary',
    children,
    action,
    className,
    compact = false,
}) => {
    const colors = SECTION_THEMES[theme]
    const stepNumber = step?.toString().padStart(2, '0')

    return (
        <div
            className={clsx(
                'group/section relative overflow-hidden rounded-xl',
                'bg-white dark:bg-slate-800/90',
                'border border-slate-200 dark:border-slate-700',
                'shadow-xs',
                className
            )}
        >
            {/* Step Number Watermark */}
            {stepNumber && (
                <div
                    className={clsx(
                        'absolute -right-2 -top-4 font-display font-black leading-none select-none pointer-events-none',
                        compact ? 'text-[72px]' : 'text-[100px]',
                        colors.numberColor
                    )}
                >
                    {stepNumber}
                </div>
            )}

            {/* Subtle left accent line */}
            <div
                className={clsx(
                    'absolute left-0 top-4 bottom-4 w-0.5 rounded-full',
                    'bg-linear-to-b',
                    colors.accentLine
                )}
            />

            {/* Content Container */}
            <div className={clsx('relative', compact ? 'p-3' : 'p-4 sm:p-5')}>
                {/* Section Header */}
                {(title || icon || action) && (
                    <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3">
                            {/* Simple Icon Container */}
                            {icon && (
                                <div
                                    className={clsx(
                                        'rounded-lg flex items-center justify-center',
                                        compact ? 'w-7 h-7' : 'w-9 h-9',
                                        colors.iconBg
                                    )}
                                >
                                    <span
                                        className={clsx(
                                            compact
                                                ? '[&>svg]:w-3.5 [&>svg]:h-3.5'
                                                : '[&>svg]:w-[18px] [&>svg]:h-[18px]',
                                            colors.iconColor
                                        )}
                                    >
                                        {icon}
                                    </span>
                                </div>
                            )}

                            {/* Title & Subtitle */}
                            {title && (
                                <div>
                                    <h3
                                        className={clsx(
                                            'font-semibold text-slate-800 dark:text-slate-100 font-display tracking-tight',
                                            compact ? 'text-sm' : 'text-base'
                                        )}
                                    >
                                        {title}
                                    </h3>
                                    {subtitle && (
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-body">
                                            {subtitle}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Action slot */}
                        {action && <div className="shrink-0">{action}</div>}
                    </div>
                )}

                {/* Section Content */}
                <div className="relative">{children}</div>
            </div>
        </div>
    )
}

export default FormSection
