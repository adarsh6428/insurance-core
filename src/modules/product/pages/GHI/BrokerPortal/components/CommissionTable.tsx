/**
 * CommissionTable Component
 *
 * Sortable table showing commission data per policy with a totals row.
 * Columns: Policy, Client, Premium, Commission Rate, Earned, Paid, Balance Due.
 */
import React, { useState, useMemo } from 'react'
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type {
    ICommissionEntry,
    ICommissionTotals,
} from '../hooks/useBrokerCommission'

// ============================================================================
// Types
// ============================================================================

interface ICommissionTableProps {
    entries: ICommissionEntry[]
    totals: ICommissionTotals
}

type SortField =
    | 'clientName'
    | 'premium'
    | 'commissionRate'
    | 'earned'
    | 'paid'
    | 'due'
type SortDir = 'asc' | 'desc'

// ============================================================================
// Column config
// ============================================================================

interface IColumnDef {
    key: string
    labelKey: string
    defaultLabel: string
    sortable: boolean
    sortField?: SortField
    align?: 'left' | 'right'
}

const COLUMNS: IColumnDef[] = [
    {
        key: 'policy',
        labelKey: 'ghi.brokerPortal.policy',
        defaultLabel: 'Policy #',
        sortable: false,
    },
    {
        key: 'client',
        labelKey: 'ghi.brokerPortal.client',
        defaultLabel: 'Client',
        sortable: true,
        sortField: 'clientName',
    },
    {
        key: 'premium',
        labelKey: 'ghi.brokerPortal.premium',
        defaultLabel: 'Premium',
        sortable: true,
        sortField: 'premium',
        align: 'right',
    },
    {
        key: 'rate',
        labelKey: 'ghi.brokerPortal.rate',
        defaultLabel: 'Rate %',
        sortable: true,
        sortField: 'commissionRate',
        align: 'right',
    },
    {
        key: 'earned',
        labelKey: 'ghi.brokerPortal.earned',
        defaultLabel: 'Earned',
        sortable: true,
        sortField: 'earned',
        align: 'right',
    },
    {
        key: 'paid',
        labelKey: 'ghi.brokerPortal.paid',
        defaultLabel: 'Paid',
        sortable: true,
        sortField: 'paid',
        align: 'right',
    },
    {
        key: 'due',
        labelKey: 'ghi.brokerPortal.balanceDue',
        defaultLabel: 'Balance Due',
        sortable: true,
        sortField: 'due',
        align: 'right',
    },
]

// ============================================================================
// Component
// ============================================================================

export const CommissionTable: React.FC<ICommissionTableProps> = ({
    entries,
    totals,
}) => {
    const { t } = useTranslation()
    const [sortField, setSortField] = useState<SortField | null>(null)
    const [sortDir, setSortDir] = useState<SortDir>('asc')

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        } else {
            setSortField(field)
            setSortDir('asc')
        }
    }

    const sortedEntries = useMemo(() => {
        if (!sortField) return entries

        return [...entries].sort((a, b) => {
            const aVal = a[sortField]
            const bVal = b[sortField]

            if (typeof aVal === 'string' && typeof bVal === 'string') {
                return sortDir === 'asc'
                    ? aVal.localeCompare(bVal)
                    : bVal.localeCompare(aVal)
            }
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return sortDir === 'asc' ? aVal - bVal : bVal - aVal
            }
            return 0
        })
    }, [entries, sortField, sortDir])

    const renderSortIcon = (field?: SortField) => {
        if (!field) return null
        if (sortField !== field)
            return <ArrowUpDown className="h-3 w-3 text-slate-400" />
        return sortDir === 'asc' ? (
            <ArrowUp className="h-3 w-3 text-blue-600 dark:text-blue-400" />
        ) : (
            <ArrowDown className="h-3 w-3 text-blue-600 dark:text-blue-400" />
        )
    }

    if (entries.length === 0) {
        return (
            <div className="py-8 text-center text-sm text-slate-400">
                {t(
                    'ghi.brokerPortal.noCommissions',
                    'No commission data available for this period.'
                )}
            </div>
        )
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                {/* Header */}
                <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                        {COLUMNS.map((col) => (
                            <th
                                key={col.key}
                                className={`whitespace-nowrap px-3 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 ${
                                    col.align === 'right'
                                        ? 'text-right'
                                        : 'text-left'
                                }`}
                            >
                                {col.sortable && col.sortField ? (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleSort(col.sortField!)
                                        }
                                        className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-300"
                                    >
                                        {t(col.labelKey, col.defaultLabel)}
                                        {renderSortIcon(col.sortField)}
                                    </button>
                                ) : (
                                    t(col.labelKey, col.defaultLabel)
                                )}
                            </th>
                        ))}
                    </tr>
                </thead>

                {/* Body */}
                <tbody>
                    {sortedEntries.map((entry) => (
                        <tr
                            key={entry.commissionId}
                            className="border-b border-slate-100 hover:bg-slate-50 dark:border-slate-700/50 dark:hover:bg-slate-700/30"
                        >
                            <td className="px-3 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                                {entry.policyNumber}
                            </td>
                            <td className="px-3 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                                {entry.clientName}
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-700 dark:text-slate-300">
                                {formatAmount(entry.premium)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-700 dark:text-slate-300">
                                {entry.commissionRate.toFixed(1)}%
                            </td>
                            <td className="px-3 py-2.5 text-right font-medium text-slate-700 dark:text-slate-300">
                                {formatAmount(entry.earned)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                                {formatAmount(entry.paid)}
                            </td>
                            <td
                                className={`px-3 py-2.5 text-right font-semibold ${
                                    entry.due > 0
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-slate-500 dark:text-slate-400'
                                }`}
                            >
                                {formatAmount(entry.due)}
                            </td>
                        </tr>
                    ))}
                </tbody>

                {/* Totals row */}
                <tfoot>
                    <tr className="border-t-2 border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-700/50">
                        <td
                            className="px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                            colSpan={4}
                        >
                            {t('ghi.brokerPortal.totals', 'Totals')}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-900 dark:text-slate-100">
                            {formatAmount(totals.totalEarned)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                            {formatAmount(totals.totalPaid)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-amber-600 dark:text-amber-400">
                            {formatAmount(totals.totalDue)}
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
    )
}
