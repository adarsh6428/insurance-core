import { clsx } from 'clsx'
import {
    TrendingUp,
    Search,
    X,
    ArrowUpRight,
    ArrowDownLeft,
    Receipt,
    Loader2,
    Calendar,
    RefreshCw,
} from 'lucide-react'
import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'

import { ExportDropdown } from '@/components/ui/ExportDropdown'
import {
    Select,
    Input,
    DateRangeFilterModal,
    type DateRange,
} from '@/components/ui/form-inputs'
import { Table, type Column, MobileListCard } from '@/components/ui/Table'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import type {
    AccountType,
    StatementEntry,
    StatementResponse,
} from '@/types/financialInstruments.types'
import { exportToCsv, exportToExcel } from '@/utils/exportUtils'
import { toast } from '@/utils/toast'
import {
    getCashDepositStatement,
    getBankGuaranteeStatement,
    getCreditLineStatement,
    type StatementDateFilter,
} from '@modules/banking/services/financialInstrumentsService'
import { getReceiptStatement } from '@modules/banking/services/receiptService'
import {
    getStampDutyStatement,
    mapStampDutyStatement,
} from '@modules/banking/services/stampDutyService'

import { parseJsonString, parseReferenceData } from './utils/referenceUtils'

/** Instrument type for API calls */
export type StatementInstrumentType =
    | 'cashdeposit'
    | 'bankguarantee'
    | 'creditline'
    | 'receipt'
    | 'stampduty'

export interface StatementTabProps {
    /** Initial statement data (from parent's full fetch) */
    statement?: StatementResponse
    /** Loading state from parent */
    loading?: boolean
    /** Account number for date-filtered API calls */
    accountNo?: string
    /** Account type (for cash deposits) */
    accountType?: AccountType
    /** Instrument type to determine which API to call */
    instrumentType?: StatementInstrumentType
    /** Hide balance column (e.g. when allocation method is LIFO/FIFO) */
    hideBalance?: boolean
}

// Transaction type badge colors
const getTransactionStyle = (type: string) => {
    const typeUpper = type.toUpperCase()
    switch (typeUpper) {
        case 'DEPOSIT':
        case 'CREDIT':
        case 'RECEIPT':
            return 'bg-emerald-50 dark:bg-slate-700 text-emerald-700 dark:text-emerald-400'
        case 'UTILISE':
        case 'UTILIZE':
        case 'DEBIT':
        case 'WITHDRAWAL':
            return 'bg-rose-50 dark:bg-slate-700 text-rose-700 dark:text-rose-400'
        case 'REFUND':
        case 'REVERSAL':
            return 'bg-amber-50 dark:bg-slate-700 text-amber-700 dark:text-amber-400'
        case 'BLOCK':
        case 'HOLD':
            return 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
        default:
            return 'bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-400'
    }
}

// Purpose badge colors and labels - RECEIPTPURPOSE values
const getPurposeStyle = (purpose: string) => {
    const purposeUpper = purpose?.toUpperCase() || ''
    switch (purposeUpper) {
        case 'NWBS':
            return {
                bg: 'bg-primary-50 dark:bg-slate-700',
                text: 'text-primary-700 dark:text-primary-400',
                label: 'New Business',
            }
        case 'RNWL':
            return {
                bg: 'bg-emerald-50 dark:bg-slate-700',
                text: 'text-emerald-700 dark:text-emerald-400',
                label: 'Renewal',
            }
        case 'ENDR':
            return {
                bg: 'bg-blue-50 dark:bg-slate-700',
                text: 'text-blue-700 dark:text-blue-400',
                label: 'Endorsement',
            }
        case 'CHDP':
            return {
                bg: 'bg-amber-50 dark:bg-slate-700',
                text: 'text-amber-700 dark:text-amber-400',
                label: 'Cash Deposit',
            }
        case 'BKGT':
            return {
                bg: 'bg-teal-50 dark:bg-slate-700',
                text: 'text-teal-700 dark:text-teal-400',
                label: 'Bank Guarantee',
            }
        case 'CRLN':
            return {
                bg: 'bg-cyan-50 dark:bg-slate-700',
                text: 'text-cyan-700 dark:text-cyan-400',
                label: 'Credit Line',
            }
        case 'REFU':
        case 'RFND':
            return {
                bg: 'bg-amber-50 dark:bg-slate-700',
                text: 'text-amber-700 dark:text-amber-400',
                label: 'Refund',
            }
        case 'REIN':
            return {
                bg: 'bg-purple-50 dark:bg-slate-700',
                text: 'text-purple-700 dark:text-purple-400',
                label: 'Reinsurance',
            }
        case 'ORPH':
            return {
                bg: 'bg-slate-100 dark:bg-slate-700',
                text: 'text-slate-600 dark:text-slate-300',
                label: 'Orphan Receipt',
            }
        default:
            return {
                bg: 'bg-slate-100 dark:bg-slate-800',
                text: 'text-slate-700 dark:text-slate-300',
                label: purpose || '-',
            }
    }
}

const PAGE_SIZE = 10

// Reference cell with Portal tooltip - renders tooltip at body level to avoid overflow clipping
const ReferenceCell: React.FC<{ referenceid?: string | null }> = ({
    referenceid,
}) => {
    const [isHovered, setIsHovered] = useState(false)
    const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 })
    const cellRef = useRef<HTMLDivElement>(null)
    const refData = parseReferenceData(referenceid)

    const handleMouseEnter = useCallback(() => {
        if (cellRef.current) {
            const rect = cellRef.current.getBoundingClientRect()
            setTooltipPos({
                top: rect.top + rect.height / 2,
                left: rect.right + 8,
            })
        }
        setIsHovered(true)
    }, [])

    const handleMouseLeave = useCallback(() => {
        setIsHovered(false)
    }, [])

    if (refData.primary === '-') {
        return (
            <span className="text-sm text-slate-400 dark:text-slate-500">
                -
            </span>
        )
    }

    const hasRefs = refData.all.length > 0
    const hasMultipleRefs = refData.all.length > 1

    return (
        <>
            <div
                ref={cellRef}
                className="flex items-center gap-1.5 cursor-default"
                onMouseEnter={hasRefs ? handleMouseEnter : undefined}
                onMouseLeave={hasRefs ? handleMouseLeave : undefined}
            >
                <span
                    className={clsx(
                        'text-sm font-medium font-mono transition-colors',
                        isHovered
                            ? 'text-primary-600 dark:text-primary-400'
                            : 'text-slate-800 dark:text-slate-100'
                    )}
                >
                    {refData.primary}
                </span>
                {hasMultipleRefs && (
                    <span
                        className={clsx(
                            'text-2xs font-medium px-1.5 py-0.5 rounded-full transition-colors',
                            isHovered
                                ? 'bg-primary-100 dark:bg-slate-600 text-primary-600 dark:text-primary-400'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                        )}
                    >
                        +{refData.all.length - 1}
                    </span>
                )}
            </div>

            {/* Portal tooltip - renders at body to escape overflow */}
            {hasRefs &&
                isHovered &&
                createPortal(
                    <div
                        className="fixed z-[9999] pointer-events-none"
                        style={{
                            top: tooltipPos.top,
                            left: tooltipPos.left,
                            transform: 'translateY(-50%)',
                        }}
                    >
                        <div className="bg-slate-900 dark:bg-slate-700 text-white rounded-lg shadow-xl p-2.5 min-w-[160px] text-xs whitespace-nowrap">
                            <div className="absolute right-full top-1/2 -translate-y-1/2 w-0 h-0 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent border-r-[6px] border-r-slate-900 dark:border-r-slate-700" />
                            <div className="space-y-1.5">
                                {refData.all.map((ref, idx) => (
                                    <div key={idx} className="flex flex-col">
                                        <span className="text-slate-400 dark:text-slate-300 text-2xs uppercase tracking-wider">
                                            {ref.label}
                                        </span>
                                        <span className="font-mono font-medium">
                                            {ref.value}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    )
}

// Type for statement with index for unique key - extends Record<string, unknown> for Table component
type StatementEntryWithIndex = StatementEntry & { _idx: number } & Record<
        string,
        unknown
    >

// Format date to API format (yyyy-MM-dd)
const formatDateForApi = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

const emptyStatement: StatementResponse = {
    openingbalance: 0,
    closingbalance: 0,
    entries: [],
}

export const StatementTab: React.FC<StatementTabProps> = ({
    statement: initialStatement = emptyStatement,
    loading: parentLoading = false,
    accountNo,
    accountType,
    instrumentType,
    hideBalance = false,
}) => {
    const { t } = useTranslation()
    const { getOptions } = useMasterKeywordOptions(['RECEIPTTRANSACTIONTYPE'])
    const transactionTypeOptions = getOptions('RECEIPTTRANSACTIONTYPE')
    const [searchTerm, setSearchTerm] = useState('')
    const [typeFilter, setTypeFilter] = useState<string>('ALL')
    const [currentPage, setCurrentPage] = useState(1)
    const [serverTotalCount, setServerTotalCount] = useState<number>(0)

    // Date range state
    const [dateRange, setDateRange] = useState<DateRange>({
        from: null,
        to: null,
    })
    const [filteredData, setFilteredData] = useState<StatementResponse | null>(
        null
    )
    const [isFiltering, setIsFiltering] = useState(false)
    const [isDateModalOpen, setIsDateModalOpen] = useState(false)
    const [isExporting, setIsExporting] = useState(false)
    const [isExportOpen, setIsExportOpen] = useState(false)

    // Use filtered data if available (from date filter or cashdeposit page navigation), otherwise initial statement
    const statementData = filteredData ?? initialStatement
    const statementEntries = statementData?.entries || []
    const openingBalance = statementData?.openingbalance || 0
    const closingBalance = statementData?.closingbalance || 0
    const loading = parentLoading || isFiltering

    // Fetch statement with date filter
    const fetchStatementWithDates = useCallback(
        async (range: DateRange) => {
            if (!range.from || !range.to || !accountNo || !instrumentType)
                return

            setIsFiltering(true)
            try {
                const dateFilter: StatementDateFilter = {
                    fromDate: formatDateForApi(range.from),
                    toDate: formatDateForApi(range.to),
                }

                let data: StatementResponse = emptyStatement
                switch (instrumentType) {
                    case 'cashdeposit':
                        if (accountType) {
                            data = await getCashDepositStatement(
                                accountNo,
                                accountType,
                                dateFilter,
                                1,
                                PAGE_SIZE
                            )
                            setServerTotalCount(
                                data.statementtotalcount ?? data.entries.length
                            )
                        }
                        break
                    case 'bankguarantee':
                        data = await getBankGuaranteeStatement(
                            accountNo,
                            dateFilter
                        )
                        break
                    case 'creditline':
                        data = await getCreditLineStatement(
                            accountNo,
                            dateFilter
                        )
                        break
                    case 'receipt':
                        data = (await getReceiptStatement(
                            accountNo,
                            dateFilter
                        )) as StatementResponse
                        break
                    case 'stampduty': {
                        const rawData = await getStampDutyStatement(
                            accountNo,
                            dateFilter
                        )
                        const entries = (rawData?.entries || []).map(
                            mapStampDutyStatement
                        ) as StatementEntry[]
                        data = {
                            openingbalance: rawData?.openingbalance || 0,
                            closingbalance: rawData?.closingbalance || 0,
                            entries,
                        }
                        break
                    }
                }
                setFilteredData(data)
            } catch (error) {
                toast.error(
                    t(
                        'bankingStatement.fetchFailed',
                        'Failed to fetch statement. Please try again.'
                    )
                )
                setFilteredData(null)
            } finally {
                setIsFiltering(false)
            }
        },
        [accountNo, accountType, instrumentType]
    )

    // Handle date range change
    const handleDateRangeChange = useCallback(
        (range: DateRange) => {
            setDateRange(range)
            setCurrentPage(1)
            if (range.from && range.to) {
                fetchStatementWithDates(range)
            } else {
                // Clear filter, use initial data
                setFilteredData(null)
                if (instrumentType === 'cashdeposit') {
                    setServerTotalCount(
                        initialStatement?.statementtotalcount ??
                            initialStatement?.entries?.length ??
                            0
                    )
                }
            }
        },
        [fetchStatementWithDates, instrumentType, initialStatement]
    )

    // Clear date filter
    const handleClearDateFilter = useCallback(() => {
        setDateRange({ from: null, to: null })
        setFilteredData(null)
        setCurrentPage(1)
        if (instrumentType === 'cashdeposit') {
            setServerTotalCount(
                initialStatement?.statementtotalcount ??
                    initialStatement?.entries?.length ??
                    0
            )
        }
    }, [instrumentType, initialStatement])

    // Get unique transaction types for filter
    const transactionTypes = useMemo(() => {
        const types = new Set<string>()
        statementEntries.forEach((entry) => {
            if (entry.receipttransactiontype) {
                types.add(entry.receipttransactiontype.toUpperCase())
            }
        })
        return Array.from(types).sort()
    }, [statementEntries])

    // Filter statement entries and add index for unique key
    const filteredStatement = useMemo(() => {
        let filtered = statementEntries.map((entry, idx) => ({
            ...entry,
            _idx: idx,
        }))

        // Apply type filter
        if (typeFilter !== 'ALL') {
            filtered = filtered.filter(
                (entry) =>
                    entry.receipttransactiontype?.toUpperCase() === typeFilter
            )
        }

        // Apply search filter
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase()
            filtered = filtered.filter((entry) => {
                // Search in transaction type
                if (entry.receipttransactiontype?.toLowerCase().includes(term))
                    return true
                // Search in purpose
                if (entry.purpose?.toLowerCase().includes(term)) return true
                // Search in reference
                const refData = parseJsonString(entry.referenceid)
                if (
                    Object.values(refData).some((val) =>
                        String(val).toLowerCase().includes(term)
                    )
                )
                    return true
                return false
            })
        }

        return filtered
    }, [statementEntries, searchTerm, typeFilter])

    // Export handler for statement
    const handleExport = useCallback(
        async (format: 'csv' | 'excel') => {
            setIsExporting(true)
            try {
                // For cashdeposit with server-side pagination, fetch ALL entries for export
                let entriesToExport: StatementEntry[] = filteredStatement
                if (
                    instrumentType === 'cashdeposit' &&
                    accountNo &&
                    accountType &&
                    serverTotalCount > PAGE_SIZE
                ) {
                    const dateFilter: StatementDateFilter | undefined =
                        dateRange.from && dateRange.to
                            ? {
                                  fromDate: formatDateForApi(dateRange.from),
                                  toDate: formatDateForApi(dateRange.to),
                              }
                            : undefined
                    const allData = await getCashDepositStatement(
                        accountNo,
                        accountType,
                        dateFilter,
                        1,
                        serverTotalCount
                    )
                    entriesToExport = allData.entries || []
                }

                const exportData = entriesToExport.map((entry) => {
                    const refData = parseJsonString(entry.referenceid)
                    return {
                        date: entry.effectivedate,
                        transactionType: entry.receipttransactiontype,
                        purpose: entry.purpose,
                        reference: Object.entries(refData)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(', '),
                        credit:
                            entry.creditamount ||
                            (entry.accountingtransactiontype === 'CR'
                                ? entry.transactionamount
                                : null),
                        debit:
                            entry.debitamount ||
                            (entry.accountingtransactiontype === 'DR'
                                ? Math.abs(entry.transactionamount)
                                : null),
                        balance: entry.balanceamount,
                        currency: entry.currencycode,
                    }
                })

                const columns = [
                    { key: 'date' as const, header: t('common.date', 'Date') },
                    {
                        key: 'transactionType' as const,
                        header: t(
                            'finance.transactionType',
                            'Transaction Type'
                        ),
                    },
                    {
                        key: 'purpose' as const,
                        header: t('finance.purpose', 'Purpose'),
                    },
                    {
                        key: 'reference' as const,
                        header: t('finance.reference', 'Reference'),
                    },
                    {
                        key: 'credit' as const,
                        header: t('finance.credit', 'Credit'),
                    },
                    {
                        key: 'debit' as const,
                        header: t('finance.debit', 'Debit'),
                    },
                    ...(!hideBalance
                        ? [
                              {
                                  key: 'balance' as const,
                                  header: t('finance.balance', 'Balance'),
                              },
                          ]
                        : []),
                    {
                        key: 'currency' as const,
                        header: t('common.currency', 'Currency'),
                    },
                ]

                const filename = `statement-${accountNo || 'export'}`
                const options = {
                    filename,
                    columns,
                    data: exportData,
                    sheetName: 'Statement',
                }
                if (format === 'csv') {
                    await exportToCsv(options)
                } else {
                    await exportToExcel(options)
                }
            } finally {
                setIsExporting(false)
            }
        },
        [
            filteredStatement,
            accountNo,
            accountType,
            instrumentType,
            serverTotalCount,
            dateRange,
            t,
        ]
    )

    // Sync serverTotalCount from initialStatement when it loads (cashdeposit only)
    useEffect(() => {
        if (
            instrumentType === 'cashdeposit' &&
            initialStatement &&
            !filteredData
        ) {
            setServerTotalCount(
                initialStatement.statementtotalcount ??
                    initialStatement.entries?.length ??
                    0
            )
        }
    }, [initialStatement, instrumentType, filteredData])

    // Paginate statement for table
    // For cashdeposit: no client-side slicing — server already returns the current page
    // For other instruments: client-side slicing as before
    const paginatedStatement = useMemo(() => {
        if (instrumentType === 'cashdeposit') return filteredStatement
        const startIndex = (currentPage - 1) * PAGE_SIZE
        return filteredStatement.slice(startIndex, startIndex + PAGE_SIZE)
    }, [filteredStatement, currentPage, instrumentType])

    const totalItems =
        instrumentType === 'cashdeposit'
            ? serverTotalCount
            : filteredStatement.length
    const totalPages = Math.ceil(totalItems / PAGE_SIZE)

    // Reset to page 1 when filters change (client-side only; cashdeposit filters within current page)
    useEffect(() => {
        if (instrumentType !== 'cashdeposit') {
            setCurrentPage(1)
        }
    }, [searchTerm, typeFilter, instrumentType])

    // Handle page change — for cashdeposit, fetch the new page from the server
    const handlePageChange = useCallback(
        (page: number) => {
            setCurrentPage(page)

            if (instrumentType !== 'cashdeposit' || !accountNo || !accountType)
                return

            // Page 1 with no date filter: fall back to initialStatement (no extra fetch)
            if (page === 1 && !dateRange.from) {
                setFilteredData(null)
                return
            }

            const dateFilter =
                dateRange.from && dateRange.to
                    ? {
                          fromDate: formatDateForApi(dateRange.from),
                          toDate: formatDateForApi(dateRange.to),
                      }
                    : undefined

            setIsFiltering(true)
            getCashDepositStatement(
                accountNo,
                accountType,
                dateFilter,
                page,
                PAGE_SIZE
            )
                .then((data) => {
                    setFilteredData(data)
                    setServerTotalCount(
                        data.statementtotalcount ?? data.entries.length
                    )
                })
                .catch(() => {
                    toast.error(
                        t(
                            'bankingStatement.fetchFailed',
                            'Failed to fetch statement. Please try again.'
                        )
                    )
                })
                .finally(() => setIsFiltering(false))
        },
        [instrumentType, accountNo, accountType, dateRange, t]
    )

    // Table columns definition
    const columns: Column<StatementEntryWithIndex>[] = useMemo(
        () => [
            {
                key: 'effectivedate',
                header: t('common.date', 'Date'),
                sortable: true,
                width: '110px',
                render: (entry) => (
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        {new Date(entry.effectivedate).toLocaleDateString(
                            'en-IN',
                            {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                            }
                        )}
                    </span>
                ),
            },
            {
                key: 'receipttransactiontype',
                header: t('finance.type', 'Type'),
                width: '100px',
                render: (entry) => {
                    const typeLabel =
                        transactionTypeOptions?.find(
                            (opt) => opt.value === entry.receipttransactiontype
                        )?.label || entry.receipttransactiontype
                    return (
                        <span
                            className={clsx(
                                'inline-flex px-2 py-0.5 rounded text-xs font-semibold',
                                getTransactionStyle(
                                    entry.receipttransactiontype
                                )
                            )}
                        >
                            {typeLabel}
                        </span>
                    )
                },
            },
            {
                key: 'purpose',
                header: t('finance.purpose', 'Purpose'),
                width: '130px',
                hideOnMobile: true,
                render: (entry) =>
                    entry.purpose ? (
                        <span
                            className={clsx(
                                'inline-flex px-2 py-0.5 rounded text-xs font-medium',
                                getPurposeStyle(entry.purpose).bg,
                                getPurposeStyle(entry.purpose).text
                            )}
                        >
                            {getPurposeStyle(entry.purpose).label}
                        </span>
                    ) : (
                        <span className="text-sm text-slate-400 dark:text-slate-500">
                            -
                        </span>
                    ),
            },
            {
                key: 'referenceid',
                header: t('finance.reference', 'Reference'),
                hideOnMobile: true,
                render: (entry) => {
                    // DEPOSIT and REFUND types don't have meaningful references
                    const type = entry.receipttransactiontype?.toUpperCase()
                    if (
                        instrumentType === 'receipt' &&
                        (type === 'DEPOSIT' || type === 'REFUND')
                    ) {
                        return (
                            <span className="text-sm text-slate-400 dark:text-slate-500">
                                -
                            </span>
                        )
                    }
                    return <ReferenceCell referenceid={entry.referenceid} />
                },
            },
            {
                key: 'debitamount',
                header: t('finance.debit', 'Debit'),
                align: 'right',
                width: '150px',
                hideOnMobile: true,
                className: 'text-rose-800 dark:text-rose-100',
                render: (entry) => {
                    const isCredit = entry.accountingtransactiontype === 'CR'
                    const amount =
                        entry.debitamount ||
                        (isCredit ? 0 : Math.abs(entry.transactionamount))
                    return (
                        <span className="block w-full text-right whitespace-nowrap">
                            {!isCredit ? (
                                <span className="text-sm font-medium text-rose-800 dark:text-rose-100 tabular-nums">
                                    {formatCurrency(amount)}
                                </span>
                            ) : (
                                <span className="text-sm text-slate-300 dark:text-slate-600">
                                    -
                                </span>
                            )}
                        </span>
                    )
                },
            },
            {
                key: 'creditamount',
                header: t('finance.credit', 'Credit'),
                align: 'right',
                width: '150px',
                hideOnMobile: true,
                className: 'text-emerald-800 dark:text-emerald-100',
                render: (entry) => {
                    const isCredit = entry.accountingtransactiontype === 'CR'
                    const amount =
                        entry.creditamount ||
                        (isCredit ? Math.abs(entry.transactionamount) : 0)
                    return (
                        <span className="block w-full text-right whitespace-nowrap">
                            {isCredit ? (
                                <span className="text-sm font-medium text-emerald-800 dark:text-emerald-100 tabular-nums">
                                    {formatCurrency(amount)}
                                </span>
                            ) : (
                                <span className="text-sm text-slate-300 dark:text-slate-600">
                                    -
                                </span>
                            )}
                        </span>
                    )
                },
            },
            ...(!hideBalance
                ? [
                      {
                          key: 'balanceamount' as const,
                          header: t('finance.balance', 'Balance'),
                          align: 'right' as const,
                          width: '150px',
                          sortable: true,
                          render: (entry: StatementEntryWithIndex) => (
                              <span className="block w-full text-right whitespace-nowrap">
                                  <span className="text-sm font-medium text-slate-800 dark:text-slate-100 tabular-nums">
                                      {formatCurrency(entry.balanceamount)}
                                  </span>
                              </span>
                          ),
                      },
                  ]
                : []),
        ],
        [t, instrumentType, transactionTypeOptions, hideBalance]
    )

    // Mobile card render
    const mobileCardRender = useCallback(
        ({ item }: { item: StatementEntryWithIndex }) => {
            const isCredit = item.accountingtransactiontype === 'CR'
            const amount =
                item.creditamount ||
                item.debitamount ||
                Math.abs(item.transactionamount)

            return (
                <MobileListCard
                    id={new Date(item.effectivedate).toLocaleDateString(
                        'en-IN',
                        {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                        }
                    )}
                    typeBadge={
                        <span
                            className={clsx(
                                'inline-flex px-2 py-0.5 rounded text-xs font-semibold uppercase',
                                getTransactionStyle(item.receipttransactiontype)
                            )}
                        >
                            {item.receipttransactiontype}
                        </span>
                    }
                    statusBadge={
                        item.purpose ? (
                            <span
                                className={clsx(
                                    'inline-flex px-2 py-0.5 rounded text-xs font-medium',
                                    getPurposeStyle(item.purpose).bg,
                                    getPurposeStyle(item.purpose).text
                                )}
                            >
                                {getPurposeStyle(item.purpose).label}
                            </span>
                        ) : undefined
                    }
                    amount={
                        <span
                            className={clsx(
                                'font-medium tabular-nums',
                                isCredit
                                    ? 'text-emerald-800 dark:text-emerald-100'
                                    : 'text-rose-800 dark:text-rose-100'
                            )}
                        >
                            {isCredit ? '+' : '-'}
                            {formatCurrency(amount)}
                        </span>
                    }
                    secondaryAmount={
                        <span className="font-medium text-slate-800 dark:text-slate-100">
                            Bal: {formatCurrency(item.balanceamount)}
                        </span>
                    }
                />
            )
        },
        []
    )

    // Check if date filtering is available
    const canFilterByDate = accountNo && instrumentType

    if (!loading && (!statementEntries || statementEntries.length === 0)) {
        return (
            <div className="space-y-4">
                {/* Date picker even when empty - so user can select dates to search */}
                {canFilterByDate && (
                    <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-primary-500" />
                            <span className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                {t('finance.statement', 'Statement')}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setIsDateModalOpen(true)}
                                className={clsx(
                                    'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 border',
                                    dateRange.from && dateRange.to
                                        ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800'
                                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                                )}
                            >
                                <Calendar className="w-4 h-4" />
                                {dateRange.from && dateRange.to ? (
                                    <span>
                                        {dateRange.from.toLocaleDateString(
                                            'en-IN',
                                            { day: '2-digit', month: 'short' }
                                        )}{' '}
                                        -{' '}
                                        {dateRange.to.toLocaleDateString(
                                            'en-IN',
                                            {
                                                day: '2-digit',
                                                month: 'short',
                                                year: 'numeric',
                                            }
                                        )}
                                    </span>
                                ) : (
                                    <span>
                                        {t(
                                            'finance.selectDateRange',
                                            'Select date range'
                                        )}
                                    </span>
                                )}
                            </button>
                            {(dateRange.from || dateRange.to) && (
                                <button
                                    type="button"
                                    onClick={handleClearDateFilter}
                                    className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                                    title={t(
                                        'common.clearFilter',
                                        'Clear filter'
                                    )}
                                >
                                    <RefreshCw className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>
                )}
                <DateRangeFilterModal
                    isOpen={isDateModalOpen}
                    onClose={() => setIsDateModalOpen(false)}
                    value={dateRange}
                    onChange={handleDateRangeChange}
                />
                <div className="flex flex-col items-center justify-center py-16 px-4">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                        <Receipt className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400 text-center">
                        {t('finance.noStatement', 'No statement entries found')}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        {dateRange.from && dateRange.to
                            ? t(
                                  'finance.noStatementInRange',
                                  'No transactions found in the selected date range'
                              )
                            : t(
                                  'finance.noStatementHint',
                                  'Transactions will appear here when recorded'
                              )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header - Title left, Filters right */}
            <div className="flex items-center justify-between gap-4 px-1">
                <div className="flex items-center gap-2 shrink-0">
                    <TrendingUp className="w-4 h-4 text-primary-500" />
                    <span className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                        {t('finance.statement', 'Statement')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {filteredStatement.length !== statementEntries.length
                            ? `${filteredStatement.length}/${totalItems}`
                            : totalItems}
                    </span>
                    {isFiltering && (
                        <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {canFilterByDate && (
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
                                    ? `${dateRange.from.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - ${dateRange.to.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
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
                    )}
                    {transactionTypes.length > 1 && (
                        <div className="w-28">
                            <Select
                                value={typeFilter}
                                onChange={(val) => setTypeFilter(val as string)}
                                options={[
                                    {
                                        value: 'ALL',
                                        label: t('common.all', 'All'),
                                    },
                                    ...transactionTypes.map((type) => ({
                                        value: type,
                                        label: type,
                                    })),
                                ]}
                                size="sm"
                                placeholder={t('common.all', 'All')}
                            />
                        </div>
                    )}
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
                    {/* Export Dropdown */}
                    {filteredStatement.length > 0 && (
                        <ExportDropdown
                            isOpen={isExportOpen}
                            onToggle={() => setIsExportOpen(!isExportOpen)}
                            onClose={() => setIsExportOpen(false)}
                            onExport={(format) => {
                                handleExport(format)
                                setIsExportOpen(false)
                            }}
                            isExporting={isExporting}
                        />
                    )}
                </div>
            </div>

            {/* Date Range Modal */}
            <DateRangeFilterModal
                isOpen={isDateModalOpen}
                onClose={() => setIsDateModalOpen(false)}
                value={dateRange}
                onChange={handleDateRangeChange}
            />

            {/* Summary Cards */}
            {!hideBalance && (
                <div className="grid grid-cols-2 gap-3 px-1">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3">
                        <div className="flex items-center gap-2 mb-1.5">
                            <ArrowDownLeft className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                {t('finance.openingBalance', 'Opening Balance')}
                            </span>
                        </div>
                        <p className="text-base font-medium text-slate-800 dark:text-slate-100 tabular-nums">
                            {formatCurrency(openingBalance)}
                        </p>
                    </div>
                    <div className="rounded-xl bg-primary-50 dark:bg-slate-800/50 border border-primary-200 dark:border-primary-800 p-3">
                        <div className="flex items-center gap-2 mb-1.5">
                            <ArrowUpRight className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            <span className="text-xs font-medium text-primary-700 dark:text-primary-400 uppercase tracking-wider">
                                {t('finance.closingBalance', 'Closing Balance')}
                            </span>
                        </div>
                        <p className="text-base font-medium text-primary-800 dark:text-primary-100 tabular-nums">
                            {formatCurrency(closingBalance)}
                        </p>
                    </div>
                </div>
            )}

            {/* Statement Table */}
            {filteredStatement.length === 0 &&
            (searchTerm || typeFilter !== 'ALL') ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('common.noResultsFound', 'No results found')}
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setSearchTerm('')
                            setTypeFilter('ALL')
                        }}
                        className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:underline"
                    >
                        {t('common.clearFilters', 'Clear filters')}
                    </button>
                </div>
            ) : (
                <div className="overflow-x-hidden">
                    <Table<StatementEntryWithIndex>
                        columns={columns}
                        data={paginatedStatement}
                        keyField="_idx"
                        loading={loading}
                        size="sm"
                        hoverable
                        emptyMessage={t(
                            'finance.noStatement',
                            'No statement entries found'
                        )}
                        mobileCardRender={mobileCardRender}
                        pagination={
                            totalPages > 1
                                ? {
                                      currentPage,
                                      totalPages,
                                      totalItems,
                                      pageSize: PAGE_SIZE,
                                      onPageChange: handlePageChange,
                                  }
                                : undefined
                        }
                    />
                </div>
            )}
        </div>
    )
}
