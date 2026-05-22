/**
 * ServiceRequestListing - Service Request Listing Page
 * Uses React Query caching for optimal performance
 * Full dark mode, i18n, and responsive support
 */
import { ClipboardList, RefreshCw, Calendar, Eye } from 'lucide-react'
import React, { useCallback, useEffect, useMemo } from 'react'

import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { FilterField, ListingAction } from '@/components/ui/ListingHeader'
import { Pagination } from '@/components/ui/Pagination'
import { Table, MobileListCard } from '@/components/ui/Table'
import type { MobileCardRenderProps, Column } from '@/components/ui/Table'
import { IdCell, DateCell } from '@/components/ui/TableCells'
import { useTranslation } from '@/context/LanguageContext'
import { useListingFilters } from '@/hooks'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useServiceRequestsList } from '@/hooks/queries/useServiceRequestsList'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import type {
    ServiceRequestItem,
    ServiceRequestStatus,
    ServiceRequestType,
} from '@modules/banking/services/serviceRequestService'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

interface ServiceRequestFilters extends Record<string, string> {
    search: string
    status: string
    transactioncode: string
    dateFrom: string
    dateTo: string
    referenceid: string
}

export const ServiceRequestListing: React.FC = () => {
    const { t } = useTranslation()

    // Load master keywords for filters and status display
    const { getOptions, data: masterData } = useMasterKeywordOptions([
        'SERVICEREQUESTSTATUS',
        'TRANSACTIONCODE',
    ])

    // Helper to get status option from master data
    const getStatusOption = useCallback(
        (status: string) => {
            const options = masterData?.SERVICEREQUESTSTATUS || []
            return options.find((opt) => opt.value === status)
        },
        [masterData]
    )

    // Use consolidated listing filters hook
    const {
        filters,
        setFilter,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
    } = useListingFilters<ServiceRequestFilters>({
        initialFilters: {
            search: '',
            status: '',
            transactioncode: '',
            dateFrom: '',
            dateTo: '',
            referenceid: '',
        },
        initialTab: 'all',
        pageSize: 25,
    })

    // Client-side quick search state
    const [quickSearch, setQuickSearch] = React.useState('')
    const [clientPage, setClientPage] = React.useState(1)
    const clientPageSize = 25

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [quickSearch])

    // Use cached query hook (server-side filtering)
    const {
        serviceRequests: fetchedServiceRequests,
        isLoading,
        isFetching,
        invalidate,
    } = useServiceRequestsList({
        page: quickSearch ? 1 : currentPage,
        pageSize: quickSearch ? 500 : pageSize,
        status:
            (filters.status as ServiceRequestStatus | undefined) || undefined,
        transactioncode:
            (filters.transactioncode as ServiceRequestType | undefined) ||
            undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        serviceid: filters.search || undefined,
        referenceid: filters.referenceid || undefined,
    })

    const transactionCodes = useMemo(
        () => fetchedServiceRequests.map((item) => item.transactioncode || ''),
        [fetchedServiceRequests]
    )
    const { getTransactionLabel } = useTransactionNames(transactionCodes)

    // Client-side filtering when quick search is active
    const filteredServiceRequests = useMemo(() => {
        if (!quickSearch.trim()) return fetchedServiceRequests

        const searchLower = quickSearch.toLowerCase().trim()
        return fetchedServiceRequests.filter((sr) => {
            const searchableFields = [
                sr.serviceid,
                sr.transactioncode,
                sr.status,
                sr.referenceid,
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedServiceRequests, quickSearch])

    // Client-side pagination of filtered results
    const paginatedServiceRequests = useMemo(() => {
        if (!quickSearch) return fetchedServiceRequests

        const startIndex = (clientPage - 1) * clientPageSize
        return filteredServiceRequests.slice(
            startIndex,
            startIndex + clientPageSize
        )
    }, [
        quickSearch,
        fetchedServiceRequests,
        filteredServiceRequests,
        clientPage,
        clientPageSize,
    ])

    // Final service requests to display
    const serviceRequests = quickSearch
        ? paginatedServiceRequests
        : fetchedServiceRequests

    // Filter handlers
    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id as keyof ServiceRequestFilters, value)
        },
        [setFilter]
    )

    const resetFilters = useCallback(() => {
        resetAll()
    }, [resetAll])

    // Secure navigation hook
    const { navigateSecure } = useSecureNavigate()

    // Handle view service request
    const handleViewServiceRequest = useCallback(
        (sr: ServiceRequestItem) => {
            navigateSecure('/banking/service-request-list', sr.serviceid)
        },
        [navigateSecure]
    )

    // Handle refresh
    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    // Filter fields configuration
    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'search',
                label: t('serviceRequests.serviceId', 'Service ID'),
                type: 'text',
                placeholder: t(
                    'serviceRequests.enterServiceId',
                    'Enter Service ID'
                ),
            },
            {
                id: 'transactioncode',
                label: t('serviceRequests.serviceType', 'Service Type'),
                type: 'select',
                placeholder: t('common.allTypes', 'All Types'),
                options: getOptions('TRANSACTIONCODE'),
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('serviceRequests.fromDate', 'From Date'),
                toLabel: t('serviceRequests.toDate', 'To Date'),
            },
            {
                id: 'referenceid',
                label: t('serviceRequests.referenceId', 'Reference ID'),
                type: 'text',
                placeholder: t(
                    'serviceRequests.enterReferenceId',
                    'Enter Reference ID'
                ),
            },
        ],
        [t, getOptions]
    )

    // Table columns
    const columns: Column<ServiceRequestItem>[] = useMemo(
        () => [
            {
                key: 'serviceid',
                header: t('serviceRequests.serviceId', 'Service ID'),
                sortable: true,
                render: (item) => (
                    <IdCell
                        id={item.serviceid}
                        onClick={() => handleViewServiceRequest(item)}
                    />
                ),
            },
            {
                key: 'transactioncode',
                header: t('serviceRequests.type', 'Type'),
                sortable: true,
                render: (item) => (
                    <span className="text-sm text-slate-700 dark:text-slate-200">
                        {getTransactionLabel(item.transactioncode || '')}
                    </span>
                ),
            },
            {
                key: 'effectivedate',
                header: t('serviceRequests.effectiveDate', 'Effective Date'),
                sortable: true,
                render: (item) => (
                    <DateCell date={item.effectivedate} format="relative" />
                ),
            },
            {
                key: 'status',
                header: t('serviceRequests.status', 'Status'),
                sortable: true,
                render: (item) => {
                    const statusOpt = getStatusOption(item.status || 'NEEW')
                    return (
                        <StatusBadge
                            status={item.status || 'NEEW'}
                            label={statusOpt?.label}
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
                            onClick={() => handleViewServiceRequest(item)}
                            className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            aria-label={t('common.view', 'View')}
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    </div>
                ),
            },
        ],
        [t, handleViewServiceRequest, getStatusOption]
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
        ],
        [t, isFetching, handleRefresh]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<ServiceRequestItem>) => {
            const statusOpt = getStatusOption(item.status || 'NEEW')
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
                    id={item.serviceid}
                    onIdClick={() => handleViewServiceRequest(item)}
                    title={getTransactionLabel(item.transactioncode || '')}
                    statusBadge={
                        <StatusBadge
                            status={item.status || 'NEEW'}
                            label={statusOpt?.label}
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
                    infoItems={[
                        {
                            label: t('serviceRequests.date', 'Date'),
                            value: formattedDate || '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                        {
                            label: t('serviceRequests.reference', 'Reference'),
                            value: item.referenceid || '-',
                        },
                    ]}
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewServiceRequest(item)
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
        [t, getStatusOption, handleViewServiceRequest]
    )

    // Loading state
    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('serviceRequests.listTitle', 'Service Requests')}
                    subtitle={t(
                        'serviceRequests.listSubtitle',
                        'View and manage all service requests'
                    )}
                    icon={ClipboardList}
                    actions={actions}
                    searchValue={quickSearch}
                    onSearchChange={setQuickSearch}
                    searchPlaceholder={t(
                        'serviceRequests.quickSearch',
                        'Quick filter...'
                    )}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={resetFilters}
                    filterMode="sidebar"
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
                title={t('serviceRequests.listTitle', 'Service Requests')}
                subtitle={t(
                    'serviceRequests.listSubtitle',
                    'View and manage all service requests'
                )}
                icon={ClipboardList}
                actions={actions}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t(
                    'serviceRequests.quickSearch',
                    'Quick filter...'
                )}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetFilters}
                filterMode="sidebar"
            />

            {/* Service Requests Table */}
            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={serviceRequests.map((sr) => ({
                        ...sr,
                        _rowKey: sr.serviceid,
                    }))}
                    keyField="_rowKey"
                    emptyMessage={t(
                        'serviceRequests.noServiceRequests',
                        'No service requests found'
                    )}
                    hoverable
                    mobileCardRender={renderMobileCard}
                />

                {/* Pagination */}
                {quickSearch ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredServiceRequests.length}
                        currentPageItemCount={serviceRequests.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={serviceRequests.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>
        </div>
    )
}
