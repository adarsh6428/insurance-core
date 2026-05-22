/**
 * Shared Table Cell Components
 * Compact, consistent cell renderers for all listing pages
 * Supports dark mode, i18n ready, and responsive design
 */
import React, { useState, useCallback } from 'react'
import {
    Eye,
    CheckCircle2 as CheckCircleIcon,
    Circle as UnmappedIcon,
    Activity,
    Copy,
    Check,
} from 'lucide-react'
import { clsx } from 'clsx'
import { formatCurrency, formatCurrencyByCode } from '@/constants/currency'
import { useUIPreferencesStore } from '@/store/uiPreferencesStore'
import { formatDateByPreference } from '@/utils/formatters'

/**
 * IdCell - Clickable ID with optional subtitle and badge
 * Clean, readable design - no visual tricks
 */
interface IdCellProps {
    id: string | number | null | undefined
    subtitle?: string | null
    badge?: {
        text: string
        variant?: 'primary' | 'secondary' | 'neutral'
    }
    onClick?: () => void
    /** Number of characters to show from the end when truncating (default: no truncation) */
    truncateToLast?: number
    /** Show copy button on hover (default: true) */
    copyable?: boolean
}

export const IdCell: React.FC<IdCellProps> = ({
    id,
    subtitle,
    badge,
    onClick,
    truncateToLast,
    copyable = true,
}) => {
    const [copied, setCopied] = useState(false)

    const badgeColors = {
        primary:
            'bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-primary-400',
        secondary:
            'bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-400',
        neutral:
            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
    }

    const fullId = String(id || 'N/A')
    const displayId =
        truncateToLast && fullId.length > truncateToLast + 3
            ? `...${fullId.slice(-truncateToLast)}`
            : fullId

    const handleCopy = useCallback(
        async (e: React.MouseEvent) => {
            e.stopPropagation()
            try {
                await navigator.clipboard.writeText(fullId)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
            } catch (err) {
                console.error('Failed to copy:', err)
            }
        },
        [fullId]
    )

    return (
        <div className="flex flex-col group/id">
            <div className="flex items-center gap-1.5">
                {onClick ? (
                    <button
                        onClick={onClick}
                        title={truncateToLast ? fullId : undefined}
                        className="text-primary-600 dark:text-primary-400 font-medium hover:underline text-left text-sm"
                    >
                        {displayId}
                    </button>
                ) : (
                    <span
                        title={truncateToLast ? fullId : undefined}
                        className="font-medium text-primary-600 dark:text-primary-400 text-sm"
                    >
                        {displayId}
                    </span>
                )}
                {/* Copy button - shows on hover */}
                {copyable && fullId !== 'N/A' && (
                    <button
                        onClick={handleCopy}
                        className={clsx(
                            'p-0.5 rounded transition-all duration-150',
                            'opacity-0 group-hover/id:opacity-100',
                            copied
                                ? 'text-emerald-500 dark:text-emerald-400'
                                : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                        )}
                        title={copied ? 'Copied!' : 'Copy ID'}
                    >
                        {copied ? (
                            <Check className="w-3.5 h-3.5" />
                        ) : (
                            <Copy className="w-3.5 h-3.5" />
                        )}
                    </button>
                )}
                {badge && (
                    <span
                        className={clsx(
                            'px-1.5 py-0.5 text-[10px] font-semibold rounded',
                            badgeColors[badge.variant || 'neutral']
                        )}
                    >
                        {badge.text}
                    </span>
                )}
            </div>
            {subtitle && (
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mt-0.5 leading-tight">
                    {subtitle}
                </span>
            )}
        </div>
    )
}

/**
 * PartyCell - Name with optional subtitle (agent, type, etc.)
 */
interface PartyCellProps {
    name: string | null | undefined
    subtitle?: string | null
}

export const PartyCell: React.FC<PartyCellProps> = ({ name, subtitle }) => (
    <div className="flex flex-col">
        <span className="font-medium text-slate-900 dark:text-slate-100 text-sm">
            {name || '-'}
        </span>
        {subtitle && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {subtitle}
            </span>
        )}
    </div>
)

/**
 * AmountCell - Currency formatted with optional color coding
 */
interface AmountCellProps {
    amount: number | null | undefined
    variant?: 'default' | 'positive' | 'negative' | 'balance' | 'limit'
    bold?: boolean
    /** Currency code for multi-currency support (e.g., 'INR', 'USD') */
    currency?: string
}

export const AmountCell: React.FC<AmountCellProps> = ({
    amount,
    variant = 'default',
    bold = false,
    currency,
}) => {
    const value = amount ?? 0

    const getColorClass = () => {
        switch (variant) {
            case 'positive':
                return 'text-emerald-600 dark:text-emerald-400'
            case 'negative':
                return 'text-rose-600 dark:text-rose-400'
            case 'balance':
                if (value === 0) return 'text-slate-400 dark:text-slate-500'
                return 'text-amber-600 dark:text-amber-400'
            case 'limit':
                return 'text-blue-600 dark:text-blue-400'
            default:
                return 'text-slate-900 dark:text-slate-100'
        }
    }

    return (
        <span
            className={clsx(
                'tabular-nums text-sm',
                getColorClass(),
                bold ? 'font-semibold' : 'font-medium'
            )}
        >
            {currency
                ? formatCurrencyByCode(value, currency)
                : formatCurrency(value)}
        </span>
    )
}

/**
 * DateCell - Consistent compact date formatting
 * Supports relative dates (Today, Yesterday, etc.)
 */
interface DateCellProps {
    date: string | Date | null | undefined
    format?: 'short' | 'medium' | 'relative'
    /** Show time along with date */
    showTime?: boolean
}

export const DateCell: React.FC<DateCellProps> = ({
    date,
    format = 'short',
    showTime = false,
}) => {
    const dateFormat = useUIPreferencesStore(
        (state) => state.preferences.dateFormat
    )

    if (!date) {
        return <span className="text-slate-400 dark:text-slate-500">-</span>
    }

    const dateObj = typeof date === 'string' ? new Date(date) : date
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const dateDay = new Date(
        dateObj.getFullYear(),
        dateObj.getMonth(),
        dateObj.getDate()
    )
    const diffDays = Math.floor(
        (today.getTime() - dateDay.getTime()) / (1000 * 60 * 60 * 24)
    )

    // Format time if needed
    const timeStr = showTime
        ? dateObj.toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
          })
        : ''

    // Standard formatted date using user preference
    const formatted = formatDateByPreference(dateObj, dateFormat, {
        shortYear: format === 'short',
    })

    // Relative format - shows date on top with relative below
    if (format === 'relative') {
        let relativeStr = ''
        if (diffDays === 0) {
            relativeStr = 'Today'
        } else if (diffDays === 1) {
            relativeStr = 'Yesterday'
        } else if (diffDays === -1) {
            relativeStr = 'Tomorrow'
        } else if (diffDays > 1 && diffDays <= 7) {
            relativeStr = `${diffDays}d ago`
        } else if (diffDays < -1 && diffDays >= -7) {
            relativeStr = `In ${Math.abs(diffDays)}d`
        }

        // Color coding: Today = primary, Recent (yesterday/tomorrow/week) = secondary, Others = slate
        const getRelativeColor = () => {
            if (diffDays === 0)
                return 'text-primary-600 dark:text-primary-400 font-medium'
            if (Math.abs(diffDays) <= 7)
                return 'text-secondary-600 dark:text-secondary-400 font-medium'
            return 'text-slate-500 dark:text-slate-400'
        }

        return (
            <div className="flex flex-col">
                <span className="text-slate-700 dark:text-slate-300 text-sm whitespace-nowrap">
                    {formatted}
                </span>
                {relativeStr && (
                    <span
                        className={clsx(
                            'text-[11px] whitespace-nowrap',
                            getRelativeColor()
                        )}
                    >
                        ({relativeStr})
                    </span>
                )}
                {showTime && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {timeStr}
                    </span>
                )}
            </div>
        )
    }

    // Standard format
    return (
        <div className="flex flex-col">
            <span className="text-slate-700 dark:text-slate-300 text-sm whitespace-nowrap">
                {formatted}
            </span>
            {showTime && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {timeStr}
                </span>
            )}
        </div>
    )
}

/**
 * DateRangeCell - Typographic date range display
 *
 * Variants:
 * - "stacked" (default): Two-line dates with duration — clean editorial feel
 * - "inline": Single-line "01 Jan 25 — 01 Jan 26"
 */
interface DateRangeCellProps {
    fromDate: string | Date | null | undefined
    toDate: string | Date | null | undefined
    variant?: 'stacked' | 'inline'
    showDuration?: boolean
}

export const DateRangeCell: React.FC<DateRangeCellProps> = ({
    fromDate,
    toDate,
    variant = 'stacked',
    showDuration = true,
}) => {
    const dateFormat = useUIPreferencesStore(
        (state) => state.preferences.dateFormat
    )

    const formatDate = (date: string | Date | null | undefined) => {
        if (!date) return '-'
        const dateObj = typeof date === 'string' ? new Date(date) : date
        return formatDateByPreference(dateObj, dateFormat, { shortYear: true })
    }

    const duration = React.useMemo(() => {
        if (!showDuration || !fromDate || !toDate) return null
        const from =
            typeof fromDate === 'string' ? new Date(fromDate) : fromDate
        const to = typeof toDate === 'string' ? new Date(toDate) : toDate
        const months =
            (to.getFullYear() - from.getFullYear()) * 12 +
            (to.getMonth() - from.getMonth())
        if (months >= 12) {
            const years = Math.floor(months / 12)
            const rem = months % 12
            return rem > 0 ? `${years}y ${rem}m` : `${years}y`
        }
        return months > 0 ? `${months}m` : null
    }, [fromDate, toDate, showDuration])

    if (variant === 'inline') {
        return (
            <span className="text-slate-700 dark:text-slate-300 text-sm whitespace-nowrap">
                {formatDate(fromDate)} — {formatDate(toDate)}
            </span>
        )
    }

    return (
        <div className="inline-flex flex-col gap-px min-w-0">
            <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200 tabular-nums leading-snug tracking-tight whitespace-nowrap">
                {formatDate(fromDate)}
            </span>
            <span className="flex items-center gap-1.5">
                <span className="text-[13px] text-slate-400 dark:text-slate-500 tabular-nums leading-snug tracking-tight whitespace-nowrap">
                    {formatDate(toDate)}
                </span>
                {duration && (
                    <span className="text-[10px] font-semibold tracking-wide uppercase text-slate-400/80 dark:text-slate-500/80 leading-none">
                        {duration}
                    </span>
                )}
            </span>
        </div>
    )
}

/**
 * ViewButton - Consistent action button for table rows
 */
interface ViewButtonProps {
    onClick: (e: React.MouseEvent) => void
    label?: string
}

export const ViewButton: React.FC<ViewButtonProps> = ({
    onClick,
    label = 'View',
}) => (
    <button
        onClick={(e) => {
            e.stopPropagation()
            onClick(e)
        }}
        className={clsx(
            'inline-flex items-center gap-1 px-2.5 py-1 rounded-md',
            'text-sm font-medium',
            'text-slate-600 dark:text-slate-400',
            'hover:text-primary-600 hover:bg-primary-50',
            'dark:hover:text-primary-400 dark:hover:bg-slate-800',
            'transition-colors duration-150'
        )}
    >
        <Eye className="w-3.5 h-3.5" />
        {label}
    </button>
)

/**
 * TypeBadge - Compact badge for types (instrument, priority, etc.)
 */
interface TypeBadgeProps {
    icon?: React.ReactNode
    label: string
    variant?:
        | 'default'
        | 'primary'
        | 'secondary'
        | 'success'
        | 'warning'
        | 'danger'
}

export const TypeBadge: React.FC<TypeBadgeProps> = ({
    icon,
    label,
    variant = 'default',
}) => {
    const variantColors = {
        default:
            'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60',
        primary:
            'bg-primary-50 text-primary-700 dark:bg-slate-700 dark:text-primary-400 border-primary-200-60 dark:border-slate-600',
        secondary:
            'bg-secondary-50 text-secondary-700 dark:bg-slate-700 dark:text-secondary-400 border-secondary-200-60 dark:border-slate-600',
        success:
            'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/60',
        warning:
            'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200/60 dark:border-amber-800/60',
        danger: 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 border-rose-200/60 dark:border-rose-800/60',
    }

    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border',
                variantColors[variant]
            )}
        >
            {icon}
            {label}
        </span>
    )
}
/**
 * MappingStatusCell - Visual indicator for unmapped vs mapped amounts
 */
interface MappingStatusCellProps {
    receivedAmount?: number
    balanceAmount?: number
}

export const MappingStatusCell: React.FC<MappingStatusCellProps> = ({
    receivedAmount = 0,
    balanceAmount = 0,
}) => {
    const isFullyMapped = balanceAmount === 0
    const isPartiallyMapped =
        balanceAmount > 0 && balanceAmount < receivedAmount

    let variant: 'success' | 'warning' | 'primary' = 'warning'
    let Icon = UnmappedIcon

    if (isFullyMapped) {
        variant = 'success'
        Icon = CheckCircleIcon
    } else if (isPartiallyMapped) {
        variant = 'primary'
        Icon = Activity
    }

    const colors = {
        success: 'text-emerald-500 dark:text-emerald-400',
        primary: 'text-primary-500 dark:text-primary-400',
        warning: 'text-amber-500 dark:text-amber-400',
    }

    const bgColors = {
        success: 'bg-emerald-50 dark:bg-emerald-900/20',
        primary: 'bg-primary-50 dark:bg-slate-800/50',
        warning: 'bg-amber-50 dark:bg-amber-900/20',
    }

    return (
        <div className="flex items-center">
            <div
                className={clsx(
                    'flex items-center justify-center p-2 rounded-lg border',
                    bgColors[variant],
                    variant === 'success'
                        ? 'border-emerald-200/50 dark:border-emerald-800/50'
                        : variant === 'primary'
                          ? 'border-primary-200-50 dark:border-slate-600'
                          : 'border-amber-200/50 dark:border-amber-800/50'
                )}
            >
                <Icon className={clsx('w-5 h-5', colors[variant])} />
            </div>
        </div>
    )
}
