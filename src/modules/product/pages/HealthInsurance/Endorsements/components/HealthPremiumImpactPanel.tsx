/**
 * HealthPremiumImpactPanel
 * Shows premium breakdown after calculation.
 */
import React from 'react'
import { TrendingUp, TrendingDown, Minus, Loader2 } from 'lucide-react'

import type { IHealthEndorsementPremiumResult } from '../hooks/useHealthEndorsementCreate'

const formatCurrency = (n: number) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(n)

interface IProps {
    result: IHealthEndorsementPremiumResult | null
    isCalculating: boolean
}

export const HealthPremiumImpactPanel: React.FC<IProps> = ({
    result,
    isCalculating,
}) => {
    if (isCalculating) {
        return (
            <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                <span className="text-sm text-slate-600 dark:text-slate-400">
                    Calculating premium impact…
                </span>
            </div>
        )
    }

    if (!result) return null

    const hasAdditional = result.additionalPremium > 0
    const hasRefund = result.refundPremium > 0
    const netImpact = result.additionalPremium - result.refundPremium

    return (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-800/50">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Premium Impact
                </h4>
            </div>

            {/* Breakdown */}
            <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {result.breakdown.map((line) => (
                    <div
                        key={line.label}
                        className="flex justify-between items-center px-4 py-2.5 text-sm"
                    >
                        <span className="text-slate-500 dark:text-slate-400">
                            {line.label}
                        </span>
                        <span
                            className={`font-medium tabular-nums ${
                                line.isDiscount
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-700 dark:text-slate-200'
                            }`}
                        >
                            {line.isDiscount ? '-' : ''}
                            {formatCurrency(line.amount)}
                        </span>
                    </div>
                ))}
            </div>

            {/* Totals */}
            <div className="border-t border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700/60">
                {hasAdditional && (
                    <div className="flex justify-between items-center px-4 py-2.5 text-sm bg-rose-50 dark:bg-rose-900/10">
                        <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                            <TrendingUp className="w-3.5 h-3.5" />
                            Additional Premium
                        </span>
                        <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                            +{formatCurrency(result.additionalPremium)}
                        </span>
                    </div>
                )}
                {hasRefund && (
                    <div className="flex justify-between items-center px-4 py-2.5 text-sm bg-emerald-50 dark:bg-emerald-900/10">
                        <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                            <TrendingDown className="w-3.5 h-3.5" />
                            Refund Premium
                        </span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            -{formatCurrency(result.refundPremium)}
                        </span>
                    </div>
                )}
                <div className="flex justify-between items-center px-4 py-3 text-sm bg-slate-50 dark:bg-slate-800/50">
                    <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                        {netImpact > 0 ? (
                            <TrendingUp className="w-4 h-4 text-rose-500" />
                        ) : netImpact < 0 ? (
                            <TrendingDown className="w-4 h-4 text-emerald-500" />
                        ) : (
                            <Minus className="w-4 h-4 text-slate-400" />
                        )}
                        New Total Premium
                    </span>
                    <span className="font-bold text-base text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatCurrency(result.newTotalPremium)}
                    </span>
                </div>
            </div>
        </div>
    )
}
