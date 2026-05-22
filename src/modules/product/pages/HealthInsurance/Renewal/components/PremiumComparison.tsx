/**
 * PremiumComparison — Side-by-side old vs new premium breakdown
 */
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import type { IRenewalPremiumComparison } from '../types'

function formatINR(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(Math.abs(amount))
}

interface PremiumComparisonProps {
    comparison: IRenewalPremiumComparison
}

export const PremiumComparison = ({ comparison }: PremiumComparisonProps) => {
    const { t } = useTranslation()
    const isIncrease = comparison.difference > 0
    const isDecrease = comparison.difference < 0

    return (
        <div className="space-y-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                        {t('health.renewal.currentPremium', 'Current Premium')}
                    </p>
                    <p className="text-xl font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {formatINR(comparison.currentTotal)}
                    </p>
                </div>
                <div className="rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 p-4">
                    <p className="text-xs text-primary-600 dark:text-primary-400 mb-1">
                        {t('health.renewal.renewalPremium', 'Renewal Premium')}
                    </p>
                    <p className="text-xl font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                        {formatINR(comparison.renewalTotal)}
                    </p>
                </div>
                <div
                    className={`rounded-xl border p-4 ${
                        isIncrease
                            ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20'
                            : isDecrease
                              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                    }`}
                >
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                        {t('health.renewal.difference', 'Difference')}
                    </p>
                    <div className="flex items-center gap-1.5">
                        {isIncrease ? (
                            <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        ) : isDecrease ? (
                            <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                            <Minus className="w-4 h-4 text-slate-400" />
                        )}
                        <p
                            className={`text-xl font-bold tabular-nums ${
                                isIncrease
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : isDecrease
                                      ? 'text-emerald-700 dark:text-emerald-300'
                                      : 'text-slate-700 dark:text-slate-300'
                            }`}
                        >
                            {isIncrease ? '+' : ''}
                            {formatINR(comparison.difference)}
                        </p>
                        <span className="text-xs text-slate-400">
                            ({comparison.differencePercent}%)
                        </span>
                    </div>
                </div>
            </div>

            {/* Cumulative Bonus Callout */}
            {comparison.cumulativeBonusApplied > 0 && (
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/40">
                    <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        <span className="font-semibold">
                            Cumulative Bonus Applied:
                        </span>{' '}
                        {formatINR(comparison.cumulativeBonusApplied)} discount
                        for claim-free year
                    </p>
                </div>
            )}

            {/* Detailed Comparison Table */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/60">
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Component
                            </th>
                            <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Current
                            </th>
                            <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Renewal
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                        {comparison.renewalBreakdown.map((line, i) => {
                            const currentLine = comparison.currentBreakdown[i]
                            const diff = currentLine
                                ? line.amount - currentLine.amount
                                : 0
                            return (
                                <tr
                                    key={line.label}
                                    className={
                                        line.isTotal
                                            ? 'bg-primary-600 dark:bg-primary-700 text-white'
                                            : line.isSubtotal
                                              ? 'bg-primary-50 dark:bg-primary-900/20'
                                              : 'bg-white dark:bg-slate-800'
                                    }
                                >
                                    <td
                                        className={`px-4 py-2.5 ${line.isTotal || line.isSubtotal ? 'font-semibold' : ''} ${line.isTotal ? '' : 'text-slate-700 dark:text-slate-300'}`}
                                    >
                                        {line.label}
                                    </td>
                                    <td
                                        className={`px-4 py-2.5 text-right tabular-nums ${line.isTotal ? '' : line.isDiscount ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}
                                    >
                                        {currentLine
                                            ? (line.isDiscount ? '-' : '') +
                                              formatINR(currentLine.amount)
                                            : '—'}
                                    </td>
                                    <td
                                        className={`px-4 py-2.5 text-right tabular-nums font-medium ${line.isTotal ? '' : line.isDiscount ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'}`}
                                    >
                                        {(line.isDiscount ? '-' : '') +
                                            formatINR(line.amount)}
                                        {diff !== 0 &&
                                            !line.isTotal &&
                                            !line.isSubtotal && (
                                                <span
                                                    className={`ml-1.5 text-[10px] ${diff > 0 ? 'text-amber-500' : 'text-emerald-500'}`}
                                                >
                                                    {diff > 0 ? '↑' : '↓'}
                                                </span>
                                            )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
