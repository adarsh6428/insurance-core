import React from 'react'
import { TrendingUp, TrendingDown, Loader2 } from 'lucide-react'

import { formatCurrencyByCode } from '@/constants/currency'

import type { IEndorsementPremiumResult } from '../hooks/useMotorEndorsement'

interface IEndorsementPremiumImpactPanelProps {
    result: IEndorsementPremiumResult | null
    isCalculating: boolean
}

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

export const EndorsementPremiumImpactPanel: React.FC<
    IEndorsementPremiumImpactPanelProps
> = ({ result, isCalculating }) => {
    if (isCalculating) {
        return (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                Calculating premium impact…
            </div>
        )
    }

    if (!result) return null

    const hasAdditional = result.additionalPremium > 0
    const hasRefund = result.refundPremium > 0
    const hasImpact = hasAdditional || hasRefund

    let borderColor = 'border-slate-200 dark:border-slate-700'
    let headerClass =
        'bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400'
    if (hasAdditional) {
        borderColor = 'border-emerald-300 dark:border-emerald-700'
        headerClass =
            'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300'
    } else if (hasRefund) {
        borderColor = 'border-amber-300 dark:border-amber-700'
        headerClass =
            'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300'
    }

    return (
        <div className={`rounded-xl border ${borderColor} overflow-hidden`}>
            {/* Header */}
            <div
                className={`px-4 py-2.5 flex items-center gap-2 text-sm font-semibold ${headerClass}`}
            >
                {hasAdditional && <TrendingUp className="w-4 h-4" />}
                {hasRefund && <TrendingDown className="w-4 h-4" />}
                Premium Impact Summary
            </div>

            {/* Summary table */}
            <div className="divide-y divide-slate-100 dark:divide-slate-700">
                <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                        Current Premium
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                        {fmt(result.currentTotalPremium)}
                    </span>
                </div>

                {/* Breakdown lines */}
                {result.breakdown.map((line) => (
                    <div
                        key={line.label}
                        className="flex items-center justify-between px-4 py-2 text-xs"
                    >
                        <span className="text-slate-500 dark:text-slate-400">
                            {line.label}
                        </span>
                        <span
                            className={
                                line.isDiscount
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-700 dark:text-slate-300'
                            }
                        >
                            {line.isDiscount ? '-' : '+'}
                            {fmt(line.amount)}
                        </span>
                    </div>
                ))}

                <div className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                        Revised Premium
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {fmt(result.newTotalPremium)}
                    </span>
                </div>

                {/* Net amount */}
                {hasImpact && (
                    <div className="flex items-center justify-between px-4 py-2.5">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {hasAdditional ? 'Additional Due' : 'Refund Amount'}
                        </span>
                        <span
                            className={`text-sm font-bold px-2.5 py-0.5 rounded-full ${
                                hasAdditional
                                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                            }`}
                        >
                            {hasAdditional ? '+' : '-'}
                            {fmt(
                                hasAdditional
                                    ? result.additionalPremium
                                    : result.refundPremium
                            )}
                        </span>
                    </div>
                )}
            </div>

            <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/30 text-xs text-slate-400 dark:text-slate-500">
                18% GST included in all amounts shown.
            </div>
        </div>
    )
}
