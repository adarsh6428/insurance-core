/**
 * SectionHeader - Shared section header component for forms and pages
 * Provides consistent styling for section titles with icons
 */
import React from 'react'
import { clsx } from 'clsx'
import type { LucideIcon } from 'lucide-react'

interface SectionHeaderProps {
    icon: React.ReactNode | LucideIcon
    title: string
    subtitle?: string
    action?: React.ReactNode
    /** Optional badge to display next to title */
    badge?: React.ReactNode
    /** Size variant */
    size?: 'sm' | 'md' | 'lg'
    /** Visual variant */
    variant?: 'default' | 'gradient' | 'minimal'
    className?: string
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
    icon,
    title,
    subtitle,
    action,
    badge,
    size = 'md',
    variant = 'default',
    className = '',
}) => {
    const sizeStyles = {
        sm: {
            container: 'pb-3 mb-3',
            iconBox: 'w-8 h-8 rounded-lg',
            icon: '[&>svg]:w-4 [&>svg]:h-4',
            title: 'text-sm',
            subtitle: 'text-xs',
        },
        md: {
            container: 'pb-4 mb-4',
            iconBox: 'w-10 h-10 rounded-xl',
            icon: '[&>svg]:w-5 [&>svg]:h-5',
            title: 'text-base',
            subtitle: 'text-xs',
        },
        lg: {
            container: 'pb-5 mb-5',
            iconBox: 'w-12 h-12 rounded-xl',
            icon: '[&>svg]:w-6 [&>svg]:h-6',
            title: 'text-lg',
            subtitle: 'text-sm',
        },
    }

    const variantStyles = {
        default: {
            container: 'border-b border-slate-200 dark:border-slate-700',
            iconBox: 'bg-primary-100 dark:bg-slate-700',
            iconColor: 'text-primary-600 dark:text-primary-400',
        },
        gradient: {
            container: 'border-b border-slate-200 dark:border-slate-700',
            iconBox:
                'bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800',
            iconColor: 'text-primary-600 dark:text-primary-400',
        },
        minimal: {
            container: '',
            iconBox: 'bg-slate-100 dark:bg-slate-700',
            iconColor: 'text-slate-600 dark:text-slate-400',
        },
    }

    const styles = sizeStyles[size]
    const variants = variantStyles[variant]

    return (
        <div
            className={clsx(
                'flex items-center justify-between',
                styles.container,
                variants.container,
                className
            )}
        >
            <div className="flex items-center gap-3">
                <div
                    className={clsx(
                        styles.iconBox,
                        variants.iconBox,
                        'flex items-center justify-center',
                        variants.iconColor,
                        styles.icon
                    )}
                >
                    {!icon
                        ? null
                        : React.isValidElement(icon)
                          ? icon
                          : (() => {
                                const IconComp = icon as LucideIcon
                                return <IconComp />
                            })()}
                </div>
                <div>
                    <div className="flex items-center gap-2">
                        <h3
                            className={clsx(
                                styles.title,
                                'font-semibold text-slate-800 dark:text-slate-200'
                            )}
                        >
                            {title}
                        </h3>
                        {badge}
                    </div>
                    {subtitle && (
                        <p
                            className={clsx(
                                styles.subtitle,
                                'text-slate-500 dark:text-slate-400'
                            )}
                        >
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {action}
        </div>
    )
}
