/**
 * Payouts Page - Payout Listing
 * Uses React Query caching for optimal performance
 * Full dark mode, i18n, and responsive support
 */
import {
    Wallet,
    Download,
    RefreshCw,
    Plus,
    Calendar,
    Eye,
    ArrowDownLeft,
    Undo2,
    FileX,
    Receipt,
    Percent,
    Building2,
    XCircle,
    Coins,
    Upload,
    X,
} from 'lucide-react'
import React, {
    useCallback,
    useEffect,
    useMemo,
    useState,
    useRef,
    Suspense,
} from 'react'

import { SectionLoader } from '@/components/ui'
import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ExportDropdown } from '@/components/ui/ExportDropdown'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type {
    FilterField,
    ListingAction,
    TabOption,
    TabGroup,
} from '@/components/ui/ListingHeader'
import { Modal } from '@/components/ui/Modal'
import { Pagination } from '@/components/ui/Pagination'
import {
    Table,
    MobileListCard,
    type MobileCardRenderProps,
    type Column,
} from '@/components/ui/Table'
import { useTranslation } from '@/context/LanguageContext'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useListingFilters } from '@/hooks'
import { useListingExport } from '@/hooks/useListingExport'
import { IdCell, DateCell, AmountCell } from '@/components/ui/TableCells'
import { formatCurrency } from '@/constants/currency'
import { usePayoutsList } from '@/hooks/queries'
import {
    RefreshingOverlay,
    ListingLoadingState,
} from '@/modules/banking/components'

// Lazy load heavy components
const SavePayout = React.lazy(() => import('./SavePayout'))
const BulkUploadReceiptModal = React.lazy(() =>
    import('@/modules/banking/pages/Receipts/components/BulkUploadReceiptModal').then(
        (m) => ({ default: m.BulkUploadReceiptModal })
    )
)
import { useGensourceFilter } from '@/modules/banking/hooks'
import { useConfigSettings } from '@/services/configService'
import type {
    PayoutItem,
    PayoutApprovalStatus,
    PayoutPaymentStatus,
    PayoutSource,
} from '@modules/banking/services/payoutService'
import {
    getPayoutSourceLabel,
    getPayoutApprovalStatusLabel,
    getPayoutPaymentStatusLabel,
    getPayoutApprovalStatusColor,
    getPayoutPaymentStatusColor,
} from '@modules/banking/services/payoutService'
import { overridable } from '@/lib/overridable'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]

// Props for overridable Payouts component
export interface PayoutsProps {
    /** Additional action buttons to show in the listing header */
    extraActions?: ListingAction[]
}

// Filter interface for type safety
interface PayoutFilters extends Record<string, string> {
    search: string
    approvalstatus: string
    paymentstatus: string
    payoutsource: string
    paymentMethod: string
    dateFrom: string
    dateTo: string
    payeeId: string
    payeeName: string
    payeeType: string
    policyId: string
    proposalId: string
    endorsementId: string
    claimId: string
    receiptId: string
    commissionId: string
    gensource: string
}

// Source icon mapping
const SOURCE_ICONS: Record<PayoutSource, React.ReactNode> = {
    RFND: <Undo2 className="w-4 h-4" />,
    SUSP: <Receipt className="w-4 h-4" />,
    CANC: <FileX className="w-4 h-4" />,
    NGEN: <ArrowDownLeft className="w-4 h-4" />,
    CLAI: <Wallet className="w-4 h-4" />,
    COMM: <Percent className="w-4 h-4" />,
    REIN: <Building2 className="w-4 h-4" />,
    ACLO: <XCircle className="w-4 h-4" />,
}

export const PayoutsBase: React.FC<PayoutsProps> = ({ extraActions = [] }) => {
    const { t } = useTranslation()

    // Load payout config for payment status dependency
    const { data: payoutConfig } = useConfigSettings('PayoutConfig')

    // Load master keywords for filters and status display
    const { getOptions, data: masterData } = useMasterKeywordOptions([
        'PAYOUTAPPROVALSTATUS',
        'PAYOUTPAYMENTSTATUS',
        'PAYOUTSOURCE',
        'PAYMENTMETHOD',
        'PAYEETYPE',
    ])

    // Helper to get approval status option from master data
    const getApprovalStatusOption = useCallback(
        (status: string) => {
            const options = masterData?.PAYOUTAPPROVALSTATUS || []
            return options.find((opt) => opt.value === status)
        },
        [masterData]
    )

    // Helper to get payment status option from master data
    const getPaymentStatusOption = useCallback(
        (status: string) => {
            const options = masterData?.PAYOUTPAYMENTSTATUS || []
            return options.find((opt) => opt.value === status)
        },
        [masterData]
    )

    // Helper to get payment method label from master data
    const getPaymentMethodLabel = useCallback(
        (method: string) => {
            const options = masterData?.PAYMENTMETHOD || []
            const opt = options.find((o) => o.value === method)
            return opt?.label || method
        },
        [masterData]
    )

    // Use consolidated listing filters hook
    const {
        filters,
        setFilter,
        setFilters,
        searchTerm: quickSearch,
        setSearchTerm: setQuickSearch,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
    } = useListingFilters<PayoutFilters>({
        initialFilters: {
            search: '',
            approvalstatus: '',
            paymentstatus: '',
            payoutsource: '',
            paymentMethod: '',
            dateFrom: '',
            dateTo: '',
            payeeId: '',
            payeeName: '',
            payeeType: '',
            policyId: '',
            proposalId: '',
            endorsementId: '',
            claimId: '',
            receiptId: '',
            commissionId: '',
            gensource: '',
        },
        initialTab: 'all',
        pageSize: 25,
    })

    // Client-side quick search pagination
    const [clientPage, setClientPage] = React.useState(1)
    const clientPageSize = 25

    // Add payout dropdown and modal state
    const [showAddMenu, setShowAddMenu] = useState(false)
    const [showAddPayoutModal, setShowAddPayoutModal] = useState(false)
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false)
    const addButtonRef = useRef<HTMLButtonElement>(null)
    const addMenuRef = useRef<HTMLDivElement>(null)
    const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 })

    // Position dropdown and close on outside click
    useEffect(() => {
        if (showAddMenu && addButtonRef.current) {
            const rect = addButtonRef.current.getBoundingClientRect()
            setMenuPosition({
                top: rect.bottom + 4,
                right: window.innerWidth - rect.right,
            })
        }

        const handleClickOutside = (event: MouseEvent) => {
            if (
                addMenuRef.current &&
                !addMenuRef.current.contains(event.target as Node) &&
                addButtonRef.current &&
                !addButtonRef.current.contains(event.target as Node)
            ) {
                setShowAddMenu(false)
            }
        }
        if (showAddMenu) {
            document.addEventListener('mousedown', handleClickOutside)
            return () =>
                document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [showAddMenu])

    // Reset client page when quick search changes
    useEffect(() => {
        setClientPage(1)
    }, [quickSearch])

    const { parsedGensource, renderCustomFilters } = useGensourceFilter(
        filters.gensource
    )

    // Use cached query hook (server-side filtering)
    const {
        payouts: fetchedPayouts,
        isLoading,
        isFetching,
        invalidate,
    } = usePayoutsList({
        page: quickSearch ? 1 : currentPage,
        pageSize: quickSearch ? 500 : pageSize,
        approvalstatus:
            (filters.approvalstatus as PayoutApprovalStatus | undefined) ||
            undefined,
        paymentstatus:
            (filters.paymentstatus as PayoutPaymentStatus | undefined) ||
            undefined,
        payoutsource:
            (filters.payoutsource as PayoutSource | undefined) || undefined,
        paymentMethod: filters.paymentMethod || undefined,
        fromDate: filters.dateFrom || undefined,
        toDate: filters.dateTo || undefined,
        payoutId: filters.search || undefined,
        payeeId: filters.payeeId || undefined,
        payeeName: filters.payeeName || undefined,
        payeeType: filters.payeeType || undefined,
        policyId: filters.policyId || undefined,
        proposalId: filters.proposalId || undefined,
        endorsementId: filters.endorsementId || undefined,
        claimId: filters.claimId || undefined,
        receiptId: filters.receiptId || undefined,
        commissionId: filters.commissionId || undefined,
        gensource: parsedGensource,
    })

    // Client-side filtering when quick search is active
    const filteredPayouts = useMemo(() => {
        if (!quickSearch.trim()) return fetchedPayouts

        const searchLower = quickSearch.toLowerCase().trim()
        return fetchedPayouts.filter((payout) => {
            const searchableFields = [
                payout.payoutid,
                payout.payeedetails?.payeename,
                payout.payeedetails?.payeeid,
                payout.payoutsource,
                payout.approvalstatus,
                payout.paymentstatus,
                payout.payoutamount?.toString(),
            ]
            return searchableFields.some(
                (field) =>
                    field &&
                    field.toString().toLowerCase().includes(searchLower)
            )
        })
    }, [fetchedPayouts, quickSearch])

    // Client-side pagination of filtered results
    const paginatedPayouts = useMemo(() => {
        if (!quickSearch) return fetchedPayouts

        const startIndex = (clientPage - 1) * clientPageSize
        return filteredPayouts.slice(startIndex, startIndex + clientPageSize)
    }, [
        quickSearch,
        fetchedPayouts,
        filteredPayouts,
        clientPage,
        clientPageSize,
    ])

    // Final payouts to display
    const payouts = quickSearch ? paginatedPayouts : fetchedPayouts

    // Filter handlers
    const handleFilterChange = useCallback(
        (id: string, value: string) => {
            setFilter(id as keyof PayoutFilters, value)
        },
        [setFilter]
    )

    const resetFilters = useCallback(() => {
        resetAll()
    }, [resetAll])

    const handleTabChange = useCallback(
        (tab: string) => {
            setActiveTab(tab)
            setActivePaymentTab('all')
            setFilters({
                approvalstatus: tab === 'all' ? '' : tab.toUpperCase(),
                paymentstatus: '',
            } as Partial<PayoutFilters>)
        },
        [setActiveTab, setFilters]
    )

    const handlePaymentTabChange = useCallback(
        (tab: string) => {
            setActivePaymentTab(tab)
            setFilters({
                paymentstatus: tab === 'all' ? '' : tab.toUpperCase(),
            } as Partial<PayoutFilters>)
        },
        [setFilters]
    )

    // Secure navigation hook
    const { navigateSecure } = useSecureNavigate()

    // Handle view payout
    const handleViewPayout = useCallback(
        (payout: PayoutItem) => {
            navigateSecure('/banking/payouts', payout.payoutid)
        },
        [navigateSecure]
    )

    // Handle refresh
    const handleRefresh = useCallback(async () => {
        await invalidate()
    }, [invalidate])

    // Approval status tabs
    const approvalTabs = useMemo<TabOption[]>(() => {
        const options = getOptions('PAYOUTAPPROVALSTATUS')
        return [
            { id: 'all', label: t('common.all', 'All') },
            ...options.map((opt) => ({
                id: opt.value.toLowerCase(),
                label: opt.label,
            })),
        ]
    }, [t, getOptions])

    // Allowed payment statuses per approval status (from PayoutConfig)
    const allowedPaymentStatuses = useMemo(() => {
        return payoutConfig?.getValueAsJson<Record<string, string[]>>(
            'AllowedPaymentStatusesForApprovalStatus'
        )
    }, [payoutConfig])

    // Payment status tabs - filtered by active approval tab
    const paymentTabs = useMemo<TabOption[]>(() => {
        const approvalKey = activeTab === 'all' ? null : activeTab.toUpperCase()
        const allowed =
            approvalKey && allowedPaymentStatuses
                ? allowedPaymentStatuses[approvalKey]
                : null
        // Hide payment tabs if only NA is allowed
        if (allowed && allowed.length === 1 && allowed[0] === 'NA') return []
        const options = getOptions('PAYOUTPAYMENTSTATUS').filter((o) => {
            if (o.value === 'NA') return false
            if (!allowed) return true
            return allowed.includes(o.value)
        })
        if (options.length === 0) return []
        return [
            { id: 'all', label: t('common.all', 'All') },
            ...options.map((opt) => ({
                id: opt.value.toLowerCase(),
                label: opt.label,
            })),
        ]
    }, [t, getOptions, activeTab, allowedPaymentStatuses])

    const [activePaymentTab, setActivePaymentTab] = useState('all')

    // Combined tab groups for ListingHeader
    const payoutTabGroups = useMemo<TabGroup[]>(() => {
        const groups: TabGroup[] = [
            {
                key: 'approval',
                label: t('payouts.approval', 'Approval'),
                tabs: approvalTabs,
                activeTab,
                onTabChange: handleTabChange,
            },
        ]
        if (paymentTabs.length > 0) {
            groups.push({
                key: 'payment',
                label: t('payouts.payment', 'Payment'),
                tabs: paymentTabs,
                activeTab: activePaymentTab,
                onTabChange: handlePaymentTabChange,
            })
        }
        return groups
    }, [
        approvalTabs,
        paymentTabs,
        activeTab,
        activePaymentTab,
        handleTabChange,
        handlePaymentTabChange,
    ])

    // Filter fields configuration
    const filterFields = useMemo<FilterField[]>(
        () => [
            {
                id: 'search',
                label: t('payouts.payoutId', 'Payout ID'),
                type: 'text',
                placeholder: t('payouts.enterPayoutId', 'Enter Payout ID'),
            },
            {
                id: 'payoutsource',
                label: t('payouts.source', 'Source'),
                type: 'select',
                placeholder: t('common.allSources', 'All Sources'),
                options: getOptions('PAYOUTSOURCE'),
            },
            {
                id: 'paymentMethod',
                label: t('payouts.paymentMethod', 'Payment Method'),
                type: 'select',
                placeholder: t(
                    'common.allPaymentMethods',
                    'All Payment Methods'
                ),
                options: getOptions('PAYMENTMETHOD'),
            },
            {
                id: 'date',
                label: t('common.dateRange', 'Date Range'),
                type: 'dateRange',
                fromLabel: t('payouts.fromDate', 'From Date'),
                toLabel: t('payouts.toDate', 'To Date'),
            },
            {
                id: 'payeeId',
                label: t('payouts.payeeId', 'Payee ID'),
                type: 'text',
                placeholder: t('payouts.enterPayeeId', 'Enter Payee ID'),
                group: t('payouts.payeeFilters', 'Payee'),
            },
            {
                id: 'payeeName',
                label: t('payouts.payeeName', 'Payee Name'),
                type: 'text',
                placeholder: t('payouts.enterPayeeName', 'Enter Payee Name'),
                group: t('payouts.payeeFilters', 'Payee'),
            },
            {
                id: 'payeeType',
                label: t('payouts.payeeType', 'Payee Type'),
                type: 'select',
                placeholder: t('common.allPayeeTypes', 'All Payee Types'),
                options: getOptions('PAYEETYPE'),
                group: t('payouts.payeeFilters', 'Payee'),
            },
            // Reference ID filters (grouped)
            {
                id: 'policyId',
                label: t('payouts.policyId', 'Policy'),
                type: 'text',
                placeholder: t('payouts.enterPolicyId', 'Enter Policy ID'),
                group: t('payouts.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'proposalId',
                label: t('payouts.proposalId', 'Proposal'),
                type: 'text',
                placeholder: t('payouts.enterProposalId', 'Enter Proposal ID'),
                group: t('payouts.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'endorsementId',
                label: t('payouts.endorsementId', 'Endorsement'),
                type: 'text',
                placeholder: t(
                    'payouts.enterEndorsementId',
                    'Enter Endorsement ID'
                ),
                group: t('payouts.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'claimId',
                label: t('payouts.claimId', 'Claim'),
                type: 'text',
                placeholder: t('payouts.enterClaimId', 'Enter Claim ID'),
                group: t('payouts.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'receiptId',
                label: t('payouts.receiptId', 'Receipt'),
                type: 'text',
                placeholder: t('payouts.enterReceiptId', 'Enter Receipt ID'),
                group: t('payouts.referenceFilters', 'Reference IDs'),
            },
            {
                id: 'commissionId',
                label: t('payouts.commissionId', 'Commission'),
                type: 'text',
                placeholder: t(
                    'payouts.enterCommissionId',
                    'Enter Commission ID'
                ),
                group: t('payouts.referenceFilters', 'Reference IDs'),
            },
        ],
        [t, getOptions]
    )

    // Table columns
    const columns: Column<PayoutItem>[] = useMemo(
        () => [
            {
                key: 'payoutid',
                header: t('payouts.payoutId', 'Payout ID'),
                sortable: true,
                render: (item) => (
                    <IdCell
                        id={item.payoutid}
                        onClick={() => handleViewPayout(item)}
                    />
                ),
            },
            {
                key: 'payoutsource',
                header: t('payouts.sourceMethod', 'Source / Method'),
                sortable: true,
                render: (item) => {
                    const source = item.payoutsource || 'RFND'
                    const sourceIcon = SOURCE_ICONS[source] || (
                        <Wallet className="w-4 h-4" />
                    )
                    const paymentMethod = item.payeedetails?.paymentmethod

                    return (
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                                {sourceIcon}
                            </div>
                            <div className="flex flex-col">
                                <span className="font-medium text-sm text-slate-700 dark:text-slate-200">
                                    {getPayoutSourceLabel(source)}
                                </span>
                                {paymentMethod && (
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        {getPaymentMethodLabel(paymentMethod)}
                                    </span>
                                )}
                            </div>
                        </div>
                    )
                },
            },
            {
                key: 'payee',
                header: t('payouts.payeeDetails', 'Payee Details'),
                export: {
                    key: 'payeedetails.payeename',
                    header: t('payouts.payeeName', 'Payee Name'),
                },
                render: (item) => (
                    <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {item.payeedetails?.payeename || '-'}
                        </span>
                        <span className="text-xs text-primary-600 dark:text-primary-400">
                            {item.payeedetails?.payeeid}
                        </span>
                    </div>
                ),
            },
            {
                key: 'effectivedate',
                header: t('payouts.effectiveDate', 'Effective Date'),
                sortable: true,
                export: { key: 'effectivedate' },
                render: (item) => (
                    <DateCell date={item.effectivedate} format="relative" />
                ),
            },
            {
                key: 'payoutamount',
                header: t('payouts.amount', 'Amount'),
                sortable: true,
                export: { key: 'payoutamount' },
                render: (item) => (
                    <AmountCell amount={item.payoutamount} bold />
                ),
            },
            {
                key: 'status',
                header: t(
                    'payouts.approvalPaymentStatus',
                    'Approval / Payment'
                ),
                sortable: true,
                sortKey: 'approvalstatus',
                export: { key: 'approvalstatus' },
                render: (item) => {
                    const approval = item.approvalstatus || 'DRFT'
                    const payment = item.paymentstatus || 'NA'
                    const approvalColors =
                        getPayoutApprovalStatusColor(approval)
                    const paymentColors = getPayoutPaymentStatusColor(payment)
                    const approvalLabel =
                        getApprovalStatusOption(approval)?.label ||
                        getPayoutApprovalStatusLabel(approval)
                    const paymentLabel =
                        getPaymentStatusOption(payment)?.label ||
                        getPayoutPaymentStatusLabel(payment)
                    return (
                        <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5">
                                <span
                                    className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${approvalColors.dot} ${approvalColors.darkDot}`}
                                />
                                <span
                                    className={`text-xs font-medium ${approvalColors.text} ${approvalColors.darkText}`}
                                >
                                    {approvalLabel}
                                </span>
                            </div>
                            {payment !== 'NA' && (
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${paymentColors.dot} ${paymentColors.darkDot}`}
                                    />
                                    <span
                                        className={`text-xs ${paymentColors.text} ${paymentColors.darkText}`}
                                    >
                                        {paymentLabel}
                                    </span>
                                </div>
                            )}
                        </div>
                    )
                },
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <div className="flex items-center justify-end gap-1.5 w-full min-w-[60px]">
                        <button
                            onClick={() => handleViewPayout(item)}
                            className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            aria-label={t('common.view', 'View')}
                        >
                            <Eye className="w-4 h-4" />
                        </button>
                    </div>
                ),
            },
        ],
        [t, handleViewPayout, getApprovalStatusOption, getPaymentStatusOption]
    )

    // Export columns - keys must match backend AllowedPaths (payeedetail singular, amount not payoutamount)
    const exportColumns = useMemo(
        () => [
            { key: 'payoutid', header: t('payouts.payoutId', 'Payout ID') },
            { key: 'payoutsource', header: t('payouts.source', 'Source') },
            {
                key: 'payeedetail.payeename',
                header: t('payouts.payeeName', 'Payee Name'),
            },
            {
                key: 'payeedetail.payeeid',
                header: t('payouts.payeeId', 'Payee ID'),
            },
            {
                key: 'effectivedate',
                header: t('payouts.effectiveDate', 'Effective Date'),
            },
            { key: 'payoutamount', header: t('payouts.amount', 'Amount') },
            { key: 'currencycode', header: t('payouts.currency', 'Currency') },
            {
                key: 'approvalstatus',
                header: t('payouts.approvalStatus', 'Approval Status'),
            },
            {
                key: 'paymentstatus',
                header: t('payouts.paymentStatus', 'Payment Status'),
            },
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
        filename: 'payouts',
        columns,
        exportColumns,
        sheetName: 'Payouts',
        entity: 'payouts',
    })

    // Build filters for streaming export
    const streamExportFilters = useMemo(
        () => ({
            approvalstatus: filters.approvalstatus || undefined,
            paymentstatus: filters.paymentstatus || undefined,
            payoutsource: filters.payoutsource || undefined,
            paymentMethod: filters.paymentMethod || undefined,
            fromDate: filters.dateFrom || undefined,
            toDate: filters.dateTo || undefined,
            payeeId: filters.payeeId || undefined,
            payeeName: filters.payeeName || undefined,
            payeeType: filters.payeeType || undefined,
            policyId: filters.policyId || undefined,
            proposalId: filters.proposalId || undefined,
            endorsementId: filters.endorsementId || undefined,
            claimId: filters.claimId || undefined,
            receiptId: filters.receiptId || undefined,
            commissionId: filters.commissionId || undefined,
            gensource: parsedGensource,
        }),
        [filters, parsedGensource]
    )

    // Action buttons
    const actions = useMemo<ListingAction[]>(
        () => [
            ...extraActions,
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
                                handleExport(format, filteredPayouts)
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
            extraActions,
            t,
            isFetching,
            handleRefresh,
            exportState,
            toggleDropdown,
            closeDropdown,
            handleExport,
            handleStreamExport,
            filteredPayouts,
            quickSearch,
            streamExportFilters,
        ]
    )

    // Mobile card render function
    const renderMobileCard = useCallback(
        ({ item, onClick }: MobileCardRenderProps<PayoutItem>) => {
            const approvalOpt = getApprovalStatusOption(
                item.approvalstatus || 'DRFT'
            )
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
                    id={item.payoutid}
                    onIdClick={() => handleViewPayout(item)}
                    title={item.payeedetails?.payeename}
                    statusBadge={
                        <div className="flex items-center gap-1">
                            <StatusBadge
                                status={item.approvalstatus || 'DRFT'}
                                label={
                                    approvalOpt?.label ||
                                    getPayoutApprovalStatusLabel(
                                        item.approvalstatus || 'DRFT'
                                    )
                                }
                                variant={
                                    approvalOpt?.variant as
                                        | 'default'
                                        | 'primary'
                                        | 'secondary'
                                        | 'success'
                                        | 'warning'
                                        | 'danger'
                                        | 'info'
                                        | undefined
                                }
                                backgroundColor={approvalOpt?.backgroundColor}
                                textColor={approvalOpt?.color}
                                showDot={false}
                                pulse={false}
                            />
                            {item.paymentstatus &&
                                item.paymentstatus !== 'NA' && (
                                    <StatusBadge
                                        status={item.paymentstatus}
                                        label={getPayoutPaymentStatusLabel(
                                            item.paymentstatus
                                        )}
                                        showDot={false}
                                        pulse={false}
                                    />
                                )}
                        </div>
                    }
                    typeBadge={
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-2xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            <Wallet className="w-3 h-3" />
                            {getPayoutSourceLabel(item.payoutsource)}
                        </span>
                    }
                    infoItems={[
                        {
                            label: t('payouts.date', 'Date'),
                            value: formattedDate || '-',
                            icon: <Calendar className="w-3 h-3" />,
                        },
                        {
                            label: t('payouts.payee', 'Payee'),
                            value: item.payeedetails?.payeeid || '-',
                        },
                    ]}
                    amount={formatCurrency(item.payoutamount || 0)}
                    actions={
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                handleViewPayout(item)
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
        [t, getApprovalStatusOption, handleViewPayout]
    )

    // Loading state
    if (isLoading) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('payouts.title', 'Payouts')}
                    subtitle={t(
                        'payouts.subtitle',
                        'Manage outgoing payments and disbursements'
                    )}
                    icon={Wallet}
                    actions={actions}
                    searchValue={quickSearch}
                    onSearchChange={setQuickSearch}
                    searchPlaceholder={t(
                        'payouts.quickSearch',
                        'Quick filter...'
                    )}
                    filters={filterFields}
                    filterValues={filters}
                    onFilterChange={handleFilterChange}
                    onFilterClear={resetFilters}
                    filterMode="sidebar"
                    renderCustomFilters={renderCustomFilters}
                    tabGroups={payoutTabGroups}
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
                title={t('payouts.title', 'Payouts')}
                subtitle={t(
                    'payouts.subtitle',
                    'Manage outgoing payments and disbursements'
                )}
                icon={Wallet}
                actions={[
                    ...actions,
                    {
                        key: 'add',
                        label: t('payouts.addPayout', 'Add Payout'),
                        onClick: () => {},
                        variant: 'primary',
                        render: () => (
                            <button
                                ref={addButtonRef}
                                onClick={() => setShowAddMenu(!showAddMenu)}
                                className="p-2 text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
                                title={t('payouts.addPayout', 'Add Payout')}
                            >
                                <Plus className="w-4 h-4" />
                            </button>
                        ),
                    },
                ]}
                searchValue={quickSearch}
                onSearchChange={setQuickSearch}
                searchPlaceholder={t('payouts.quickSearch', 'Quick filter...')}
                filters={filterFields}
                filterValues={filters}
                onFilterChange={handleFilterChange}
                onFilterClear={resetFilters}
                filterMode="sidebar"
                renderCustomFilters={renderCustomFilters}
                tabGroups={payoutTabGroups}
            />

            {/* Payouts Table */}
            <Card padding="none" className="relative">
                <RefreshingOverlay show={isFetching && !isLoading} />

                <Table
                    columns={columns}
                    data={payouts.map((payout) => ({
                        ...payout,
                        _rowKey: payout.payoutid,
                    }))}
                    keyField="_rowKey"
                    emptyMessage={
                        quickSearch
                            ? t(
                                  'common.quickSearchHint',
                                  'No matches on this page. Use the filter panel (⊞) to search across all records.'
                              )
                            : t('payouts.noPayouts', 'No payouts found')
                    }
                    hoverable
                    mobileCardRender={renderMobileCard}
                />

                {/* Pagination */}
                {quickSearch ? (
                    <Pagination
                        currentPage={clientPage}
                        pageSize={clientPageSize}
                        totalCount={filteredPayouts.length}
                        currentPageItemCount={payouts.length}
                        onPageChange={setClientPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                ) : (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        currentPageItemCount={payouts.length}
                        onPageChange={setCurrentPage}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        className="p-4 border-t border-slate-200 dark:border-slate-700"
                    />
                )}
            </Card>

            {/* Add Payout Dropdown Menu */}
            {showAddMenu && (
                <div
                    ref={addMenuRef}
                    style={{ top: menuPosition.top, right: menuPosition.right }}
                    className="fixed w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 animate-fade-in"
                >
                    <button
                        onClick={() => {
                            setShowAddMenu(false)
                            setShowAddPayoutModal(true)
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <Coins className="w-4 h-4 text-primary-500 shrink-0" />
                        <span className="whitespace-nowrap">
                            {t('payouts.singlePayout', 'Single Payout')}
                        </span>
                    </button>
                    <button
                        onClick={() => {
                            setShowAddMenu(false)
                            setShowBulkUploadModal(true)
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <Upload className="w-4 h-4 text-secondary-500 shrink-0" />
                        <span className="whitespace-nowrap">
                            {t('payouts.bulkUpload', 'Bulk Upload')}
                        </span>
                    </button>
                </div>
            )}

            {/* Add Payout Modal */}
            <Modal
                isOpen={showAddPayoutModal}
                onClose={() => setShowAddPayoutModal(false)}
                size="3xl"
                bordered
                customHeader={
                    <div className="relative overflow-hidden rounded-xl p-4 bg-linear-to-r from-primary-500 to-primary-600">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                        <div className="relative flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                                    <Coins className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h4 className="font-display text-lg font-semibold text-white">
                                        {t(
                                            'payouts.createPayout',
                                            'Create Payout'
                                        )}
                                    </h4>
                                    <p className="text-sm text-white/80 font-body">
                                        {t(
                                            'payouts.createPayoutDesc',
                                            'Process refunds, claims, commissions and more'
                                        )}
                                    </p>
                                    <p className="text-xs text-white/60 font-body italic mt-0.5">
                                        {t(
                                            'payouts.createPayoutDisclaimer',
                                            'Testing only — actual SavePayout API will be called from source'
                                        )}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowAddPayoutModal(false)}
                                className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                            >
                                <X className="w-4 h-4 text-white" />
                            </button>
                        </div>
                    </div>
                }
            >
                <div className="min-h-[60vh]">
                    <Suspense
                        fallback={<SectionLoader size="lg" padding="lg" />}
                    >
                        <SavePayout
                            onSuccess={() => {
                                invalidate()
                                setShowAddPayoutModal(false)
                            }}
                            onCancel={() => setShowAddPayoutModal(false)}
                        />
                    </Suspense>
                </div>
            </Modal>

            {/* Bulk Upload Modal */}
            <Suspense fallback={null}>
                <BulkUploadReceiptModal
                    isOpen={showBulkUploadModal}
                    onClose={() => setShowBulkUploadModal(false)}
                    onSuccess={() => {
                        invalidate()
                        setShowBulkUploadModal(false)
                    }}
                    uploadTypeCode="savepayout"
                    title={t('payouts.bulkUploadTitle', 'Bulk Upload Payouts')}
                    subtitle={t(
                        'payouts.bulkUploadSubtitle',
                        'Import multiple payouts from Excel'
                    )}
                />
            </Suspense>
        </div>
    )
}

/**
 * Main component - overridable by clients
 */
export const Payouts = overridable('Payouts', PayoutsBase)

export default Payouts
