/**
 * CommonUI - Shared UI components for wizard steps
 * Optimized with React.memo to prevent unnecessary re-renders
 *
 * Design: Premium fintech aesthetic with gradients and refined styling
 * Dark Mode: Full support via dark: variants
 * Theme: Uses primary/secondary CSS variables for brand consistency
 */
import React from 'react'
import { clsx } from 'clsx'
import { Loader2, Inbox } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

/**
 * LoadingSpinner - Themed loading indicator
 * Uses primary theme color for spinner with glow effect
 */
interface LoadingSpinnerProps {
    message?: string
    size?: 'sm' | 'md' | 'lg'
}

const LoadingSpinnerComponent: React.FC<LoadingSpinnerProps> = ({
    message,
    size = 'md',
}) => {
    const { t } = useTranslation()
    const displayMessage = message ?? t('common.loading')
    const sizeClasses = {
        sm: 'w-5 h-5',
        md: 'w-8 h-8',
        lg: 'w-12 h-12',
    }

    return (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="relative">
                <div
                    className={clsx(
                        sizeClasses[size],
                        'absolute inset-0 rounded-full',
                        'bg-linear-to-br from-primary-100 to-primary-50',
                        'dark:from-slate-700 dark:to-slate-800',
                        'blur-xs'
                    )}
                />
                <Loader2
                    className={clsx(
                        sizeClasses[size],
                        'relative animate-spin',
                        'text-primary-600 dark:text-primary-400'
                    )}
                />
            </div>
            {displayMessage && (
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {displayMessage}
                </span>
            )}
        </div>
    )
}

export const LoadingSpinner = React.memo(LoadingSpinnerComponent)

/**
 * SummaryBox - Themed summary/highlight box
 * Uses primary theme colors with dark mode support and refined gradients
 */
interface SummaryBoxProps {
    title?: string
    icon?: React.ReactNode
    children: React.ReactNode
    variant?: 'primary' | 'success' | 'warning' | 'info'
    className?: string
}

const SummaryBoxComponent: React.FC<SummaryBoxProps> = ({
    title,
    icon,
    children,
    variant = 'primary',
    className = '',
}) => {
    const variantStyles = {
        primary: {
            container: clsx(
                'bg-linear-to-br from-primary-50 to-primary-100-80',
                'dark:from-slate-700 dark:to-slate-800',
                'border-primary-200-80 dark:border-primary-700-60'
            ),
            iconBg: 'bg-primary-100 dark:bg-primary-800',
            title: 'text-primary-800 dark:text-primary-300',
        },
        success: {
            container: clsx(
                'bg-linear-to-br from-emerald-50 to-emerald-100/80',
                'dark:from-slate-700 dark:to-slate-800',
                'border-emerald-200/80 dark:border-emerald-700/60'
            ),
            iconBg: 'bg-emerald-100 dark:bg-emerald-800',
            title: 'text-emerald-800 dark:text-emerald-300',
        },
        warning: {
            container: clsx(
                'bg-linear-to-br from-amber-50 to-amber-100/80',
                'dark:from-slate-700 dark:to-slate-800',
                'border-amber-200/80 dark:border-amber-700/60'
            ),
            iconBg: 'bg-amber-100 dark:bg-amber-800',
            title: 'text-amber-800 dark:text-amber-300',
        },
        info: {
            container: clsx(
                'bg-linear-to-br from-blue-50 to-blue-100/80',
                'dark:from-slate-700 dark:to-slate-800',
                'border-blue-200/80 dark:border-blue-700/60'
            ),
            iconBg: 'bg-blue-100 dark:bg-blue-800',
            title: 'text-blue-800 dark:text-blue-300',
        },
    }

    const styles = variantStyles[variant]

    return (
        <div
            className={clsx(
                styles.container,
                'border rounded-xl p-4 md:p-5',
                'shadow-xs',
                className
            )}
        >
            {title && (
                <div className="flex items-center gap-3 mb-4">
                    {icon && (
                        <div
                            className={clsx(
                                'w-8 h-8 rounded-lg flex items-center justify-center',
                                styles.iconBg,
                                styles.title
                            )}
                        >
                            {icon}
                        </div>
                    )}
                    <h4
                        className={clsx(
                            'font-semibold text-sm tracking-tight',
                            styles.title
                        )}
                    >
                        {title}
                    </h4>
                </div>
            )}
            {children}
        </div>
    )
}

export const SummaryBox = React.memo(SummaryBoxComponent)

/**
 * EmptyState - Display when no data/fields configured
 * Premium design with refined iconography
 */
interface EmptyStateProps {
    message: string
    hint?: string
    icon?: React.ReactNode
    action?: React.ReactNode
}

const EmptyStateComponent: React.FC<EmptyStateProps> = ({
    message,
    hint,
    icon,
    action,
}) => {
    return (
        <div className="flex flex-col items-center justify-center py-10 text-center">
            <div
                className={clsx(
                    'w-14 h-14 rounded-2xl flex items-center justify-center mb-4',
                    'bg-slate-100 dark:bg-slate-800',
                    'border border-slate-200/80 dark:border-slate-700/60'
                )}
            >
                {icon || (
                    <Inbox className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                )}
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
                {message}
            </p>
            {hint && (
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                    {hint}
                </p>
            )}
            {action && <div className="mt-4">{action}</div>}
        </div>
    )
}

export const EmptyState = React.memo(EmptyStateComponent)

/**
 * SectionDescription - Consistent description text for sections
 */
interface SectionDescriptionProps {
    children: React.ReactNode
    className?: string
}

const SectionDescriptionComponent: React.FC<SectionDescriptionProps> = ({
    children,
    className = '',
}) => {
    return (
        <p
            className={`text-sm text-gray-600 dark:text-gray-300 mb-4 ${className}`}
        >
            {children}
        </p>
    )
}

export const SectionDescription = React.memo(SectionDescriptionComponent)

/**
 * DataRow - Key-value display row for summaries
 * Clean typography with subtle hover effects
 */
interface DataRowProps {
    label: string
    value: React.ReactNode
    highlight?: boolean
    className?: string
}

const DataRowComponent: React.FC<DataRowProps> = ({
    label,
    value,
    highlight = false,
    className = '',
}) => {
    return (
        <div className={clsx('group', className)}>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                {label}
            </span>
            <p
                className={clsx(
                    'mt-0.5 font-medium text-sm',
                    highlight
                        ? 'text-primary-700 dark:text-primary-300'
                        : 'text-slate-900 dark:text-white'
                )}
            >
                {value || (
                    <span className="text-slate-400 dark:text-slate-500">
                        —
                    </span>
                )}
            </p>
        </div>
    )
}

export const DataRow = React.memo(DataRowComponent)

/**
 * DataGrid - Grid layout for data display
 */
interface DataGridProps {
    children: React.ReactNode
    columns?: 2 | 3 | 4 | 5
    className?: string
}

const DataGridComponent: React.FC<DataGridProps> = ({
    children,
    columns = 4,
    className = '',
}) => {
    const gridCols = {
        2: 'grid-cols-2',
        3: 'grid-cols-2 md:grid-cols-3',
        4: 'grid-cols-2 md:grid-cols-4',
        5: 'grid-cols-2 md:grid-cols-5',
    }

    return (
        <div className={`grid ${gridCols[columns]} gap-4 text-sm ${className}`}>
            {children}
        </div>
    )
}

export const DataGrid = React.memo(DataGridComponent)

/**
 * Divider - Themed horizontal divider
 */
interface DividerProps {
    className?: string
}

const DividerComponent: React.FC<DividerProps> = ({ className = '' }) => {
    return (
        <div
            className={`border-t border-gray-200 dark:border-slate-700 ${className}`}
        />
    )
}

export const Divider = React.memo(DividerComponent)

export default {
    LoadingSpinner,
    SummaryBox,
    EmptyState,
    SectionDescription,
    DataRow,
    DataGrid,
    Divider,
}
