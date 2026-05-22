/**
 * CommissionTable Component (GTL)
 *
 * Sortable commission entries table with status badges and totals.
 */
import { AlertCircle } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import type { IGTLCommissionEntry } from '../hooks/useBrokerCommission'

// ============================================================================
// Types
// ============================================================================

interface ICommissionTableProps {
    entries: IGTLCommissionEntry[]
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CLASSES: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    OVERDUE: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
}

// ============================================================================
// Component
// ============================================================================

export const CommissionTable: React.FC<ICommissionTableProps> = ({
    entries,
}) => {
    const { t } = useTranslation()

    if (entries.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                    {t('gtl.brokerPortal.noCommissions', 'No Commissions')}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t(
                        'gtl.brokerPortal.noCommissionsDesc',
                        'No commission entries match the selected filters.'
                    )}
                </p>
            </div>
        )
    }

    const totalCommission = entries.reduce(
        (sum, e) => sum + e.commissionAmount,
        0
    )

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('gtl.brokerPortal.client', 'Client')}
                            </th>
                            <th className="hidden px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 sm:table-cell">
                                {t('gtl.brokerPortal.policy', 'Policy')}
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('gtl.brokerPortal.premium', 'Premium')}
                            </th>
                            <th className="hidden px-4 py-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300 md:table-cell">
                                {t('gtl.brokerPortal.rate', 'Rate')}
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('gtl.brokerPortal.commission', 'Commission')}
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('gtl.brokerPortal.status', 'Status')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {entries.map((entry) => (
                            <tr
                                key={entry.commissionId}
                                className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50"
                            >
                                <td className="px-4 py-3">
                                    <p className="font-medium text-slate-900 dark:text-slate-100">
                                        {entry.companyName}
                                    </p>
                                </td>
                                <td className="hidden px-4 py-3 text-slate-600 dark:text-slate-400 sm:table-cell">
                                    {entry.policyNumber}
                                </td>
                                <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                                    {formatAmount(entry.premiumAmount)}
                                </td>
                                <td className="hidden px-4 py-3 text-center text-slate-600 dark:text-slate-400 md:table-cell">
                                    {entry.commissionRate}%
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                                    {formatAmount(entry.commissionAmount)}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <span
                                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_CLASSES[entry.status] || STATUS_CLASSES.PENDING}`}
                                    >
                                        {entry.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="border-t-2 border-slate-200 bg-slate-50 dark:border-slate-600 dark:bg-slate-800/50">
                            <td
                                colSpan={4}
                                className="px-4 py-3 text-right text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                                {t('gtl.brokerPortal.total', 'Total')}
                            </td>
                            <td className="px-4 py-3 text-right text-sm font-bold text-slate-900 dark:text-slate-100">
                                {formatAmount(totalCommission)}
                            </td>
                            <td />
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    )
}
