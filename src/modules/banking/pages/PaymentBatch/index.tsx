/**
 * Payment Batch Page - Premium Payment Batch Listing
 * Manages payment batches after payout approval
 * Full dark mode, i18n, and responsive support with React Query caching
 */
import { clsx } from 'clsx'
import {
    Banknote,
    Download,
    RefreshCw,
    Building2,
    CreditCard,
    Wallet,
    Send,
    Layers,
    ArrowUpRight,
    Eye,
    Calendar,
} from 'lucide-react'
import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type {
    FilterField,
    ListingAction,
    TabOption,
} from '@/components/ui/ListingHeader'
import { Pagination } from '@/components/ui/Pagination'
import {
    Table,
    MobileListCard,
    type MobileCardRenderProps,
    type Column,
} from '@/components/ui/Table'
import {
    IdCell,
    AmountCell,
    ViewButton,
    TypeBadge,
} from '@/components/ui/TableCells'
import { useTranslation } from '@/context/LanguageContext'
import { useListingExport } from '@/hooks/useListingExport'
import { logger } from '@/utils/logger'

import {
    getBatchStatusCounts,
    getPaymentBatchStatus,
    getPaymentMethodLabel,
    getHouseBankName,
    getFilterOptions,
} from '@modules/banking/services/paymentBatchService'
import { getPriorityColor } from '@/modules/banking/config'
import { usePaymentBatchesList } from '@/hooks/queries'
import { useListingFilters } from '@/hooks'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import { formatCurrency } from '@/constants/currency'
import type {
    PaymentBatchSummary,
    PaymentBatchStatus,
    BatchPaymentMethod,
    HouseBank,
    BatchPriority,
} from '@/types/paymentBatch.types'

// Constants
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Filter interface for type safety
interface PaymentBatchFilters extends Record<string, string> {
    search: string
    paymentMethod: string
    houseBank: string
    priority: string
    dateFrom: string
    dateTo: string
}

// Payment method icons
const methodIcons: Record<string, React.ReactNode> = {
    BANK_TRANSFER: <Building2 className="w-3.5 h-3.5" />,
    NEFT: <Send className="w-3.5 h-3.5" />,
    RTGS: <ArrowUpRight className="w-3.5 h-3.5" />,
    UPI: <Wallet className="w-3.5 h-3.5" />,
    CHEQUE: <CreditCard className="w-3.5 h-3.5" />,
    WIRE_TRANSFER: <ArrowUpRight className="w-3.5 h-3.5" />,
    CREDIT_CARD: <CreditCard className="w-3.5 h-3.5" />,
    DEBIT_CARD: <CreditCard className="w-3.5 h-3.5" />,
    DD: <CreditCard className="w-3.5 h-3.5" />,
    CASH: <Banknote className="w-3.5 h-3.5" />,
}

// Payment Method Badge Component
const PaymentMethodBadge: React.FC<{ method: string }> = ({ method }) => (
    <TypeBadge
        icon={methodIcons[method] || <CreditCard className="w-3 h-3" />}
        label={getPaymentMethodLabel(method)}
    />
)

// Priority Badge Component
const PriorityBadge: React.FC<{ priority: string }> = ({ priority }) => {
    const colors = getPriorityColor(priority)
    return (
        <span
            className={clsx(
                'inline-flex items-center px-2 py-0.5 rounded text-2xs font-semibold uppercase tracking-wide border',
                colors.bg,
                colors.color,
                colors.border
            )}
        >
            {priority}
        </span>
    )
}

export const PaymentBatch: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    // State for status counts (fetched separately)
    const [statusCounts, setStatusCounts] = useState<Record<string, number>>({})

    // Consolidated listing state management
    const {
        filters,
        setFilter,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
        searchTerm: quickSearch,
        setSearchTerm: setQuickSearch,
    } = useListingFilters<PaymentBatchFilters>({
        initialFilters: {
            search: '',
            paymentMethod: '',
            houseBank: '',
            priority: '',
            dateFrom: '',
            dateTo: '',
        },
        initialTab: 'ALL',
        pageSize: 10,
    })

    // Page size state (separate as useListingFilters doesn't support dynamic page size)
    const [pageSizeState, setPageSizeState] = useState(pageSize)
    const [clientPage, setClientPage] = useState(1)
    const clientPageSize = 25

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [quickSearch])

    // Get filter options
    const filterOptions = useMemo(() => getFilterOptions(), [])

    // Use cached hook - fetch more data when quick search is active
    const {
        paymentBatches: fetchedBatches,
        isLoading,
        isFetching,
        invalidate,
    } = usePaymentBatchesList({
        page: quickSearch ? 1 : currentPage,
        pageSize: quickSearch ? 500 : pageSizeState,
        status:
            activeTab !== 'ALL' ? (activeTab as PaymentBatchStatus) : undefined,
        paymentMethod: (filters.paymentMethod || undefined) as
            | BatchPaymentMethod
            | undefined,
        houseBank: (filters.houseBank || undefined) as HouseBank | undefined,
        priority: (filters.priority || undefined) as BatchPriority | undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        search: quickSearch || filters.search || undefined,
    })

    // Client-side filtering when quick search is active
    const filteredBatches = useMemo(() => {
        if (!quickSearch.trim()) return fetchedBatches

        const searchLower = quickSearch.toLowerCase().trim()
        return fetchedBatches.filter((batch) => {
            const searchableFields = [
                batch.batchId,
                batch.createdByName,
                batch.createdBy,
                batch.paymentMethod,
                batch.houseBank,
                batch.status,
                batch.totalAmount?.toString(),
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedBatches, quickSearch])

    // Client-side pagination of filtered results
    const paginatedBatches = useMemo(() => {
        if (!quickSearch) return fetchedBatches
        const startIndex = (clientPage - 1) * clientPageSize
        return filteredBatches.slice(startIndex, startIndex + clientPageSize)
    }, [
        quickSearch,
        fetchedBatches,
        filteredBatches,
        clientPage,
        clientPageSize,
    ])

    // Final batches to display
    const paymentBatches = quickSearch ? paginatedBatches : fetchedBatches

    // Fetch status counts separately
    useEffect(() => {
        const fetchStatusCounts = async () => {
            try {
                const counts = await getBatchStatusCounts()
                setStatusCounts(counts)
            } catch (err) {
                logger.error(
                    'PaymentBatch',
                    'Failed to fetch status counts:',
                    err
                )
            }
        }
        fetchStatusCounts()
    }, [paymentBatches]) // Refresh counts when batches change

    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    // Filter handlers - using useListingFilters hook methods
    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id, value)
        },
        [setFilter]
    )

    const handleTabChange = useCallback(
        (tab: string) => {
            setActiveTab(tab)
        },
        [setActiveTab]
    )

    // Handle view batch
    const handleViewBatch = useCallback(
        (batch: PaymentBatchSummary) => {
            navigate(`/banking/payment-batch/${batch.id}`)
        },
        [navigate]
    )

    // Status tabs
    const statusTabs = useMemo<TabOption[]>(
        () => [
            {
                id: 'ALL',
                label: t('paymentBatch.tabs.all', 'All'),
                count: statusCounts.ALL,
            },
            {
                id: 'SUBMITTED',
                label: t('paymentBatch.tabs.submitted', 'Submitted'),
                count: statusCounts.SUBMITTED,
            },
            {
                id: 'CLEARED',
                label: t('paymentBatch.tabs.cleared', 'All Cleared'),
                count: statusCounts.CLEARED,
            },
            {
                id: 'PARTIAL',
                label: t('paymentBatch.tabs.partial', 'Partially Cleared'),
                count: statusCounts.PARTIAL,
            },
            {
                id: 'HOLD',
                label: t('paymentBatch.tabs.hold', 'Hold'),
                count: statusCounts.HOLD,
            },
            {
                id: 'CANCELLED',
                label: t('paymentBatch.tabs.cancelled', 'Cancelled'),
                count: statusCounts.CANCELLED,
            },
        ],
        [t, statusCounts]
    )

    // Filter fields
    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'search',
                label: t('paymentBatch.batchId', 'Batch ID'),
                type: 'text',
                placeholder: t('paymentBatch.enterBatchId', 'Enter Batch ID'),
            },
            {
                id: 'paymentMethod',
                label: t(
                    'paymentBatch.filters.paymentMethod',
                    'Payment Method'
                ),
                type: 'select',
                placeholder: t('common.all', 'All'),
                options: filterOptions.paymentMethods,
            },
            {
                id: 'houseBank',
                label: t('paymentBatch.filters.houseBank', 'House Bank'),
                type: 'select',
                placeholder: t('common.all', 'All'),
                options: filterOptions.houseBanks,
            },
            {
                id: 'priority',
                label: t('paymentBatch.filters.priority', 'Priority'),
                type: 'select',
                placeholder: t('common.all', 'All'),
                options: filterOptions.priorities,
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('common.from', 'From'),
                toLabel: t('common.to', 'To'),
            },
        ],
        [t, filterOptions]
    )

    // Table columns
    // Note: UI shows batch summaries, but backend export returns individual payout records
    const columns: Column<PaymentBatchSummary>[] = useMemo(
        () => [
            {
                key: 'select',
                header: '',
                render: () => (
                    <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 dark:bg-slate-800"
                        onClick={(e) => e.stopPropagation()}
                    />
                ),
                width: '40px',
            },
            {
                key: 'batchId',
                header: t('paymentBatch.columns.batchId', 'Batch ID'),
                sortable: true,
                export: { key: 'payoutbatchid' },
                render: (item) => (
                    <IdCell
                        id={item.batchId}
                        onClick={() => handleViewBatch(item)}
                        subtitle={new Date(item.createdDate).toLocaleDateString(
                            'en-IN',
                            {
                                day: '2-digit',
                                month: 'short',
                                year: '2-digit',
                            }
                        )}
                    />
                ),
            },
            {
                key: 'createdBy',
                header: t('paymentBatch.columns.createdBy', 'Created By'),
                export: { key: 'addedby' },
                render: (item) => (
                    <span className="text-slate-700 dark:text-slate-300 text-sm">
                        {item.createdByName || item.createdBy}
                    </span>
                ),
            },
            {
                key: 'paymentMethod',
                header: t('paymentBatch.columns.paymentMethod', 'Method'),
                export: { key: 'paymentmode' },
                render: (item) => (
                    <PaymentMethodBadge method={item.paymentMethod} />
                ),
            },
            {
                key: 'houseBank',
                header: t('paymentBatch.columns.houseBank', 'House Bank'),
                export: { exclude: true }, // Computed from house bank lookup
                render: (item) => (
                    <IdCell
                        id={getHouseBankName(item.houseBank)}
                        subtitle={`#${item.houseBankAccount}`}
                    />
                ),
            },
            {
                key: 'totalAmount',
                header: t('paymentBatch.columns.totalAmount', 'Amount'),
                sortable: true,
                export: { key: 'payoutamount' },
                render: (item) => <AmountCell amount={item.totalAmount} bold />,
            },
            {
                key: 'priority',
                header: t('paymentBatch.columns.priority', 'Priority'),
                export: { exclude: true }, // Summary field
                render: (item) => <PriorityBadge priority={item.priority} />,
            },
            {
                key: 'totalRecords',
                header: t('paymentBatch.columns.records', 'Records'),
                export: { exclude: true }, // Summary field
                render: (item) => (
                    <span className="text-slate-700 dark:text-slate-300 tabular-nums font-medium text-sm">
                        {item.totalRecords}
                    </span>
                ),
            },
            {
                key: 'status',
                header: t('paymentBatch.columns.status', 'Status'),
                export: { key: 'payoutstatus' },
                render: (item) => (
                    <StatusBadge status={getPaymentBatchStatus(item.status)} />
                ),
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <ViewButton onClick={() => handleViewBatch(item)} />
                ),
                width: '50px',
            },
        ],
        [t, handleViewBatch]
    )

    // Explicit export columns for streaming export (exports individual payout records)
    const exportColumns = useMemo(
        () => [
            {
                key: 'payoutid',
                header: t('paymentBatch.payoutId', 'Payout ID'),
            },
            {
                key: 'effectivedate',
                header: t('paymentBatch.effectiveDate', 'Effective Date'),
            },
            { key: 'amount', header: t('paymentBatch.amount', 'Amount') },
            { key: 'status', header: t('paymentBatch.status', 'Status') },
            { key: 'payoutsource', header: t('paymentBatch.source', 'Source') },
            {
                key: 'payeedetail.payeeid',
                header: t('paymentBatch.payeeId', 'Payee ID'),
            },
            {
                key: 'payeedetail.payeename',
                header: t('paymentBatch.payeeName', 'Payee Name'),
            },
            {
                key: 'payeedetail.payeetype',
                header: t('paymentBatch.payeeType', 'Payee Type'),
            },
            {
                key: 'payeedetail.bankname',
                header: t('paymentBatch.bankName', 'Bank Name'),
            },
            {
                key: 'payeedetail.accountnumber',
                header: t('paymentBatch.accountNumber', 'Account Number'),
            },
            {
                key: 'payeedetail.ifsccode',
                header: t('paymentBatch.ifscCode', 'IFSC Code'),
            },
            {
                key: 'paymentdetail.paymentmethod',
                header: t('paymentBatch.paymentMethod', 'Payment Method'),
            },
            {
                key: 'referenceid.policyid',
                header: t('paymentBatch.policyId', 'Policy ID'),
            },
            { key: 'currencycode', header: t('common.currency', 'Currency') },
        ],
        [t]
    )

    // Export - supports both client-side and backend streaming
    const {
        exportState,
        toggleDropdown,
        closeDropdown,
        handleExport,
        handleStreamExport,
    } = useListingExport({
        filename: 'payment-batches',
        columns,
        exportColumns,
        sheetName: 'Payouts',
        entity: 'payouts',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            status: activeTab !== 'ALL' ? activeTab : undefined,
            paymentMethod: filters.paymentMethod || undefined,
            houseBank: filters.houseBank || undefined,
            priority: filters.priority || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
        }),
        [activeTab, filters]
    )

    // Action buttons
    const actions = useMemo<ListingAction[]>(
        () => [
            {
                key: 'bulkActions',
                label: t('paymentBatch.bulkActions', 'Bulk Actions'),
                icon: <Layers className="w-4 h-4" />,
                onClick: () =>
                    logger.debug('PaymentBatch', 'Bulk actions clicked'),
                variant: 'outline',
                hideOnMobile: true,
            },
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: (
                    <RefreshCw
                        className={clsx(
                            'w-4 h-4',
                            isFetching && 'animate-spin'
                        )}
                    />
                ),
                onClick: handleRefresh,
                variant: 'outline',
                loading: isFetching,
            },
            {
                key: 'export',
                label: t('common.export', 'Export'),
                icon: <Download className="w-4 h-4" />,
                onClick: toggleDropdown,
                hideOnMobile: true,
                render: () => (
                    <ExportDropdown
                        isOpen={exportState.isOpen}
                        onToggle={toggleDropdown}
                        onClose={closeDropdown}
                        onExport={(format) => {
                            // Use streaming export for all filtered data from backend
                            // Falls back to client export if quick search is active (local filtering)
                            if (quickSearch) {
                                handleExport(format, filteredBatches)
                            } else {
                                handleStreamExport(format, streamExportFilters)
                            }
                        }}
                        isExporting={exportState.isExporting}
                    />
                ),
            },
        ],
        [
            t,
            isFetching,
            handleRefresh,
            exportState,
            toggleDropdown,
            closeDropdown,
            handleExport,
            handleStreamExport,
            filteredBatches,
            quickSearch,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<PaymentBatchSummary>) => {
            const createdDate = item.createdDate
                ? new Date(item.createdDate)
                : null
            const formattedDate = createdDate?.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })

            return (
                <MobileListCard
                    id={item.batchId}
                    onIdClick={() => handleViewBatch(item)}
                    title={item.createdByName || item.createdBy}
                    statusBadge={
                        <StatusBadge
                            status={getPaymentBatchStatus(item.status)}
                        />
                    }
                    typeBadge={
                        <PaymentMethodBadge method={item.paymentMethod} />
                    }
                    infoItems={[
                        {
                            label: t(
                                'paymentBatch.columns.createdDate',
                                'Date'
                            ),
                            value: formattedDate || '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                        {
                            label: t('paymentBatch.columns.records', 'Records'),
                            value: String(item.totalRecords),
                        },
                    ]}
                    amount={formatCurrency(item.totalAmount || 0)}
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewBatch(item)
                            }}
                            className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    }
                    onClick={onClick}
                />
            )
        },
        [t, handleViewBatch]
    )

    // Loading state
    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('paymentBatch.title', 'Payments')}
                    subtitle={t(
                        'paymentBatch.subtitle',
                        'Manage payment batches and track status'
                    )}
                    icon={Banknote}
                    iconGradient="from-emerald-500 via-emerald-600 to-teal-600"
                    iconShadow="shadow-emerald-500/25 dark:shadow-emerald-500/15"
                    actions={actions}
                    searchValue={quickSearch}
                    onSearchChange={setQuickSearch}
                    searchPlaceholder={t(
                        'common.quickFilter',
                        'Quick filter...'
                    )}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={resetAll}
                    filterMode="sidebar"
                    tabGroups={[
                        {
                            key: 'status',
                            tabs: statusTabs,
                            activeTab,
                            onTabChange: handleTabChange,
                        },
                    ]}
                />
                <Card>
                    <ListingLoadingState />
                </Card>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header with Search, Sort, Filters, Tabs */}
            <ListingHeader
                title={t('paymentBatch.title', 'Payments')}
                subtitle={t(
                    'paymentBatch.subtitle',
                    'Manage payment batches and track status'
                )}
                icon={Banknote}
                iconGradient="from-emerald-500 via-emerald-600 to-teal-600"
                iconShadow="shadow-emerald-500/25 dark:shadow-emerald-500/15"
                actions={actions}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t('common.quickFilter', 'Quick filter...')}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetAll}
                filterMode="sidebar"
                tabGroups={[
                    {
                        key: 'status',
                        tabs: statusTabs,
                        activeTab,
                        onTabChange: handleTabChange,
                    },
                ]}
            />

            {/* Batches Table */}
            <Card padding="none" className="relative overflow-hidden">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={paymentBatches.map((batch) => ({
                        ...batch,
                        _rowKey: batch.id,
                    }))}
                    keyField="_rowKey"
                    onRowClick={handleViewBatch}
                    emptyMessage={t(
                        'paymentBatch.noBatches',
                        'No payment batches found'
                    )}
                    className="[&_tr]:cursor-pointer [&_tr:hover]:bg-slate-50 dark:[&_tr:hover]:bg-slate-800/50"
                    mobileCardRender={renderMobileCard}
                />

                {/* Pagination */}
                {quickSearch ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredBatches.length}
                        currentPageItemCount={paymentBatches.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSizeState}
                        currentPageItemCount={paymentBatches.length}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={setPageSizeState}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>
        </div>
    )
}

export default PaymentBatch
