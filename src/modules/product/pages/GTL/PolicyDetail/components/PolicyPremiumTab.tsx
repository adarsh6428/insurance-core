/**
 * PolicyPremiumTab
 *
 * Premium breakdown + schedule table + payment info + premium account ledger.
 */
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import React from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type {
    IPremiumBreakdown,
    IPremiumScheduleItem,
    IPaymentInfo,
    IPremiumAccountEntry,
    PremiumAccountEventType,
} from '../types'

// ============================================================================
// Status Colors
// ============================================================================

const SCHEDULE_STATUS_COLORS: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    DUE: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    OVERDUE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    UPCOMING:
        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
}

// ============================================================================
// Premium Account Event Config
// ============================================================================

const EVENT_TYPE_CONFIG: Record<
    PremiumAccountEventType,
    { label: string; color: string }
> = {
    INCEPTION: {
        label: 'Policy Inception',
        color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
    },
    MEMBER_ADDITION: {
        label: 'Member Addition',
        color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    MEMBER_DELETION: {
        label: 'Member Deletion',
        color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
    SALARY_REVISION: {
        label: 'Salary Revision',
        color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    OCCUPATION_RECLASS: {
        label: 'Occupation Reclass',
        color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    },
    NOMINATION_CHANGE: {
        label: 'Nomination Change',
        color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    },
    RIDER_CHANGE: {
        label: 'Rider Change',
        color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
    },
}

// ============================================================================
// Component
// ============================================================================

interface IPolicyPremiumTabProps {
    breakdown: IPremiumBreakdown[]
    schedule: IPremiumScheduleItem[]
    paymentInfo: IPaymentInfo
    totalPremium: number
    premiumAccount: IPremiumAccountEntry[]
}

export const PolicyPremiumTab: React.FC<IPolicyPremiumTabProps> = ({
    breakdown,
    schedule,
    paymentInfo,
    totalPremium,
    premiumAccount,
}) => {
    const { t } = useTranslation()

    const openingPremium =
        premiumAccount.length > 0 ? premiumAccount[0].runningBalance : 0
    const currentPremium =
        premiumAccount.length > 0
            ? premiumAccount[premiumAccount.length - 1].runningBalance
            : 0
    const totalCredits = premiumAccount.reduce(
        (sum, e) => (e.premiumChange > 0 ? sum + e.premiumChange : sum),
        0
    )
    const totalDebits = premiumAccount.reduce(
        (sum, e) =>
            e.premiumChange < 0 ? sum + Math.abs(e.premiumChange) : sum,
        0
    )
    const netChange = totalCredits - totalDebits
    const netChangePct =
        openingPremium > 0
            ? ((netChange / openingPremium) * 100).toFixed(2)
            : '0.00'

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Premium Breakdown */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h4 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {t(
                            'gtl.policyDetail.premiumBreakdown',
                            'Premium Breakdown'
                        )}
                    </h4>
                    <div className="space-y-2">
                        {breakdown.map((item) => (
                            <div
                                key={item.label}
                                className={`flex items-center justify-between ${item.isSubtotal ? 'pt-2 border-t border-slate-200 dark:border-slate-700 font-semibold' : ''}`}
                            >
                                <span
                                    className={`text-xs ${item.isSubtotal ? 'text-slate-800 dark:text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}
                                >
                                    {item.label}
                                </span>
                                <span
                                    className={`text-sm tabular-nums ${item.isSubtotal ? 'text-slate-900 dark:text-slate-100 font-bold' : item.amount < 0 ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'font-medium text-slate-800 dark:text-slate-200'}`}
                                >
                                    {item.amount < 0
                                        ? `- ${formatCurrency(Math.abs(item.amount))}`
                                        : formatCurrency(item.amount)}
                                </span>
                            </div>
                        ))}
                        {/* Total */}
                        <div className="flex items-center justify-between pt-3 mt-2 border-t-2 border-primary-200 dark:border-primary-700">
                            <span className="text-sm font-bold text-primary-700 dark:text-primary-300">
                                Total Premium (Incl. GST)
                            </span>
                            <span className="text-base font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                {formatCurrency(totalPremium)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Payment Info */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h4 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {t(
                            'gtl.policyDetail.paymentInfo',
                            'Payment Information'
                        )}
                    </h4>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Frequency
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {paymentInfo.frequency}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Mode
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {paymentInfo.mode}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Bank
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {paymentInfo.bankName}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Account
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {paymentInfo.accountNumber}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Premium Schedule */}
            <div>
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    {t('gtl.policyDetail.premiumSchedule', 'Premium Schedule')}
                </h3>
                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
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
                                <th className="py-2.5 px-4 text-left">Ref</th>
                            </tr>
                        </thead>
                        <tbody>
                            {schedule.map((item) => {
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
                                                : '--'}
                                        </td>
                                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-xs">
                                            {item.transactionRef || '--'}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ================================================================ */}
            {/* Premium Account Ledger                                           */}
            {/* ================================================================ */}
            {premiumAccount.length > 0 && (
                <div>
                    {/* Section Header */}
                    <div className="flex items-start justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t(
                                    'gtl.policyDetail.premiumAccount',
                                    'Premium Account'
                                )}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Cumulative premium movement since policy
                                inception — all member and coverage changes
                                reflected
                            </p>
                        </div>
                        <div className="text-right shrink-0 ml-4">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Net Change
                            </p>
                            <p
                                className={`text-sm font-bold tabular-nums ${netChange >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
                            >
                                {netChange >= 0 ? '+' : ''}
                                {formatCurrency(netChange)}
                                <span className="text-xs font-medium ml-1">
                                    ({netChange >= 0 ? '+' : ''}
                                    {netChangePct}%)
                                </span>
                            </p>
                        </div>
                    </div>

                    {/* KPI Summary Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50 dark:bg-indigo-900/20 dark:border-indigo-700/50 p-3">
                            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium mb-1">
                                Opening Premium
                            </p>
                            <p className="text-base font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                                {formatCurrency(openingPremium)}
                            </p>
                            <p className="text-xs text-indigo-500 dark:text-indigo-500 mt-0.5">
                                At inception
                            </p>
                        </div>
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-700/50 p-3">
                            <div className="flex items-center gap-1.5 mb-1">
                                <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                                    Total Credits
                                </p>
                            </div>
                            <p className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                +{formatCurrency(totalCredits)}
                            </p>
                            <p className="text-xs text-emerald-500 dark:text-emerald-500 mt-0.5">
                                All premium additions
                            </p>
                        </div>
                        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-700/50 p-3">
                            <div className="flex items-center gap-1.5 mb-1">
                                <TrendingDown className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                                <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                                    Total Debits
                                </p>
                            </div>
                            <p className="text-base font-bold text-red-700 dark:text-red-300 tabular-nums">
                                -{formatCurrency(totalDebits)}
                            </p>
                            <p className="text-xs text-red-500 dark:text-red-500 mt-0.5">
                                All premium deductions
                            </p>
                        </div>
                        <div className="rounded-xl border border-primary-200 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-700/50 p-3">
                            <p className="text-xs text-primary-600 dark:text-primary-400 font-medium mb-1">
                                Current Net Premium
                            </p>
                            <p className="text-base font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                {formatCurrency(currentPremium)}
                            </p>
                            <p className="text-xs text-primary-500 dark:text-primary-500 mt-0.5">
                                Running balance
                            </p>
                        </div>
                    </div>

                    {/* Ledger Table */}
                    <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm min-w-[800px]">
                                <thead>
                                    <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                        <th className="py-2.5 px-4 text-left">
                                            Date
                                        </th>
                                        <th className="py-2.5 px-4 text-left">
                                            Event
                                        </th>
                                        <th className="py-2.5 px-4 text-left">
                                            Description
                                        </th>
                                        <th className="py-2.5 px-4 text-center">
                                            Lives
                                        </th>
                                        <th className="py-2.5 px-4 text-right">
                                            Debit (−)
                                        </th>
                                        <th className="py-2.5 px-4 text-right">
                                            Credit (+)
                                        </th>
                                        <th className="py-2.5 px-4 text-right">
                                            Net Premium
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {premiumAccount.map((entry, idx) => {
                                        const isInception =
                                            entry.eventType === 'INCEPTION'
                                        const isLast =
                                            idx === premiumAccount.length - 1
                                        const isZeroImpact =
                                            entry.premiumChange === 0
                                        const eventConfig =
                                            EVENT_TYPE_CONFIG[entry.eventType]

                                        const rowClass = isInception
                                            ? 'bg-indigo-50/60 dark:bg-indigo-900/10 border-b border-indigo-100 dark:border-indigo-800/30'
                                            : isLast
                                              ? 'bg-primary-50/40 dark:bg-primary-900/10 border-b border-primary-100 dark:border-primary-800/30'
                                              : isZeroImpact
                                                ? 'border-b border-slate-100 dark:border-slate-700/50 opacity-60'
                                                : 'border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors'

                                        return (
                                            <tr
                                                key={entry.id}
                                                className={rowClass}
                                            >
                                                {/* Date */}
                                                <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap text-xs">
                                                    {formatDate(entry.date)}
                                                </td>

                                                {/* Event Badge */}
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <span
                                                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${eventConfig.color}`}
                                                    >
                                                        {eventConfig.label}
                                                    </span>
                                                    {entry.isProRated && (
                                                        <span className="ml-1.5 text-xs text-slate-400 dark:text-slate-500 italic">
                                                            pro-rated
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Description */}
                                                <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                                                    <span className="line-clamp-2">
                                                        {entry.description}
                                                    </span>
                                                    {entry.membersAffected && (
                                                        <span className="block mt-0.5 text-slate-400 dark:text-slate-500">
                                                            {
                                                                entry.membersAffected
                                                            }{' '}
                                                            member
                                                            {entry.membersAffected >
                                                            1
                                                                ? 's'
                                                                : ''}
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Lives After */}
                                                <td className="py-3 px-4 text-center">
                                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                                                        {entry.livesAfter.toLocaleString(
                                                            'en-IN'
                                                        )}
                                                    </span>
                                                </td>

                                                {/* Debit */}
                                                <td className="py-3 px-4 text-right tabular-nums">
                                                    {entry.premiumChange < 0 ? (
                                                        <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                                                            −{' '}
                                                            {formatCurrency(
                                                                Math.abs(
                                                                    entry.premiumChange
                                                                )
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-300 dark:text-slate-600">
                                                            <Minus className="w-3 h-3 inline" />
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Credit */}
                                                <td className="py-3 px-4 text-right tabular-nums">
                                                    {entry.premiumChange > 0 ? (
                                                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                                            +{' '}
                                                            {formatCurrency(
                                                                entry.premiumChange
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-300 dark:text-slate-600">
                                                            <Minus className="w-3 h-3 inline" />
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Running Balance */}
                                                <td className="py-3 px-4 text-right tabular-nums">
                                                    <span
                                                        className={`text-sm font-bold ${
                                                            isInception
                                                                ? 'text-indigo-700 dark:text-indigo-300'
                                                                : isLast
                                                                  ? 'text-primary-700 dark:text-primary-300'
                                                                  : 'text-slate-800 dark:text-slate-200'
                                                        }`}
                                                    >
                                                        {formatCurrency(
                                                            entry.runningBalance
                                                        )}
                                                    </span>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
