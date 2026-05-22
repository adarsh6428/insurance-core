/**
 * CommissionTracker Page
 *
 * Commission tracking view for brokers: summary cards for earned/due/paid,
 * commission table with sortable columns, date range filter, and download button.
 */
import React from 'react'
import {
    Wallet,
    IndianRupee,
    CheckCircle2,
    Clock,
    Download,
    AlertCircle,
    CalendarRange,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { formatAmount } from '@/utils/formatters'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'

import { useBrokerCommission } from './hooks/useBrokerCommission'
import { CommissionTable } from './components/CommissionTable'

// ============================================================================
// Types
// ============================================================================

interface ISummaryCard {
    key: string
    label: string
    value: string
    icon: React.ReactNode
    bgColor: string
    darkBgColor: string
    valueColor: string
}

// ============================================================================
// Component
// ============================================================================

export const CommissionTracker: React.FC = () => {
    const { t } = useTranslation()

    const {
        filteredEntries,
        totals,
        dateRange,
        isLoading,
        error,
        setDateRange,
        resetDateRange,
    } = useBrokerCommission()

    // ---- Download handler ----
    const handleDownloadStatement = () => {
        logger.info('CommissionTracker', 'Download statement requested', {
            dateRange,
        })
        toast.info(
            t(
                'ghi.brokerPortal.downloadStarted',
                'Commission statement download will begin shortly.'
            )
        )
        // TODO: Implement actual PDF/Excel export when API is available
    }

    // ---- Summary cards ----
    const summaryCards: ISummaryCard[] = [
        {
            key: 'totalEarned',
            label: t('ghi.brokerPortal.totalEarned', 'Total Earned'),
            value: formatAmount(totals.totalEarned),
            icon: (
                <IndianRupee className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ),
            bgColor: 'bg-blue-50',
            darkBgColor: 'dark:bg-blue-900/30',
            valueColor: 'text-slate-900 dark:text-slate-100',
        },
        {
            key: 'totalPaid',
            label: t('ghi.brokerPortal.totalPaid', 'Total Paid'),
            value: formatAmount(totals.totalPaid),
            icon: (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ),
            bgColor: 'bg-emerald-50',
            darkBgColor: 'dark:bg-emerald-900/30',
            valueColor: 'text-emerald-700 dark:text-emerald-400',
        },
        {
            key: 'totalDue',
            label: t('ghi.brokerPortal.totalDue', 'Total Due'),
            value: formatAmount(totals.totalDue),
            icon: (
                <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            ),
            bgColor: 'bg-amber-50',
            darkBgColor: 'dark:bg-amber-900/30',
            valueColor: 'text-amber-700 dark:text-amber-400',
        },
    ]

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ---- Header ---- */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-900/30">
                        <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.brokerPortal.commissionsTitle',
                                'Commission Tracker'
                            )}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'ghi.brokerPortal.commissionsSubtitle',
                                'Track earned, paid, and due commissions'
                            )}
                        </p>
                    </div>
                </div>

                {/* Download button */}
                <button
                    type="button"
                    onClick={handleDownloadStatement}
                    className={
                        'flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm ' +
                        'font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:shadow-md ' +
                        'dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600'
                    }
                >
                    <Download className="h-4 w-4" />
                    {t(
                        'ghi.brokerPortal.downloadStatement',
                        'Download Statement'
                    )}
                </button>
            </div>

            {/* ---- Summary Cards ---- */}
            <div className="grid grid-cols-3 gap-3">
                {summaryCards.map((card) => (
                    <div
                        key={card.key}
                        className={
                            'flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 ' +
                            'shadow-sm dark:border-slate-700 dark:bg-slate-800'
                        }
                    >
                        <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.bgColor} ${card.darkBgColor}`}
                        >
                            {card.icon}
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {card.label}
                            </p>
                            <p
                                className={`mt-0.5 text-lg font-bold ${card.valueColor}`}
                            >
                                {card.value}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ---- Date Range Filter ---- */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="flex flex-wrap items-center gap-3">
                    <CalendarRange className="h-4 w-4 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {t('ghi.brokerPortal.dateRange', 'Date Range')}:
                    </span>
                    <input
                        type="date"
                        value={dateRange.from}
                        onChange={(e) =>
                            setDateRange({ ...dateRange, from: e.target.value })
                        }
                        className={
                            'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 ' +
                            'focus:border-blue-500 focus:outline-none ' +
                            'dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }
                    />
                    <span className="text-xs text-slate-400">
                        {t('ghi.common.to', 'to')}
                    </span>
                    <input
                        type="date"
                        value={dateRange.to}
                        onChange={(e) =>
                            setDateRange({ ...dateRange, to: e.target.value })
                        }
                        className={
                            'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 ' +
                            'focus:border-blue-500 focus:outline-none ' +
                            'dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }
                    />
                    <button
                        type="button"
                        onClick={resetDateRange}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                        {t('ghi.brokerPortal.resetDates', 'Reset')}
                    </button>
                </div>
            </div>

            {/* ---- Commission Table ---- */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t(
                        'ghi.brokerPortal.commissionDetails',
                        'Commission Details'
                    )}{' '}
                    ({filteredEntries.length})
                </h3>

                {filteredEntries.length > 0 ? (
                    <CommissionTable
                        entries={filteredEntries}
                        totals={totals}
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center py-10">
                        <AlertCircle className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'ghi.brokerPortal.noCommissionData',
                                'No commission data for the selected period.'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}
