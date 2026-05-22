import { clsx } from 'clsx'
import { Receipt, Search, X, Calendar, RefreshCw } from 'lucide-react'
import React, { useMemo, useState, useCallback, useEffect } from 'react'

import {
    Input,
    DateRangeFilterModal,
    type DateRange,
} from '@/components/ui/form-inputs'
import { Table, type Column, MobileListCard } from '@/components/ui/Table'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import type { ReceiptStatus } from '@/types/financialInstruments.types'
import {
    getReceiptStatusLabel,
    getReceiptStatusColor,
} from '@modules/banking/services/financialInstrumentsService'

interface ICashDepositReceipt {
    receiptid: string
    receiptstatus?: string
    effectivedate?: string
    cashdepositreceipts?: Array<{
        cashdepositreceiptid: number
        accounttype: string
        cashdepositaccountno: string
        allotedamount: number
        utilizedamount: number
        refundedamount: number
        balanceamount: number
        blockedamount: number
        effectivedate?: string
        currencycode: string
    }>
}

export interface CashDepositReceiptsTabProps {
    receipts?: ICashDepositReceipt[]
}

type ReceiptRow = {
    _idx: number
    receiptid: string
    receiptstatus: string
    effectivedate: string
    allotedamount: number
    balanceamount: number
    currencycode: string
} & Record<string, unknown>

const PAGE_SIZE = 10

export const CashDepositReceiptsTab: React.FC<CashDepositReceiptsTabProps> = ({
    receipts,
}) => {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [dateRange, setDateRange] = useState<DateRange>({
        from: null,
        to: null,
    })
    const [isDateModalOpen, setIsDateModalOpen] = useState(false)

    const flattenedReceipts: ReceiptRow[] = useMemo(() => {
        if (!receipts) return []
        return receipts.map((r, idx) => {
            const cdReceipts = r.cashdepositreceipts || []
            return {
                _idx: idx,
                receiptid: r.receiptid,
                receiptstatus: r.receiptstatus || '',
                effectivedate: r.effectivedate || '',
                allotedamount: cdReceipts.reduce(
                    (sum, cdr) => sum + (cdr.allotedamount || 0),
                    0
                ),
                balanceamount: cdReceipts.reduce(
                    (sum, cdr) => sum + (cdr.balanceamount || 0),
                    0
                ),
                currencycode: cdReceipts[0]?.currencycode || '',
            }
        })
    }, [receipts])

    const filteredReceipts = useMemo(() => {
        let filtered = flattenedReceipts

        if (dateRange.from && dateRange.to) {
            const from = new Date(dateRange.from)
            from.setHours(0, 0, 0, 0)
            const to = new Date(dateRange.to)
            to.setHours(23, 59, 59, 999)
            filtered = filtered.filter((r) => {
                if (!r.effectivedate) return false
                const d = new Date(r.effectivedate)
                return d >= from && d <= to
            })
        }

        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase()
            filtered = filtered.filter((r) => {
                if (r.receiptid.toLowerCase().includes(term)) return true
                if (
                    getReceiptStatusLabel(r.receiptstatus as ReceiptStatus)
                        .toLowerCase()
                        .includes(term)
                )
                    return true
                return false
            })
        }

        return filtered
    }, [flattenedReceipts, dateRange, searchTerm])

    const paginatedReceipts = useMemo(() => {
        const startIndex = (currentPage - 1) * PAGE_SIZE
        return filteredReceipts.slice(startIndex, startIndex + PAGE_SIZE)
    }, [filteredReceipts, currentPage])

    const totalPages = Math.ceil(filteredReceipts.length / PAGE_SIZE)

    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm, dateRange])

    const handleDateRangeChange = useCallback((range: DateRange) => {
        setDateRange(range)
    }, [])

    const handleClearDateFilter = useCallback(() => {
        setDateRange({ from: null, to: null })
    }, [])

    const columns: Column<ReceiptRow>[] = useMemo(
        () => [
            {
                key: 'receiptid',
                header: t('finance.receiptId', 'Receipt ID'),
                width: '160px',
                render: (entry) => (
                    <span className="text-sm font-medium font-mono text-slate-800 dark:text-slate-100">
                        {entry.receiptid}
                    </span>
                ),
            },
            {
                key: 'receiptstatus',
                header: t('common.status', 'Status'),
                width: '120px',
                render: (entry) => {
                    const colors = getReceiptStatusColor(
                        entry.receiptstatus as ReceiptStatus
                    )
                    return (
                        <span
                            className={clsx(
                                'inline-flex px-2 py-0.5 rounded text-xs font-semibold',
                                colors.bg,
                                colors.text,
                                colors.darkBg,
                                colors.darkText
                            )}
                        >
                            {getReceiptStatusLabel(
                                entry.receiptstatus as ReceiptStatus
                            )}
                        </span>
                    )
                },
            },
            {
                key: 'effectivedate',
                header: t('common.date', 'Date'),
                sortable: true,
                width: '120px',
                render: (entry) => (
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        {entry.effectivedate
                            ? new Date(entry.effectivedate).toLocaleDateString(
                                  'en-IN',
                                  {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                  }
                              )
                            : '-'}
                    </span>
                ),
            },
            {
                key: 'allotedamount',
                header: t('finance.allottedAmount', 'Allotted'),
                align: 'right',
                width: '150px',
                render: (entry) => (
                    <span className="block w-full text-right whitespace-nowrap">
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100 tabular-nums">
                            {formatCurrency(entry.allotedamount)}
                        </span>
                    </span>
                ),
            },
            {
                key: 'balanceamount',
                header: t('finance.balance', 'Balance'),
                align: 'right',
                width: '150px',
                render: (entry) => (
                    <span className="block w-full text-right whitespace-nowrap">
                        <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
                            {formatCurrency(entry.balanceamount)}
                        </span>
                    </span>
                ),
            },
        ],
        [t]
    )

    const mobileCardRender = useCallback(({ item }: { item: ReceiptRow }) => {
        const colors = getReceiptStatusColor(
            item.receiptstatus as ReceiptStatus
        )
        return (
            <MobileListCard
                id={item.receiptid}
                typeBadge={
                    <span
                        className={clsx(
                            'inline-flex px-2 py-0.5 rounded text-xs font-semibold',
                            colors.bg,
                            colors.text,
                            colors.darkBg,
                            colors.darkText
                        )}
                    >
                        {getReceiptStatusLabel(
                            item.receiptstatus as ReceiptStatus
                        )}
                    </span>
                }
                subtitle={
                    item.effectivedate
                        ? new Date(item.effectivedate).toLocaleDateString(
                              'en-IN',
                              {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                              }
                          )
                        : undefined
                }
                amount={
                    <span className="font-medium text-slate-800 dark:text-slate-100 tabular-nums">
                        {formatCurrency(item.allotedamount)}
                    </span>
                }
                secondaryAmount={
                    <span className="font-medium text-emerald-700 dark:text-emerald-300">
                        Bal: {formatCurrency(item.balanceamount)}
                    </span>
                }
            />
        )
    }, [])

    if (!receipts || receipts.length === 0) {
        return (
            <div className="space-y-4">
                <div className="flex flex-col items-center justify-center py-16 px-4">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <Receipt className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400 text-center">
                        {t('cashDeposits.noReceipts', 'No receipts found')}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        {t(
                            'cashDeposits.noReceiptsHint',
                            'Receipts will appear here when linked to this account'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-1">
                <div className="flex items-center gap-2 shrink-0">
                    <Receipt className="w-4 h-4 text-primary-500" />
                    <span className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                        {t('cashDeposits.cdReceipts', 'CD Receipts')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {filteredReceipts.length !== flattenedReceipts.length
                            ? `${filteredReceipts.length}/${flattenedReceipts.length}`
                            : flattenedReceipts.length}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setIsDateModalOpen(true)}
                        className={clsx(
                            'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border',
                            dateRange.from && dateRange.to
                                ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-700'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                        )}
                    >
                        <Calendar className="w-4 h-4" />
                        <span>
                            {dateRange.from && dateRange.to
                                ? `${dateRange.from.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - ${dateRange.to.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                                : t('finance.dateRange', 'Date range')}
                        </span>
                        {dateRange.from && dateRange.to && (
                            <span
                                role="button"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleClearDateFilter()
                                }}
                                className="p-0.5 hover:bg-primary-200 dark:hover:bg-primary-800 rounded"
                            >
                                <X className="w-3 h-3" />
                            </span>
                        )}
                    </button>
                    <div className="w-36">
                        <Input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={t('common.search', 'Search...')}
                            size="sm"
                            leftIcon={<Search />}
                            rightIcon={
                                searchTerm ? (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm('')}
                                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                ) : undefined
                            }
                        />
                    </div>
                </div>
            </div>

            {/* Date Range Modal */}
            <DateRangeFilterModal
                isOpen={isDateModalOpen}
                onClose={() => setIsDateModalOpen(false)}
                value={dateRange}
                onChange={handleDateRangeChange}
            />

            {/* Table */}
            {filteredReceipts.length === 0 &&
            (searchTerm || (dateRange.from && dateRange.to)) ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('common.noResultsFound', 'No results found')}
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setSearchTerm('')
                            handleClearDateFilter()
                        }}
                        className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        {t('common.clearFilters', 'Clear filters')}
                    </button>
                </div>
            ) : (
                <div className="overflow-x-hidden">
                    <Table<ReceiptRow>
                        columns={columns}
                        data={paginatedReceipts}
                        keyField="_idx"
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'cashDeposits.noReceipts',
                            'No receipts found'
                        )}
                        mobileCardRender={mobileCardRender}
                        pagination={
                            totalPages > 1
                                ? {
                                      currentPage,
                                      totalPages,
                                      totalItems: filteredReceipts.length,
                                      pageSize: PAGE_SIZE,
                                      onPageChange: (page: number) =>
                                          setCurrentPage(page),
                                  }
                                : undefined
                        }
                    />
                </div>
            )}
        </div>
    )
}
