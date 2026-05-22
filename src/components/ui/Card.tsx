import React, { useMemo } from 'react'
import { clsx } from 'clsx'

export interface CardProps {
    children: React.ReactNode
    className?: string
    padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
    variant?:
        | 'default'
        | 'glass'
        | 'elevated'
        | 'bordered'
        | 'gradient'
        | 'preference'
    hover?: boolean
    animate?: boolean
    // Interactive props
    onClick?: () => void
    onKeyDown?: (e: React.KeyboardEvent) => void
    role?: string
    tabIndex?: number
    'aria-label'?: string
}

const CardComponent: React.FC<CardProps> = ({
    children,
    className,
    padding = 'md',
    variant = 'default',
    hover = false,
    animate = false,
    onClick,
    onKeyDown,
    role,
    tabIndex,
    'aria-label': ariaLabel,
}) => {
    // Memoize complex style computations - compact padding
    const { paddingClass, variantClass, hoverClass, animateClass } =
        useMemo(() => {
            const paddingStyles = {
                none: '',
                sm: 'p-3',
                md: 'p-4',
                lg: 'p-5',
                xl: 'p-6',
            }

            const variantStyles = {
                default: clsx(
                    'bg-white/95 dark:bg-slate-800 ',
                    'border border-slate-200/60 dark:border-slate-700/60',
                    'shadow-[0_1px_3px_rgba(15,23,42,0.04),0_4px_6px_rgba(15,23,42,0.02)]',
                    'dark:shadow-[0_1px_3px_rgba(0,0,0,0.2),0_4px_6px_rgba(0,0,0,0.1)]'
                ),
                glass: clsx(
                    'bg-white/95 dark:bg-slate-800',
                    'border border-white/40 dark:border-slate-700/40',
                    'shadow-[0_8px_32px_rgba(15,23,42,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)]',
                    'before:absolute before:inset-0 before:rounded-2xl',
                    'before:bg-linear-to-br before:from-white/20 dark:before:from-slate-700 before:to-transparent before:pointer-events-none'
                ),
                elevated: clsx(
                    'bg-white dark:bg-slate-800',
                    'border border-slate-100 dark:border-slate-700',
                    'shadow-[0_4px_6px_-1px_rgba(15,23,42,0.06),0_10px_15px_-3px_rgba(15,23,42,0.08),0_20px_25px_-5px_rgba(15,23,42,0.04)]',
                    'dark:shadow-[0_4px_6px_-1px_rgba(0,0,0,0.2),0_10px_15px_-3px_rgba(0,0,0,0.25)]'
                ),
                bordered: clsx(
                    'bg-white/95 dark:bg-slate-800',
                    'border-2 border-slate-200 dark:border-slate-600',
                    'shadow-xs'
                ),
                gradient: clsx(
                    'bg-linear-to-br from-white via-slate-50/80 to-white',
                    'dark:from-slate-800 dark:via-slate-800 dark:to-slate-900',
                    'border border-slate-200/50 dark:border-slate-700',
                    'shadow-[0_4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)]',
                    'relative overflow-hidden',
                    'before:absolute before:top-0 before:right-0 before:w-32 before:h-32',
                    'before:bg-linear-to-br before:from-amber-100/40 dark:before:from-slate-700 before:to-transparent',
                    'before:rounded-bl-full before:pointer-events-none'
                ),
                // Preference-based variant: uses CSS classes applied to :root for styling
                preference: 'card-preference',
            }

            const hoverStyles = hover
                ? clsx(
                      'transition-[transform,box-shadow,border-color] duration-300 ease-out cursor-pointer',
                      'hover:-translate-y-1 hover:shadow-[0_12px_24px_rgba(15,23,42,0.1),0_4px_8px_rgba(15,23,42,0.04)]',
                      'dark:hover:shadow-[0_12px_24px_rgba(0,0,0,0.3),0_4px_8px_rgba(0,0,0,0.2)]',
                      'hover:border-amber-200/60 dark:hover:border-amber-500/40'
                  )
                : ''

            const animateStyles = animate ? 'animate-fade-in' : ''

            return {
                paddingClass: paddingStyles[padding],
                variantClass: variantStyles[variant],
                hoverClass: hoverStyles,
                animateClass: animateStyles,
            }
        }, [padding, variant, hover, animate])

    return (
        <div
            className={clsx(
                'rounded-xl relative min-w-0',
                paddingClass,
                variantClass,
                hoverClass,
                animateClass,
                className
            )}
            onClick={onClick}
            onKeyDown={onKeyDown}
            role={role}
            tabIndex={tabIndex}
            aria-label={ariaLabel}
        >
            {children}
        </div>
    )
}

// Memoize Card component
export const Card = React.memo(CardComponent)
Card.displayName = 'Card'

interface CardHeaderProps {
    title: string
    subtitle?: string
    icon?: React.ReactNode
    action?: React.ReactNode
    className?: string
    titleClassName?: string
    iconBgColor?: string
    iconColor?: string
}

const CardHeaderComponent: React.FC<CardHeaderProps> = ({
    title,
    subtitle,
    icon,
    action,
    className,
    titleClassName,
    iconBgColor = 'bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800',
    iconColor = 'text-primary-600 dark:text-primary-400',
}) => {
    return (
        <div
            className={clsx(
                'flex items-center justify-between mb-3',
                className
            )}
        >
            <div className="flex items-center gap-2.5">
                {icon && (
                    <div
                        className={clsx(
                            'w-9 h-9 rounded-lg flex items-center justify-center',
                            'shadow-xs border border-primary-100-80 dark:border-primary-700-50',
                            'transition-transform duration-200 hover:scale-105',
                            iconBgColor,
                            iconColor
                        )}
                    >
                        {icon}
                    </div>
                )}
                <div>
                    <h3
                        className={clsx(
                            'heading-section text-slate-800 dark:text-slate-100',
                            titleClassName
                        )}
                    >
                        {title}
                    </h3>
                    {subtitle && (
                        <p className="text-caption text-slate-500 dark:text-slate-400">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    )
}

// Memoize CardHeader
export const CardHeader = React.memo(CardHeaderComponent)
CardHeader.displayName = 'CardHeader'

interface StatCardProps {
    label: string
    value: string | number
    icon: React.ReactNode
    trend?: string
    trendDirection?: 'up' | 'down' | 'neutral'
    iconBgColor?: string
    iconColor?: string
    className?: string
}

const StatCardComponent: React.FC<StatCardProps> = ({
    label,
    value,
    icon,
    trend,
    trendDirection = 'neutral',
    iconBgColor = 'bg-linear-to-br from-secondary-100 to-secondary-50 dark:from-slate-700 dark:to-slate-800',
    iconColor = 'text-secondary-600 dark:text-secondary-400',
    className,
}) => {
    const trendColors = {
        up: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-slate-700',
        down: 'text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-slate-700',
        neutral:
            'text-slate-600 bg-slate-50 dark:text-slate-400 dark:bg-slate-700',
    }

    return (
        <Card
            variant="gradient"
            padding="md"
            hover
            className={clsx('group', className)}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 sm:space-y-2 min-w-0 flex-1">
                    <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                        {label}
                    </p>
                    <p className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-800 dark:text-slate-100 truncate">
                        {value}
                    </p>
                    {trend && (
                        <div
                            className={clsx(
                                'inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold',
                                trendColors[trendDirection]
                            )}
                        >
                            <span
                                className={clsx(
                                    'w-0 h-0 border-l-[3px] border-r-[3px] border-transparent',
                                    trendDirection === 'up' &&
                                        'border-b-[4px] border-b-current',
                                    trendDirection === 'down' &&
                                        'border-t-[4px] border-t-current'
                                )}
                            />
                            {trend}
                        </div>
                    )}
                </div>
                <div
                    className={clsx(
                        'w-9 h-9 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0',
                        'shadow-md border border-white/60 dark:border-slate-600/60',
                        'transition-[transform,box-shadow] duration-300 group-hover:scale-110 group-hover:shadow-lg',
                        'group-hover:rotate-3',
                        iconBgColor,
                        iconColor
                    )}
                >
                    {icon}
                </div>
            </div>
        </Card>
    )
}

// Memoize StatCard
export const StatCard = React.memo(StatCardComponent)
StatCard.displayName = 'StatCard'

interface ActionCardProps {
    title: string
    description?: string
    icon: React.ReactNode
    onClick?: () => void
    href?: string
    accentColor?: 'amber' | 'teal' | 'rose' | 'slate' | 'emerald'
    className?: string
}

const ActionCardComponent: React.FC<ActionCardProps> = ({
    title,
    description,
    icon,
    onClick,
    href,
    accentColor = 'amber',
    className,
}) => {
    const accentColors = {
        amber: {
            iconBg: 'bg-linear-to-br from-secondary-100 to-secondary-50 dark:from-slate-700 dark:to-slate-800',
            iconColor: 'text-secondary-600 dark:text-secondary-400',
            hoverBorder:
                'hover:border-secondary-300 dark:hover:border-secondary-600',
            hoverBg: 'hover:bg-secondary-50-30 dark:hover:bg-slate-800',
        },
        teal: {
            iconBg: 'bg-linear-to-br from-teal-100 to-teal-50 dark:from-slate-700 dark:to-slate-800',
            iconColor: 'text-teal-600 dark:text-teal-400',
            hoverBorder: 'hover:border-teal-300 dark:hover:border-teal-600',
            hoverBg: 'hover:bg-teal-50/30 dark:hover:bg-slate-800',
        },
        rose: {
            iconBg: 'bg-linear-to-br from-rose-100 to-rose-50 dark:from-slate-700 dark:to-slate-800',
            iconColor: 'text-rose-600 dark:text-rose-400',
            hoverBorder: 'hover:border-rose-300 dark:hover:border-rose-600',
            hoverBg: 'hover:bg-rose-50/30 dark:hover:bg-slate-800',
        },
        slate: {
            iconBg: 'bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800',
            iconColor: 'text-slate-600 dark:text-slate-400',
            hoverBorder: 'hover:border-slate-300 dark:hover:border-slate-500',
            hoverBg: 'hover:bg-slate-50/30 dark:hover:bg-slate-700',
        },
        emerald: {
            iconBg: 'bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-slate-700 dark:to-slate-800',
            iconColor: 'text-emerald-600 dark:text-emerald-400',
            hoverBorder:
                'hover:border-emerald-300 dark:hover:border-emerald-600',
            hoverBg: 'hover:bg-emerald-50/30 dark:hover:bg-slate-800',
        },
    }

    const colors = accentColors[accentColor]

    const Component = href ? 'a' : 'button'
    const linkProps = href ? { href } : { onClick }

    return (
        <Component
            {...linkProps}
            className={clsx(
                'flex items-center gap-3 p-3 w-full text-left',
                'rounded-lg border-2 border-slate-200/60 dark:border-slate-700/60',
                'bg-white/95 dark:bg-slate-800',
                'transition-[transform,box-shadow,border-color,background-color] duration-200 ease-out',
                'hover:-translate-y-0.5 hover:shadow-md dark:hover:shadow-lg dark:hover:shadow-black/20',
                colors.hoverBorder,
                colors.hoverBg,
                'group',
                className
            )}
        >
            <div
                className={clsx(
                    'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                    'shadow-xs border border-white/60 dark:border-slate-600/60',
                    'transition-transform duration-200 group-hover:scale-110',
                    colors.iconBg,
                    colors.iconColor
                )}
            >
                {icon}
            </div>
            <div className="min-w-0">
                <p className="heading-subsection text-slate-800 dark:text-slate-100 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                    {title}
                </p>
                {description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {description}
                    </p>
                )}
            </div>
        </Component>
    )
}

// Memoize ActionCard
export const ActionCard = React.memo(ActionCardComponent)
ActionCard.displayName = 'ActionCard'
