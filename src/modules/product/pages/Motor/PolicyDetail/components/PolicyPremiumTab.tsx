/**
 * PolicyPremiumTab
 *
 * Premium breakdown table + payment schedule + payment history ledger.
 */
import React from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { IMotorPolicy } from '../../types/motor.types'

// ============================================================================
// Status Colors
// ============================================================================

const SCHEDULE_STATUS_COLORS: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    UPCOMING:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    OVERDUE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
}

// ============================================================================
// Component
// ============================================================================

interface IPolicyPremiumTabProps {
    data: IMotorPolicy
}

export const PolicyPremiumTab: React.FC<IPolicyPremiumTabProps> = ({
    data,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-6">
            {/* Premium Breakdown */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <h4 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {t(
                        'motor.policyDetail.premiumBreakdown',
                        'Premium Breakdown'
                    )}
                </h4>
                <div className="space-y-2">
                    {data.premiumBreakdown.map((item) => (
                        <div
                            key={item.label}
                            className={`flex items-center justify-between px-2 py-1 rounded ${
                                item.isTotal
                                    ? 'bg-primary-50 dark:bg-primary-900/20 font-bold'
                                    : item.isSubtotal
                                      ? 'bg-slate-50 dark:bg-slate-700/30'
                                      : ''
                            }`}
                        >
                            <span
                                className={`text-xs ${
                                    item.isTotal
                                        ? 'text-primary-700 dark:text-primary-300 font-bold'
                                        : item.isSubtotal
                                          ? 'text-slate-700 dark:text-slate-300 font-semibold'
                                          : 'text-slate-500 dark:text-slate-400'
                                }`}
                            >
                                {item.label}
                            </span>
                            <span
                                className={`text-sm tabular-nums ${
                                    item.isTotal
                                        ? 'text-primary-700 dark:text-primary-300 font-bold'
                                        : item.isDiscount
                                          ? 'text-red-600 dark:text-red-400 font-medium'
                                          : item.isSubtotal
                                            ? 'text-slate-900 dark:text-slate-100 font-semibold'
                                            : 'text-slate-800 dark:text-slate-200 font-medium'
                                }`}
                            >
                                {item.amount < 0
                                    ? `- ${formatCurrency(Math.abs(item.amount))}`
                                    : formatCurrency(item.amount)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Payment Schedule */}
            {data.premiumSchedule.length > 0 && (
                <div>
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        {t(
                            'motor.policyDetail.premiumSchedule',
                            'Payment Schedule'
                        )}
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                    <th className="py-2.5 px-4 text-left">#</th>
                                    <th className="py-2.5 px-4 text-left">
                                        Due Date
                                    </th>
                                    <th className="py-2.5 px-4 text-right">
                                        Amount
                                    </th>
                                    <th className="py-2.5 px-4 text-center">
                                        Status
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        Paid Date
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        Ref
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.premiumSchedule.map((item) => {
                                    const statusClass =
                                        SCHEDULE_STATUS_COLORS[item.status] ||
                                        SCHEDULE_STATUS_COLORS.UPCOMING
                                    return (
                                        <tr
                                            key={item.installment}
                                            className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                                        >
                                            <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                                                {item.installment}
                                            </td>
                                            <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                                {formatDate(item.dueDate)}
                                            </td>
                                            <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                                {formatCurrency(item.amount)}
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
                                                >
                                                    {item.status}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                                {item.paidDate
                                                    ? formatDate(item.paidDate)
                                                    : '—'}
                                            </td>
                                            <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-xs">
                                                {item.transactionRef || '—'}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Payment History Ledger */}
            {data.paymentHistory.length > 0 && (
                <div>
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        {t(
                            'motor.policyDetail.paymentHistory',
                            'Payment History'
                        )}
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                    <th className="py-2.5 px-4 text-left">
                                        Date
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        Description
                                    </th>
                                    <th className="py-2.5 px-4 text-right">
                                        Debit (−)
                                    </th>
                                    <th className="py-2.5 px-4 text-right">
                                        Credit (+)
                                    </th>
                                    <th className="py-2.5 px-4 text-right">
                                        Balance
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        Ref
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.paymentHistory.map((entry) => (
                                    <tr
                                        key={entry.id}
                                        className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors"
                                    >
                                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                            {formatDate(entry.date)}
                                        </td>
                                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                                            {entry.description}
                                        </td>
                                        <td className="py-3 px-4 text-right tabular-nums">
                                            {entry.debit > 0 ? (
                                                <span className="text-red-600 dark:text-red-400 font-semibold">
                                                    −{' '}
                                                    {formatCurrency(
                                                        entry.debit
                                                    )}
                                                </span>
                                            ) : (
                                                <span className="text-slate-300 dark:text-slate-600">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-right tabular-nums">
                                            {entry.credit > 0 ? (
                                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                                    +{' '}
                                                    {formatCurrency(
                                                        entry.credit
                                                    )}
                                                </span>
                                            ) : (
                                                <span className="text-slate-300 dark:text-slate-600">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-right tabular-nums font-bold text-slate-800 dark:text-slate-200">
                                            {formatCurrency(entry.balance)}
                                        </td>
                                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-xs">
                                            {entry.transactionRef || '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}
