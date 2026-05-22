/**
 * Badge - Premium fintech badge component
 *
 * Design: Refined status indicators with gradient accents
 * Features: Multiple variants, sizes, icons, pulsing dot, removable
 */
import React from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { X } from 'lucide-react'

export type BadgeVariant =
    | 'default'
    | 'primary'
    | 'secondary'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'
    | 'premium'
    | 'outline'
export type BadgeSize = 'xs' | 'sm' | 'md' | 'lg'

interface BadgeProps {
    children: React.ReactNode
    variant?: BadgeVariant
    size?: BadgeSize
    icon?: React.ReactNode
    dot?: boolean
    pulse?: boolean
    removable?: boolean
    onRemove?: () => void
    onClick?: (event: React.MouseEvent<HTMLSpanElement>) => void
    className?: string
    backgroundColor?: string // Custom hex background
    textColor?: string // Custom hex text color
}

export const Badge: React.FC<BadgeProps> = ({
    children,
    variant = 'default',
    size = 'sm',
    icon,
    dot = false,
    pulse = false,
    removable = false,
    onRemove,
    onClick,
    className,
    backgroundColor,
    textColor,
}) => {
    const { t } = useTranslation()
    // For custom colors from master keywords, we use CSS to handle dark mode
    // The 'badge-custom-colors' class applies CSS filter in dark mode for automatic adaptation
    const hasCustomColors = Boolean(backgroundColor || textColor)

    // Variant styles with gradient backgrounds
    const variants: Record<
        BadgeVariant,
        { bg: string; text: string; dot: string; border: string }
    > = {
        default: {
            bg: 'bg-slate-100 dark:bg-slate-700',
            text: 'text-slate-700 dark:text-slate-200',
            dot: 'bg-slate-500 dark:bg-slate-400',
            border: 'border-slate-200/60 dark:border-slate-600',
        },
        primary: {
            bg: 'bg-primary-50 dark:bg-primary-900/30',
            text: 'text-primary-700 dark:text-primary-300',
            dot: 'bg-primary-500 dark:bg-primary-400',
            border: 'border-primary-200/50 dark:border-primary-700/40',
        },
        secondary: {
            bg: 'bg-secondary-50 dark:bg-secondary-900/30',
            text: 'text-secondary-700 dark:text-secondary-300',
            dot: 'bg-secondary-500 dark:bg-secondary-400',
            border: 'border-secondary-200/50 dark:border-slate-600',
        },
        success: {
            bg: 'bg-emerald-50 dark:bg-emerald-900/30',
            text: 'text-emerald-700 dark:text-emerald-300',
            dot: 'bg-emerald-500 dark:bg-emerald-400',
            border: 'border-emerald-200/50 dark:border-emerald-700/40',
        },
        warning: {
            bg: 'bg-amber-50 dark:bg-amber-900/30',
            text: 'text-amber-700 dark:text-amber-300',
            dot: 'bg-amber-500 dark:bg-amber-400',
            border: 'border-amber-200/50 dark:border-amber-700/40',
        },
        danger: {
            bg: 'bg-rose-50 dark:bg-rose-900/30',
            text: 'text-rose-700 dark:text-rose-300',
            dot: 'bg-rose-500 dark:bg-rose-400',
            border: 'border-rose-200/50 dark:border-rose-700/40',
        },
        info: {
            bg: 'bg-blue-50 dark:bg-blue-900/30',
            text: 'text-blue-700 dark:text-blue-300',
            dot: 'bg-blue-500 dark:bg-blue-400',
            border: 'border-blue-200/50 dark:border-blue-700/40',
        },
        premium: {
            bg: 'bg-linear-to-r from-secondary-400 to-secondary-500',
            text: 'text-secondary-950',
            dot: 'bg-secondary-700',
            border: 'border-secondary-400-60',
        },
        outline: {
            bg: 'bg-transparent',
            text: 'text-slate-700 dark:text-slate-300',
            dot: 'bg-slate-500 dark:bg-slate-400',
            border: 'border-slate-300 dark:border-slate-600',
        },
    }

    // Size styles - compact fintech density
    const sizes: Record<
        BadgeSize,
        { padding: string; text: string; icon: string; dot: string }
    > = {
        xs: {
            padding: 'px-1.5 py-0.5',
            text: 'text-[10px] tracking-wide',
            icon: 'w-2.5 h-2.5',
            dot: 'w-1 h-1',
        },
        sm: {
            padding: 'px-2 py-0.5',
            text: 'text-[11px] tracking-wide',
            icon: 'w-3 h-3',
            dot: 'w-1.5 h-1.5',
        },
        md: {
            padding: 'px-2.5 py-0.5',
            text: 'text-xs tracking-wide',
            icon: 'w-3 h-3',
            dot: 'w-1.5 h-1.5',
        },
        lg: {
            padding: 'px-3 py-1',
            text: 'text-xs tracking-wide',
            icon: 'w-3.5 h-3.5',
            dot: 'w-1.5 h-1.5',
        },
    }

    const variantStyle = variants[variant]
    const sizeStyle = sizes[size]

    return (
        <span
            onClick={onClick}
            className={clsx(
                'inline-flex items-center gap-1 font-body font-semibold rounded-full',
                'transition-all duration-200',
                'border',
                onClick && 'cursor-pointer hover:shadow-xs active:scale-95',
                !backgroundColor && variantStyle.bg,
                !textColor && variantStyle.text,
                !backgroundColor && variantStyle.border,
                sizeStyle.padding,
                sizeStyle.text,
                removable && 'pr-1',
                // CSS class for dark mode color adaptation via filter
                hasCustomColors && 'badge-custom-colors',
                className
            )}
            style={{
                backgroundColor: backgroundColor || undefined,
                color: textColor || undefined,
                borderColor: backgroundColor
                    ? `${backgroundColor}40`
                    : undefined, // Subtle border if custom bg
            }}
        >
            {/* Dot indicator */}
            {dot && (
                <span className="relative shrink-0">
                    <span
                        className={clsx(
                            sizeStyle.dot,
                            'rounded-full',
                            variantStyle.dot
                        )}
                    />
                    {pulse && (
                        <span
                            className={clsx(
                                'absolute inset-0 rounded-full animate-ping opacity-75',
                                variantStyle.dot
                            )}
                        />
                    )}
                </span>
            )}

            {/* Icon */}
            {icon && (
                <span
                    className={clsx(
                        sizeStyle.icon,
                        'shrink-0 [&>svg]:w-full [&>svg]:h-full'
                    )}
                    aria-hidden="true"
                >
                    {icon}
                </span>
            )}

            {/* Content */}
            <span className="truncate">{children}</span>

            {/* Remove button */}
            {removable && onRemove && (
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation()
                        onRemove()
                    }}
                    className={clsx(
                        'shrink-0 rounded-full p-0.5 ml-0.5',
                        'hover:bg-black/10 dark:hover:bg-white/10',
                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-current',
                        'transition-colors duration-150'
                    )}
                    aria-label={t('ui.badge.dismiss', 'Dismiss')}
                >
                    <X
                        className={clsx(
                            sizeStyle.icon,
                            'opacity-60 hover:opacity-100'
                        )}
                    />
                </button>
            )}
        </span>
    )
}

/**
 * StatusBadge - Predefined status badges for common application statuses
 *
 * This is a pure presentational component - it does NOT fetch data.
 * Uses a local config map for status styling. For custom colors from master keywords,
 * parent components should pass label/variant/backgroundColor/textColor props.
 */
interface StatusBadgeProps {
    status?: string
    /** Optional custom label (overrides default config) */
    label?: string
    /** Optional custom variant (overrides default config) */
    variant?: BadgeVariant
    /** Optional custom background color (hex) */
    backgroundColor?: string
    /** Optional custom text color (hex) */
    textColor?: string
    className?: string
    showDot?: boolean
    pulse?: boolean
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
    status,
    label,
    variant,
    backgroundColor,
    textColor,
    className,
    showDot = false,
    pulse = false,
}) => {
    const { t } = useTranslation()

    // Status configuration mapping for common statuses
    const statusConfig: Record<
        string,
        { variant: BadgeVariant; label: string; shouldPulse?: boolean }
    > = {
        // Quote/Application status codes
        DRAFT: { variant: 'default', label: t('status.draft') },
        ACTV: { variant: 'success', label: t('status.active') },
        INACTV: { variant: 'warning', label: t('status.inactive') },
        PEND: {
            variant: 'warning',
            label: t('status.pendingDocuments'),
            shouldPulse: true,
        },
        APPR: { variant: 'success', label: t('status.approved') },
        REJT: { variant: 'danger', label: t('status.rejected') },
        ISSU: { variant: 'success', label: t('status.issued') },

        // Workflow states
        REFUW: { variant: 'warning', label: t('status.referredToUW') },
        REFHOUW: { variant: 'warning', label: t('status.referredToHO') },

        // Policy lifecycle
        EXPD: { variant: 'danger', label: t('status.expired') },
        CNCL: { variant: 'danger', label: t('status.cancelled') },
        LPSD: { variant: 'danger', label: t('status.lapsed') },

        // Payout statuses
        DRFT: { variant: 'info', label: t('status.draft') },
        INIT: { variant: 'info', label: t('status.initiated') },
        PROC: {
            variant: 'info',
            label: t('status.processing'),
            shouldPulse: true,
        },
        PYIP: {
            variant: 'primary',
            label: t('status.paymentInitiated'),
            shouldPulse: true,
        },
        PAID: { variant: 'success', label: t('status.paid') },
        PFAL: { variant: 'danger', label: t('status.paymentFailed') },
        BREJ: { variant: 'danger', label: t('status.bankRejected') },
        HOLD: { variant: 'warning', label: t('status.onHold') },
        ESCL: { variant: 'warning', label: t('status.escalated') },
        VFAL: { variant: 'danger', label: t('status.validationFailed') },
        ERIP: { variant: 'danger', label: t('status.errorInProcessing') },

        // Receipt/Payment statuses
        SUBM: {
            variant: 'info',
            label: t('status.submitted'),
            shouldPulse: true,
        },
        ACPT: { variant: 'success', label: t('status.accepted') },
        DEPS: { variant: 'info', label: t('status.deposited') },
        RLSD: { variant: 'success', label: t('status.realised') },
        BNCD: { variant: 'danger', label: t('status.bounced') },
        REIS: { variant: 'info', label: t('status.reissued') },
        REVR: { variant: 'warning', label: t('status.reversed') },

        // Claims statuses (INIT, APPR, REJT, PAID, HOLD, CNCL already defined above)
        OPEN: { variant: 'primary', label: t('status.open') },
        INPR: {
            variant: 'warning',
            label: t('status.inProgress'),
            shouldPulse: true,
        },
        UNDR: {
            variant: 'info',
            label: t('status.underReview'),
            shouldPulse: true,
        },
        SURV: {
            variant: 'warning',
            label: t('status.surveyPending'),
            shouldPulse: true,
        },
        SETL: { variant: 'success', label: t('status.settled') },
        CLSD: { variant: 'danger', label: t('status.closed') },
        REOP: { variant: 'warning', label: t('status.reopened') },
        LITG: { variant: 'danger', label: t('status.litigation') },

        // Service Request statuses (INPR, CNCL, ERIP already defined above)
        NEEW: { variant: 'info', label: t('status.new') },
        CMPL: { variant: 'success', label: t('status.completed') },
        REVW: {
            variant: 'warning',
            label: t('status.underReview'),
            shouldPulse: true,
        },
        RJCT: { variant: 'danger', label: t('status.rejected') },
    }

    const config = status
        ? statusConfig[status] || {
              variant: 'default' as BadgeVariant,
              label: status,
          }
        : { variant: 'default' as BadgeVariant, label: '-' }

    // Props override config (for custom master keyword colors)
    const finalLabel = label || config.label
    const finalVariant = variant || config.variant

    // When custom props are provided (label/variant/colors), skip config's shouldPulse
    const hasCustomProps = label || variant || backgroundColor || textColor
    const shouldPulse = hasCustomProps ? pulse : pulse || config.shouldPulse
    const shouldShowDot = hasCustomProps ? showDot : showDot || shouldPulse

    return (
        <Badge
            variant={finalVariant}
            backgroundColor={backgroundColor}
            textColor={textColor}
            dot={shouldShowDot}
            pulse={shouldPulse}
            className={className}
        >
            {finalLabel}
        </Badge>
    )
}

/**
 * CountBadge - Numeric count badge (for notifications, etc.)
 */
interface CountBadgeProps {
    count: number
    max?: number
    variant?: BadgeVariant
    size?: BadgeSize
    className?: string
}

export const CountBadge: React.FC<CountBadgeProps> = ({
    count,
    max = 99,
    variant = 'danger',
    size = 'xs',
    className,
}) => {
    if (count <= 0) return null

    const displayCount = count > max ? `${max}+` : count.toString()

    return (
        <Badge
            variant={variant}
            size={size}
            className={clsx('min-w-4.5 justify-center', className)}
        >
            {displayCount}
        </Badge>
    )
}
