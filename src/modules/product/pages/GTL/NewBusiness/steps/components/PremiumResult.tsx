/**
 * PremiumResult - Premium calculation result display for GTL plans
 *
 * Supports both old IGTLPlanPremiumSummary (simple) and new IGTLEnhancedPremiumSummary
 * (7-component per-member breakdown). Detects format automatically.
 */
import clsx from 'clsx'
import {
    ChevronDown,
    AlertTriangle,
    Calculator,
    Loader2,
    BarChart3,
} from 'lucide-react'
import React, { useState, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import { GTL_PREMIUM_COMPONENT_LABELS } from '../../../constants/gtl'
import type {
    IGTLPlanPremiumSummary,
    IGTLEnhancedPremiumSummary,
} from '../../../types/gtl.types'

interface IPremiumResultProps {
    premium: IGTLPlanPremiumSummary | undefined
    enhancedPremium?: IGTLEnhancedPremiumSummary
    lastCalculatedAt?: string
    isDirty: boolean
    isCalculating?: boolean
    onCalculate?: () => void
    readOnly?: boolean
}

const formatTimestamp = (iso: string): string => {
    try {
        return new Date(iso).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    } catch {
        return iso
    }
}

/** 7-component breakdown section for enhanced premium */
const EnhancedBreakdown: React.FC<{ premium: IGTLEnhancedPremiumSummary }> = ({
    premium,
}) => {
    const { t } = useTranslation()
    const [isComponentExpanded, setIsComponentExpanded] = useState(true)
    const [isRiderExpanded, setIsRiderExpanded] = useState(false)

    const componentRows = useMemo(
        () => [
            { key: 'INSURANCE_COST', value: premium.insuranceCost },
            { key: 'REINSURANCE_COST', value: premium.reinsuranceCost },
            { key: 'FIXED_COST', value: premium.fixedCost },
            { key: 'PER_MEMBER_EXPENSE', value: premium.perMemberExpense },
            { key: 'STAMP_DUTY', value: premium.stampDuty },
            { key: 'UW_COST', value: premium.uwCost },
            { key: 'COMMISSION_LOADING', value: premium.commissionLoading },
        ],
        [premium]
    )

    const maxComponent = useMemo(
        () => Math.max(...componentRows.map((r) => r.value), 1),
        [componentRows]
    )

    return (
        <div className="space-y-3">
            {/* Summary cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                    {
                        label: t('gtl.wizard.plans.totalLives', 'Total Lives'),
                        value: String(premium.totalLives),
                    },
                    {
                        label: t('gtl.wizard.plans.totalSA', 'Total SA'),
                        value: formatAmount(premium.totalSA),
                    },
                    {
                        label: t('gtl.wizard.plans.avgSA', 'Avg SA/Member'),
                        value: formatAmount(premium.avgSAPerMember),
                    },
                    {
                        label: t('gtl.wizard.plans.ratePerMille', 'Rate/Mille'),
                        value: premium.ratePerMille.toFixed(2),
                    },
                ].map((stat) => (
                    <div
                        key={stat.label}
                        className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                    >
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            {stat.label}
                        </p>
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {stat.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* 7-component breakdown */}
            <button
                type="button"
                onClick={() => setIsComponentExpanded(!isComponentExpanded)}
                className="flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 w-full"
            >
                <ChevronDown
                    className={clsx(
                        'w-3.5 h-3.5 transition-transform',
                        isComponentExpanded && 'rotate-180'
                    )}
                />
                <BarChart3 className="w-3 h-3" />
                {t(
                    'gtl.wizard.plans.componentBreakdown',
                    '7-Component Breakdown'
                )}
            </button>

            {isComponentExpanded && (
                <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                <th className="px-3 py-2 text-left font-medium text-gray-500">
                                    Component
                                </th>
                                <th className="px-3 py-2 text-right font-medium text-gray-500">
                                    Amount
                                </th>
                                <th className="px-3 py-2 w-24 font-medium text-gray-500" />
                            </tr>
                        </thead>
                        <tbody>
                            {componentRows.map((row) => (
                                <tr
                                    key={row.key}
                                    className="border-b border-gray-100 dark:border-slate-800 last:border-0"
                                >
                                    <td className="px-3 py-2 text-gray-600 dark:text-gray-400">
                                        {GTL_PREMIUM_COMPONENT_LABELS[
                                            row.key
                                        ] || row.key}
                                    </td>
                                    <td className="px-3 py-2 text-right font-medium text-gray-900 dark:text-gray-100">
                                        {formatAmount(row.value)}
                                    </td>
                                    <td className="px-3 py-2">
                                        <div className="h-2 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-primary-500 rounded-full transition-all"
                                                style={{
                                                    width: `${(row.value / maxComponent) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {/* Net premium row */}
                            <tr className="bg-gray-50 dark:bg-slate-800 border-t border-gray-300 dark:border-slate-600">
                                <td className="px-3 py-2 font-semibold text-gray-700 dark:text-gray-300">
                                    {t(
                                        'gtl.wizard.plans.netPremium',
                                        'Net Premium'
                                    )}
                                </td>
                                <td className="px-3 py-2 text-right font-bold text-gray-900 dark:text-gray-100">
                                    {formatAmount(premium.netPremium)}
                                </td>
                                <td />
                            </tr>
                            <tr className="border-b border-gray-100 dark:border-slate-800">
                                <td className="px-3 py-2 text-gray-600 dark:text-gray-400">
                                    {t('gtl.wizard.plans.gst', 'GST')}
                                </td>
                                <td className="px-3 py-2 text-right font-medium text-gray-900 dark:text-gray-100">
                                    {formatAmount(premium.gstAmount)}
                                </td>
                                <td />
                            </tr>
                            <tr className="bg-green-50 dark:bg-green-900/10">
                                <td className="px-3 py-2 font-bold text-green-700 dark:text-green-400">
                                    {t(
                                        'gtl.wizard.plans.totalPremium',
                                        'Total Premium'
                                    )}
                                </td>
                                <td className="px-3 py-2 text-right font-bold text-green-700 dark:text-green-400 text-sm">
                                    {formatAmount(premium.totalPremium)}
                                </td>
                                <td />
                            </tr>
                        </tbody>
                    </table>
                </div>
            )}

            {/* Per-member rates */}
            <div className="flex items-center gap-4 px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                <div>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">
                        Rate/Mille (excl GST)
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        {premium.ratePerMille.toFixed(2)}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">
                        Rate/Mille (incl GST)
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        {premium.ratePerMilleInclGST.toFixed(2)}
                    </p>
                </div>
                {premium.membersAboveFCL > 0 && (
                    <div className="ml-auto">
                        <p className="text-[10px] text-amber-600 dark:text-amber-400 uppercase">
                            Above FCL
                        </p>
                        <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                            {premium.membersAboveFCL} members
                        </p>
                    </div>
                )}
            </div>

            {/* Rider breakdown */}
            {premium.riderTotals.length > 0 && (
                <>
                    <button
                        type="button"
                        onClick={() => setIsRiderExpanded(!isRiderExpanded)}
                        className="flex items-center gap-1 text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 w-full"
                    >
                        <ChevronDown
                            className={clsx(
                                'w-3.5 h-3.5 transition-transform',
                                isRiderExpanded && 'rotate-180'
                            )}
                        />
                        {t(
                            'gtl.wizard.plans.riderBreakdown',
                            'Rider-wise Breakdown'
                        )}
                        <span className="text-gray-400 ml-1">
                            ({premium.riderTotals.length})
                        </span>
                    </button>

                    {isRiderExpanded && (
                        <div className="space-y-1 px-1">
                            {premium.riderTotals.map((rider) => (
                                <div
                                    key={rider.riderCode}
                                    className="flex items-center justify-between py-1 text-xs"
                                >
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {rider.riderName}
                                        <span className="text-gray-400 dark:text-gray-500 ml-1">
                                            ({rider.riderCode})
                                        </span>
                                    </span>
                                    <span className="font-medium text-gray-900 dark:text-gray-100">
                                        {formatAmount(rider.premium)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

export const PremiumResult: React.FC<IPremiumResultProps> = ({
    premium,
    enhancedPremium,
    lastCalculatedAt,
    isDirty,
    isCalculating,
    onCalculate,
    readOnly,
}) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)

    const hasAnyPremium = premium || enhancedPremium

    if (!hasAnyPremium && !onCalculate) return null

    // Not yet calculated state
    if (!hasAnyPremium) {
        return (
            <div className="mt-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 p-4">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                        {t(
                            'gtl.wizard.plans.notCalculated',
                            'Premium not yet calculated'
                        )}
                    </p>
                    {onCalculate && !readOnly && (
                        <Button
                            size="sm"
                            onClick={onCalculate}
                            disabled={isCalculating}
                            className="flex items-center gap-1.5 px-4! py-2! text-sm! font-medium! bg-primary-600! text-white! hover:bg-primary-700!"
                        >
                            {isCalculating ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Calculator className="w-4 h-4" />
                            )}
                            {t('gtl.wizard.plans.calculate', 'Calculate')}
                        </Button>
                    )}
                </div>
            </div>
        )
    }

    // Enhanced premium (7-component per-member)
    if (enhancedPremium) {
        return (
            <div className="mt-4 rounded-xl border border-green-200 dark:border-green-800/40 bg-green-50/50 dark:bg-green-900/10 p-4">
                {/* Dirty warning */}
                {isDirty && (
                    <div className="flex items-center gap-2 px-3 py-2 mb-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 rounded-lg">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        <span className="text-xs text-amber-700 dark:text-amber-400">
                            {t(
                                'gtl.wizard.plans.dataModified',
                                'Plan data modified -- recalculate to see updated premium'
                            )}
                        </span>
                    </div>
                )}

                <EnhancedBreakdown premium={enhancedPremium} />

                {/* Action row */}
                <div className="flex items-center justify-between pt-3">
                    {lastCalculatedAt && (
                        <p className="text-[11px] text-gray-400 dark:text-gray-500">
                            {t(
                                'gtl.wizard.plans.calculatedAt',
                                'Calculated at'
                            )}{' '}
                            {formatTimestamp(lastCalculatedAt)}
                        </p>
                    )}
                    {onCalculate && !readOnly && isDirty && (
                        <Button
                            size="sm"
                            onClick={onCalculate}
                            disabled={isCalculating}
                            className="flex items-center gap-1.5 px-3! py-1.5! text-xs! font-medium! bg-amber-100! text-amber-700! hover:bg-amber-200! dark:bg-amber-900/30! dark:text-amber-400!"
                        >
                            {isCalculating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                                <Calculator className="w-3 h-3" />
                            )}
                            {t('gtl.wizard.plans.recalculate', 'Recalculate')}
                        </Button>
                    )}
                </div>
            </div>
        )
    }

    // Legacy premium display (backward compat)
    return (
        <div className="mt-4 rounded-xl border border-green-200 dark:border-green-800/40 bg-green-50/50 dark:bg-green-900/10">
            {/* Dirty warning */}
            {isDirty && (
                <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800/40 rounded-t-xl">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="text-xs text-amber-700 dark:text-amber-400">
                        {t(
                            'gtl.wizard.plans.dataModified',
                            'Plan data modified -- recalculate to see updated premium'
                        )}
                    </span>
                </div>
            )}

            {/* Summary bar */}
            <div className="flex flex-wrap items-center gap-6 px-4 py-3">
                <div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('gtl.wizard.plans.basePremium', 'Base Premium')}
                    </p>
                    <p className="text-base font-bold text-gray-900 dark:text-gray-100">
                        {formatAmount(premium!.basePremium)}
                    </p>
                </div>
                <div className="text-gray-300 dark:text-gray-600">+</div>
                <div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('gtl.wizard.plans.riderPremium', 'Rider Premium')}
                    </p>
                    <p className="text-base font-semibold text-gray-700 dark:text-gray-300">
                        {formatAmount(premium!.totalRiderPremium)}
                    </p>
                </div>
                <div className="text-gray-300 dark:text-gray-600">+</div>
                <div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('gtl.wizard.plans.gst', 'GST')}
                    </p>
                    <p className="text-base font-semibold text-gray-700 dark:text-gray-300">
                        {formatAmount(premium!.gstAmount)}
                    </p>
                </div>
                <div className="text-gray-300 dark:text-gray-600">=</div>
                <div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('gtl.wizard.plans.totalPremium', 'Total Premium')}
                    </p>
                    <p className="text-lg font-bold text-green-700 dark:text-green-400">
                        {formatAmount(premium!.finalPremium)}
                    </p>
                </div>

                {/* Rate per mille */}
                {premium!.ratePerMille !== undefined && (
                    <div className="ml-auto">
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            {t(
                                'gtl.wizard.plans.ratePerMille',
                                'Rate per Mille'
                            )}
                        </p>
                        <p className="text-base font-bold text-primary-700 dark:text-primary-400">
                            {premium!.ratePerMille.toFixed(2)}
                        </p>
                    </div>
                )}
            </div>

            {/* Action row */}
            <div className="flex items-center justify-between px-4 pb-2">
                {lastCalculatedAt && (
                    <p className="text-[11px] text-gray-400 dark:text-gray-500">
                        {t('gtl.wizard.plans.calculatedAt', 'Calculated at')}{' '}
                        {formatTimestamp(lastCalculatedAt)}
                    </p>
                )}
                {onCalculate && !readOnly && isDirty && (
                    <Button
                        size="sm"
                        onClick={onCalculate}
                        disabled={isCalculating}
                        className="flex items-center gap-1.5 px-3! py-1.5! text-xs! font-medium! bg-amber-100! text-amber-700! hover:bg-amber-200! dark:bg-amber-900/30! dark:text-amber-400!"
                    >
                        {isCalculating ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                            <Calculator className="w-3 h-3" />
                        )}
                        {t('gtl.wizard.plans.recalculate', 'Recalculate')}
                    </Button>
                )}
            </div>

            {/* Rider breakdown (expandable) */}
            {premium!.riderPremiums.length > 0 && (
                <>
                    <button
                        type="button"
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="flex items-center gap-1 px-4 py-2 text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 w-full border-t border-green-200/50 dark:border-green-800/30"
                    >
                        <ChevronDown
                            className={clsx(
                                'w-3.5 h-3.5 transition-transform',
                                isExpanded && 'rotate-180'
                            )}
                        />
                        {t(
                            'gtl.wizard.plans.riderBreakdown',
                            'Rider-wise Breakdown'
                        )}
                        <span className="text-gray-400 ml-1">
                            ({premium!.riderPremiums.length})
                        </span>
                    </button>

                    {isExpanded && (
                        <div className="px-4 pb-3 space-y-1">
                            {premium!.riderPremiums.map((rider) => (
                                <div
                                    key={rider.riderCode}
                                    className="flex items-center justify-between py-1 text-xs"
                                >
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {rider.riderName}
                                        <span className="text-gray-400 dark:text-gray-500 ml-1">
                                            ({rider.riderCode})
                                        </span>
                                    </span>
                                    <span className="font-medium text-gray-900 dark:text-gray-100">
                                        {formatAmount(rider.premium)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
