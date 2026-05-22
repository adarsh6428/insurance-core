/**
 * Bank Guarantees Page - BG Listing matching Applications style
 * Uses unified ListingHeader + Card + Table pattern with React Query caching
 */
import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useListingFilters } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import {
    Download,
    RefreshCw,
    Plus,
    Building2,
    Landmark,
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
import { useBankGuaranteesList, useMasterKeywordOptions } from '@/hooks/queries'
import type {
    InstrumentStatus,
    BankGuarantee,
} from '@/types/financialInstruments.types'
import {
    ExpiryBadge,
    CustomerTypeBadge,
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import { useGensourceFilter } from '@/modules/banking/hooks'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Filter interface for type safety
interface BankGuaranteeFilters extends Record<string, string> {
    search: string
    status: string
    accountHolderId: string
    intermediaryId: string
    dateFrom: string
    dateTo: string
    gensource: string
}

export const BankGuarantees: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()

    // Consolidated filter state using useListingFilters hook
    const {
        filters,
        setFilters,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        resetAll,
        searchTerm: quickSearch,
        setSearchTerm: setQuickSearch,
    } = useListingFilters<BankGuaranteeFilters>({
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

    // Page size state
    const [pageSize, setPageSize] = useState(25)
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
        bankGuarantees: fetchedGuarantees,
        isLoading,
        isFetching,
        invalidate,
    } = useBankGuaranteesList({
        page: quickSearch ? 1 : currentPage,
        pageSize: quickSearch ? 500 : pageSize,
        status: filters.status as InstrumentStatus | undefined,
        accountHolderId: filters.accountHolderId || undefined,
        intermediaryId: filters.intermediaryId || undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        search: filters.search || undefined,
        gensource: parsedGensource,
    })

    // Client-side filtering when quick search is active
    const filteredGuarantees = useMemo(() => {
        if (!quickSearch.trim()) return fetchedGuarantees

        const searchLower = quickSearch.toLowerCase().trim()
        return fetchedGuarantees.filter((g) => {
            const searchableFields = [
                g.bankguaranteeno,
                g.accountholderdetails?.customername,
                g.accountholderdetails?.customerid,
                g.bankdetails?.bankname,
                g.status,
                g.limitamount?.toString(),
                g.balanceamount?.toString(),
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedGuarantees, quickSearch])

    // Client-side pagination of filtered results
    const paginatedGuarantees = useMemo(() => {
        if (!quickSearch) return fetchedGuarantees
        const startIndex = (clientPage - 1) * clientPageSize
        return filteredGuarantees.slice(startIndex, startIndex + clientPageSize)
    }, [
        quickSearch,
        fetchedGuarantees,
        filteredGuarantees,
        clientPage,
        clientPageSize,
    ])

    // Final guarantees to display
    const bankGuarantees = quickSearch ? paginatedGuarantees : fetchedGuarantees

    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilters({ [id]: value })
        },
        [setFilters]
    )

    const handleTabChange = useCallback(
        (tab: string) => {
            setActiveTab(tab)
            if (tab === 'all') {
                // Remove status filter when "all" tab is selected
                setFilters({ status: '' })
            } else {
                setFilters({ status: tab.toUpperCase() })
            }
        },
        [setActiveTab, setFilters]
    )

    const getGuaranteeId = useCallback(
        (g: BankGuarantee) => g.bankguaranteeno || '',
        []
    )

    const handleViewGuarantee = useCallback(
        (g: BankGuarantee) => {
            const id = getGuaranteeId(g)
            if (id) navigateSecure('/banking/bank-guarantees', id)
        },
        [navigateSecure, getGuaranteeId]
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

    // Filter fields with groups
    const filterFields = useMemo<FilterField[]>(
        () => [
            // Basic filters (no group)
            {
                id: 'search',
                label: t('bankGuarantees.bgNumber', 'BG Number'),
                type: 'text',
                placeholder: t(
                    'bankGuarantees.enterBgNumber',
                    'Enter BG Number'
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
                label: t('bankGuarantees.accountHolderId', 'Account Holder ID'),
                type: 'text',
                placeholder: t(
                    'bankGuarantees.enterAccountHolderId',
                    'Enter Account Holder ID'
                ),
                group: t(
                    'bankGuarantees.accountHolderFilters',
                    'Account Holder'
                ),
            },
            {
                id: 'intermediaryId',
                label: t('bankGuarantees.intermediaryId', 'Intermediary ID'),
                type: 'text',
                placeholder: t(
                    'bankGuarantees.enterIntermediaryId',
                    'Enter Intermediary ID'
                ),
                group: t(
                    'bankGuarantees.accountHolderFilters',
                    'Account Holder'
                ),
            },
        ],
        [t]
    )

    // Table columns
    const columns: Column<BankGuarantee>[] = useMemo(
        () => [
            {
                key: 'bgNumber',
                header: t('bankGuarantees.bgNumber', 'BG Number'),
                sortable: true,
                sortKey: 'bankguaranteeno',
                export: { key: 'bankguaranteeno' },
                render: (g) => (
                    <IdCell
                        id={getGuaranteeId(g)}
                        onClick={() => handleViewGuarantee(g)}
                    />
                ),
            },
            {
                key: 'party',
                header: t('bankGuarantees.party', 'Party'),
                sortable: true,
                sortKey: 'accountholderdetails.customername',
                export: {
                    key: 'accountholderdetails.customername',
                    header: t('bankGuarantees.partyName', 'Party Name'),
                },
                render: (g) => (
                    <div className="flex flex-col gap-0.5">
                        <PartyCell
                            name={g.accountholderdetails?.customername}
                        />
                        {g.accountholderdetails?.customertype && (
                            <CustomerTypeBadge
                                type={g.accountholderdetails.customertype}
                            />
                        )}
                    </div>
                ),
            },
            {
                key: 'bank',
                header: t('bankGuarantees.bank', 'Bank'),
                export: {
                    key: 'bankdetails.bankname',
                    header: t('bankGuarantees.bankName', 'Bank Name'),
                },
                render: (g) => (
                    <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-700 dark:text-slate-300 text-sm">
                            {g.bankdetails?.bankname || '-'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'amount',
                header: t('bankGuarantees.guaranteeAmount', 'Amount'),
                sortable: true,
                sortKey: 'limitamount',
                export: { key: 'limitamount' },
                render: (g) => <AmountCell amount={g.limitamount} bold />,
            },
            {
                key: 'available',
                header: t('bankGuarantees.available', 'Available'),
                sortable: true,
                sortKey: 'balanceamount',
                export: { key: 'balanceamount' },
                render: (g) => (
                    <AmountCell amount={g.balanceamount} variant="balance" />
                ),
            },
            {
                key: 'expiry',
                header: t('bankGuarantees.expiry', 'Expiry'),
                export: { key: 'enddate' },
                render: (g) => (
                    <div className="flex flex-col gap-0.5">
                        <DateCell date={g.enddate} format="medium" />
                        {g.enddate && <ExpiryBadge expiryDate={g.enddate} />}
                    </div>
                ),
            },
            {
                key: 'status',
                header: t('common.status'),
                render: (g) => <StatusBadge status={g.status} />,
            },
            {
                key: 'actions',
                header: '',
                render: (g) => (
                    <ViewButton
                        onClick={() => handleViewGuarantee(g)}
                        label={t('common.view')}
                    />
                ),
            },
        ],
        [t, handleViewGuarantee, getGuaranteeId]
    )

    // Explicit export columns for streaming export (includes additional fields not shown in table)
    const exportColumns = useMemo(
        () => [
            {
                key: 'bankguaranteeno',
                header: t('bankGuarantees.bgNumber', 'BG Number'),
            },
            {
                key: 'accountholderdetails.customerid',
                header: t('bankGuarantees.customerId', 'Customer ID'),
            },
            {
                key: 'accountholderdetails.customername',
                header: t('bankGuarantees.customerName', 'Customer Name'),
            },
            {
                key: 'accountholderdetails.customertype',
                header: t('bankGuarantees.customerType', 'Customer Type'),
            },
            {
                key: 'bankdetails.bankname',
                header: t('bankGuarantees.bankName', 'Bank Name'),
            },
            {
                key: 'bankdetails.branchname',
                header: t('bankGuarantees.branchName', 'Branch Name'),
            },
            {
                key: 'bankdetails.ifsccode',
                header: t('bankGuarantees.ifscCode', 'IFSC Code'),
            },
            {
                key: 'intermediarydetails.intermediaryid',
                header: t('bankGuarantees.intermediaryId', 'Intermediary ID'),
            },
            {
                key: 'intermediarydetails.intermediaryname',
                header: t(
                    'bankGuarantees.intermediaryName',
                    'Intermediary Name'
                ),
            },
            {
                key: 'limitamount',
                header: t('bankGuarantees.guaranteeAmount', 'Guarantee Amount'),
            },
            {
                key: 'balanceamount',
                header: t('bankGuarantees.available', 'Available'),
            },
            {
                key: 'startdate',
                header: t('bankGuarantees.startDate', 'Start Date'),
            },
            {
                key: 'enddate',
                header: t('bankGuarantees.expiry', 'Expiry Date'),
            },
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
        filename: 'bank-guarantees',
        columns,
        exportColumns,
        sheetName: 'Bank Guarantees',
        entity: 'bankguarantees',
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
                                handleExport(format, filteredGuarantees)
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
            filteredGuarantees,
            quickSearch,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<BankGuarantee>) => {
            const expiryDate = item.enddate ? new Date(item.enddate) : null
            const formattedExpiry = expiryDate?.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })

            return (
                <MobileListCard
                    id={getGuaranteeId(item)}
                    onIdClick={() => handleViewGuarantee(item)}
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
                            label: t('bankGuarantees.bank', 'Bank'),
                            value: item.bankdetails?.bankname || '-',
                            icon: <Building2 className="w-3 h-3" />,
                        },
                        {
                            label: t('bankGuarantees.expiry', 'Expiry'),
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
                                handleViewGuarantee(item)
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
        [t, handleViewGuarantee, getGuaranteeId]
    )

    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('bankGuarantees.title', 'Bank Guarantees')}
                    subtitle={t(
                        'bankGuarantees.subtitle',
                        'Manage and track bank guarantee instruments'
                    )}
                    icon={Landmark}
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
                title={t('bankGuarantees.title', 'Bank Guarantees')}
                subtitle={t(
                    'bankGuarantees.subtitle',
                    'Manage and track bank guarantee instruments'
                )}
                icon={Landmark}
                actions={[
                    ...actions,
                    {
                        key: 'add',
                        label: t('bankGuarantees.addGuarantee', 'Add BG'),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: () => navigate('/banking/bank-guarantees/new'),
                        variant: 'primary',
                    },
                ]}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t('common.quickFilter', 'Quick filter...')}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetAll}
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
                    data={bankGuarantees.map((g) => ({
                        ...g,
                        _rowKey: getGuaranteeId(g),
                    }))}
                    keyField="_rowKey"
                    emptyMessage={
                        quickSearch
                            ? t(
                                  'common.quickSearchHint',
                                  'No matches on this page. Use the filter panel (⊞) to search across all records.'
                              )
                            : t(
                                  'bankGuarantees.noGuarantees',
                                  'No bank guarantees found'
                              )
                    }
                    mobileCardRender={renderMobileCard}
                />

                {quickSearch ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredGuarantees.length}
                        currentPageItemCount={bankGuarantees.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={bankGuarantees.length}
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

export default BankGuarantees
