/**
 * StickyPremiumBar — Persistent premium display bar
 *
 * Sticks to bottom of wizard, shows calculated premium with dynamic
 * payment mode label from INPUTMODE masterkeyword.
 * Monthly sub-amount from backend (TOTALPAYABLEPREMIUM_MONTHLY) —
 * only shown when input mode is not monthly and value exists.
 *
 * Read-only display — does not trigger calculations.
 */
import React from 'react'
import {
    Calculator,
    Loader2,
    AlertCircle,
    Lock,
    TrendingDown,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { formatCurrency } from '@/constants/currency'
import { CurrencyIcon } from '@/components/ui/CurrencyIcon'

export interface StickyPremiumBarProps {
    /** Total premium amount. Null if not yet calculated. */
    premiumAmount: number | null
    /** True while premium API call is in progress */
    isCalculating: boolean
    /** Payment mode label from INPUTMODE keyword (e.g., "Annual", "Monthly", "Quarterly"). */
    premiumModeLabel?: string
    /** Monthly equivalent — only shown when input mode is not already monthly and backend returns non-zero */
    monthlyAmount?: number | null
    /** Error message from last calculation attempt */
    error?: string | null
    /** Callback to trigger premium calculation */
    onCalculate?: () => void
    /** Show a "Calculate Premium" button */
    showCalculateButton?: boolean
    /** Savings amount for multi-year/floater nudge */
    savingsAmount?: number | null
    /** Savings label, e.g. "2-year plan" */
    savingsLabel?: string
    /** Additional className */
    className?: string
}

export const StickyPremiumBar: React.FC<StickyPremiumBarProps> = ({
    premiumAmount,
    isCalculating,
    premiumModeLabel,
    monthlyAmount,
    error,
    onCalculate,
    showCalculateButton = false,
    savingsAmount,
    savingsLabel,
    className,
}) => {
    const { t } = useTranslation()

    const hasPremium = premiumAmount != null && premiumAmount > 0
    const hasMonthly = monthlyAmount != null && monthlyAmount > 0
    const hasSavings = savingsAmount != null && savingsAmount > 0

    // Don't render the bar at all when there's no premium and no active calculation
    if (!hasPremium && !isCalculating && !error && !showCalculateButton)
        return null

    return (
        <div
            className={clsx(
                'sticky bottom-0 z-10',
                'bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg',
                'border-t border-slate-200/80 dark:border-slate-700/80',
                'shadow-[0_-4px_16px_rgba(0,0,0,0.04)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.2)]',
                'px-4 sm:px-6 py-2.5 sm:py-3',
                'animate-fade-in-up',
                className
            )}
        >
            <div className="flex items-center justify-between gap-3 sm:gap-4">
                {/* ─── Left: Premium Display ─── */}
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    {/* Icon indicator */}
                    <div
                        className={clsx(
                            'w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0',
                            'transition-colors duration-300',
                            isCalculating
                                ? 'bg-primary-50 dark:bg-primary-900/30'
                                : error
                                  ? 'bg-red-50 dark:bg-red-900/20'
                                  : hasPremium
                                    ? 'bg-emerald-50 dark:bg-emerald-900/30'
                                    : 'bg-slate-100 dark:bg-slate-800'
                        )}
                    >
                        {isCalculating ? (
                            <Loader2 className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-primary-500 dark:text-primary-400 animate-spin" />
                        ) : error ? (
                            <AlertCircle className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-red-500 dark:text-red-400" />
                        ) : (
                            <CurrencyIcon
                                className={clsx(
                                    'w-4.5 h-4.5 sm:w-5 sm:h-5',
                                    hasPremium
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-slate-400 dark:text-slate-500'
                                )}
                            />
                        )}
                    </div>

                    {/* Premium content */}
                    <div className="min-w-0">
                        {isCalculating ? (
                            <div className="space-y-1">
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 animate-pulse">
                                    {t(
                                        'premium.calculating',
                                        'Calculating premium...'
                                    )}
                                </p>
                                {/* Skeleton bar for amount placeholder */}
                                <div className="h-5 w-28 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
                            </div>
                        ) : error ? (
                            <p className="text-sm font-medium text-red-600 dark:text-red-400 truncate max-w-[240px] sm:max-w-none">
                                {error}
                            </p>
                        ) : hasPremium ? (
                            <div className="space-y-0.5">
                                {/* Label row */}
                                <span className="text-[11px] sm:text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                    {t('premium.totalPremium', 'Total Premium')}
                                </span>
                                {/* Amount row */}
                                <div className="flex items-baseline gap-1.5 flex-wrap">
                                    <span className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
                                        {formatCurrency(premiumAmount)}
                                    </span>
                                    {premiumModeLabel && (
                                        <span className="text-[10px] sm:text-xs font-medium text-slate-400 dark:text-slate-500">
                                            /{premiumModeLabel}
                                        </span>
                                    )}
                                    {/* Monthly sub-amount — inline on desktop, below on mobile */}
                                    {hasMonthly && (
                                        <span className="text-[10px] sm:text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                                            <span className="hidden sm:inline mx-1 text-slate-300 dark:text-slate-600">
                                                •
                                            </span>
                                            <span className="sm:hidden block mt-0.5" />
                                            ~{formatCurrency(monthlyAmount)}/
                                            {t('premium.month', 'mo')}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* ─── Right: Actions & Badges ─── */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {/* Savings chip */}
                    {hasSavings && !isCalculating && (
                        <span
                            className={clsx(
                                'hidden sm:inline-flex items-center gap-1',
                                'px-2 py-1 rounded-lg',
                                'bg-emerald-50 dark:bg-emerald-900/30',
                                'text-[10px] sm:text-xs font-semibold',
                                'text-emerald-700 dark:text-emerald-300'
                            )}
                        >
                            <TrendingDown className="w-3 h-3" />
                            {t('premium.youSave', 'You save')}{' '}
                            {formatCurrency(savingsAmount!)}
                            {savingsLabel && (
                                <span className="text-emerald-500 dark:text-emerald-400 font-normal">
                                    {' '}
                                    {savingsLabel}
                                </span>
                            )}
                        </span>
                    )}

                    {/* Trust badge — only visible when no calculate button */}
                    {!showCalculateButton && hasPremium && !error && (
                        <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            <Lock className="w-3 h-3" />
                            {t('trust.secureEncrypted', 'Secure & Encrypted')}
                        </span>
                    )}

                    {/* Calculate button */}
                    {showCalculateButton && onCalculate && (
                        <button
                            type="button"
                            onClick={onCalculate}
                            disabled={isCalculating}
                            className={clsx(
                                'inline-flex items-center gap-1.5 sm:gap-2',
                                'px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl',
                                'text-xs sm:text-sm font-semibold text-white',
                                'bg-primary-600 hover:bg-primary-700',
                                'dark:bg-primary-500 dark:hover:bg-primary-600',
                                'shadow-sm hover:shadow-md',
                                'transition-all duration-200',
                                'disabled:opacity-50 disabled:cursor-not-allowed'
                            )}
                        >
                            {isCalculating ? (
                                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                            ) : (
                                <Calculator className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            )}
                            <span className="hidden sm:inline">
                                {t('premium.calculate', 'Calculate')}
                            </span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
