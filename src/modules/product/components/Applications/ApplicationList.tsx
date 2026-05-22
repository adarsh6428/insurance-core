import React, { useState, useMemo, useCallback } from 'react'
import {
    Play,
    RefreshCw,
    Download,
    Plus,
    FileCheck,
    FileText,
    Eye,
    Calendar,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'
import { Table, MobileListCard } from '@/components/ui/Table'
import type { MobileCardRenderProps } from '@/components/ui/Table'
import { Pagination } from '@/components/ui/Pagination'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { IdCell, PartyCell, AmountCell } from '@/components/ui/TableCells'
import type { FilterField, TabOption } from '@/components/ui/ListingHeader'
import { storage } from '@/hooks/useStorage'
import { formatCurrency, formatCurrencyShort } from '@/constants/currency'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useLobSubLobMaster } from '@/hooks'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'
import type { ApplicationItem } from '@/services/applicationService'

interface ApplicationListProps {
    applications: ApplicationItem[]
    isLoading?: boolean
    isRefreshing?: boolean
    // Server-side pagination
    currentPage: number
    pageSize: number
    hasMore: boolean
    onPageChange: (page: number) => void
    // Server-side sorting
    sortBy: string
    sortDirection: 'ASC' | 'DESC'
    onSortChange: (sortBy: string, sortDirection: 'ASC' | 'DESC') => void
    // Actions
    onRefresh?: () => void
    onExport?: () => void
    showNewButton?: boolean
}

export const ApplicationList: React.FC<ApplicationListProps> = React.memo(
    ({
        applications,
        isLoading = false,
        isRefreshing = false,
        currentPage,
        pageSize,
        hasMore: _hasMore,
        onPageChange,
        sortBy,
        sortDirection,
        onSortChange,
        onRefresh,
        onExport,
        showNewButton = false,
    }) => {
        const { t } = useTranslation()
        const navigate = useNavigate()
        const { navigateSecure } = useSecureNavigate()
        const { data: lobSubLobData = [] } = useLobSubLobMaster()
        const [activeTab, setActiveTab] = useState('all')
        const [searchTerm, setSearchTerm] = useState('')
        const [filters, setFilters] = useState<Record<string, string>>({})

        // Build unique LOB options from master data
        const lobOptions = useMemo(() => {
            const seen = new Set<string>()
            return lobSubLobData
                .filter((item) => {
                    if (seen.has(item.lobvalue)) return false
                    seen.add(item.lobvalue)
                    return true
                })
                .map((item) => ({
                    value: item.lobvalue,
                    label: item.lobdisplay,
                }))
        }, [lobSubLobData])

        // Build SubLOB options filtered by selected LOB
        const sublobOptions = useMemo(() => {
            const selectedLob = filters.lob
            const items = selectedLob
                ? lobSubLobData.filter((item) => item.lobvalue === selectedLob)
                : lobSubLobData
            const seen = new Set<string>()
            return items
                .filter((item) => {
                    if (seen.has(item.sublobvalue)) return false
                    seen.add(item.sublobvalue)
                    return true
                })
                .map((item) => ({
                    value: item.sublobvalue,
                    label: item.sublobdisplay,
                }))
        }, [lobSubLobData, filters.lob])

        // Filter field configuration
        const filterFields = useMemo<FilterField[]>(
            () => [
                {
                    id: 'search',
                    label: t('applications.applicationId', 'Application ID'),
                    type: 'text',
                    placeholder: t(
                        'applications.enterApplicationId',
                        'Enter Application ID'
                    ),
                },
                {
                    id: 'lob',
                    label: t('common.lob', 'LOB'),
                    type: 'select',
                    placeholder: t('common.selectLob', 'Select LOB'),
                    options: lobOptions,
                },
                {
                    id: 'sublob',
                    label: t('common.sublob', 'Sub LOB'),
                    type: 'select',
                    placeholder: t('common.selectSublob', 'Select Sub LOB'),
                    options: sublobOptions,
                },
                {
                    id: 'date',
                    label: t('common.createdDate', 'Created Date'),
                    type: 'dateRange',
                    fromLabel: t('common.from', 'From'),
                    toLabel: t('common.to', 'To'),
                },
            ],
            [t, lobOptions, sublobOptions]
        )

        // Status tabs
        const statusTabs = useMemo<TabOption[]>(
            () => [
                { id: 'all', label: t('common.all', 'All') },
                { id: 'quotations', label: t('nav.quotes', 'Quotations') },
                {
                    id: 'proposals',
                    label: t('applications.proposals', 'Proposals'),
                },
                { id: 'draft', label: t('applications.draft', 'Draft') },
                { id: 'pending', label: t('common.pending', 'Pending') },
                { id: 'issued', label: t('applications.issued', 'Issued') },
            ],
            [t]
        )

        // Action buttons
        const actions = useMemo(() => {
            const actionList = []
            if (onRefresh) {
                actionList.push({
                    key: 'refresh',
                    label: t('common.refresh', 'Refresh'),
                    icon: (
                        <RefreshCw
                            className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
                        />
                    ),
                    onClick: onRefresh,
                    variant: 'outline' as const,
                    loading: isRefreshing,
                })
            }
            if (onExport) {
                actionList.push({
                    key: 'export',
                    label: t('common.export', 'Export'),
                    icon: <Download className="w-4 h-4" />,
                    onClick: onExport,
                    variant: 'outline' as const,
                })
            }
            return actionList
        }, [t, onRefresh, onExport, isRefreshing])

        const handleFilterChange = useCallback(
            (id: string, value: string) => {
                setFilters((prev) => {
                    const next = { ...prev, [id]: value }
                    // Clear sublob when LOB changes (sublob options depend on LOB)
                    if (id === 'lob') delete next.sublob
                    return next
                })
                onPageChange(1)
            },
            [onPageChange]
        )

        const clearFilters = useCallback(() => {
            setFilters({})
            onPageChange(1)
        }, [onPageChange])

        const handleTabChange = useCallback(
            (tab: string) => {
                setActiveTab(tab)
                onPageChange(1)
            },
            [onPageChange]
        )

        const handleSearchChange = useCallback((value: string) => {
            setSearchTerm(value)
        }, [])

        // Helper to get UI status from API data
        // Returns uppercase API codes (QUOTATIONSTATUS keyword values)
        const getStatus = useCallback((app: ApplicationItem) => {
            return app.journeystatus || app.status || 'DRAFT'
        }, [])

        // Filter applications
        const filteredApplications = useMemo(() => {
            return (applications ?? []).filter((app) => {
                // Search filter
                if (searchTerm) {
                    const search = searchTerm.toLowerCase()
                    const quotationId = (app?.quotationid ?? '').toLowerCase()
                    const proposalId = (app?.proposalid ?? '').toLowerCase()
                    const customer = (
                        app?.source === 'quotation'
                            ? (app?.name ??
                              app?.customerid ??
                              app?.prospectid ??
                              '')
                            : (app?.proposername ??
                              app?.customerid ??
                              app?.prospectid ??
                              '')
                    ).toLowerCase()

                    if (
                        !quotationId.includes(search) &&
                        !proposalId.includes(search) &&
                        !customer.includes(search)
                    ) {
                        return false
                    }
                }

                // LOB filter
                if (filters.lob && app?.lob !== filters.lob) return false

                // SubLOB filter
                if (filters.sublob && app?.sublob !== filters.sublob)
                    return false

                // Date range filter
                if (filters.dateFrom && app?.createddate) {
                    const appDate = new Date(app.createddate)
                    const fromDate = new Date(filters.dateFrom)
                    if (appDate < fromDate) return false
                }
                if (filters.dateTo && app?.createddate) {
                    const appDate = new Date(app.createddate)
                    const toDate = new Date(filters.dateTo)
                    toDate.setHours(23, 59, 59, 999)
                    if (appDate > toDate) return false
                }

                // Tab filter using API status codes
                const status = getStatus(app)
                if (activeTab === 'all') return true
                if (activeTab === 'quotations')
                    return app?.source === 'quotation'
                if (activeTab === 'proposals') return app?.source === 'proposal'
                if (activeTab === 'draft') return status === 'DRAFT'
                if (activeTab === 'pending') return status === 'PEND'
                if (activeTab === 'approved') return status === 'APPR'
                if (activeTab === 'issued') return status === 'ISSU'
                return true
            })
        }, [applications, searchTerm, filters, activeTab, getStatus])

        // Server-side sorting
        const handleSort = useCallback(
            (key: string) => {
                if (sortBy === key) {
                    onSortChange(key, sortDirection === 'ASC' ? 'DESC' : 'ASC')
                } else {
                    onSortChange(key, 'DESC')
                }
            },
            [sortBy, sortDirection, onSortChange]
        )

        // Navigate to quote wizard - owner always goes here (not ApplicationDetail)
        // DRAFT status: Wizard restores to last saved step
        // ACTV/other status: Force to Review step (forceReviewStep flag)
        const navigateToQuote = useCallback(
            async (app: ApplicationItem) => {
                const quotationid = app?.quotationid ?? app?.quotationId ?? ''
                const proposalid = app?.proposalid ?? ''
                const prospectid = app?.prospectid ?? ''
                const status = getStatus(app).toUpperCase()
                const isActive = [
                    'ACTV',
                    'ACTIVE',
                    'PEND',
                    'PENDING',
                    'APPR',
                    'APPROVED',
                    'ISSU',
                    'ISSUED',
                ].includes(status)

                storage.setData('selectedConfig', {
                    quotationid,
                    quotationgroupid: app?.quotationgroupid ?? '',
                    proposalid,
                    prospectid,
                    customerid:
                        ((app as unknown as Record<string, unknown>)
                            ?.customerid as string) ?? '',
                    forceReviewStep: isActive,
                })

                if (app?.lob && app?.sublob && app?.productid) {
                    await navigateSecure(
                        `/product/quote/${app.lob}/${app.sublob}`,
                        app.productid
                    )
                }
            },
            [navigateSecure, getStatus]
        )

        const getDisplayId = useCallback((app: ApplicationItem): string => {
            return app?.source === 'quotation'
                ? (app?.quotationid ?? app?.proposalid ?? '')
                : (app?.proposalid ?? app?.quotationid ?? '')
        }, [])

        const getCustomerName = useCallback((app: ApplicationItem) => {
            if (app?.source === 'quotation') {
                return app?.name ?? app?.customerid ?? app?.prospectid ?? 'N/A'
            }
            return (
                app?.proposername ?? app?.customerid ?? app?.prospectid ?? 'N/A'
            )
        }, [])

        // Table columns
        const columns = useMemo(
            () => [
                {
                    key: 'quotationid',
                    header: t('applications.applicationId', 'Application ID'),
                    sortable: true,
                    render: (app: ApplicationItem) => (
                        <IdCell
                            id={getDisplayId(app)}
                            subtitle={
                                app?.source === 'quotation'
                                    ? t('applications.quotation')
                                    : t('applications.proposal')
                            }
                        />
                    ),
                },
                {
                    key: 'lob',
                    header: t('dashboard.product'),
                    sortable: true,
                    render: (app: ApplicationItem) => (
                        <PartyCell
                            name={
                                app?.lob
                                    ? getLobDisplay(lobSubLobData, app.lob)
                                    : ''
                            }
                            subtitle={
                                app?.sublob
                                    ? getSubLobDisplay(
                                          lobSubLobData,
                                          app.sublob
                                      )
                                    : ''
                            }
                        />
                    ),
                },
                {
                    key: 'customerid',
                    header: t('dashboard.customer'),
                    sortable: true,
                    render: (app: ApplicationItem) => (
                        <PartyCell name={getCustomerName(app)} />
                    ),
                },
                {
                    key: 'suminsured',
                    header: t('uwWorkspace.sumInsured'),
                    sortable: true,
                    render: (app: ApplicationItem) => {
                        const sumInsured = app?.suminsured
                        if (!sumInsured)
                            return (
                                <span className="text-slate-400 dark:text-slate-500">
                                    -
                                </span>
                            )
                        return (
                            <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums text-sm">
                                {formatCurrencyShort(sumInsured)}
                            </span>
                        )
                    },
                },
                {
                    key: 'premium',
                    header: t('dashboard.premium'),
                    sortable: true,
                    render: (app: ApplicationItem) => (
                        <AmountCell amount={app?.premium} bold />
                    ),
                },
                {
                    key: 'status',
                    header: t('dashboard.status'),
                    align: 'left' as const,
                    render: (app: ApplicationItem) => (
                        <StatusBadge status={getStatus(app)} showDot={false} />
                    ),
                },
                {
                    key: 'actions',
                    header: '',
                    render: (app: ApplicationItem) => {
                        const status = getStatus(app)
                        const isDraft = status === 'DRAFT'
                        const hasQuoteData =
                            app?.lob && app?.sublob && app?.productid

                        // Owner always goes to quote wizard
                        // DRAFT: Last saved step, ACTV/others: Review step
                        if (hasQuoteData) {
                            return (
                                <Button
                                    size="sm"
                                    variant={isDraft ? 'primary' : 'outline'}
                                    icon={
                                        isDraft ? (
                                            <Play className="w-3 h-3" />
                                        ) : (
                                            <FileCheck className="w-3 h-3" />
                                        )
                                    }
                                    onClick={() => navigateToQuote(app)}
                                >
                                    {isDraft
                                        ? t('uwWorkspace.continueReview')
                                        : t('applications.review', 'Review')}
                                </Button>
                            )
                        }

                        // No action available for applications without full quote data
                        return (
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                -
                            </span>
                        )
                    },
                },
            ],
            [t, getStatus, navigateToQuote, lobSubLobData]
        )

        // Mobile card render function
        const renderMobileCard = useCallback(
            ({ item, onClick }: MobileCardRenderProps<ApplicationItem>) => {
                const status = getStatus(item)
                const isDraft = status === 'DRAFT'
                const hasQuoteData =
                    item?.lob && item?.sublob && item?.productid
                const createdDate = item.createddate
                    ? new Date(item.createddate)
                    : null
                const formattedDate = createdDate?.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                })

                return (
                    <MobileListCard
                        id={getDisplayId(item)}
                        onIdClick={() => hasQuoteData && navigateToQuote(item)}
                        title={getCustomerName(item)}
                        subtitle={`${item?.lob ? getLobDisplay(lobSubLobData, item.lob) : ''} ${item?.sublob ? `• ${getSubLobDisplay(lobSubLobData, item.sublob)}` : ''}`}
                        statusBadge={
                            <StatusBadge status={status} showDot={false} />
                        }
                        typeBadge={
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                {item?.source === 'quotation'
                                    ? t('applications.quotation')
                                    : t('applications.proposal')}
                            </span>
                        }
                        infoItems={[
                            {
                                label: t('common.createdDate'),
                                value: formattedDate || '-',
                                icon: <Calendar className="w-3 h-3" />,
                            },
                            ...(item?.suminsured
                                ? [
                                      {
                                          label: t('uwWorkspace.sumInsured'),
                                          value: formatCurrencyShort(
                                              item.suminsured
                                          ),
                                      },
                                  ]
                                : []),
                        ]}
                        amount={
                            item?.premium
                                ? formatCurrency(item.premium)
                                : undefined
                        }
                        actions={
                            hasQuoteData ? (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        navigateToQuote(item)
                                    }}
                                    className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                                >
                                    {isDraft ? (
                                        <Play className="w-4 h-4" />
                                    ) : (
                                        <Eye className="w-4 h-4" />
                                    )}
                                </button>
                            ) : undefined
                        }
                        onClick={onClick}
                    />
                )
            },
            [t, getStatus, getDisplayId, getCustomerName, navigateToQuote]
        )

        // Loading state
        if (isLoading) {
            return (
                <Card>
                    <div className="flex flex-col items-center justify-center py-12 gap-4 animate-fade-in">
                        <div className="relative">
                            <div className="absolute inset-0 bg-primary-500-20 rounded-full blur-xl animate-pulse pointer-events-none" />
                            <div className="relative w-10 h-10 rounded-full border-3 border-primary-200 dark:border-primary-800 border-t-primary-600 dark:border-t-primary-400 animate-spin" />
                        </div>
                        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                            {t('common.loading')}
                        </p>
                    </div>
                </Card>
            )
        }

        return (
            <div className="space-y-4">
                {/* Compact Header with Search, Sort, Filters, Tabs */}
                <ListingHeader
                    title={t('nav.applications')}
                    subtitle={t('dashboard.latestApplications')}
                    icon={FileText}
                    actions={[
                        ...actions,
                        ...(showNewButton
                            ? [
                                  {
                                      key: 'new',
                                      label: t('dashboard.newApplication'),
                                      icon: <Plus className="w-4 h-4" />,
                                      onClick: () =>
                                          navigate('/product/products'),
                                      variant: 'primary' as const,
                                  },
                              ]
                            : []),
                    ]}
                    searchValue={searchTerm}
                    onSearchChange={handleSearchChange}
                    searchPlaceholder={t('common.searchPlaceholder')}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={clearFilters}
                    tabGroups={[
                        {
                            key: 'status',
                            tabs: statusTabs,
                            activeTab,
                            onTabChange: handleTabChange,
                        },
                    ]}
                />

                {/* Applications Table */}
                <Card padding="none" className="relative">
                    {/* Refreshing overlay */}
                    {isRefreshing && (
                        <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px] z-10 flex items-center justify-center pointer-events-none">
                            <div className="flex items-center gap-3 px-4 py-2 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-slate-200 dark:border-slate-700">
                                <div className="w-4 h-4 rounded-full border-2 border-primary-200 dark:border-primary-800 border-t-primary-600 dark:border-t-primary-400 animate-spin" />
                                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                    {t('common.refreshing', 'Refreshing...')}
                                </span>
                            </div>
                        </div>
                    )}

                    <Table
                        columns={columns}
                        data={filteredApplications.map((app, idx) => ({
                            ...app,
                            _rowKey:
                                app?.source === 'quotation'
                                    ? `Q-${app?.quotationid ?? idx}`
                                    : `P-${app?.proposalid ?? idx}`,
                        }))}
                        keyField="_rowKey"
                        sortBy={sortBy}
                        sortOrder={
                            sortDirection.toLowerCase() as 'asc' | 'desc'
                        }
                        onSort={handleSort}
                        emptyMessage={t('common.noResults')}
                        mobileCardRender={renderMobileCard}
                    />

                    {/* Pagination */}
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={filteredApplications.length}
                        onPageChange={onPageChange}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                </Card>
            </div>
        )
    }
)

ApplicationList.displayName = 'ApplicationList'
