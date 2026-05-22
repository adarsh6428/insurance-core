/**
 * PayoutWorkspace - Payout management workspace using shared workspace components
 */
import {
    Coins,
    Banknote,
    Briefcase,
    Users,
    ChevronRight,
    Eye,
    UserPlus,
    Plus,
    RotateCcw,
    Upload,
    X,
} from 'lucide-react'
import {
    useState,
    useCallback,
    useEffect,
    useRef,
    useMemo,
    lazy,
    Suspense,
} from 'react'

import { SectionLoader } from '@/components/ui'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import {
    WorkspaceLayout,
    WorkspaceListItem,
    WorkspaceAssignModal,
    WorkspaceTeamModal,
} from '@/components/workspace'
import type {
    WorkspaceTabId,
    WorkspaceTeamMember,
    WorkspaceFilterField,
} from '@/components/workspace'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useListingFilters } from '@/hooks'
import { usePayoutWorkspace } from '@/hooks/queries'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import {
    savePayoutAssignment,
    getWorkspacePayouts,
    getPayoutApprovalStatusLabel,
    getPayoutPaymentStatusLabel,
    type PayoutItem as ApiPayoutItem,
    type PayoutSource as ApiPayoutSource,
} from '@modules/banking/services/payoutService'

// Lazy load SavePayout for test mode
const SavePayout = lazy(() => import('./SavePayout'))

// Lazy load BulkUploadReceiptModal for test mode
const BulkUploadReceiptModal = lazy(() =>
    import('../Receipts/components/BulkUploadReceiptModal').then((m) => ({
        default: m.BulkUploadReceiptModal,
    }))
)

// Re-export types for local use
type PayoutSourceType = ApiPayoutSource

// Internal payout item interface (mapped from API)
// Extends WorkspaceItem's `status` requirement with `approvalstatus` as the primary status
interface PayoutItem {
    id: string
    /** Required by WorkspaceItem - maps to approvalstatus for workspace compatibility */
    status: string
    sourceType: PayoutSourceType
    payeeName: string
    payeeId: string
    amount: number
    date: string
    approvalstatus: string
    paymentstatus: string
    assignedTo?: string
    assignedOn?: string
    assignedBy?: string
    referenceId?: string
    wfRequestId?: number
}

// Generate team member ID based on role prefix and index
const generateTeamMemberId = (rolePrefix: string, index: number): string => {
    return `${rolePrefix}${String(index + 2).padStart(3, '0')}`
}

// Team members data (will be replaced with API call when available)
const TEAM_MEMBER_NAMES = [
    'Vikram Desai',
    'Ananya Sharma',
    'Karthik Menon',
    'Shreya Kapoor',
]

// Role translation keys
const ROLE_TRANSLATION_KEYS: Record<string, string> = {
    SALES: 'roles.sales',
    BRKR: 'roles.broker',
    UW: 'roles.underwriter',
    HOUW: 'roles.headUnderwriter',
    OPS: 'roles.operations',
    FIN: 'roles.finance',
    ADMIN: 'roles.admin',
}

// Map API payout to internal format
const mapApiPayoutToItem = (payout: ApiPayoutItem): PayoutItem => {
    // Extract workflow details
    const workflowDetails = Array.isArray(payout.workflowdetails)
        ? payout.workflowdetails[0]
        : payout.workflowdetails

    const approvalstatus = payout.approvalstatus || 'DRFT'
    return {
        id: payout.payoutid,
        status: approvalstatus, // WorkspaceItem compatibility
        sourceType: payout.payoutsource,
        payeeName: payout.payeedetails?.payeename || '-',
        payeeId: payout.payeedetails?.payeeid || '-',
        amount: payout.payoutamount || 0,
        date: payout.effectivedate || new Date().toISOString(),
        approvalstatus,
        paymentstatus: payout.paymentstatus || 'NA',
        assignedTo: workflowDetails?.assignedto,
        assignedOn: workflowDetails?.assignedon,
        assignedBy: workflowDetails?.assignedby,
        referenceId: payout.referenceid
            ? JSON.stringify(payout.referenceid)
            : undefined,
        wfRequestId: workflowDetails?.wfrequestid,
    }
}

// Source type badge component
interface SourceTypeBadgeProps {
    sourceType: PayoutSourceType
    className?: string
}

const SourceTypeBadge: React.FC<SourceTypeBadgeProps> = ({
    sourceType,
    className,
}) => {
    const { t } = useTranslation()

    const sourceConfig: Record<
        PayoutSourceType,
        {
            variant:
                | 'default'
                | 'primary'
                | 'success'
                | 'warning'
                | 'danger'
                | 'info'
            label: string
        }
    > = {
        RFND: {
            variant: 'info',
            label: t('payoutWorkspace.sourceType.refund', 'Refund'),
        },
        SUSP: {
            variant: 'warning',
            label: t('payoutWorkspace.sourceType.suspense', 'Suspense'),
        },
        CANC: {
            variant: 'danger',
            label: t('payoutWorkspace.sourceType.cancellation', 'Cancellation'),
        },
        NGEN: {
            variant: 'primary',
            label: t('payoutWorkspace.sourceType.negotiation', 'Negotiation'),
        },
        CLAI: {
            variant: 'success',
            label: t('payoutWorkspace.sourceType.claim', 'Claim'),
        },
        COMM: {
            variant: 'default',
            label: t('payoutWorkspace.sourceType.commission', 'Commission'),
        },
        REIN: {
            variant: 'info',
            label: t('payoutWorkspace.sourceType.reinsurance', 'Reinsurance'),
        },
        ACLO: {
            variant: 'warning',
            label: t(
                'payoutWorkspace.sourceType.accountClosure',
                'Account Closure'
            ),
        },
    }

    const config = sourceConfig[sourceType] || {
        variant: 'default',
        label: sourceType,
    }

    return (
        <Badge variant={config.variant} className={className}>
            {config.label}
        </Badge>
    )
}

const SOURCE_TYPE_OPTIONS = [
    { value: 'RFND', label: 'Refund' },
    { value: 'SUSP', label: 'Suspense' },
    { value: 'CANC', label: 'Cancellation' },
    { value: 'NGEN', label: 'Negotiation' },
    { value: 'CLAI', label: 'Claim' },
    { value: 'COMM', label: 'Commission' },
    { value: 'REIN', label: 'Reinsurance' },
    { value: 'ACLO', label: 'Account Closure' },
]

interface PayoutWorkspaceUIFilters extends Record<string, string> {
    search: string
    sourceType: string
    payoutId: string
    payeeName: string
    dateFrom: string
    dateTo: string
}

export function PayoutWorkspace() {
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const { showToast } = useUIStore()
    const { navigateSecure } = useSecureNavigate()

    // Use consolidated listing filters hook
    const {
        filters: filterValues,
        setFilter,
        setFilters,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        pageSize,
    } = useListingFilters<PayoutWorkspaceUIFilters, WorkspaceTabId>({
        initialFilters: {
            search: '',
            sourceType: '',
            payoutId: '',
            payeeName: '',
            dateFrom: '',
            dateTo: '',
        },
        initialTab: 'pool',
        pageSize: 25,
    })

    // Build server-side sidebar filters (only non-empty values)
    const sidebarFilters = useMemo(() => {
        const sf: Record<string, string> = {}
        if (filterValues.payoutId) sf.payoutid = filterValues.payoutId
        if (filterValues.payeeName) sf.payeename = filterValues.payeeName
        if (filterValues.sourceType) sf.payoutsource = filterValues.sourceType
        if (filterValues.dateFrom) sf.fromdate = filterValues.dateFrom
        if (filterValues.dateTo) sf.todate = filterValues.dateTo
        return Object.keys(sf).length > 0 ? sf : undefined
    }, [
        filterValues.payoutId,
        filterValues.payeeName,
        filterValues.sourceType,
        filterValues.dateFrom,
        filterValues.dateTo,
    ])

    // Fetch workspace data with caching + server-side pagination + filters
    const {
        payouts: apiPayouts,
        isLoading,
        isFetching,
        invalidate,
    } = usePayoutWorkspace({
        tab: activeTab,
        pageNumber: currentPage,
        pageSize,
        sidebarFilters,
    })

    // Map API payouts to internal format
    const currentPayouts = apiPayouts.map(mapApiPayoutToItem)

    // Assignment modal state
    const [showAssignModal, setShowAssignModal] = useState(false)
    const [selectedPayout, setSelectedPayout] = useState<string | null>(null)
    const [selectedWfRequestId, setSelectedWfRequestId] = useState<
        number | undefined
    >(undefined)
    const [selectedMember, setSelectedMember] = useState('')
    const [isAssigning, setIsAssigning] = useState(false)
    const [releasingPayoutId, setReleasingPayoutId] = useState<string | null>(
        null
    )
    const [excludeFromAssign, setExcludeFromAssign] = useState<string | null>(
        null
    )

    // Team member modal state
    const [showTeamMemberModal, setShowTeamMemberModal] = useState(false)
    const [selectedTeamMember, setSelectedTeamMember] =
        useState<WorkspaceTeamMember | null>(null)
    const [teamMemberPayouts, setTeamMemberPayouts] = useState<PayoutItem[]>([])
    const [isLoadingTeamMemberPayouts, setIsLoadingTeamMemberPayouts] =
        useState(false)

    // Add menu state
    const [showAddMenu, setShowAddMenu] = useState(false)
    const addButtonRef = useRef<HTMLButtonElement>(null)
    const addMenuRef = useRef<HTMLDivElement>(null)
    const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 })
    const [showAddPayoutModal, setShowAddPayoutModal] = useState(false)
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false)

    // Position dropdown below the button and close on outside click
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
        }
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [showAddMenu])

    // Generate team members based on logged-in user's role
    const userRole = user?.role || 'FIN'
    const roleDisplayName = t(
        ROLE_TRANSLATION_KEYS[userRole] || 'roles.finance'
    )
    const teamMembers: WorkspaceTeamMember[] = TEAM_MEMBER_NAMES.map(
        (name, index) => ({
            id: generateTeamMemberId(userRole, index),
            name,
            role: roleDisplayName,
        })
    )

    // Navigate to payout detail page
    const handleNavigateToDetail = useCallback(
        async (
            payoutId: string,
            options?: {
                wfRequestId?: number
                from?: string
                mode?: 'view' | 'review'
            }
        ) => {
            const queryParams: Record<string, string | number> = {}
            if (options?.wfRequestId) queryParams.wf = options.wfRequestId
            if (options?.from) queryParams.from = options.from
            if (options?.mode) queryParams.mode = options.mode

            await navigateSecure('/banking/payouts', payoutId, {
                queryParams:
                    Object.keys(queryParams).length > 0
                        ? queryParams
                        : undefined,
            })
        },
        [navigateSecure]
    )

    // Client-side filtering (only inline search — sidebar filters are server-side)
    const filteredPayouts = currentPayouts.filter((payout) => {
        const { search } = filterValues
        if (
            search &&
            !String(payout.id || '')
                .toLowerCase()
                .includes(search.toLowerCase()) &&
            !String(payout.payeeName || '')
                .toLowerCase()
                .includes(search.toLowerCase()) &&
            !String(payout.payeeId || '')
                .toLowerCase()
                .includes(search.toLowerCase())
        ) {
            return false
        }
        return true
    })

    // Server-side pagination — no client-side slicing needed

    // Tab configuration
    const tabs = [
        {
            id: 'pool' as WorkspaceTabId,
            label: t('payoutWorkspace.pool', 'Pool'),
            icon: <Coins className="w-4 h-4" />,
        },
        {
            id: 'my_queue' as WorkspaceTabId,
            label: t('payoutWorkspace.myQueue', 'My Queue'),
            icon: <Briefcase className="w-4 h-4" />,
        },
        {
            id: 'team' as WorkspaceTabId,
            label: t('payoutWorkspace.teamView', 'Team'),
            icon: <Users className="w-4 h-4" />,
        },
    ]

    // Filter configuration
    const filters: WorkspaceFilterField[] = [
        {
            key: 'search',
            type: 'search',
            placeholder: t(
                'payoutWorkspace.searchPlaceholder',
                'Search by ID, payee name...'
            ),
        },
        {
            key: 'sourceType',
            type: 'select',
            label: t('payoutWorkspace.sourceType', 'Source Type'),
            placeholder: t('payoutWorkspace.allSourceTypes', 'All Types'),
            options: SOURCE_TYPE_OPTIONS.map((opt) => ({
                value: opt.value,
                label: t(
                    `payoutWorkspace.sourceType.${opt.value.toLowerCase()}`,
                    opt.label
                ),
            })),
        },
        {
            key: 'payoutId',
            type: 'text',
            label: t('payouts.payoutId', 'Payout ID'),
            placeholder: t('payouts.enterPayoutId', 'Enter Payout ID'),
            inSidebar: true,
        },
        {
            key: 'payeeName',
            type: 'text',
            label: t('payouts.payeeName', 'Payee Name'),
            placeholder: t('payouts.enterPayeeName', 'Enter payee name'),
            inSidebar: true,
        },
        {
            key: 'dateFrom',
            type: 'date-range',
            label: t('payoutWorkspace.dateRange', 'Date Range'),
            toKey: 'dateTo',
            inSidebar: true,
        },
    ]

    // Handle filter change
    const handleFilterChange = (key: string, value: string) => {
        setFilter(key as keyof PayoutWorkspaceUIFilters, value)
    }

    // Clear sidebar filters
    const handleClearSidebarFilters = () => {
        setFilters({
            payoutId: '',
            payeeName: '',
            dateFrom: '',
            dateTo: '',
        })
    }

    // Tab change handler
    const handleTabChange = (tabId: WorkspaceTabId) => {
        setActiveTab(tabId)
    }

    // Release payout to pool
    const releaseToPool = async (
        payoutId: string,
        wfRequestId?: number,
        userId?: string
    ): Promise<boolean> => {
        if (!user?.id || !user?.role) return false

        if (!wfRequestId) {
            showToast(
                t(
                    'payoutWorkspace.missingWfRequestId',
                    'Workflow request ID is missing'
                ),
                'error'
            )
            return false
        }

        try {
            await savePayoutAssignment({
                payoutId,
                userId: userId || user.id,
                assignToUserId: '',
                assignToRoleCode: user.role,
                wfRequestId,
            })

            await invalidate()
            showToast(
                t('payoutWorkspace.releasedToPool', 'Released to pool'),
                'success'
            )
            return true
        } catch {
            showToast(
                t('payoutWorkspace.releaseError', 'Failed to release to pool'),
                'error'
            )
            return false
        }
    }

    // Handle release to pool from MyQueue row button
    const handleReleaseToPool = async (
        payoutId: string,
        wfRequestId?: number
    ) => {
        setReleasingPayoutId(payoutId)
        await releaseToPool(payoutId, wfRequestId)
        setReleasingPayoutId(null)
    }

    // Handle refresh
    const handleRefresh = async () => {
        await invalidate()
        showToast(t('payoutWorkspace.refreshed', 'Data refreshed'), 'success')
    }

    // Fetch team member's payouts when modal opens
    const fetchTeamMemberPayouts = useCallback(
        async (memberId: string) => {
            if (!user?.role) return

            setIsLoadingTeamMemberPayouts(true)
            setTeamMemberPayouts([])
            try {
                const result = await getWorkspacePayouts({
                    usertype: 'wf',
                    workspacefilter: 'mytasks',
                    wfrolecode: user.role,
                    wfuserid: memberId,
                })
                setTeamMemberPayouts(result.items.map(mapApiPayoutToItem))
            } catch {
                setTeamMemberPayouts([])
            } finally {
                setIsLoadingTeamMemberPayouts(false)
            }
        },
        [user?.role]
    )

    // Handle opening team member modal
    const handleOpenTeamMemberModal = (member: WorkspaceTeamMember) => {
        setSelectedTeamMember(member)
        setShowTeamMemberModal(true)
        fetchTeamMemberPayouts(member.id)
    }

    // Handle assign payout
    const handleAssign = (payoutId: string, wfRequestId?: number) => {
        setSelectedPayout(payoutId)
        setSelectedWfRequestId(wfRequestId)
        setExcludeFromAssign(null)
        setShowAssignModal(true)
    }

    // Handle assign modal submit
    const handleAssignSubmit = async () => {
        if (!selectedPayout || !user?.id || !selectedMember) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user.id

        if (!selectedWfRequestId) {
            showToast(
                t(
                    'payoutWorkspace.missingWfRequestId',
                    'Workflow request ID is missing'
                ),
                'error'
            )
            setIsAssigning(false)
            return
        }

        try {
            await savePayoutAssignment({
                payoutId: selectedPayout,
                userId: effectiveUserId,
                assignToUserId: selectedMember,
                assignToRoleCode: userRole,
                wfRequestId: selectedWfRequestId,
            })

            await invalidate()
            showToast(
                t('payoutWorkspace.assignedSuccess', 'Payout assigned'),
                'success'
            )
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setExcludeFromAssign(null)
            // Only refetch if team member modal is still open
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberPayouts(selectedTeamMember.id)
            }
        } catch {
            showToast(
                t('payoutWorkspace.assignError', 'Failed to assign payout'),
                'error'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Handle assign to self
    const handleAssignToSelf = async () => {
        if (!selectedPayout || !user?.id || !user?.role) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user.id

        if (!selectedWfRequestId) {
            showToast(
                t(
                    'payoutWorkspace.missingWfRequestId',
                    'Workflow request ID is missing'
                ),
                'error'
            )
            setIsAssigning(false)
            return
        }

        try {
            await savePayoutAssignment({
                payoutId: selectedPayout,
                userId: effectiveUserId,
                assignToUserId: user.id,
                assignToRoleCode: user.role,
                wfRequestId: selectedWfRequestId,
            })

            await invalidate()
            showToast(
                t('payoutWorkspace.assignedSuccess', 'Payout assigned'),
                'success'
            )
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setExcludeFromAssign(null)
            // Only refetch if team member modal is still open
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberPayouts(selectedTeamMember.id)
            }
        } catch {
            showToast(
                t('payoutWorkspace.assignError', 'Failed to assign payout'),
                'error'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Handle release to pool from modal
    const handleReleaseToPoolFromModal = async () => {
        if (!selectedPayout) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user?.id
        const success = await releaseToPool(
            selectedPayout,
            selectedWfRequestId,
            effectiveUserId
        )

        if (success) {
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setExcludeFromAssign(null)
            // Only refetch if team member modal is still open
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberPayouts(selectedTeamMember.id)
            }
        }
        setIsAssigning(false)
    }

    // Format date helper
    const formatDate = (dateStr: string | undefined | null) => {
        if (!dateStr) return '-'
        try {
            const date = new Date(dateStr)
            return date.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            })
        } catch {
            return dateStr
        }
    }

    // Header actions
    const headerActions = (
        <Button
            ref={addButtonRef}
            variant="glass"
            size="sm"
            onClick={() => setShowAddMenu(!showAddMenu)}
            icon={<Plus className="w-4 h-4" />}
            className="bg-emerald-500/20 border-emerald-300/50 hover:bg-emerald-500/30"
        >
            <span className="hidden sm:inline">
                {t('payoutWorkspace.addPayout', 'Add Payout')}
            </span>
        </Button>
    )

    // Render list item
    const renderItem = (payout: PayoutItem, index: number) => (
        <WorkspaceListItem
            key={payout.id}
            primaryId={payout.id}
            primaryName={payout.payeeName}
            typeBadge={<SourceTypeBadge sourceType={payout.sourceType} />}
            statusBadge={
                <div className="flex items-center gap-1">
                    <Badge variant="default" className="text-2xs">
                        {getPayoutApprovalStatusLabel(payout.approvalstatus)}
                    </Badge>
                    {payout.paymentstatus !== 'NA' && (
                        <Badge variant="default" className="text-2xs">
                            {getPayoutPaymentStatusLabel(payout.paymentstatus)}
                        </Badge>
                    )}
                </div>
            }
            secondaryInfo={[
                {
                    value: `${t('payoutWorkspace.amount', 'Amount')}: ${formatCurrency(payout.amount)}`,
                },
                { value: formatDate(payout.date) },
            ]}
            assignmentInfo={{
                assignedOn: payout.assignedOn,
                assignedBy: payout.assignedBy,
            }}
            onIdClick={() =>
                handleNavigateToDetail(payout.id, {
                    wfRequestId: payout.wfRequestId,
                    from: activeTab,
                    mode: activeTab === 'pool' ? 'view' : 'review',
                })
            }
            animationDelay={index * 50}
            actions={
                activeTab === 'pool' ? (
                    <>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                handleAssign(payout.id, payout.wfRequestId)
                            }
                        >
                            {t('payoutWorkspace.assign', 'Assign')}
                        </Button>
                        <Button
                            size="sm"
                            icon={<ChevronRight className="w-4 h-4" />}
                            iconPosition="right"
                            onClick={() =>
                                handleNavigateToDetail(payout.id, {
                                    wfRequestId: payout.wfRequestId,
                                    from: 'pool',
                                    mode: 'view',
                                })
                            }
                        >
                            {t('payoutWorkspace.review', 'Review')}
                        </Button>
                    </>
                ) : (
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<RotateCcw className="w-4 h-4" />}
                            onClick={() =>
                                handleReleaseToPool(
                                    payout.id,
                                    payout.wfRequestId
                                )
                            }
                            disabled={releasingPayoutId === payout.id}
                            loading={releasingPayoutId === payout.id}
                        >
                            {t('payoutWorkspace.sendToPool', 'Release')}
                        </Button>
                        <Button
                            size="sm"
                            icon={<ChevronRight className="w-4 h-4" />}
                            iconPosition="right"
                            onClick={() =>
                                handleNavigateToDetail(payout.id, {
                                    wfRequestId: payout.wfRequestId,
                                    from: 'my_queue',
                                    mode: 'review',
                                })
                            }
                        >
                            {t(
                                'payoutWorkspace.continueReview',
                                'Continue Review'
                            )}
                        </Button>
                    </>
                )
            }
        />
    )

    // Render team modal item
    const renderTeamModalItem = (payout: PayoutItem) => (
        <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-primary-600 dark:text-primary-400 text-sm">
                        {payout.id}
                    </span>
                    <SourceTypeBadge sourceType={payout.sourceType} />
                    <Badge variant="default" className="text-2xs">
                        {getPayoutApprovalStatusLabel(payout.approvalstatus)}
                    </Badge>
                    {payout.paymentstatus !== 'NA' && (
                        <Badge variant="default" className="text-2xs">
                            {getPayoutPaymentStatusLabel(payout.paymentstatus)}
                        </Badge>
                    )}
                </div>
                <p className="text-sm text-gray-900 dark:text-gray-100 font-medium">
                    {payout.payeeName}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {formatCurrency(payout.amount)} | {formatDate(payout.date)}
                </p>
            </div>
            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    variant="ghost"
                    icon={<Eye className="w-4 h-4" />}
                    onClick={() =>
                        handleNavigateToDetail(payout.id, {
                            wfRequestId: payout.wfRequestId,
                            from: 'team',
                            mode: 'view',
                        })
                    }
                >
                    {t('payoutWorkspace.view', 'View')}
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    icon={<UserPlus className="w-4 h-4" />}
                    onClick={() => {
                        setSelectedPayout(payout.id)
                        setSelectedWfRequestId(payout.wfRequestId)
                        setExcludeFromAssign(selectedTeamMember?.id || null)
                        setShowAssignModal(true)
                        setShowTeamMemberModal(false)
                    }}
                >
                    {t('payoutWorkspace.reassign', 'Reassign')}
                </Button>
            </div>
        </div>
    )

    return (
        <>
            <WorkspaceLayout
                // Header
                title={t('payoutWorkspace.title', 'Payout Workspace')}
                subtitle={t(
                    'payoutWorkspace.subtitle',
                    'Manage and process payouts'
                )}
                icon={<Banknote className="w-6 h-6 text-white" />}
                headerActions={headerActions}
                onRefresh={handleRefresh}
                isFetching={isFetching}
                // Tabs
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={handleTabChange}
                // Filters
                filters={filters}
                filterValues={filterValues}
                onFilterChange={handleFilterChange}
                onClearSidebarFilters={handleClearSidebarFilters}
                // List
                items={filteredPayouts}
                isLoading={isLoading}
                renderItem={renderItem}
                emptyStates={{
                    pool: {
                        icon: <Coins className="w-12 h-12" />,
                        title: t(
                            'payoutWorkspace.noPayoutsPool',
                            'No payouts available in the pool'
                        ),
                    },
                    my_queue: {
                        icon: <Briefcase className="w-12 h-12" />,
                        title: t(
                            'payoutWorkspace.noPayoutsQueue',
                            'No payouts in your queue'
                        ),
                    },
                    team: {
                        icon: <Users className="w-12 h-12" />,
                        title: t(
                            'payoutWorkspace.noTeamMembers',
                            'No team members found'
                        ),
                    },
                }}
                // Pagination
                pagination={{
                    currentPage,
                    pageSize,
                    onPageChange: setCurrentPage,
                }}
                // Team
                teamMembers={teamMembers}
                onTeamMemberClick={handleOpenTeamMemberModal}
            />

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
                            {t('payoutWorkspace.singlePayout', 'Single Payout')}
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
                            {t('payoutWorkspace.bulkUpload', 'Bulk Upload')}
                        </span>
                    </button>
                </div>
            )}

            {/* Assign Modal */}
            <WorkspaceAssignModal
                isOpen={showAssignModal}
                onClose={() => {
                    setShowAssignModal(false)
                    setExcludeFromAssign(null)
                }}
                title={t('payoutWorkspace.assignPayout', 'Assign Payout')}
                itemId={selectedPayout}
                itemLabel={t('payoutWorkspace.payout', 'payout')}
                teamMembers={teamMembers.filter(
                    (m) => m.id !== excludeFromAssign
                )}
                selectedMemberId={selectedMember}
                onMemberSelect={setSelectedMember}
                onAssignToSelf={handleAssignToSelf}
                onReleaseToPool={
                    activeTab !== 'pool' ? handleReleaseToPoolFromModal : null
                }
                onAssign={handleAssignSubmit}
                isAssigning={isAssigning}
            />

            {/* Team Member Modal */}
            <WorkspaceTeamModal
                isOpen={showTeamMemberModal}
                onClose={() => {
                    setShowTeamMemberModal(false)
                    setSelectedTeamMember(null)
                    setTeamMemberPayouts([])
                }}
                member={selectedTeamMember}
                items={teamMemberPayouts}
                isLoading={isLoadingTeamMemberPayouts}
                itemLabel={t('payoutWorkspace.payouts', 'payouts')}
                emptyIcon={<Coins className="w-12 h-12" />}
                renderItem={renderTeamModalItem}
            />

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
                                            'payoutWorkspace.createPayout',
                                            'Create Payout'
                                        )}
                                    </h4>
                                    <p className="text-sm text-white/80 font-body">
                                        {t(
                                            'payoutWorkspace.createPayoutDesc',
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
                            onSuccess={() => setShowAddPayoutModal(false)}
                        />
                    </Suspense>
                </div>
            </Modal>

            {/* Bulk Upload Modal (test mode) */}
            <Suspense fallback={null}>
                <BulkUploadReceiptModal
                    isOpen={showBulkUploadModal}
                    onClose={() => setShowBulkUploadModal(false)}
                    onSuccess={() => {
                        invalidate()
                        setShowBulkUploadModal(false)
                    }}
                    uploadTypeCode="savepayout"
                    title={t(
                        'payoutWorkspace.bulkUploadTitle',
                        'Bulk Upload Payouts'
                    )}
                    subtitle={t(
                        'payoutWorkspace.bulkUploadSubtitle',
                        'Import multiple payouts from Excel'
                    )}
                />
            </Suspense>
        </>
    )
}
