/**
 * PremiumBreakdown - Displays calculated premium with clear visual hierarchy
 * Design: Clean, scannable, consistent styling with dark mode support
 */
import React, { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Calculator,
    ChevronDown,
    ChevronUp,
    AlertCircle,
    Loader2,
    RefreshCw,
} from 'lucide-react'
import { formatCurrency } from '@/constants/currency'
import { CurrencyIcon } from '@/components/ui/CurrencyIcon'
import type { ParsedPremiumData } from '@/services/quoteCalculationService'

interface PremiumBreakdownProps {
    premiumData: ParsedPremiumData | null
    loading?: boolean
    error?: string | null
    onRetry?: () => void
    compact?: boolean
    /** LOB code - affects display labels */
    lob?: string
    /** SubLOB code - affects display labels */
    sublob?: string
    /** Monthly premium from backend (TOTALPAYABLEPREMIUM_MONTHLY). Not shown when input mode is already monthly. */
    monthlyAmount?: number | null
    /** Payment mode display label from INPUTMODE keyword (e.g., "Annual", "Monthly") */
    premiumModeLabel?: string
}

export const PremiumBreakdown: React.FC<PremiumBreakdownProps> = ({
    premiumData,
    loading = false,
    error = null,
    onRetry,
    compact = false,
    lob,
    sublob,
    monthlyAmount,
    premiumModeLabel,
}) => {
    const { t } = useTranslation()
    const [showAddons, setShowAddons] = useState(false)
    const [showTaxes, setShowTaxes] = useState(true)

    // For FIRE LOB with CPIP SubLOB: hide base premium, show "Section Wise Premium" instead of "Add-on Covers"
    const isFireCPIP = lob === 'FIRE' && sublob === 'CPIP'
    const isGHI = lob === 'GHI'
    let sectionPremiumLabel = t('premium.addonCovers')
    if (isFireCPIP) {
        sectionPremiumLabel = t('premium.sectionWisePremium')
    } else if (isGHI) {
        sectionPremiumLabel = t(
            'premium.coverageWisePremium',
            'Coverage Wise Premium'
        )
    }

    const isMoto = lob === 'MOTO'

    // MOTO-specific: separate OD, TP, and sub-addons from the flat addonPremiums list
    const odEntry = isMoto
        ? premiumData?.addonPremiums?.find((a) => a.code === 'NET_OD')
        : undefined
    const tpEntry = isMoto
        ? premiumData?.addonPremiums?.find((a) => a.code === 'NET_TP')
        : undefined
    const motorAddons = isMoto
        ? (premiumData?.addonPremiums ?? []).filter(
              (a) => a.code !== 'NET_OD' && a.code !== 'NET_TP'
          )
        : []

    // TODO: TEMP - For ULIP sublob, use MODAL_PREM for net/gross/payable premium display
    const isULIP = sublob?.toUpperCase() === 'ULIP'
    const ulipModalPrem =
        isULIP && premiumData?.modalPrem ? premiumData.modalPrem : null

    // Loading state
    if (loading) {
        return (
            <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-8">
                <div className="flex flex-col items-center justify-center">
                    <Loader2 className="w-10 h-10 text-primary-600 dark:text-primary-400 animate-spin mb-4" />
                    <p className="text-gray-700 dark:text-gray-200 font-medium">
                        {t('premium.calculating')}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {t('premium.calculatingHint')}
                    </p>
                </div>
            </div>
        )
    }

    // Error state
    if (error) {
        return (
            <div className="bg-white dark:bg-slate-800 border border-red-200 dark:border-red-800 rounded-xl p-6">
                <div className="flex flex-col items-center justify-center">
                    <AlertCircle className="w-10 h-10 text-red-500 dark:text-red-400 mb-3" />
                    <p className="text-red-700 dark:text-red-300 font-medium mb-2">
                        {t('premium.calculationFailed')}
                    </p>
                    <p className="text-sm text-red-600 dark:text-red-400 text-center mb-4 max-w-md">
                        {error}
                    </p>
                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                        >
                            <RefreshCw className="w-4 h-4" />
                            {t('common.retry')}
                        </button>
                    )}
                </div>
            </div>
        )
    }

    // No data state
    if (!premiumData) {
        return null
    }

    // Compact view
    if (compact) {
        return (
            <div className="bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-primary-800 rounded-xl p-4">
                <div className="flex items-center justify-between">
                    <span className="text-primary-800 dark:text-primary-300 font-medium">
                        {t('premium.totalPremium')}
                    </span>
                    <span className="text-2xl font-bold text-primary-900 dark:text-primary-200">
                        {formatCurrency(premiumData.finalPremium)}
                    </span>
                </div>
            </div>
        )
    }

    const hasAddons = premiumData.addonPremiums.length > 0
    const hasDiscounts = premiumData.discounts.length > 0
    const hasTaxes = premiumData.taxes.length > 0 || premiumData.stampDuty > 0

    return (
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-gray-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                    <Calculator className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <h3 className="font-semibold text-gray-800 dark:text-gray-100">
                        {t('premium.premiumSummary')}
                    </h3>
                </div>
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        disabled={loading}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-md transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <RefreshCw
                            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                        />
                        {loading
                            ? t('premium.calculating')
                            : t('premium.recalculate')}
                    </button>
                )}
            </div>

            {/* Content */}
            <div className="divide-y divide-gray-100 dark:divide-slate-700">
                {isMoto ? (
                    <>
                        {/* OD header row with addon sub-items */}
                        {odEntry && (
                            <div>
                                <div className="flex items-center justify-between px-5 py-3">
                                    <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                                        {odEntry.name}
                                    </span>
                                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                                        {formatCurrency(
                                            odEntry.premium,
                                            true,
                                            2
                                        )}
                                    </span>
                                </div>
                                {motorAddons.map((addon) => (
                                    <div
                                        key={addon.code}
                                        className="flex items-center justify-between px-8 py-2 text-sm bg-gray-50 dark:bg-slate-900 border-t border-gray-100 dark:border-slate-700"
                                    >
                                        <span className="text-gray-500 dark:text-gray-400">
                                            <span className="text-gray-300 dark:text-slate-600 mr-1">
                                                ↳
                                            </span>
                                            {addon.name}
                                        </span>
                                        <span className="text-gray-600 dark:text-gray-300">
                                            {formatCurrency(
                                                addon.premium,
                                                true,
                                                2
                                            )}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                        {/* TP header row */}
                        {tpEntry && (
                            <div className="flex items-center justify-between px-5 py-3">
                                <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                                    {tpEntry.name}
                                </span>
                                <span className="font-semibold text-gray-900 dark:text-gray-100">
                                    {formatCurrency(tpEntry.premium, true, 2)}
                                </span>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        {/* Base Premium - Primary row (hidden for FIRE CPIP) */}
                        {!isFireCPIP && (
                            <div className="flex items-center justify-between px-5 py-3">
                                <span className="text-gray-700 dark:text-gray-300 text-sm">
                                    {t('premium.basePremium')}
                                </span>
                                <span className="font-medium text-gray-900 dark:text-gray-100">
                                    {formatCurrency(
                                        premiumData.basePremium,
                                        true,
                                        2
                                    )}
                                </span>
                            </div>
                        )}

                        {/* Section Wise Premium (FIRE CPIP) / Add-on Premiums - Collapsible */}
                        {hasAddons && (
                            <div>
                                <button
                                    type="button"
                                    onClick={() => setShowAddons(!showAddons)}
                                    className="w-full flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm text-gray-700 dark:text-gray-300">
                                            {sectionPremiumLabel}
                                        </span>
                                        <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-700 px-2 py-0.5 rounded-full">
                                            {premiumData.addonPremiums.length}
                                        </span>
                                        {showAddons ? (
                                            <ChevronUp className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                        ) : (
                                            <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                        )}
                                    </div>
                                    <span className="font-medium text-gray-900 dark:text-gray-100">
                                        {formatCurrency(
                                            isFireCPIP
                                                ? premiumData.totalSectionsPremium
                                                : premiumData.totalAddonPremium,
                                            true,
                                            2
                                        )}
                                    </span>
                                </button>
                                {showAddons && (
                                    <div className="bg-gray-50 dark:bg-slate-900 border-t border-gray-100 dark:border-slate-700">
                                        {premiumData.addonPremiums.map(
                                            (addon) => (
                                                <div
                                                    key={addon.code}
                                                    className="flex items-center justify-between px-8 py-2.5 text-sm"
                                                >
                                                    <span className="text-gray-600 dark:text-gray-400">
                                                        {addon.name}
                                                    </span>
                                                    <span className="text-gray-700 dark:text-gray-300">
                                                        {formatCurrency(
                                                            addon.premium,
                                                            true,
                                                            2
                                                        )}
                                                    </span>
                                                </div>
                                            )
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}

                {/* Total Premium - Subtotal (Base + Addons) — hidden for GHI */}
                {!isGHI && (
                    <div className="flex items-center justify-between px-5 py-3 bg-primary-50 dark:bg-slate-800">
                        <span className="text-sm font-medium text-primary-800 dark:text-primary-300">
                            {t('premium.totalPremium', 'Total Premium')}
                        </span>
                        <span className="font-semibold text-primary-900 dark:text-primary-200">
                            {formatCurrency(premiumData.totalPremium, true, 2)}
                        </span>
                    </div>
                )}

                {/* Discounts */}
                {hasDiscounts && (
                    <div className="bg-emerald-50 dark:bg-slate-800">
                        {premiumData.discounts.map((discount, idx) => (
                            <div
                                key={idx}
                                className="flex items-center justify-between px-5 py-3 text-sm"
                            >
                                <span className="text-emerald-700 dark:text-emerald-400">
                                    {discount.name}
                                </span>
                                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                    - {formatCurrency(discount.amount, true, 2)}
                                </span>
                            </div>
                        ))}
                        {premiumData.discounts.length > 1 && (
                            <div className="flex items-center justify-between px-5 py-2 border-t border-emerald-200 dark:border-emerald-800">
                                <span className="text-emerald-800 dark:text-emerald-300 font-medium">
                                    {t('premium.totalDiscount')}
                                </span>
                                <span className="text-emerald-800 dark:text-emerald-300 font-semibold">
                                    -{' '}
                                    {formatCurrency(
                                        premiumData.totalDiscount,
                                        true,
                                        2
                                    )}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Manual UW Adjustments - Loading/Discount applied by underwriter */}
                {(premiumData.manualLoadingAmt ||
                    premiumData.manualDiscountAmt) && (
                    <div className="bg-slate-50 dark:bg-slate-800/50">
                        {premiumData.manualLoadingAmt &&
                            premiumData.manualLoadingAmt > 0 && (
                                <div className="flex items-center justify-between px-5 py-3 text-sm">
                                    <span className="text-amber-700 dark:text-amber-400">
                                        {t(
                                            'premium.manualLoading',
                                            'Manual Loading'
                                        )}
                                    </span>
                                    <span className="text-amber-700 dark:text-amber-400 font-medium">
                                        +{' '}
                                        {formatCurrency(
                                            premiumData.manualLoadingAmt,
                                            true,
                                            2
                                        )}
                                    </span>
                                </div>
                            )}
                        {premiumData.manualDiscountAmt &&
                            premiumData.manualDiscountAmt > 0 && (
                                <div className="flex items-center justify-between px-5 py-3 text-sm">
                                    <span className="text-emerald-700 dark:text-emerald-400">
                                        {t(
                                            'premium.manualDiscount',
                                            'Manual Discount'
                                        )}
                                    </span>
                                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                        -{' '}
                                        {formatCurrency(
                                            premiumData.manualDiscountAmt,
                                            true,
                                            2
                                        )}
                                    </span>
                                </div>
                            )}
                    </div>
                )}

                {/* Net Premium - TODO: TEMP uses MODAL_PREM for ULIP */}
                <div className="flex items-center justify-between px-5 py-3">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('premium.netPremium')}
                    </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {formatCurrency(
                            ulipModalPrem ?? premiumData.netPremium,
                            true,
                            2
                        )}
                    </span>
                </div>

                {/* Min/Max Premium Adjustment - only show when applied */}
                {premiumData.premiumAdjustment === 'min' &&
                    premiumData.minPremium && (
                        <div className="flex items-center justify-between px-5 py-3 bg-amber-50 dark:bg-amber-900/20 border-y border-amber-200 dark:border-amber-800">
                            <span className="text-sm text-amber-700 dark:text-amber-400">
                                {t(
                                    'premium.minPremiumApplied',
                                    'Minimum Premium Applied'
                                )}
                            </span>
                            <span className="font-medium text-amber-800 dark:text-amber-300">
                                {formatCurrency(
                                    premiumData.minPremium,
                                    true,
                                    2
                                )}
                            </span>
                        </div>
                    )}
                {premiumData.premiumAdjustment === 'max' &&
                    premiumData.maxPremiumCap && (
                        <div className="flex items-center justify-between px-5 py-3 bg-amber-50 dark:bg-amber-900/20 border-y border-amber-200 dark:border-amber-800">
                            <span className="text-sm text-amber-700 dark:text-amber-400">
                                {t(
                                    'premium.maxPremiumCapped',
                                    'Maximum Premium Cap Applied'
                                )}
                            </span>
                            <span className="font-medium text-amber-800 dark:text-amber-300">
                                {formatCurrency(
                                    premiumData.maxPremiumCap,
                                    true,
                                    2
                                )}
                            </span>
                        </div>
                    )}

                {/* Taxes - Collapsible */}
                {hasTaxes && (
                    <div>
                        <button
                            type="button"
                            onClick={() => setShowTaxes(!showTaxes)}
                            className="w-full flex items-center justify-between px-5 py-3 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                    {t('premium.taxesAndDuties')}
                                </span>
                                {showTaxes ? (
                                    <ChevronUp className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                ) : (
                                    <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                )}
                            </div>
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                                {formatCurrency(
                                    premiumData.totalTax +
                                        premiumData.stampDuty,
                                    true,
                                    2
                                )}
                            </span>
                        </button>
                        {showTaxes && (
                            <div className="bg-gray-50 dark:bg-slate-900 border-t border-gray-100 dark:border-slate-700">
                                {premiumData.taxes.map((tax, idx) => (
                                    <div
                                        key={idx}
                                        className="flex items-center justify-between px-8 py-2.5 text-sm"
                                    >
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {tax.name}{' '}
                                            {tax.rate ? `@ ${tax.rate}%` : ''}
                                        </span>
                                        <span className="text-gray-700 dark:text-gray-300">
                                            {formatCurrency(
                                                tax.amount,
                                                true,
                                                2
                                            )}
                                        </span>
                                    </div>
                                ))}
                                {premiumData.stampDuty > 0 && (
                                    <div className="flex items-center justify-between px-8 py-2.5 text-sm">
                                        <span className="text-gray-600 dark:text-gray-400">
                                            {t('premium.stampDuty')}
                                        </span>
                                        <span className="text-gray-700 dark:text-gray-300">
                                            {formatCurrency(
                                                premiumData.stampDuty,
                                                true,
                                                2
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Gross Premium - After taxes - TODO: TEMP uses MODAL_PREM for ULIP */}
                <div className="flex items-center justify-between px-5 py-3">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('premium.grossPremium')}
                    </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {formatCurrency(
                            ulipModalPrem ?? premiumData.grossPremium,
                            true,
                            2
                        )}
                    </span>
                </div>
            </div>

            {/* Total Premium Payable - Footer */}
            {/* TOTALPAYABLEPREMIUM = Rounded gross premium for payment */}
            {/* TODO: TEMP - uses MODAL_PREM for ULIP sublob */}
            <div className="flex items-center justify-between px-4 py-3 bg-linear-to-r from-primary-600 to-primary-500 dark:from-primary-700 dark:to-primary-600 rounded-b-xl gap-3">
                <div className="flex items-center gap-2 min-w-0">
                    <CurrencyIcon
                        size="sm"
                        className="text-white/80 shrink-0"
                    />
                    <span className="text-sm text-white font-semibold whitespace-nowrap">
                        {t('premium.totalPremiumPayable')}
                    </span>
                </div>
                <div className="text-right shrink-0">
                    <div className="flex items-baseline gap-1 justify-end">
                        <span className="text-lg font-bold text-white whitespace-nowrap">
                            {formatCurrency(
                                ulipModalPrem ??
                                    (premiumData.totalPayablePremium ||
                                        premiumData.grossPremium ||
                                        premiumData.finalPremium +
                                            premiumData.totalTax +
                                            premiumData.stampDuty),
                                true,
                                0
                            )}
                        </span>
                        {premiumModeLabel && (
                            <span className="text-xs text-white/60 font-medium">
                                /{premiumModeLabel}
                            </span>
                        )}
                    </div>
                    {monthlyAmount != null && monthlyAmount > 0 && (
                        <p className="text-xs text-white/70 tabular-nums">
                            ~{formatCurrency(monthlyAmount, true, 0)}/
                            {t('premium.month', 'mo')}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

export default PremiumBreakdown
