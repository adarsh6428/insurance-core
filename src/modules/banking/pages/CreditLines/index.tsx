/**
 * Credit Lines Page - Credit Line Listing matching Applications style
 * Uses unified ListingHeader + Card + Table pattern with React Query caching
 */
import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useListingFilters } from '@/hooks/useListingFilters'
import { useListingExport } from '@/hooks/useListingExport'
import {
    Download,
    RefreshCw,
    Plus,
    Percent,
    CreditCard,
    Eye,
    Calendar,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Table, MobileListCard } from '@/components/ui/Table'
import type { MobileCardRenderProps, Column } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { StatusBadge } from '@/components/ui/Badge'
import {
    IdCell,
    PartyCell,
    AmountCell,
    DateCell,
    ViewButton,
} from '@/components/ui/TableCells'
import type {
    FilterField,
    ListingAction,
    TabOption,
} from '@/components/ui/ListingHeader'
import { formatCurrency } from '@/constants/currency'

import { useCreditLinesList, useMasterKeywordOptions } from '@/hooks/queries'
import type {
    InstrumentStatus,
    CreditLine,
} from '@/types/financialInstruments.types'
import {
    ExpiryBadge,
    CustomerTypeBadge,
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import { getUtilizationColor } from '@/modules/banking/config'
import { useGensourceFilter } from '@/modules/banking/hooks'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Utilization indicator (unique to CreditLines)
const UtilizationBar: React.FC<{ utilized: number; sanctioned: number }> = ({
    utilized,
    sanctioned,
}) => {
    const percentage =
        sanctioned > 0 ? Math.min((utilized / sanctioned) * 100, 100) : 0
    const colors = getUtilizationColor(percentage)

    return (
        <div className="flex items-center gap-2">
            <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all ${colors.bar}`}
                    style={{ width: `${percentage}%` }}
                />
            </div>
            <span
                className={`text-xs font-medium tabular-nums ${colors.color}`}
            >
                {percentage.toFixed(0)}%
            </span>
        </div>
    )
}

// Filter interface for type safety
interface CreditLineFilters extends Record<string, string> {
    search: string
    status: string
    accountHolderId: string
    intermediaryId: string
    dateFrom: string
    dateTo: string
    gensource: string
}

export const CreditLines: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()

    // Consolidated listing state management
    const {
        filters,
        setFilter,
        setFilters,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        resetAll,
        pageSize,
        searchTerm: quickSearch,
        setSearchTerm: setQuickSearch,
    } = useListingFilters<CreditLineFilters>({
        debounceMs: 300,
        initialFilters: {
            search: '',
            status: '',
            accountHolderId: '',
            intermediaryId: '',
            dateFrom: '',
            dateTo: '',
            gensource: '',
        },
        initialTab: 'all',
        pageSize: 25,
    })

    // Page size state (separate since hook doesn't support dynamic page size)
    const [pageSizeState, setPageSize] = useState(pageSize)
    const [clientPage, setClientPage] = useState(1)
    const clientPageSize = 25

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [quickSearch])

    const { parsedGensource, renderCustomFilters } = useGensourceFilter(
        filters.gensource
    )

    // Use cached hook - fetch more data when quick search is active
    const {
        creditLines: fetchedCreditLines,
        isLoading,
        isFetching,
        invalidate,
    } = useCreditLinesList({
        page: quickSearch ? 1 : currentPage,
        pageSize: quickSearch ? 500 : pageSizeState,
        status: filters.status as InstrumentStatus | undefined,
        accountHolderId: filters.accountHolderId || undefined,
        intermediaryId: filters.intermediaryId || undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        search: filters.search || undefined,
        gensource: parsedGensource,
    })

    // Client-side filtering when quick search is active
    const filteredCreditLines = useMemo(() => {
        if (!quickSearch.trim()) return fetchedCreditLines

        const searchLower = quickSearch.toLowerCase().trim()
        return fetchedCreditLines.filter((cl) => {
            const searchableFields = [
                cl.creditlineaccountno,
                cl.accountholderdetails?.customername,
                cl.accountholderdetails?.customerid,
                cl.status,
                cl.limitamount?.toString(),
                cl.balanceamount?.toString(),
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedCreditLines, quickSearch])

    // Client-side pagination of filtered results
    const paginatedCreditLines = useMemo(() => {
        if (!quickSearch) return fetchedCreditLines
        const startIndex = (clientPage - 1) * clientPageSize
        return filteredCreditLines.slice(
            startIndex,
            startIndex + clientPageSize
        )
    }, [
        quickSearch,
        fetchedCreditLines,
        filteredCreditLines,
        clientPage,
        clientPageSize,
    ])

    // Final credit lines to display
    const creditLines = quickSearch ? paginatedCreditLines : fetchedCreditLines

    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id, value)
        },
        [setFilter]
    )

    const resetFilters = useCallback(() => {
        resetAll()
    }, [resetAll])

    const handleTabChange = useCallback(
        (tab: string) => {
            setActiveTab(tab)
            if (tab === 'all') {
                // Remove status filter when switching to 'all' tab
                const { status, ...rest } = filters
                setFilters(rest as Record<string, string>)
            } else {
                setFilter('status', tab.toUpperCase())
            }
        },
        [setActiveTab, setFilter, setFilters, filters]
    )

    const getCreditLineId = useCallback(
        (cl: CreditLine) => cl.creditlineaccountno || '',
        []
    )

    const handleViewCreditLine = useCallback(
        (cl: CreditLine) => {
            const id = getCreditLineId(cl)
            if (id) navigateSecure('/banking/credit-lines', id)
        },
        [navigateSecure, getCreditLineId]
    )

    const { getOptions } = useMasterKeywordOptions(['FINANCIALACCOUNTSTATUS'])

    // Status tabs - dynamic from master keywords
    const statusTabs = useMemo<TabOption[]>(() => {
        const statusOptions = getOptions('FINANCIALACCOUNTSTATUS')
        return [
            { id: 'all', label: t('common.all', 'All') },
            ...statusOptions.map((opt) => ({
                id: opt.value.toLowerCase(),
                label: opt.label,
            })),
        ]
    }, [t, getOptions])

    // Filter fields
    const filterFields = useMemo<FilterField[]>(
        () => [
            // Basic filters (no group)
            {
                id: 'search',
                label: t('creditLines.creditLineId', 'Credit Line ID'),
                type: 'text',
                placeholder: t(
                    'creditLines.enterCreditLineId',
                    'Enter Credit Line ID'
                ),
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('common.from', 'From'),
                toLabel: t('common.to', 'To'),
            },
            // Account holder filters (grouped)
            {
                id: 'accountHolderId',
                label: t('creditLines.accountHolderId', 'Account Holder ID'),
                type: 'text',
                placeholder: t(
                    'creditLines.enterAccountHolderId',
                    'Enter Account Holder ID'
                ),
                group: t('creditLines.accountHolderFilters', 'Account Holder'),
            },
            {
                id: 'intermediaryId',
                label: t('creditLines.intermediaryId', 'Intermediary ID'),
                type: 'text',
                placeholder: t(
                    'creditLines.enterIntermediaryId',
                    'Enter Intermediary ID'
                ),
                group: t('creditLines.accountHolderFilters', 'Account Holder'),
            },
        ],
        [t]
    )

    // Table columns
    const columns: Column<CreditLine>[] = useMemo(
        () => [
            {
                key: 'creditLineId',
                header: t('creditLines.creditLineId', 'Credit Line ID'),
                sortable: true,
                sortKey: 'creditlineaccountno',
                export: { key: 'creditlineaccountno' },
                render: (cl) => (
                    <IdCell
                        id={getCreditLineId(cl)}
                        onClick={() => handleViewCreditLine(cl)}
                    />
                ),
            },
            {
                key: 'party',
                header: t('creditLines.party', 'Party'),
                sortable: true,
                sortKey: 'accountholderdetails.customername',
                export: {
                    key: 'accountholderdetails.customername',
                    header: t('creditLines.partyName', 'Party Name'),
                },
                render: (cl) => (
                    <div className="flex flex-col gap-0.5">
                        <PartyCell
                            name={cl.accountholderdetails?.customername}
                        />
                        {cl.accountholderdetails?.customertype && (
                            <CustomerTypeBadge
                                type={cl.accountholderdetails.customertype}
                            />
                        )}
                    </div>
                ),
            },
            {
                key: 'sanctioned',
                header: t('creditLines.sanctionedLimit', 'Sanctioned'),
                sortable: true,
                sortKey: 'limitamount',
                export: { key: 'limitamount' },
                render: (cl) => <AmountCell amount={cl.limitamount} bold />,
            },
            {
                key: 'available',
                header: t('creditLines.available', 'Available'),
                sortable: true,
                sortKey: 'balanceamount',
                export: { key: 'balanceamount' },
                render: (cl) => (
                    <AmountCell amount={cl.balanceamount} variant="balance" />
                ),
            },
            {
                key: 'utilization',
                header: t('creditLines.utilization', 'Util'),
                export: { exclude: true }, // Computed field
                render: (cl) => (
                    <div className="w-24">
                        <UtilizationBar
                            utilized={cl.utilizationamount ?? 0}
                            sanctioned={cl.limitamount ?? 0}
                        />
                    </div>
                ),
            },
            {
                key: 'rate',
                header: t('creditLines.interestRate', 'Rate'),
                export: { exclude: true }, // Computed from creditscoredetails
                render: (cl) =>
                    cl.creditscoredetails?.creditscore !== undefined ? (
                        <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                            <Percent className="w-3 h-3 text-slate-400" />
                            {cl.creditscoredetails.creditscore}
                        </span>
                    ) : (
                        <span className="text-slate-400">-</span>
                    ),
            },
            {
                key: 'expiry',
                header: t('creditLines.expiry', 'Expiry'),
                export: { key: 'enddate' },
                render: (cl) => (
                    <div className="flex flex-col gap-0.5">
                        <DateCell date={cl.enddate} format="medium" />
                        {cl.enddate && <ExpiryBadge expiryDate={cl.enddate} />}
                    </div>
                ),
            },
            {
                key: 'status',
                header: t('common.status'),
                render: (cl) => <StatusBadge status={cl.status} />,
            },
            {
                key: 'actions',
                header: '',
                render: (cl) => (
                    <ViewButton
                        onClick={() => handleViewCreditLine(cl)}
                        label={t('common.view')}
                    />
                ),
            },
        ],
        [t, handleViewCreditLine, getCreditLineId]
    )

    // Explicit export columns for streaming export (includes additional fields not shown in table)
    const exportColumns = useMemo(
        () => [
            {
                key: 'creditlineaccountno',
                header: t('creditLines.creditLineId', 'Credit Line ID'),
            },
            {
                key: 'accountholderdetails.customerid',
                header: t('creditLines.customerId', 'Customer ID'),
            },
            {
                key: 'accountholderdetails.customername',
                header: t('creditLines.customerName', 'Customer Name'),
            },
            {
                key: 'accountholderdetails.customertype',
                header: t('creditLines.customerType', 'Customer Type'),
            },
            {
                key: 'intermediarydetails.intermediaryid',
                header: t('creditLines.intermediaryId', 'Intermediary ID'),
            },
            {
                key: 'intermediarydetails.intermediaryname',
                header: t('creditLines.intermediaryName', 'Intermediary Name'),
            },
            {
                key: 'limitamount',
                header: t('creditLines.sanctionedLimit', 'Sanctioned Limit'),
            },
            {
                key: 'balanceamount',
                header: t('creditLines.available', 'Available'),
            },
            {
                key: 'startdate',
                header: t('creditLines.startDate', 'Start Date'),
            },
            { key: 'enddate', header: t('creditLines.expiry', 'Expiry Date') },
            { key: 'status', header: t('common.status', 'Status') },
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
        filename: 'credit-lines',
        columns,
        exportColumns,
        sheetName: 'Credit Lines',
        entity: 'creditlines',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            status: filters.status || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            accountHolderId: filters.accountHolderId || undefined,
            intermediaryId: filters.intermediaryId || undefined,
            search: filters.search || undefined,
            gensource: parsedGensource,
        }),
        [filters, parsedGensource]
    )

    // Action buttons
    const actions = useMemo<ListingAction[]>(
        () => [
            {
                key: 'refresh',
                label: t('common.refresh'),
                icon: (
                    <RefreshCw
                        className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                    />
                ),
                onClick: handleRefresh,
                variant: 'outline',
                loading: isFetching,
            },
            {
                key: 'export',
                label: t('common.export'),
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
                                handleExport(format, filteredCreditLines)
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
            filteredCreditLines,
            quickSearch,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<CreditLine>) => {
            const expiryDate = item.enddate ? new Date(item.enddate) : null
            const formattedExpiry = expiryDate?.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })

            return (
                <MobileListCard
                    id={getCreditLineId(item)}
                    onIdClick={() => handleViewCreditLine(item)}
                    title={item.accountholderdetails?.customername}
                    statusBadge={<StatusBadge status={item.status} />}
                    typeBadge={
                        item.accountholderdetails?.customertype ? (
                            <CustomerTypeBadge
                                type={item.accountholderdetails.customertype}
                            />
                        ) : undefined
                    }
                    infoItems={[
                        {
                            label: t('creditLines.expiry', 'Expiry'),
                            value: formattedExpiry || '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                    ]}
                    amount={formatCurrency(item.limitamount || 0)}
                    secondaryAmount={
                        item.balanceamount !== undefined
                            ? formatCurrency(item.balanceamount)
                            : undefined
                    }
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewCreditLine(item)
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
        [t, handleViewCreditLine, getCreditLineId]
    )

    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('creditLines.title', 'Credit Lines')}
                    subtitle={t(
                        'creditLines.subtitle',
                        'Manage sanctioned credit limits and utilization'
                    )}
                    icon={CreditCard}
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
                    onFilterClear={resetFilters}
                    filterMode="sidebar"
                    renderCustomFilters={renderCustomFilters}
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
            <ListingHeader
                title={t('creditLines.title', 'Credit Lines')}
                subtitle={t(
                    'creditLines.subtitle',
                    'Manage sanctioned credit limits and utilization'
                )}
                icon={CreditCard}
                actions={[
                    ...actions,
                    {
                        key: 'add',
                        label: t(
                            'creditLines.addCreditLine',
                            'Add Credit Line'
                        ),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: () => navigate('/banking/credit-lines/new'),
                        variant: 'primary',
                    },
                ]}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t('common.quickFilter', 'Quick filter...')}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetFilters}
                filterMode="sidebar"
                renderCustomFilters={renderCustomFilters}
                tabGroups={[
                    {
                        key: 'status',
                        tabs: statusTabs,
                        activeTab,
                        onTabChange: handleTabChange,
                    },
                ]}
            />

            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={creditLines.map((cl) => ({
                        ...cl,
                        _rowKey: getCreditLineId(cl),
                    }))}
                    keyField="_rowKey"
                    emptyMessage={
                        quickSearch
                            ? t(
                                  'common.quickSearchHint',
                                  'No matches on this page. Use the filter panel (⊞) to search across all records.'
                              )
                            : t(
                                  'creditLines.noCreditLines',
                                  'No credit lines found'
                              )
                    }
                    mobileCardRender={renderMobileCard}
                />

                {quickSearch ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredCreditLines.length}
                        currentPageItemCount={creditLines.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSizeState}
                        currentPageItemCount={creditLines.length}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={setPageSize}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>
        </div>
    )
}

export default CreditLines
