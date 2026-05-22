/**
 * Policies Page - Policy Listing
 * Enhanced with useListingFilters, master keywords, and conditional actions
 * Full dark mode, i18n, and responsive support
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useListingFilters } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import {
    FileText,
    Download,
    Eye,
    RefreshCw,
    Calendar,
    User,
    Briefcase,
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
    DateRangeCell,
    AmountCell,
    ViewButton,
} from '@/components/ui/TableCells'
import type {
    FilterField,
    ListingAction,
    TabOption,
} from '@/components/ui/ListingHeader'
import { formatCurrency } from '@/constants/currency'
import { usePoliciesList, useProductsList } from '@/hooks/queries'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import {
    getUniqueLobs,
    getSubLobsByLob,
    getAllSubLobs,
} from '@/services/lobService'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import {
    type PolicyStatus,
    type PolicyListItem,
    getBasePlan,
} from '@/types/policy.types'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Filter interface for type safety
interface PolicyFilters extends Record<string, string> {
    search: string
    status: string
    lob: string
    sublob: string
    productId: string
    customerId: string
    proposalId: string
    quotationId: string
    dateFrom: string
    dateTo: string
    agentCode: string
}

export const Policies: React.FC = () => {
    const { t } = useTranslation()
    const { navigateSecure } = useSecureNavigate()

    // Master keywords for status display
    const { getOptions, data: masterData } = useMasterKeywordOptions([
        'POLICYSTATUS',
    ])

    // Get status option from master data
    const getStatusOption = useCallback(
        (status: string) => {
            const options = masterData?.POLICYSTATUS || []
            return options.find((opt) => opt.value === status)
        },
        [masterData]
    )

    // Load LOBs, SubLOBs, and Products for filters
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const lobOptions = useMemo(
        () => getUniqueLobs(lobSubLobData),
        [lobSubLobData]
    )
    const { data: products = [] } = useProductsList()

    // Use consolidated listing filters hook
    const {
        filters,
        setFilter,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
    } = useListingFilters<PolicyFilters>({
        initialFilters: {
            search: '',
            status: '',
            lob: '',
            sublob: '',
            productId: '',
            customerId: '',
            proposalId: '',
            quotationId: '',
            dateFrom: '',
            dateTo: '',
            agentCode: '',
        },
        initialTab: 'all',
        pageSize: 25,
    })

    // Client-side quick search state
    const [quickSearch, setQuickSearch] = useState('')
    const [clientPage, setClientPage] = useState(1)
    const clientPageSize = 25

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [quickSearch])

    // Use cached query hook
    const {
        policies: fetchedPolicies,
        totalCount,
        isLoading,
        isFetching,
        invalidate,
    } = usePoliciesList({
        page: quickSearch ? 1 : currentPage,
        pageSize: quickSearch ? 500 : pageSize,
        status: (filters.status ||
            (activeTab !== 'all' ? activeTab.toUpperCase() : undefined)) as
            | PolicyStatus
            | undefined,
        lob: filters.lob || undefined,
        sublob: filters.sublob || undefined,
        productId: filters.productId
            ? parseInt(filters.productId, 10)
            : undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        search: filters.search || undefined,
        agentCode: filters.agentCode || undefined,
        customerId: filters.customerId || undefined,
        proposalId: filters.proposalId || undefined,
        quotationId: filters.quotationId || undefined,
    })

    // Client-side filtering when quick search is active
    const filteredPolicies = useMemo(() => {
        if (!quickSearch.trim()) return fetchedPolicies

        const searchLower = quickSearch.toLowerCase().trim()
        return fetchedPolicies.filter((policy) => {
            const searchableFields = [
                policy.policyid,
                policy.agentname,
                policy.productname,
                policy.lobname,
                policy.customerdetails?.customerid || policy.customerid,
                policy.customerdetails?.basicdetails?.fullname,
                policy.suminsured?.toString(),
                policy.totalpremium?.toString(),
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedPolicies, quickSearch])

    // Client-side pagination of filtered results
    const paginatedPolicies = useMemo(() => {
        if (!quickSearch) return fetchedPolicies
        const startIndex = (clientPage - 1) * clientPageSize
        return filteredPolicies.slice(startIndex, startIndex + clientPageSize)
    }, [
        quickSearch,
        fetchedPolicies,
        filteredPolicies,
        clientPage,
        clientPageSize,
    ])

    // Final policies to display
    const policies = quickSearch ? paginatedPolicies : fetchedPolicies

    // Handle filter changes
    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id as keyof PolicyFilters, value)
        },
        [setFilter]
    )

    // Handle tab change
    const handleTabChange = useCallback(
        (tab: string) => {
            setActiveTab(tab)
            if (tab === 'all') {
                setFilter('status', '')
            } else {
                setFilter('status', tab.toUpperCase())
            }
        },
        [setActiveTab, setFilter]
    )

    // Handle view policy
    const handleViewPolicy = useCallback(
        (policy: PolicyListItem) => {
            navigateSecure('/product/policies', policy.policyid, {
                queryParams: { sublob: policy.sublob },
            })
        },
        [navigateSecure]
    )

    // Handle refresh
    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    // Status tabs from master keywords
    const statusTabs = useMemo<TabOption[]>(() => {
        const statusOptions = getOptions('POLICYSTATUS')
        return [
            { id: 'all', label: t('common.all', 'All') },
            ...statusOptions.map((opt) => ({
                id: opt.value.toLowerCase(),
                label: opt.label,
            })),
        ]
    }, [t, getOptions])

    // SubLOB options filtered by selected LOB
    const sublobOptions = useMemo(() => {
        if (!filters.lob) {
            return getAllSubLobs(lobSubLobData).map((s) => ({
                value: s.value,
                label: s.label,
            }))
        }
        return getSubLobsByLob(lobSubLobData, filters.lob).map((s) => ({
            value: s.value,
            label: s.label,
        }))
    }, [lobSubLobData, filters.lob])

    // Product options filtered by selected LOB/SubLOB
    const productOptions = useMemo(() => {
        let filtered = products
        if (filters.lob) {
            filtered = filtered.filter((p) => p.lob === filters.lob)
        }
        if (filters.sublob) {
            filtered = filtered.filter((p) => p.sublob === filters.sublob)
        }
        return filtered.map((p) => ({
            value: String(p.productid),
            label: p.productname,
        }))
    }, [products, filters.lob, filters.sublob])

    // Filter fields configuration
    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'search',
                label: t('policies.policyId', 'Policy ID'),
                type: 'text',
                placeholder: t('policies.searchPolicy', 'Search policy...'),
            },
            {
                id: 'lob',
                label: t('policies.lob', 'LOB'),
                type: 'select',
                placeholder: t('common.selectLOB', 'Select LOB'),
                options: lobOptions.map((l) => ({
                    value: l.value,
                    label: l.label,
                })),
            },
            {
                id: 'sublob',
                label: t('policies.subLob', 'Sub-LOB'),
                type: 'select',
                placeholder: t('common.selectSubLOB', 'Select Sub-LOB'),
                options: sublobOptions,
            },
            {
                id: 'productId',
                label: t('policies.product', 'Product'),
                type: 'select',
                placeholder: t('common.selectProduct', 'Select Product'),
                options: productOptions,
            },
            {
                id: 'date',
                label: t('policies.inceptionDate', 'Inception Date'),
                type: 'dateRange',
                fromLabel: t('common.from', 'From'),
                toLabel: t('common.to', 'To'),
            },
            // Grouped filters - Customer/Party
            {
                id: 'customerId',
                label: t('policies.customerId', 'Customer ID'),
                type: 'text',
                placeholder: t('policies.enterCustomerId', 'Enter customer ID'),
                group: t('filters.customerParty', 'Customer / Party'),
            },
            {
                id: 'agentCode',
                label: t('policies.agentCode', 'Agent Code'),
                type: 'text',
                placeholder: t('policies.enterAgentCode', 'Enter agent code'),
                group: t('filters.customerParty', 'Customer / Party'),
            },
            // Grouped filters - Reference IDs
            {
                id: 'proposalId',
                label: t('policies.proposalId', 'Proposal ID'),
                type: 'text',
                placeholder: t('policies.enterProposalId', 'Enter proposal ID'),
                group: t('filters.referenceIds', 'Reference IDs'),
            },
            {
                id: 'quotationId',
                label: t('policies.quotationId', 'Quotation ID'),
                type: 'text',
                placeholder: t(
                    'policies.enterQuotationId',
                    'Enter quotation ID'
                ),
                group: t('filters.referenceIds', 'Reference IDs'),
            },
        ],
        [t, lobOptions, sublobOptions, productOptions]
    )

    // Table columns
    const columns: Column<PolicyListItem>[] = useMemo(
        () => [
            {
                key: 'policyid',
                header: t('policies.policyId', 'Policy ID'),
                sortable: true,
                render: (item) => (
                    <IdCell
                        id={item.policyid}
                        subtitle={item.lobname || item.lob}
                        onClick={() => handleViewPolicy(item)}
                    />
                ),
            },
            {
                key: 'customer',
                header: t('policies.customer', 'Customer'),
                sortable: true,
                export: {
                    key: 'customerdetails.basicdetails.fullname',
                    header: t('policies.customerName', 'Customer Name'),
                },
                render: (item) => {
                    const fullname =
                        item.customerdetails?.basicdetails?.fullname
                    const custId =
                        item.customerdetails?.customerid || item.customerid
                    return (
                        <div className="flex flex-col">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                {fullname || '-'}
                            </span>
                            {custId && (
                                <span className="text-xs text-primary-600 dark:text-primary-400">
                                    {custId}
                                </span>
                            )}
                        </div>
                    )
                },
            },
            {
                key: 'product',
                header: t('policies.product', 'Product'),
                export: { key: 'productname' },
                render: (item) => (
                    <div className="flex flex-col">
                        <span className="font-medium text-slate-900 dark:text-slate-100 text-sm truncate max-w-[180px]">
                            {item.productname || '-'}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.sublobname || item.sublob}
                        </span>
                    </div>
                ),
            },
            {
                key: 'period',
                header: t('policies.period', 'Period'),
                export: {
                    key: 'issuancedate',
                    header: t('policies.issuanceDate', 'Issuance Date'),
                },
                render: (item) => (
                    <DateRangeCell
                        fromDate={item.issuancedate}
                        toDate={item.maturitydate}
                    />
                ),
            },
            {
                key: 'suminsured',
                header: t('policies.sumInsured', 'Sum Insured'),
                sortable: true,
                render: (item) => {
                    const currentSA = getBasePlan(item.modaldetail)?.currentsa
                    return <AmountCell amount={currentSA ?? item.suminsured} />
                },
            },
            {
                key: 'premium',
                header: t('policies.premium', 'Premium'),
                sortable: true,
                export: { key: 'totalpremium' },
                render: (item) => {
                    const modalPrem = getBasePlan(item.modaldetail)?.totalprem
                    return (
                        <AmountCell
                            amount={modalPrem ?? item.totalpremium}
                            variant="positive"
                            bold
                        />
                    )
                },
            },
            {
                key: 'status',
                header: t('policies.status', 'Status'),
                export: { key: 'policystatus' },
                render: (item) => {
                    const statusOpt = getStatusOption(item.policystatus)
                    return (
                        <StatusBadge
                            status={item.policystatus}
                            label={statusOpt?.label || item.policystatusname}
                            backgroundColor={statusOpt?.backgroundColor}
                            textColor={statusOpt?.color}
                        />
                    )
                },
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <ViewButton onClick={() => handleViewPolicy(item)} />
                ),
            },
        ],
        [t, handleViewPolicy, getStatusOption]
    )

    // Export columns
    const exportColumns = useMemo(
        () => [
            { key: 'policyid', header: t('policies.policyId', 'Policy ID') },
            {
                key: 'customerid',
                header: t('policies.customerId', 'Customer ID'),
            },
            {
                key: 'customerdetails.basicdetails.fullname',
                header: t('policies.customerName', 'Customer Name'),
            },
            { key: 'productname', header: t('policies.product', 'Product') },
            { key: 'lobname', header: t('policies.lob', 'LOB') },
            { key: 'sublobname', header: t('policies.subLob', 'Sub-LOB') },
            {
                key: 'issuancedate',
                header: t('policies.issuanceDate', 'Issuance Date'),
            },
            {
                key: 'maturitydate',
                header: t('policies.maturityDate', 'Maturity Date'),
            },
            {
                key: 'suminsured',
                header: t('policies.sumInsured', 'Sum Insured'),
            },
            {
                key: 'totalpremium',
                header: t('policies.premium', 'Total Premium'),
            },
            { key: 'policystatus', header: t('policies.status', 'Status') },
            { key: 'agentcode', header: t('policies.agentCode', 'Agent Code') },
        ],
        [t]
    )

    // Export hook
    const {
        exportState,
        toggleDropdown,
        closeDropdown,
        handleExport,
        handleStreamExport,
    } = useListingExport({
        filename: 'policies',
        columns,
        exportColumns,
        sheetName: 'Policies',
        entity: 'policies',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            status:
                filters.status ||
                (activeTab !== 'all' ? activeTab.toUpperCase() : undefined),
            lob: filters.lob || undefined,
            sublob: filters.sublob || undefined,
            productId: filters.productId || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            search: filters.search || undefined,
            agentCode: filters.agentCode || undefined,
            customerId: filters.customerId || undefined,
            proposalId: filters.proposalId || undefined,
            quotationId: filters.quotationId || undefined,
        }),
        [filters, activeTab]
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
                                handleExport(format, filteredPolicies)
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
            filteredPolicies,
            quickSearch,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item }: MobileCardRenderProps<PolicyListItem>) => {
            const statusOpt = getStatusOption(item.policystatus)

            return (
                <MobileListCard
                    id={item.policyid || 'N/A'}
                    onIdClick={() => handleViewPolicy(item)}
                    title={item.customerdetails?.basicdetails?.fullname || '-'}
                    subtitle={item.productname}
                    statusBadge={
                        <StatusBadge
                            status={item.policystatus}
                            label={statusOpt?.label || item.policystatusname}
                            backgroundColor={statusOpt?.backgroundColor}
                            textColor={statusOpt?.color}
                        />
                    }
                    infoItems={[
                        {
                            label: t('policies.issuance', 'Issuance'),
                            value: item.issuancedate
                                ? new Date(
                                      item.issuancedate
                                  ).toLocaleDateString('en-IN', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                  })
                                : '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                        {
                            label: t('policies.lob', 'LOB'),
                            value: item.lobname || item.lob || '-',
                            icon: <Briefcase className="w-3 h-3" />,
                        },
                        ...(item.customerid
                            ? [
                                  {
                                      label: t(
                                          'policies.customerId',
                                          'Customer ID'
                                      ),
                                      value: item.customerid,
                                      icon: <User className="w-3 h-3" />,
                                  },
                              ]
                            : []),
                    ]}
                    amount={formatCurrency(item.totalpremium || 0)}
                    secondaryAmount={formatCurrency(item.suminsured || 0)}
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewPolicy(item)
                            }}
                            className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    }
                    onClick={() => handleViewPolicy(item)}
                />
            )
        },
        [t, handleViewPolicy, getStatusOption]
    )

    // Loading state
    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('policies.title', 'Policies')}
                    subtitle={t(
                        'policies.subtitle',
                        'Manage issued insurance policies'
                    )}
                    icon={FileText}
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
                title={t('policies.title', 'Policies')}
                subtitle={t(
                    'policies.subtitle',
                    'Manage issued insurance policies'
                )}
                icon={FileText}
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

            {/* Policies Table */}
            <Card padding="none" className="relative overflow-hidden">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={policies.map((policy) => ({
                        ...policy,
                        _rowKey: policy.policyid,
                    }))}
                    keyField="_rowKey"
                    emptyMessage={
                        quickSearch
                            ? t(
                                  'common.quickSearchHint',
                                  'No matches on this page. Use the filter panel (⊞) to search across all records.'
                              )
                            : t('policies.noPolicies', 'No policies found')
                    }
                    mobileCardRender={renderMobileCard}
                />

                {/* Pagination */}
                {quickSearch ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredPolicies.length}
                        currentPageItemCount={policies.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        totalCount={totalCount}
                        currentPageItemCount={policies.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>
        </div>
    )
}

export default Policies
