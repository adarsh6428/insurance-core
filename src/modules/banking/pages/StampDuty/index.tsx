/**
 * Stamp Duty Page - Stamp Duty Listing matching Applications style
 * Uses unified ListingHeader + Card + Table pattern with React Query caching
 */
import {
    Download,
    RefreshCw,
    Plus,
    CheckCircle,
    Clock,
    XCircle,
    Stamp,
    Eye,
    Calendar,
} from 'lucide-react'
import React, { useCallback, useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { Card } from '@/components/ui/Card'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type {
    FilterField,
    ListingAction,
    TabOption,
} from '@/components/ui/ListingHeader'
import { Pagination } from '@/components/ui/Pagination'
import { Table, MobileListCard } from '@/components/ui/Table'
import type { Column, MobileCardRenderProps } from '@/components/ui/Table'
import {
    IdCell,
    AmountCell,
    DateCell,
    ViewButton,
} from '@/components/ui/TableCells'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useListingFilters } from '@/hooks'
import { useStampDutyList } from '@/hooks/queries'
import { useListingExport } from '@/hooks/useListingExport'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'
import { useGensourceFilter } from '@/modules/banking/hooks'
import {
    calculateStampDutyStatus,
    getStampDutyStatusLabel,
    getStampDutyStatusColor,
    type StampDutyRecord,
} from '@modules/banking/services/stampDutyService'

// Stamp Duty Status types based on validity dates
type StampDutyStatus = 'ACTIVE' | 'EXPIRED' | 'PENDING'

interface StampDutyFilters extends Record<string, string> {
    search: string
    lob: string
    sublob: string
    productId: string
    policyId: string
    dateFrom: string
    dateTo: string
    gensource: string
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Status badge component - Compact
const StampDutyStatusBadge: React.FC<{ status: StampDutyStatus }> = ({
    status,
}) => {
    const colors = getStampDutyStatusColor(status)
    const icons: Record<StampDutyStatus, React.ReactNode> = {
        ACTIVE: <CheckCircle className="w-3 h-3" />,
        EXPIRED: <XCircle className="w-3 h-3" />,
        PENDING: <Clock className="w-3 h-3" />,
    }

    return (
        <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${colors.bg} ${colors.text} ${colors.darkBg} ${colors.darkText}`}
        >
            {icons[status]}
            {getStampDutyStatusLabel(status)}
        </span>
    )
}

export const StampDuty: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { navigateSecure } = useSecureNavigate()

    // Use consolidated listing filters hook
    const {
        filters,
        setFilter,
        activeTab,
        setActiveTab,
        resetAll,
        searchTerm,
        setSearchTerm,
    } = useListingFilters<StampDutyFilters>({
        initialFilters: {
            search: '',
            lob: '',
            sublob: '',
            productId: '',
            policyId: '',
            dateFrom: '',
            dateTo: '',
            gensource: '',
        },
        initialTab: 'all',
    })

    const [clientPage, setClientPage] = useState(1)
    const clientPageSize = 25

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [searchTerm])

    const { parsedGensource, renderCustomFilters } = useGensourceFilter(
        filters.gensource
    )

    // Use cached hook
    const { stampDutyRecords, isLoading, isFetching, invalidate } =
        useStampDutyList({
            stampId: searchTerm || filters.search || undefined,
            lob: filters.lob || undefined,
            sublob: filters.sublob || undefined,
            productId: filters.productId || undefined,
            policyId: filters.policyId || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            gensource: parsedGensource,
        })

    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    // Filter data by status tab
    const tabFilteredData = useMemo(() => {
        return stampDutyRecords.filter((record) => {
            if (activeTab !== 'all') {
                const recordStatus = calculateStampDutyStatus(
                    record.validfrom,
                    record.validtill
                )
                if (recordStatus !== activeTab.toUpperCase()) {
                    return false
                }
            }
            return true
        })
    }, [stampDutyRecords, activeTab])

    // Client-side filtering when quick search is active
    const filteredData = useMemo(() => {
        if (!searchTerm.trim()) return tabFilteredData

        const searchLower = searchTerm.toLowerCase().trim()
        return tabFilteredData.filter((record) => {
            const searchableFields = [
                record.stampid,
                record.metadata?.certificateno,
                record.stampamount?.toString(),
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [tabFilteredData, searchTerm])

    // Client-side pagination of filtered results
    const paginatedData = useMemo(() => {
        const startIndex = (clientPage - 1) * clientPageSize
        return filteredData.slice(startIndex, startIndex + clientPageSize)
    }, [filteredData, clientPage, clientPageSize])

    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id, value)
        },
        [setFilter]
    )

    const getRecordId = useCallback(
        (record: StampDutyRecord) => record.stampid || '',
        []
    )

    const handleViewRecord = useCallback(
        (record: StampDutyRecord) => {
            const id = getRecordId(record)
            if (id) navigateSecure('/banking/stamp-duty', id)
        },
        [navigateSecure, getRecordId]
    )

    // Status tabs
    const statusTabs = useMemo<TabOption[]>(
        () => [
            { id: 'all', label: t('common.all', 'All') },
            { id: 'active', label: t('stampDuty.statuses.ACTIVE', 'Active') },
            {
                id: 'pending',
                label: t('stampDuty.statuses.PENDING', 'Pending'),
            },
            {
                id: 'expired',
                label: t('stampDuty.statuses.EXPIRED', 'Expired'),
            },
        ],
        [t]
    )

    // Filter fields
    const filterFields = useMemo<FilterField[]>(
        () => [
            // Basic filters (no group)
            {
                id: 'search',
                label: t('stampDuty.stampId', 'Stamp ID'),
                type: 'text',
                placeholder: t('stampDuty.enterStampId', 'Enter Stamp ID'),
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('common.from', 'From'),
                toLabel: t('common.to', 'To'),
            },
            // Product filters (grouped)
            {
                id: 'lob',
                label: t('stampDuty.lob', 'Line of Business'),
                type: 'text',
                placeholder: t('stampDuty.enterLob', 'Enter LOB'),
                group: t('stampDuty.productFilters', 'Product'),
            },
            {
                id: 'sublob',
                label: t('stampDuty.sublob', 'Sub LOB'),
                type: 'text',
                placeholder: t('stampDuty.enterSublob', 'Enter Sub LOB'),
                group: t('stampDuty.productFilters', 'Product'),
            },
            {
                id: 'productId',
                label: t('stampDuty.productId', 'Product ID'),
                type: 'text',
                placeholder: t('stampDuty.enterProductId', 'Enter Product ID'),
                group: t('stampDuty.productFilters', 'Product'),
            },
            // Reference IDs (grouped)
            {
                id: 'policyId',
                label: t('stampDuty.policyId', 'Policy ID'),
                type: 'text',
                placeholder: t('stampDuty.enterPolicyId', 'Enter Policy ID'),
                group: t('stampDuty.referenceFilters', 'Reference IDs'),
            },
        ],
        [t]
    )

    // Table columns
    const columns: Column<StampDutyRecord>[] = useMemo(
        () => [
            {
                key: 'stampId',
                header: t('stampDuty.stampId', 'Stamp ID'),
                sortable: true,
                sortKey: 'stampdutyno',
                export: { key: 'stampdutyno' },
                render: (record) => (
                    <IdCell
                        id={getRecordId(record)}
                        subtitle={record.metadata?.certificateno}
                        onClick={() => handleViewRecord(record)}
                    />
                ),
            },
            {
                key: 'stampDate',
                header: t('stampDuty.stampDate', 'Stamp Date'),
                sortable: true,
                sortKey: 'stampdutydate',
                export: { key: 'stampdutydate' },
                render: (record) => (
                    <DateCell date={record.stampdutydate} format="relative" />
                ),
            },
            {
                key: 'amounts',
                header: t('stampDuty.amountBalance', 'Amount / Balance'),
                export: {
                    key: 'stampamount',
                    header: t('stampDuty.amount', 'Amount'),
                },
                render: (record) => (
                    <div className="flex flex-col gap-0.5">
                        <AmountCell amount={record.stampamount} bold />
                        <AmountCell
                            amount={record.balanceamount}
                            variant="balance"
                        />
                    </div>
                ),
            },
            {
                key: 'validity',
                header: t('stampDuty.validity', 'Validity'),
                hideOnMobile: true,
                export: { exclude: true }, // Combined dates column
                render: (record) => (
                    <div className="flex flex-col text-sm">
                        <span className="text-slate-700 dark:text-slate-300">
                            {record.validfrom
                                ? new Date(record.validfrom).toLocaleDateString(
                                      'en-IN',
                                      {
                                          day: '2-digit',
                                          month: 'short',
                                          year: '2-digit',
                                      }
                                  )
                                : '-'}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            to{' '}
                            {record.validtill
                                ? new Date(record.validtill).toLocaleDateString(
                                      'en-IN',
                                      {
                                          day: '2-digit',
                                          month: 'short',
                                          year: '2-digit',
                                      }
                                  )
                                : '-'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'status',
                header: t('common.status'),
                export: { exclude: true }, // Computed from validity dates
                render: (record) => {
                    const status = calculateStampDutyStatus(
                        record.validfrom,
                        record.validtill
                    )
                    return <StampDutyStatusBadge status={status} />
                },
            },
            {
                key: 'actions',
                header: '',
                render: (record) => (
                    <ViewButton
                        onClick={() => handleViewRecord(record)}
                        label={t('common.view', 'View')}
                    />
                ),
            },
        ],
        [t, handleViewRecord, getRecordId]
    )

    // Explicit export columns for streaming export
    const exportColumns = useMemo(
        () => [
            { key: 'stampid', header: t('stampDuty.stampId', 'Stamp ID') },
            {
                key: 'stampdutydate',
                header: t('stampDuty.stampDate', 'Stamp Date'),
            },
            { key: 'stampamount', header: t('stampDuty.amount', 'Amount') },
            {
                key: 'utilizedamount',
                header: t('stampDuty.utilized', 'Utilized'),
            },
            { key: 'balanceamount', header: t('stampDuty.balance', 'Balance') },
            {
                key: 'validfrom',
                header: t('stampDuty.validFrom', 'Valid From'),
            },
            {
                key: 'validtill',
                header: t('stampDuty.validTill', 'Valid Till'),
            },
            {
                key: 'thresholdamount',
                header: t('stampDuty.threshold', 'Threshold'),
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
        filename: 'stamp-duty',
        columns,
        exportColumns,
        sheetName: 'Stamp Duty',
        entity: 'stampduties',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            stampId: filters.search || undefined,
            lob: filters.lob || undefined,
            sublob: filters.sublob || undefined,
            productId: filters.productId || undefined,
            policyId: filters.policyId || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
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
                            // Use streaming export for all filtered data from backend
                            // Falls back to client export if quick search is active (local filtering)
                            if (searchTerm) {
                                handleExport(format, filteredData)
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
            filteredData,
            searchTerm,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<StampDutyRecord>) => {
            const status = calculateStampDutyStatus(
                item.validfrom,
                item.validtill
            )

            return (
                <MobileListCard
                    id={getRecordId(item)}
                    onIdClick={() => handleViewRecord(item)}
                    subtitle={item.metadata?.certificateno}
                    statusBadge={<StampDutyStatusBadge status={status} />}
                    infoItems={[
                        {
                            label: t('stampDuty.validity', 'Validity'),
                            value: `${item.validfrom ? new Date(item.validfrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }) : '-'} - ${item.validtill ? new Date(item.validtill).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }) : '-'}`,
                            icon: <Calendar className="w-3 h-3" />,
                        },
                    ]}
                    amount={formatCurrency(item.stampamount || 0)}
                    secondaryAmount={
                        item.utilizedamount > 0
                            ? `Bal: ${formatCurrency(item.balanceamount)}`
                            : undefined
                    }
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewRecord(item)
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
        [t, handleViewRecord, getRecordId]
    )

    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('stampDuty.title', 'Stamp Duty')}
                    subtitle={t(
                        'stampDuty.subtitle',
                        'Manage stamp duty records and validity'
                    )}
                    icon={Stamp}
                    actions={actions}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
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
                            onTabChange: setActiveTab,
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
                title={t('stampDuty.title', 'Stamp Duty')}
                subtitle={t(
                    'stampDuty.subtitle',
                    'Manage stamp duty records and validity'
                )}
                icon={Stamp}
                actions={[
                    ...actions,
                    {
                        key: 'add',
                        label: t('stampDuty.addStampDuty', 'Add Stamp Duty'),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: () => navigate('/banking/stamp-duty/new'),
                        variant: 'primary',
                    },
                ]}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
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
                        onTabChange: setActiveTab,
                    },
                ]}
            />

            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={paginatedData.map((record) => ({
                        ...record,
                        _rowKey: getRecordId(record),
                    }))}
                    keyField="_rowKey"
                    emptyMessage={t(
                        'stampDuty.noRecords',
                        'No stamp duty records found'
                    )}
                    mobileCardRender={renderMobileCard}
                />

                <Pagination
                    currentPage={clientPage}
                    pageSize={clientPageSize}
                    totalCount={filteredData.length}
                    onPageChange={setClientPage}
                    pageSizeOptions={PAGE_SIZE_OPTIONS}
                    className="p-4 border-t border-slate-200 dark:border-slate-700"
                />
            </Card>
        </div>
    )
}

export default StampDuty
