/**
 * PremiumDisplay - Compact premium display component
 * For showing premium amounts in a simple, highlighted format
 *
 * Use Cases:
 * - Quick premium preview in coverage steps
 * - Payment confirmation screens
 * - Quote result cards
 *
 * For detailed breakdowns with taxes and add-ons, use PremiumBreakdown component instead.
 */
import React from 'react'
import { Calculator, Loader2, AlertCircle } from 'lucide-react'
import { formatCurrency } from '@/constants/currency'
import { CurrencyIcon } from '@/components/ui/CurrencyIcon'

export interface PremiumDisplayProps {
    /** Premium amount to display */
    amount?: number
    /** Optional label (default: 'Total Premium') */
    label?: string
    /** Loading state */
    loading?: boolean
    /** Error state */
    error?: string | null
    /** Variant: 'default' | 'compact' | 'large' */
    variant?: 'default' | 'compact' | 'large'
    /** Show currency icon */
    showIcon?: boolean
    /** Custom background color classes */
    bgColor?: string
    /** Custom border color classes */
    borderColor?: string
    /** Optional subtitle/description */
    subtitle?: string
    /** Show as inline (horizontal layout) */
    inline?: boolean
}

export const PremiumDisplay: React.FC<PremiumDisplayProps> = ({
    amount,
    label = 'Total Premium',
    loading = false,
    error = null,
    variant = 'default',
    showIcon = true,
    bgColor = 'bg-primary-50 dark:bg-slate-800',
    borderColor = 'border-primary-200 dark:border-primary-800',
    subtitle,
    inline = false,
}) => {
    // Variant-specific styles
    const variantStyles = {
        compact: {
            padding: 'p-3',
            labelSize: 'text-sm',
            amountSize: 'text-lg',
            iconSize: 'w-4 h-4',
        },
        default: {
            padding: 'p-4',
            labelSize: 'text-sm sm:text-base',
            amountSize: 'text-xl sm:text-2xl',
            iconSize: 'w-5 h-5',
        },
        large: {
            padding: 'p-6',
            labelSize: 'text-base sm:text-lg',
            amountSize: 'text-2xl sm:text-3xl',
            iconSize: 'w-6 h-6',
        },
    }

    const styles = variantStyles[variant]

    // Loading state
    if (loading) {
        return (
            <div
                className={`${bgColor} border ${borderColor} rounded-xl ${styles.padding}`}
            >
                <div className="flex items-center justify-center gap-3">
                    <Loader2
                        className={`${styles.iconSize} text-primary-600 dark:text-primary-400 animate-spin`}
                    />
                    <span
                        className={`${styles.labelSize} text-primary-700 dark:text-primary-300 font-medium`}
                    >
                        Calculating premium...
                    </span>
                </div>
            </div>
        )
    }

    // Error state
    if (error) {
        return (
            <div className="bg-red-50 dark:bg-slate-800 border border-red-200 dark:border-red-800 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-red-700 dark:text-red-300">
                            Premium Calculation Failed
                        </p>
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                            {error}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    // No amount provided
    if (amount === undefined || amount === null) {
        return (
            <div
                className={`${bgColor} border ${borderColor} rounded-xl ${styles.padding}`}
            >
                <div className="flex items-center justify-center gap-3 text-gray-500 dark:text-gray-400">
                    <Calculator className={styles.iconSize} />
                    <span className={styles.labelSize}>
                        Premium not calculated yet
                    </span>
                </div>
            </div>
        )
    }

    // Inline layout (horizontal)
    if (inline) {
        return (
            <div
                className={`${bgColor} border ${borderColor} rounded-xl ${styles.padding}`}
            >
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        {showIcon && (
                            <CurrencyIcon
                                size="sm"
                                className="text-primary-600 dark:text-primary-400"
                            />
                        )}
                        <div>
                            <span
                                className={`${styles.labelSize} text-primary-800 dark:text-primary-300 font-medium`}
                            >
                                {label}
                            </span>
                            {subtitle && (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>
                    <span
                        className={`${styles.amountSize} font-bold text-primary-900 dark:text-primary-200`}
                    >
                        {formatCurrency(amount, true, 2)}
                    </span>
                </div>
            </div>
        )
    }

    // Default layout (vertical/centered)
    return (
        <div
            className={`${bgColor} border ${borderColor} rounded-xl ${styles.padding}`}
        >
            <div className="flex flex-col items-center text-center">
                {showIcon && (
                    <div className="mb-2">
                        <CurrencyIcon
                            size="md"
                            className="text-primary-600 dark:text-primary-400"
                        />
                    </div>
                )}
                <span
                    className={`${styles.labelSize} text-primary-700 dark:text-primary-300 font-medium mb-1`}
                >
                    {label}
                </span>
                {subtitle && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                        {subtitle}
                    </p>
                )}
                <span
                    className={`${styles.amountSize} font-bold text-primary-900 dark:text-primary-200`}
                >
                    {formatCurrency(amount, true, 2)}
                </span>
            </div>
        </div>
    )
}

export default PremiumDisplay
