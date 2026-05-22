/**
 * Endorsements Page - Endorsement Request Listing
 * Uses React Query caching for optimal performance
 * Full dark mode, i18n, and responsive support
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useListingFilters } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import {
    FileEdit,
    Download,
    RefreshCw,
    Calendar,
    Eye,
    Plus,
    Upload,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Table, MobileListCard } from '@/components/ui/Table'
import type { MobileCardRenderProps, Column } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { StatusBadge } from '@/components/ui/Badge'
import { IdCell, DateCell, AmountCell } from '@/components/ui/TableCells'
import { formatCurrency } from '@/constants/currency'
import type {
    FilterField,
    ListingAction,
    TabOption,
} from '@/components/ui/ListingHeader'

import { useEndorsementsList } from '@/hooks/queries'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import type { EndorsementRequestItem } from '@/types/endorsement.types'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Filter interface for type safety
interface EndorsementFilters extends Record<string, string> {
    search: string
    status: string
    transactionCode: string
    dateFrom: string
    dateTo: string
    policyId: string
    lob: string
}

export const Endorsements: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    // Add endorsement dropdown state
    const [showAddMenu, setShowAddMenu] = useState(false)
    const addMenuRef = useRef<HTMLDivElement>(null)

    // Close add menu on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                addMenuRef.current &&
                !addMenuRef.current.contains(event.target as Node)
            ) {
                setShowAddMenu(false)
            }
        }
        if (showAddMenu) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [showAddMenu])

    // Load master keywords for filters and status display
    const { getOptions, data: masterData } = useMasterKeywordOptions([
        'ENDORSEMENTREQUESTSTATUS',
    ])

    // Helper to get status option from master data
    const getStatusOption = useCallback(
        (status: string) => {
            const options = masterData?.ENDORSEMENTREQUESTSTATUS || []
            return options.find((opt) => opt.value === status)
        },
        [masterData]
    )

    // Use consolidated listing filters hook
    const {
        filters,
        setFilter,
        setFilters,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
    } = useListingFilters<EndorsementFilters>({
        initialFilters: {
            search: '',
            status: '',
            transactionCode: '',
            dateFrom: '',
            dateTo: '',
            policyId: '',
            lob: '',
        },
        initialTab: 'all',
        pageSize: 25,
    })

    // Client-side quick search state
    const [quickSearch, setQuickSearch] = useState('')
    const [clientPage, setClientPage] = useState(1)
    const clientPageSize = 25

    // Reset client page when quick search changes
    React.useEffect(() => {
        setClientPage(1)
    }, [quickSearch])

    // Use cached query hook (server-side filtering)
    const {
        endorsements: fetchedEndorsements,
        isLoading,
        isFetching,
        invalidate,
    } = useEndorsementsList({
        page: quickSearch ? 1 : currentPage,
        pageSize: quickSearch ? 500 : pageSize,
        status: filters.status || undefined,
        transactionCode: filters.transactionCode || undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        endorsementId: filters.search || undefined,
        policyId: filters.policyId || undefined,
        lob: filters.lob || undefined,
    })

    // Client-side filtering when quick search is active
    const filteredEndorsements = useMemo(() => {
        if (!quickSearch.trim()) return fetchedEndorsements

        const searchLower = quickSearch.toLowerCase().trim()
        return fetchedEndorsements.filter((endorsement) => {
            const searchableFields = [
                endorsement.endorsementid,
                endorsement.policyid,
                endorsement.proposername,
                endorsement.transactioncode,
                endorsement.transactionname,
                endorsement.status,
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedEndorsements, quickSearch])

    // Client-side pagination of filtered results
    const paginatedEndorsements = useMemo(() => {
        if (!quickSearch) return fetchedEndorsements

        const startIndex = (clientPage - 1) * clientPageSize
        return filteredEndorsements.slice(
            startIndex,
            startIndex + clientPageSize
        )
    }, [
        quickSearch,
        fetchedEndorsements,
        filteredEndorsements,
        clientPage,
        clientPageSize,
    ])

    // Final endorsements to display
    const endorsements = quickSearch
        ? paginatedEndorsements
        : fetchedEndorsements

    // Filter handlers
    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id as keyof EndorsementFilters, value)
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
                setFilters({ status: '' } as Partial<EndorsementFilters>)
            } else {
                setFilters({
                    status: tab.toUpperCase(),
                } as Partial<EndorsementFilters>)
            }
        },
        [setActiveTab, setFilters]
    )

    // Secure navigation hook
    const { navigateSecure } = useSecureNavigate()

    // Handle view endorsement
    const handleViewEndorsement = useCallback(
        (endorsement: EndorsementRequestItem) => {
            navigateSecure(
                '/product/operations/endorsements',
                endorsement.endorsementid
            )
        },
        [navigateSecure]
    )

    // Handle refresh
    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    // Status tabs - dynamic from master keywords
    const statusTabs = useMemo<TabOption[]>(() => {
        const statusOptions = getOptions('ENDORSEMENTREQUESTSTATUS')
        return [
            { id: 'all', label: t('common.all', 'All') },
            ...statusOptions.map((opt) => ({
                id: opt.value.toLowerCase(),
                label: opt.label,
            })),
        ]
    }, [t, getOptions])

    // Filter fields configuration
    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'search',
                label: t('endorsements.endorsementId', 'Endorsement ID'),
                type: 'text',
                placeholder: t(
                    'endorsements.enterEndorsementId',
                    'Enter Endorsement ID'
                ),
            },
            {
                id: 'policyId',
                label: t('endorsements.policyId', 'Policy ID'),
                type: 'text',
                placeholder: t('endorsements.enterPolicyId', 'Enter Policy ID'),
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('endorsements.fromDate', 'From Date'),
                toLabel: t('endorsements.toDate', 'To Date'),
            },
        ],
        [t]
    )

    // Table columns
    const columns: Column<EndorsementRequestItem>[] = useMemo(
        () => [
            {
                key: 'endorsementid',
                header: t('endorsements.endorsementId', 'Endorsement ID'),
                sortable: true,
                render: (item) => (
                    <div className="flex flex-col gap-0.5">
                        <IdCell
                            id={item.endorsementid}
                            onClick={() => handleViewEndorsement(item)}
                        />
                        {item.companyrequestnumber && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {item.companyrequestnumber}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'policyid',
                header: t('endorsements.policy', 'Policy'),
                sortable: true,
                render: (item) => (
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {item.policyid}
                    </span>
                ),
            },
            {
                key: 'transactioncode',
                header: t('endorsements.transaction', 'Transaction'),
                sortable: true,
                render: (item) => (
                    <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {item.transactionname || '-'}
                        </span>
                        {item.transactioncode && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {item.transactioncode}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'lob',
                header: t('endorsements.lobSublob', 'LOB / Sub-LOB'),
                sortable: true,
                render: (item) => (
                    <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {item.lobdisplay || item.lob || '-'}
                        </span>
                        {item.sublob && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {item.sublobdisplay || item.sublob}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'proposername',
                header: t('endorsements.customer', 'Customer'),
                render: (item) => (
                    <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {item.proposername || '-'}
                        </span>
                        {item.proposerphone && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {item.proposerphone}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'effectivedate',
                header: t('endorsements.effectiveDate', 'Effective Date'),
                sortable: true,
                render: (item) => (
                    <DateCell date={item.effectivedate} format="relative" />
                ),
            },
            {
                key: 'amount',
                header: t('endorsements.amount', 'Amount'),
                sortable: true,
                render: (item) => (
                    <AmountCell
                        amount={item.amount || 0}
                        variant={
                            (item.amount || 0) >= 0 ? 'positive' : 'negative'
                        }
                    />
                ),
            },
            {
                key: 'status',
                header: t('endorsements.status', 'Status'),
                sortable: true,
                render: (item) => {
                    const statusOpt = getStatusOption(item.status || '')
                    return (
                        <StatusBadge
                            status={item.status || ''}
                            label={statusOpt?.label || item.statusname}
                            variant={
                                statusOpt?.variant as
                                    | 'default'
                                    | 'primary'
                                    | 'secondary'
                                    | 'success'
                                    | 'warning'
                                    | 'danger'
                                    | 'info'
                                    | undefined
                            }
                            backgroundColor={statusOpt?.backgroundColor}
                            textColor={statusOpt?.color}
                            showDot={false}
                            pulse={false}
                        />
                    )
                },
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <div className="flex items-center justify-end gap-1.5 w-full min-w-[60px]">
                        <button
                            onClick={() => handleViewEndorsement(item)}
                            className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            aria-label={t('common.view', 'View')}
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    </div>
                ),
            },
        ],
        [t, handleViewEndorsement, getStatusOption]
    )

    // Export columns
    const exportColumns = useMemo(
        () => [
            {
                key: 'endorsementid',
                header: t('endorsements.endorsementId', 'Endorsement ID'),
            },
            {
                key: 'policyid',
                header: t('endorsements.policyId', 'Policy ID'),
            },
            { key: 'transactioncode', header: t('endorsements.type', 'Type') },
            {
                key: 'transactionname',
                header: t('endorsements.typeName', 'Type Name'),
            },
            {
                key: 'proposername',
                header: t('endorsements.customer', 'Customer'),
            },
            {
                key: 'effectivedate',
                header: t('endorsements.effectiveDate', 'Effective Date'),
            },
            { key: 'amount', header: t('endorsements.amount', 'Amount') },
            { key: 'status', header: t('endorsements.status', 'Status') },
        ],
        [t]
    )

    // Export
    const {
        exportState,
        toggleDropdown,
        closeDropdown,
        handleExport,
        handleStreamExport,
    } = useListingExport({
        filename: 'endorsements',
        columns,
        exportColumns,
        sheetName: 'Endorsements',
        entity: 'endorsements',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            status: filters.status || undefined,
            transactionCode: filters.transactionCode || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            policyId: filters.policyId || undefined,
            lob: filters.lob || undefined,
        }),
        [filters]
    )

    // Action buttons
    const actions = useMemo<ListingAction[]>(
        () => [
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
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
                            if (quickSearch) {
                                handleExport(format, filteredEndorsements)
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
            filteredEndorsements,
            quickSearch,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<EndorsementRequestItem>) => {
            const statusOpt = getStatusOption(item.status || '')
            const effectiveDate = item.effectivedate
                ? new Date(item.effectivedate)
                : null
            const formattedDate = effectiveDate?.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })

            return (
                <MobileListCard
                    id={item.endorsementid}
                    onIdClick={() => handleViewEndorsement(item)}
                    title={item.proposername}
                    statusBadge={
                        <StatusBadge
                            status={item.status || ''}
                            label={statusOpt?.label || item.statusname}
                            variant={
                                statusOpt?.variant as
                                    | 'default'
                                    | 'primary'
                                    | 'secondary'
                                    | 'success'
                                    | 'warning'
                                    | 'danger'
                                    | 'info'
                                    | undefined
                            }
                            backgroundColor={statusOpt?.backgroundColor}
                            textColor={statusOpt?.color}
                            showDot={false}
                            pulse={false}
                        />
                    }
                    typeBadge={
                        <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                {item.transactionname || '-'}
                            </span>
                            {item.transactioncode && (
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {item.transactioncode}
                                </span>
                            )}
                        </div>
                    }
                    infoItems={[
                        {
                            label: t('endorsements.date', 'Date'),
                            value: formattedDate || '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                        {
                            label: t('endorsements.policy', 'Policy'),
                            value: item.policyid || '-',
                        },
                    ]}
                    amount={formatCurrency(item.amount || 0)}
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewEndorsement(item)
                            }}
                            className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                            aria-label={t('common.view', 'View')}
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    }
                    onClick={onClick}
                />
            )
        },
        [t, getStatusOption, handleViewEndorsement]
    )

    // Loading state
    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('endorsements.title', 'Endorsements')}
                    subtitle={t(
                        'endorsements.subtitle',
                        'Manage policy endorsement requests'
                    )}
                    icon={FileEdit}
                    actions={actions}
                    searchValue={quickSearch}
                    onSearchChange={setQuickSearch}
                    searchPlaceholder={t(
                        'endorsements.quickSearch',
                        'Quick filter...'
                    )}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={resetFilters}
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
                title={t('endorsements.title', 'Endorsements')}
                subtitle={t(
                    'endorsements.subtitle',
                    'Manage policy endorsement requests'
                )}
                icon={FileEdit}
                actions={[
                    ...actions,
                    {
                        key: 'add',
                        label: t(
                            'endorsements.addEndorsement',
                            'Add Endorsement'
                        ),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: () => setShowAddMenu(!showAddMenu),
                        variant: 'primary',
                    },
                ]}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t(
                    'endorsements.quickSearch',
                    'Quick filter...'
                )}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetFilters}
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

            {/* Add Endorsement Dropdown Menu */}
            {showAddMenu && (
                <div
                    ref={addMenuRef}
                    className="fixed right-8 top-24 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 animate-fade-in"
                >
                    <button
                        onClick={() => {
                            setShowAddMenu(false)
                            navigate(
                                '/product/operations/endorsements/initiate'
                            )
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <FileEdit className="w-4 h-4 text-primary-500 shrink-0" />
                        <span className="whitespace-nowrap">
                            {t('endorsements.addSingle', 'Single Endorsement')}
                        </span>
                    </button>
                    <button
                        disabled
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-400 dark:text-slate-500 cursor-not-allowed"
                    >
                        <Upload className="w-4 h-4 shrink-0" />
                        <span className="whitespace-nowrap">
                            {t(
                                'endorsements.bulkUpload',
                                'Bulk Upload (Coming Soon)'
                            )}
                        </span>
                    </button>
                </div>
            )}

            {/* Endorsements Table */}
            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={endorsements.map((endorsement) => ({
                        ...endorsement,
                        _rowKey: endorsement.endorsementid,
                    }))}
                    keyField="_rowKey"
                    emptyMessage={
                        quickSearch
                            ? t(
                                  'common.quickSearchHint',
                                  'No matches on this page. Use the filter panel (⊞) to search across all records.'
                              )
                            : t(
                                  'endorsements.noEndorsements',
                                  'No endorsements found'
                              )
                    }
                    hoverable
                    mobileCardRender={renderMobileCard}
                />

                {/* Pagination */}
                {quickSearch ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredEndorsements.length}
                        currentPageItemCount={endorsements.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={endorsements.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>
        </div>
    )
}

export default Endorsements
