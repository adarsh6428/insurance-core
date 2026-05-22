/**
 * GTLCommissionTracker Page
 *
 * Commission tracker with summary cards, date filters,
 * and commission entries table.
 */
import {
    Wallet,
    IndianRupee,
    Percent,
    Clock,
    Filter,
    RotateCcw,
} from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import { CommissionTable } from './components/CommissionTable'
import { useBrokerCommission } from './hooks/useBrokerCommission'

// ============================================================================
// Component
// ============================================================================

export const GTLCommissionTracker: React.FC = () => {
    const { t } = useTranslation()

    const {
        filteredEntries,
        summary,
        dateFrom,
        dateTo,
        setDateFrom,
        setDateTo,
        statusFilter,
        setStatusFilter,
        isLoading,
    } = useBrokerCommission()

    const hasFilters = !!(dateFrom || dateTo || statusFilter)

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Commission Tracker">
            <div className="space-y-5 p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-900/30">
                        <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'gtl.brokerPortal.commissionTracker',
                                'Commission Tracker'
                            )}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.brokerPortal.commissionSubtitle',
                                'Track your GTL policy commissions'
                            )}
                        </p>
                    </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <IndianRupee className="h-3.5 w-3.5" />
                            {t('gtl.brokerPortal.totalEarned', 'Total Earned')}
                        </div>
                        <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                            {formatAmount(summary.totalEarned)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <IndianRupee className="h-3.5 w-3.5" />
                            {t('gtl.brokerPortal.totalPaid', 'Total Paid')}
                        </div>
                        <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            {formatAmount(summary.totalPaid)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Clock className="h-3.5 w-3.5" />
                            {t(
                                'gtl.brokerPortal.totalPending',
                                'Total Pending'
                            )}
                        </div>
                        <p className="mt-1 text-lg font-bold text-amber-600 dark:text-amber-400">
                            {formatAmount(summary.totalPending)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Percent className="h-3.5 w-3.5" />
                            {t('gtl.brokerPortal.avgRate', 'Avg. Rate')}
                        </div>
                        <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                            {summary.avgCommissionRate}%
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <Filter className="h-3.5 w-3.5" />
                            {t('gtl.brokerPortal.filters', 'Filters')}
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                            <option value="">
                                {t(
                                    'gtl.brokerPortal.allStatuses',
                                    'All Statuses'
                                )}
                            </option>
                            <option value="PAID">
                                {t('gtl.brokerPortal.paid', 'Paid')}
                            </option>
                            <option value="PENDING">
                                {t('gtl.brokerPortal.pending', 'Pending')}
                            </option>
                            <option value="OVERDUE">
                                {t('gtl.brokerPortal.overdue', 'Overdue')}
                            </option>
                        </select>

                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        />
                        <span className="text-xs text-slate-400">-</span>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        />

                        {hasFilters && (
                            <Button
                                variant="link"
                                size="sm"
                                icon={<RotateCcw />}
                                onClick={() => {
                                    setStatusFilter('')
                                    setDateFrom('')
                                    setDateTo('')
                                }}
                                className="text-xs! text-blue-600! hover:text-blue-700! dark:text-blue-400! dark:hover:text-blue-300!"
                            >
                                {t('common.reset', 'Reset')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Commission Table */}
                <CommissionTable entries={filteredEntries} />
            </div>
        </ErrorBoundary>
    )
}
