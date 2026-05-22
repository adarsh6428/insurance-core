import React, { ReactNode, useMemo, useCallback } from 'react'
import { clsx } from 'clsx'
import { LucideIcon, Plus, ChevronRight } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

export interface SectionCardProps {
    /** Section title */
    title: string
    /** Optional subtitle/description */
    subtitle?: string
    /** Icon component from lucide-react */
    icon: LucideIcon
    /** Accent color scheme */
    variant?:
        | 'blue'
        | 'emerald'
        | 'amber'
        | 'purple'
        | 'rose'
        | 'primary'
        | 'secondary'
        | 'teal'
        | 'slate'
    /** Selected count for counter badge */
    selectedCount?: number
    /** Total items count */
    totalCount?: number
    /** Show/hide the counter */
    showCounter?: boolean
    /** Action button label */
    actionLabel?: string
    /** Action button click handler */
    onAction?: () => void
    /** Show/hide action button */
    showAction?: boolean
    /** Empty state message */
    emptyMessage?: string
    /** Empty state action label */
    emptyActionLabel?: string
    /** Card content */
    children?: ReactNode
    /** Additional class names */
    className?: string
    /** Whether card is collapsible */
    collapsible?: boolean
    /** Default collapsed state */
    defaultCollapsed?: boolean
    /** Card size variant */
    size?: 'sm' | 'md' | 'lg'
    /** Header action slot (additional buttons/controls) */
    headerAction?: ReactNode
    /** Loading state */
    loading?: boolean
    /** Use user's card style preference instead of default elevated style */
    usePreferenceStyle?: boolean
    showheaderAction?: boolean
}

// Variant color configurations with refined fintech aesthetics
const variantConfig = {
    blue: {
        accent: 'text-blue-600 dark:text-blue-400',
        lightBg: 'bg-blue-50 dark:bg-slate-800',
        iconRing: 'ring-blue-100 dark:ring-slate-700',
        bar: 'from-blue-500 via-blue-400 to-blue-500',
        barDark: 'dark:from-blue-500 dark:via-blue-400 dark:to-blue-500',
        badge: 'bg-blue-100 text-blue-700 dark:bg-slate-700 dark:text-blue-300',
        buttonHover: 'hover:bg-blue-100 dark:hover:bg-slate-700',
    },
    emerald: {
        accent: 'text-emerald-600 dark:text-emerald-400',
        lightBg: 'bg-emerald-50 dark:bg-slate-800',
        iconRing: 'ring-emerald-100 dark:ring-slate-700',
        bar: 'from-emerald-500 via-emerald-400 to-emerald-500',
        barDark:
            'dark:from-emerald-500 dark:via-emerald-400 dark:to-emerald-500',
        badge: 'bg-emerald-100 text-emerald-700 dark:bg-slate-700 dark:text-emerald-300',
        buttonHover: 'hover:bg-emerald-100 dark:hover:bg-slate-700',
    },
    amber: {
        accent: 'text-amber-600 dark:text-amber-400',
        lightBg: 'bg-amber-50 dark:bg-slate-800',
        iconRing: 'ring-amber-100 dark:ring-slate-700',
        bar: 'from-amber-500 via-amber-400 to-amber-500',
        barDark: 'dark:from-amber-500 dark:via-amber-400 dark:to-amber-500',
        badge: 'bg-amber-100 text-amber-700 dark:bg-slate-700 dark:text-amber-300',
        buttonHover: 'hover:bg-amber-100 dark:hover:bg-slate-700',
    },
    purple: {
        accent: 'text-purple-600 dark:text-purple-400',
        lightBg: 'bg-purple-50 dark:bg-slate-800',
        iconRing: 'ring-purple-100 dark:ring-slate-700',
        bar: 'from-purple-500 via-purple-400 to-purple-500',
        barDark: 'dark:from-purple-500 dark:via-purple-400 dark:to-purple-500',
        badge: 'bg-purple-100 text-purple-700 dark:bg-slate-700 dark:text-purple-300',
        buttonHover: 'hover:bg-purple-100 dark:hover:bg-slate-700',
    },
    rose: {
        accent: 'text-rose-600 dark:text-rose-400',
        lightBg: 'bg-rose-50 dark:bg-slate-800',
        iconRing: 'ring-rose-100 dark:ring-slate-700',
        bar: 'from-rose-500 via-rose-400 to-rose-500',
        barDark: 'dark:from-rose-500 dark:via-rose-400 dark:to-rose-500',
        badge: 'bg-rose-100 text-rose-700 dark:bg-slate-700 dark:text-rose-300',
        buttonHover: 'hover:bg-rose-100 dark:hover:bg-slate-700',
    },
    primary: {
        accent: 'text-primary-600 dark:text-primary-400',
        lightBg: 'bg-primary-50 dark:bg-slate-800',
        iconRing: 'ring-primary-100 dark:ring-slate-700',
        bar: 'from-primary-500 via-primary-400 to-primary-500',
        barDark:
            'dark:from-primary-500 dark:via-primary-400 dark:to-primary-500',
        badge: 'bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-primary-300',
        buttonHover: 'hover:bg-primary-100 dark:hover:bg-slate-700',
    },
    secondary: {
        accent: 'text-secondary-600 dark:text-secondary-400',
        lightBg: 'bg-secondary-50 dark:bg-slate-800',
        iconRing: 'ring-secondary-100 dark:ring-slate-700',
        bar: 'from-secondary-500 via-secondary-400 to-secondary-500',
        barDark:
            'dark:from-secondary-500 dark:via-secondary-400 dark:to-secondary-500',
        badge: 'bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-300',
        buttonHover: 'hover:bg-secondary-100 dark:hover:bg-slate-700',
    },
    teal: {
        accent: 'text-teal-600 dark:text-teal-400',
        lightBg: 'bg-teal-50 dark:bg-slate-800',
        iconRing: 'ring-teal-100 dark:ring-slate-700',
        bar: 'from-teal-500 via-teal-400 to-teal-500',
        barDark: 'dark:from-teal-500 dark:via-teal-400 dark:to-teal-500',
        badge: 'bg-teal-100 text-teal-700 dark:bg-slate-700 dark:text-teal-300',
        buttonHover: 'hover:bg-teal-100 dark:hover:bg-slate-700',
    },
    slate: {
        accent: 'text-slate-600 dark:text-slate-400',
        lightBg: 'bg-slate-100 dark:bg-slate-800',
        iconRing: 'ring-slate-200 dark:ring-slate-700',
        bar: 'from-slate-400 via-slate-300 to-slate-400',
        barDark: 'dark:from-slate-500 dark:via-slate-400 dark:to-slate-500',
        badge: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
        buttonHover: 'hover:bg-slate-200 dark:hover:bg-slate-700',
    },
}

// Size configurations
const sizeConfig = {
    sm: {
        padding: 'p-4',
        headerPadding: 'px-4 pt-4 pb-3',
        iconSize: 'w-8 h-8',
        iconInner: 'w-4 h-4',
        title: 'text-sm',
        counter: 'text-[10px]',
        button: 'px-2.5 py-1.5 text-xs',
        buttonIcon: 'w-3.5 h-3.5',
        emptyIcon: 'w-10 h-10',
        emptyIconInner: 'w-5 h-5',
    },
    md: {
        padding: 'p-5',
        headerPadding: 'px-5 pt-5 pb-4',
        iconSize: 'w-10 h-10',
        iconInner: 'w-5 h-5',
        title: 'text-base',
        counter: 'text-xs',
        button: 'px-3.5 py-2 text-sm',
        buttonIcon: 'w-4 h-4',
        emptyIcon: 'w-12 h-12',
        emptyIconInner: 'w-6 h-6',
    },
    lg: {
        padding: 'p-6',
        headerPadding: 'px-6 pt-6 pb-5',
        iconSize: 'w-12 h-12',
        iconInner: 'w-6 h-6',
        title: 'text-lg',
        counter: 'text-xs',
        button: 'px-4 py-2.5 text-sm',
        buttonIcon: 'w-4 h-4',
        emptyIcon: 'w-14 h-14',
        emptyIconInner: 'w-7 h-7',
    },
}

const SectionCardComponent: React.FC<SectionCardProps> = ({
    title,
    subtitle,
    icon: Icon,
    variant = 'primary',
    selectedCount = 0,
    totalCount = 0,
    showCounter = true,
    actionLabel,
    onAction,
    showAction = true,
    emptyMessage,
    emptyActionLabel,
    children,
    className = '',
    collapsible = false,
    defaultCollapsed = false,
    size = 'md',
    headerAction,
    showheaderAction = false,
    loading = false,
    usePreferenceStyle = false,
}) => {
    const { t } = useTranslation()
    const [isCollapsed, setIsCollapsed] = React.useState(defaultCollapsed)

    const config = variantConfig[variant]
    const sizeStyles = sizeConfig[size]
    const isEmpty = totalCount === 0 && !children

    // Handle collapse toggle
    const handleCollapseToggle = useCallback(() => {
        if (collapsible) {
            setIsCollapsed((prev) => !prev)
        }
    }, [collapsible])

    // Handle keyboard navigation for collapse
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (collapsible && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault()
                handleCollapseToggle()
            }
        },
        [collapsible, handleCollapseToggle]
    )

    // Memoize card styles
    const cardStyles = useMemo(
        () =>
            clsx(
                'group relative overflow-hidden rounded-xl',
                // Use card-preference class for user preference styling, otherwise use default
                usePreferenceStyle
                    ? 'card-preference'
                    : clsx(
                          'bg-white dark:bg-slate-900',
                          'border border-slate-200/80 dark:border-slate-700/60',
                          'shadow-xs hover:shadow-md dark:shadow-black/10 dark:hover:shadow-black/20'
                      ),
                'transition-[box-shadow] duration-300 ease-out',
                '',
                className
            ),
        [className, usePreferenceStyle]
    )

    // Render loading skeleton
    const renderLoading = () => (
        <div className="animate-pulse space-y-4">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-700" />
                <div className="space-y-2 flex-1">
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/3" />
                    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/4" />
                </div>
            </div>
            <div className="space-y-3">
                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded" />
                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-5/6" />
            </div>
        </div>
    )

    // Render empty state
    const renderEmpty = () => (
        <div className="flex flex-col items-center justify-center py-8 text-center">
            <div
                className={clsx(
                    sizeStyles.emptyIcon,
                    'rounded-2xl flex items-center justify-center mb-4',
                    'ring-1',
                    config.lightBg,
                    config.iconRing,
                    'transition-transform duration-300 group-hover:scale-105'
                )}
            >
                <Icon
                    className={clsx(
                        sizeStyles.emptyIconInner,
                        config.accent,
                        'opacity-60'
                    )}
                />
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
                {emptyMessage || t('common.noDataAvailable')}
            </p>
            {onAction && (
                <button
                    onClick={onAction}
                    className={clsx(
                        'mt-3 inline-flex items-center gap-1.5 text-sm font-medium',
                        config.accent,
                        'hover:underline underline-offset-2',
                        'focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                        'dark:focus:ring-offset-slate-900',
                        'transition-colors duration-200'
                    )}
                >
                    <Plus className="w-4 h-4" />
                    {emptyActionLabel ||
                        t('common.addFirst', 'Add your first item')}
                </button>
            )}
        </div>
    )

    return (
        <div className={cardStyles}>
            {/* Premium gradient accent bar */}
            <div
                className={clsx(
                    'absolute top-0 left-0 right-0 h-1',
                    'bg-linear-to-r',
                    config.bar,
                    config.barDark,
                    'opacity-90 group-hover:opacity-100',
                    'transition-opacity duration-300'
                )}
            />

            {/* Subtle corner glow effect */}
            <div
                className={clsx(
                    'absolute -top-12 -right-12 w-24 h-24',
                    'bg-linear-to-br opacity-10 group-hover:opacity-20',
                    config.bar,
                    'rounded-full',
                    'transition-opacity duration-500'
                )}
            />

            {/* Header */}
            <div
                role={collapsible ? 'button' : undefined}
                tabIndex={collapsible ? 0 : undefined}
                aria-expanded={collapsible ? !isCollapsed : undefined}
                onClick={collapsible ? handleCollapseToggle : undefined}
                onKeyDown={handleKeyDown}
                className={clsx(
                    'flex items-center justify-between relative z-10',
                    sizeStyles.headerPadding,
                    'border-b border-slate-100/80 dark:border-slate-800/80',
                    collapsible && [
                        'cursor-pointer select-none',
                        'hover:bg-slate-50/50 dark:hover:bg-slate-800/30',
                        'focus:outline-hidden focus:ring-2 focus:ring-inset focus:ring-primary-500-50',
                    ],
                    'transition-colors duration-200'
                )}
            >
                <div className="flex items-center gap-3 min-w-0">
                    {/* Icon container with ring */}
                    <div
                        className={clsx(
                            sizeStyles.iconSize,
                            'flex items-center justify-center rounded-xl',
                            'ring-1 shadow-xs',
                            config.lightBg,
                            config.iconRing,
                            'transition-[transform,box-shadow] duration-300',
                            'group-hover:shadow-md group-hover:scale-105'
                        )}
                    >
                        <Icon
                            className={clsx(
                                sizeStyles.iconInner,
                                config.accent
                            )}
                        />
                    </div>

                    {/* Title and counter */}
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <h3
                                className={clsx(
                                    sizeStyles.title,
                                    'font-semibold text-slate-800 dark:text-slate-100 tracking-tight truncate'
                                )}
                            >
                                {title}
                            </h3>

                            {/* Counter badge */}
                            {showCounter && totalCount > 0 && (
                                <span
                                    className={clsx(
                                        'inline-flex items-center justify-center px-2 py-0.5 rounded-full',
                                        'font-medium tabular-nums',
                                        sizeStyles.counter,
                                        config.badge,
                                        'transition-colors duration-200'
                                    )}
                                >
                                    {selectedCount}/{totalCount}
                                </span>
                            )}
                        </div>

                        {/* Subtitle or counter text */}
                        {(subtitle || (showCounter && totalCount === 0)) && (
                            <p
                                className={clsx(
                                    'text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate'
                                )}
                            >
                                {subtitle ||
                                    `${selectedCount} ${t('common.of', 'of')} ${totalCount} ${t('common.selected', 'selected')}`}
                            </p>
                        )}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                    {!showheaderAction ? headerAction : null}

                    {/* Action Button */}
                    {showAction && onAction && !collapsible && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                onAction()
                            }}
                            className={clsx(
                                'inline-flex items-center gap-1.5 font-medium rounded-lg',
                                sizeStyles.button,
                                config.lightBg,
                                config.accent,
                                config.buttonHover,
                                'active:scale-[0.98]',
                                'transition-colors duration-200',
                                'focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-500',
                                'dark:focus:ring-offset-slate-900'
                            )}
                        >
                            <Plus className={sizeStyles.buttonIcon} />
                            <span>{actionLabel || t('common.add', 'Add')}</span>
                        </button>
                    )}

                    {/* Collapse indicator */}
                    {collapsible && (
                        <ChevronRight
                            className={clsx(
                                'w-5 h-5 text-slate-400 dark:text-slate-500',
                                'transition-transform duration-300 ease-out',
                                !isCollapsed && 'rotate-90'
                            )}
                            aria-hidden="true"
                        />
                    )}
                </div>
            </div>

            {/* Content */}
            <div
                className={clsx(
                    sizeStyles.padding,
                    'relative z-10',
                    collapsible && isCollapsed && 'hidden'
                )}
                aria-hidden={collapsible && isCollapsed}
            >
                {loading
                    ? renderLoading()
                    : isEmpty && emptyMessage
                      ? renderEmpty()
                      : children}
            </div>
        </div>
    )
}

// Memoize the SectionCard component
export const SectionCard = React.memo(
    SectionCardComponent,
    (prevProps, nextProps) => {
        return (
            prevProps.title === nextProps.title &&
            prevProps.subtitle === nextProps.subtitle &&
            prevProps.variant === nextProps.variant &&
            prevProps.selectedCount === nextProps.selectedCount &&
            prevProps.totalCount === nextProps.totalCount &&
            prevProps.showCounter === nextProps.showCounter &&
            prevProps.actionLabel === nextProps.actionLabel &&
            prevProps.showAction === nextProps.showAction &&
            prevProps.emptyMessage === nextProps.emptyMessage &&
            prevProps.className === nextProps.className &&
            prevProps.collapsible === nextProps.collapsible &&
            prevProps.size === nextProps.size &&
            prevProps.loading === nextProps.loading &&
            prevProps.usePreferenceStyle === nextProps.usePreferenceStyle &&
            prevProps.children === nextProps.children
        )
    }
)

SectionCard.displayName = 'SectionCard'

export default SectionCard
