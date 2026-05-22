/**
 * ServiceRequestWorkspace - Service request management workspace using shared workspace components
 */
import {
    FileQuestion,
    ClipboardList,
    Briefcase,
    Users,
    ChevronRight,
    Eye,
    UserPlus,
    FlaskConical,
    Plus,
    Loader2,
    RotateCcw,
    Clock,
} from 'lucide-react'
import { useState, useCallback, lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Badge, StatusBadge } from '@/components/ui/Badge'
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
import { useTranslation } from '@/context/LanguageContext'
import { useServiceRequestWorkspace } from '@/hooks/queries'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import {
    saveServiceRequestAssignment,
    getWorkspaceServiceRequests,
    ensureServiceRequestWorkflow,
    type ServiceRequestItem as ApiServiceRequestItem,
    type ServiceRequestStatus as ApiServiceRequestStatus,
    type ServiceRequestType as ApiServiceRequestType,
} from '@modules/banking/services/serviceRequestService'

// Lazy load SaveServiceRequest for test mode
const SaveServiceRequest = lazy(() => import('./SaveServiceRequest'))

// Re-export types for local use
type ServiceRequestStatus = ApiServiceRequestStatus
type ServiceRequestType = ApiServiceRequestType
type Priority = 'HIGH' | 'MEDIUM' | 'LOW'

// Internal service request item interface (mapped from API)
interface ServiceRequestItem {
    id: string
    serviceType: ServiceRequestType | string
    customerName: string
    customerId: string
    policyNumber?: string
    status: ServiceRequestStatus
    priority: Priority
    createdDate: string
    description: string
    assignedTo?: string
    assignedOn?: string
    assignedBy?: string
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

// Map API service request to internal format
const mapApiToServiceRequest = (
    item: ApiServiceRequestItem
): ServiceRequestItem => {
    const workflowInfo = Array.isArray(item.workflowinfo)
        ? item.workflowinfo[0]
        : item.workflowinfo

    // Extract wfrequestid - handle multiple possible structures:
    // 1. workflowinfo[0].wfrequestmaster.wfrequestid (nested structure)
    // 2. workflowinfo[0].wfrequestid (flat structure or wfrequestmaster is the object itself)
    // 3. The workflowinfo might BE the wfrequestmaster object directly
    let wfRequestId: number | undefined
    let wfRequestMaster: Record<string, unknown> | undefined

    if (workflowInfo) {
        // Try nested structure first: workflowinfo.wfrequestmaster.wfrequestid
        if (workflowInfo.wfrequestmaster?.wfrequestid) {
            wfRequestId = workflowInfo.wfrequestmaster.wfrequestid
            wfRequestMaster = workflowInfo.wfrequestmaster as Record<
                string,
                unknown
            >
        }
        // Try flat structure: workflowinfo.wfrequestid
        else if (workflowInfo.wfrequestid) {
            wfRequestId = workflowInfo.wfrequestid
            wfRequestMaster = workflowInfo as unknown as Record<string, unknown>
        }
        // Check if workflowInfo itself has wfrequestid (it IS the wfrequestmaster)
        else if ((workflowInfo as Record<string, unknown>).wfrequestid) {
            wfRequestId = (workflowInfo as Record<string, unknown>)
                .wfrequestid as number
            wfRequestMaster = workflowInfo as unknown as Record<string, unknown>
        }
    }

    // Parse inputstring JSON for customer/policy details
    let inputData: Record<string, unknown> = {}
    if (item.inputstring) {
        try {
            inputData = JSON.parse(item.inputstring)
        } catch {
            // ignore parse errors
        }
    }

    // Extract assignment info
    const currentRoles = wfRequestMaster?.currentroles as
        | Array<{ rolecode: string; userid?: string[] }>
        | undefined
    const assignedTo =
        currentRoles?.[0]?.userid?.[0] ||
        ((workflowInfo as Record<string, unknown>)?.assignedto as string)
    const assignedOn = (wfRequestMaster?.updateddate ||
        (workflowInfo as Record<string, unknown>)?.assignedon) as string
    const assignedBy = (workflowInfo as Record<string, unknown>)
        ?.assignedby as string

    return {
        id: item.serviceid,
        serviceType: item.transactioncode || 'OTHR',
        customerName:
            (inputData.customername as string) ||
            (inputData.proposername as string) ||
            '-',
        customerId: (inputData.customerid as string) || '-',
        policyNumber: item.referenceid || (inputData.policyno as string),
        status: item.status || 'NEEW',
        priority: (inputData.priority as Priority) || 'MEDIUM',
        createdDate: item.effectivedate || new Date().toISOString(),
        description:
            (inputData.description as string) ||
            (inputData.remarks as string) ||
            '-',
        assignedTo,
        assignedOn,
        assignedBy,
        wfRequestId,
    }
}

// Service type badge component
interface ServiceTypeBadgeProps {
    type: ServiceRequestType | string
    className?: string
}

const ServiceTypeBadge: React.FC<ServiceTypeBadgeProps> = ({
    type,
    className,
}) => {
    const { getTransactionLabel } = useTransactionNames()

    const typeConfig: Record<
        string,
        {
            variant:
                | 'default'
                | 'primary'
                | 'success'
                | 'warning'
                | 'danger'
                | 'info'
        }
    > = {
        PCHG: { variant: 'primary' },
        ADDR: { variant: 'info' },
        BNFC: { variant: 'success' },
        DUPL: { variant: 'default' },
        CANC: { variant: 'danger' },
        RENW: { variant: 'warning' },
        CLAI: { variant: 'danger' },
        OTHR: { variant: 'default' },
    }

    const config = typeConfig[type] || { variant: 'default' as const }

    return (
        <Badge variant={config.variant} size="xs" className={className}>
            {getTransactionLabel(type)}
        </Badge>
    )
}

// Priority badge component
interface PriorityBadgeProps {
    priority: Priority
}

const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority }) => {
    const priorityConfig: Record<
        Priority,
        { variant: 'danger' | 'warning' | 'success'; label: string }
    > = {
        HIGH: { variant: 'danger', label: 'High' },
        MEDIUM: { variant: 'warning', label: 'Medium' },
        LOW: { variant: 'success', label: 'Low' },
    }

    const config = priorityConfig[priority] || priorityConfig.MEDIUM

    return (
        <Badge variant={config.variant} size="xs">
            {config.label}
        </Badge>
    )
}

// Filter options
const STATUS_OPTIONS = [
    { value: '', label: 'All Statuses' },
    { value: 'NEEW', label: 'New' },
    { value: 'INPR', label: 'In Progress' },
    { value: 'CMPL', label: 'Completed' },
    { value: 'CNCL', label: 'Cancelled' },
    { value: 'ERIP', label: 'Error' },
]

const SERVICE_TYPE_OPTIONS = [
    { value: '', label: 'All Types' },
    { value: 'PCHG', label: 'Policy Change' },
    { value: 'ADDR', label: 'Address Update' },
    { value: 'BNFC', label: 'Beneficiary' },
    { value: 'DUPL', label: 'Duplicate' },
    { value: 'CANC', label: 'Cancellation' },
    { value: 'RENW', label: 'Renewal' },
    { value: 'CLAI', label: 'Claim' },
    { value: 'OTHR', label: 'Other' },
]

const PRIORITY_OPTIONS = [
    { value: '', label: 'All Priorities' },
    { value: 'HIGH', label: 'High' },
    { value: 'MEDIUM', label: 'Medium' },
    { value: 'LOW', label: 'Low' },
]

export function ServiceRequestWorkspace() {
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const { showToast } = useUIStore()
    const { navigateSecure } = useSecureNavigate()

    // Tab and pagination state — synced with URL so back navigation restores the tab
    const [searchParams, setSearchParams] = useSearchParams()
    const VALID_TABS: WorkspaceTabId[] = ['pool', 'my_queue', 'team']
    const tabFromUrl = searchParams.get('tab') as WorkspaceTabId | null
    const [activeTab, setActiveTabState] = useState<WorkspaceTabId>(
        tabFromUrl && VALID_TABS.includes(tabFromUrl) ? tabFromUrl : 'pool'
    )
    const [currentPage, setCurrentPage] = useState(1)

    // Keep URL in sync when tab changes
    const setActiveTab = useCallback(
        (tabId: WorkspaceTabId) => {
            setActiveTabState(tabId)
            setSearchParams(tabId === 'pool' ? {} : { tab: tabId }, {
                replace: true,
            })
        },
        [setSearchParams]
    )
    const pageSize = 10

    // Filter state
    const [filterValues, setFilterValues] = useState<Record<string, string>>({
        search: '',
        status: '',
        serviceType: '',
        priority: '',
        dateFrom: '',
        dateTo: '',
    })

    // Fetch workspace data with caching
    const {
        serviceRequests: apiServiceRequests,
        isLoading,
        isFetching,
        invalidate,
    } = useServiceRequestWorkspace({ tab: activeTab })

    // Map API data to internal format
    const currentServiceRequests = apiServiceRequests.map(
        mapApiToServiceRequest
    )

    // Prefetch all transaction names in a single API call
    useTransactionNames(currentServiceRequests.map((sr) => sr.serviceType))

    // Assignment modal state
    const [showAssignModal, setShowAssignModal] = useState(false)
    const [selectedSR, setSelectedSR] = useState<string | null>(null)
    const [selectedWfRequestId, setSelectedWfRequestId] = useState<
        number | undefined
    >(undefined)
    const [selectedMember, setSelectedMember] = useState('')
    const [isAssigning, setIsAssigning] = useState(false)
    const [releasingId, setReleasingId] = useState<string | null>(null)
    const [excludeFromAssign, setExcludeFromAssign] = useState<string | null>(
        null
    )

    // Team member modal state
    const [showTeamMemberModal, setShowTeamMemberModal] = useState(false)
    const [selectedTeamMember, setSelectedTeamMember] =
        useState<WorkspaceTeamMember | null>(null)
    const [teamMemberSRs, setTeamMemberSRs] = useState<ServiceRequestItem[]>([])
    const [isLoadingTeamMemberSRs, setIsLoadingTeamMemberSRs] = useState(false)

    // Test mode state
    const [testModeEnabled, setTestModeEnabled] = useState(false)
    const [showTestSRModal, setShowTestSRModal] = useState(false)

    // Generate team members based on logged-in user's role
    const userRole = user?.role || 'OPS'
    const roleDisplayName = t(
        ROLE_TRANSLATION_KEYS[userRole] || 'roles.operations'
    )
    const teamMembers: WorkspaceTeamMember[] = TEAM_MEMBER_NAMES.map(
        (name, index) => ({
            id: generateTeamMemberId(userRole, index),
            name,
            role: roleDisplayName,
        })
    )

    // Navigate to service request detail page
    const handleNavigateToDetail = useCallback(
        async (
            srId: string,
            options?: {
                wfRequestId?: number
                from?: string
                mode?: 'view' | 'review'
            }
        ) => {
            const queryParams: Record<string, string | number> = {}
            if (options?.wfRequestId) queryParams.wf = options.wfRequestId
            if (options?.from) queryParams.from = options.from

            // Always navigate to detail view - it has full workflow processing capabilities
            const basePath = '/banking/service-requests'

            await navigateSecure(basePath, srId, {
                queryParams:
                    Object.keys(queryParams).length > 0
                        ? queryParams
                        : undefined,
            })
        },
        [navigateSecure]
    )

    // Client-side filtering
    const filteredServiceRequests = currentServiceRequests.filter((sr) => {
        const { search, status, serviceType, priority, dateFrom, dateTo } =
            filterValues

        if (
            search &&
            !sr.id.toLowerCase().includes(search.toLowerCase()) &&
            !sr.customerName.toLowerCase().includes(search.toLowerCase()) &&
            !(sr.policyNumber || '')
                .toLowerCase()
                .includes(search.toLowerCase())
        ) {
            return false
        }
        if (status && sr.status !== status) return false
        if (serviceType && sr.serviceType !== serviceType) return false
        if (priority && sr.priority !== priority) return false

        // Date range filter
        if (dateFrom && sr.createdDate) {
            const srDate = new Date(sr.createdDate)
            const fromDate = new Date(dateFrom)
            if (srDate < fromDate) return false
        }
        if (dateTo && sr.createdDate) {
            const srDate = new Date(sr.createdDate)
            const toDate = new Date(dateTo)
            toDate.setHours(23, 59, 59, 999)
            if (srDate > toDate) return false
        }

        return true
    })

    // Paginated service requests
    const paginatedServiceRequests = filteredServiceRequests.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    )

    // Tab configuration
    const tabs = [
        {
            id: 'pool' as WorkspaceTabId,
            label: t('srWorkspace.pool', 'Pool'),
            icon: <ClipboardList className="w-4 h-4" />,
        },
        {
            id: 'my_queue' as WorkspaceTabId,
            label: t('srWorkspace.myQueue', 'My Queue'),
            icon: <Briefcase className="w-4 h-4" />,
        },
        {
            id: 'team' as WorkspaceTabId,
            label: t('srWorkspace.team', 'Team'),
            icon: <Users className="w-4 h-4" />,
        },
    ]

    // Filter configuration
    const filters: WorkspaceFilterField[] = [
        {
            key: 'search',
            type: 'search',
            placeholder: t(
                'srWorkspace.searchPlaceholder',
                'Search by SR ID, customer name, policy...'
            ),
        },
        {
            key: 'status',
            type: 'select',
            label: t('srWorkspace.status.label', 'Status'),
            options: STATUS_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.value
                    ? t(`srWorkspace.status.${opt.value}`, opt.label)
                    : t('srWorkspace.allStatuses', opt.label),
            })),
            inSidebar: true,
        },
        {
            key: 'serviceType',
            type: 'select',
            label: t('srWorkspace.serviceType', 'Service Type'),
            options: SERVICE_TYPE_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.value
                    ? t(`srWorkspace.type.${opt.value}`, opt.label)
                    : t('srWorkspace.allTypes', opt.label),
            })),
            inSidebar: true,
        },
        {
            key: 'priority',
            type: 'select',
            label: t('srWorkspace.priority.label', 'Priority'),
            options: PRIORITY_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.value
                    ? t(`srWorkspace.priority.${opt.value}`, opt.label)
                    : t('srWorkspace.allPriorities', opt.label),
            })),
            inSidebar: true,
        },
        {
            key: 'dateFrom',
            type: 'date-range',
            label: t('srWorkspace.dateRange', 'Date Range'),
            toKey: 'dateTo',
            inSidebar: true,
        },
    ]

    // Handle filter change
    const handleFilterChange = (key: string, value: string) => {
        setFilterValues((prev) => ({ ...prev, [key]: value }))
        setCurrentPage(1)
    }

    // Clear sidebar filters
    const handleClearSidebarFilters = () => {
        setFilterValues((prev) => ({
            ...prev,
            status: '',
            serviceType: '',
            priority: '',
            dateFrom: '',
            dateTo: '',
        }))
    }

    // Tab change handler
    const handleTabChange = (tabId: WorkspaceTabId) => {
        setActiveTab(tabId)
        setCurrentPage(1)
    }

    // Release service request to pool
    const releaseToPool = async (
        srId: string,
        wfRequestId?: number,
        userId?: string
    ): Promise<boolean> => {
        if (!user?.id || !user?.role) return false

        try {
            // Ensure workflow exists (create if missing)
            const effectiveWfRequestId = await ensureServiceRequestWorkflow(
                srId,
                wfRequestId,
                userId || user.id,
                user.role
            )

            if (!effectiveWfRequestId) {
                showToast(
                    t(
                        'srWorkspace.workflowCreationFailed',
                        'Failed to initialize workflow'
                    ),
                    'error'
                )
                return false
            }

            await saveServiceRequestAssignment({
                serviceRequestId: srId,
                userId: userId || user.id,
                assignToUserId: '',
                assignToRoleCode: user.role,
                wfRequestId: effectiveWfRequestId,
            })

            await invalidate()
            showToast(
                t('srWorkspace.releasedToPool', 'Released to pool'),
                'success'
            )
            return true
        } catch {
            showToast(
                t('srWorkspace.releaseError', 'Failed to release to pool'),
                'error'
            )
            return false
        }
    }

    // Handle release to pool from MyQueue row button
    const handleReleaseToPool = async (srId: string, wfRequestId?: number) => {
        setReleasingId(srId)
        await releaseToPool(srId, wfRequestId)
        setReleasingId(null)
    }

    // Handle refresh
    const handleRefresh = async () => {
        await invalidate()
        showToast(t('srWorkspace.refreshed', 'Data refreshed'), 'success')
    }

    // Fetch team member's service requests when modal opens
    const fetchTeamMemberSRs = useCallback(
        async (memberId: string) => {
            if (!user?.role) return

            setIsLoadingTeamMemberSRs(true)
            setTeamMemberSRs([])
            try {
                const memberSRs = await getWorkspaceServiceRequests({
                    usertype: 'wf',
                    workspacefilter: 'mytasks',
                    wfrolecode: user.role,
                    wfuserid: memberId,
                    status: ['INPR'],
                })
                setTeamMemberSRs(memberSRs.map(mapApiToServiceRequest))
            } catch {
                setTeamMemberSRs([])
            } finally {
                setIsLoadingTeamMemberSRs(false)
            }
        },
        [user?.role]
    )

    // Handle opening team member modal
    const handleOpenTeamMemberModal = (member: WorkspaceTeamMember) => {
        setSelectedTeamMember(member)
        setShowTeamMemberModal(true)
        fetchTeamMemberSRs(member.id)
    }

    // Handle assign service request
    const handleAssign = (srId: string, wfRequestId?: number) => {
        setSelectedSR(srId)
        setSelectedWfRequestId(wfRequestId)
        setExcludeFromAssign(null)
        setShowAssignModal(true)
    }

    // Handle assign modal submit
    const handleAssignSubmit = async () => {
        if (!selectedSR || !user?.id || !selectedMember || !user?.role) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user.id

        try {
            // Ensure workflow exists (create if missing)
            const effectiveWfRequestId = await ensureServiceRequestWorkflow(
                selectedSR,
                selectedWfRequestId,
                effectiveUserId,
                user.role
            )

            if (!effectiveWfRequestId) {
                showToast(
                    t(
                        'srWorkspace.workflowCreationFailed',
                        'Failed to initialize workflow'
                    ),
                    'error'
                )
                setIsAssigning(false)
                return
            }

            await saveServiceRequestAssignment({
                serviceRequestId: selectedSR,
                userId: effectiveUserId,
                assignToUserId: selectedMember,
                assignToRoleCode: userRole,
                wfRequestId: effectiveWfRequestId,
            })

            await invalidate()
            showToast(
                t('srWorkspace.assignedSuccess', 'Service request assigned'),
                'success'
            )
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setExcludeFromAssign(null)
            // Only refetch if team member modal is still open
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberSRs(selectedTeamMember.id)
            }
        } catch {
            showToast(
                t(
                    'srWorkspace.assignError',
                    'Failed to assign service request'
                ),
                'error'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Handle assign to self
    const handleAssignToSelf = async () => {
        if (!selectedSR || !user?.id || !user?.role) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user.id

        try {
            // Ensure workflow exists (create if missing)
            const effectiveWfRequestId = await ensureServiceRequestWorkflow(
                selectedSR,
                selectedWfRequestId,
                effectiveUserId,
                user.role
            )

            if (!effectiveWfRequestId) {
                showToast(
                    t(
                        'srWorkspace.workflowCreationFailed',
                        'Failed to initialize workflow'
                    ),
                    'error'
                )
                setIsAssigning(false)
                return
            }

            await saveServiceRequestAssignment({
                serviceRequestId: selectedSR,
                userId: effectiveUserId,
                assignToUserId: user.id,
                assignToRoleCode: user.role,
                wfRequestId: effectiveWfRequestId,
            })

            await invalidate()
            showToast(
                t('srWorkspace.assignedSuccess', 'Service request assigned'),
                'success'
            )
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setExcludeFromAssign(null)
            // Only refetch if team member modal is still open
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberSRs(selectedTeamMember.id)
            }
        } catch {
            showToast(
                t(
                    'srWorkspace.assignError',
                    'Failed to assign service request'
                ),
                'error'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Handle release to pool from modal
    const handleReleaseToPoolFromModal = async () => {
        if (!selectedSR) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user?.id
        const success = await releaseToPool(
            selectedSR,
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
                fetchTeamMemberSRs(selectedTeamMember.id)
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

    // Header actions (test mode)
    const headerActions = (
        <>
            <Button
                variant="glass"
                size="sm"
                onClick={() => setTestModeEnabled(!testModeEnabled)}
                icon={<FlaskConical className="w-4 h-4" />}
                className={
                    testModeEnabled
                        ? 'bg-amber-500/20 border-amber-300/50 hover:bg-amber-500/30'
                        : ''
                }
            >
                {testModeEnabled
                    ? t('common.testMode', 'Test Mode')
                    : t('common.test', 'Test')}
            </Button>

            {testModeEnabled && (
                <Button
                    variant="glass"
                    size="sm"
                    onClick={() => setShowTestSRModal(true)}
                    icon={<Plus className="w-4 h-4" />}
                    className="bg-emerald-500/20 border-emerald-300/50 hover:bg-emerald-500/30 animate-fade-in"
                >
                    {t('srWorkspace.addServiceRequest', 'Add SR')}
                </Button>
            )}
        </>
    )

    // Render list item
    const renderItem = (sr: ServiceRequestItem, index: number) => (
        <WorkspaceListItem
            key={sr.id}
            primaryId={sr.id}
            primaryName={sr.customerName}
            typeBadge={
                <div className="flex items-center gap-1.5">
                    <ServiceTypeBadge type={sr.serviceType} />
                    <PriorityBadge priority={sr.priority} />
                </div>
            }
            statusBadge={<StatusBadge status={sr.status} />}
            secondaryInfo={[
                ...(sr.policyNumber
                    ? [
                          {
                              label: t('srWorkspace.policy', 'Policy'),
                              value: sr.policyNumber,
                          },
                      ]
                    : []),
                {
                    value: formatDate(sr.createdDate),
                    icon: <Clock className="w-3.5 h-3.5" />,
                },
            ]}
            assignmentInfo={{
                assignedOn: sr.assignedOn,
                assignedBy: sr.assignedBy,
            }}
            onIdClick={() =>
                handleNavigateToDetail(sr.id, {
                    wfRequestId: sr.wfRequestId,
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
                            onClick={() => handleAssign(sr.id, sr.wfRequestId)}
                        >
                            {t('srWorkspace.assign', 'Assign')}
                        </Button>
                        <Button
                            size="sm"
                            icon={<ChevronRight className="w-4 h-4" />}
                            iconPosition="right"
                            onClick={() =>
                                handleNavigateToDetail(sr.id, {
                                    wfRequestId: sr.wfRequestId,
                                    from: 'pool',
                                    mode: 'view',
                                })
                            }
                        >
                            {t('srWorkspace.review', 'Review')}
                        </Button>
                    </>
                ) : (
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            icon={<RotateCcw className="w-4 h-4" />}
                            onClick={() =>
                                handleReleaseToPool(sr.id, sr.wfRequestId)
                            }
                            disabled={releasingId === sr.id}
                            loading={releasingId === sr.id}
                        >
                            {t('srWorkspace.releaseToPool', 'Release')}
                        </Button>
                        <Button
                            size="sm"
                            icon={<ChevronRight className="w-4 h-4" />}
                            iconPosition="right"
                            onClick={() =>
                                handleNavigateToDetail(sr.id, {
                                    wfRequestId: sr.wfRequestId,
                                    from: 'my_queue',
                                    mode: 'review',
                                })
                            }
                        >
                            {t('srWorkspace.review', 'Review')}
                        </Button>
                    </>
                )
            }
        />
    )

    // Render team modal item
    const renderTeamModalItem = (sr: ServiceRequestItem) => (
        <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-primary-600 dark:text-primary-400 text-sm">
                        {sr.id}
                    </span>
                    <ServiceTypeBadge type={sr.serviceType} />
                    <StatusBadge status={sr.status} />
                </div>
                <p className="text-sm text-gray-900 dark:text-gray-100 font-medium">
                    {sr.customerName}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {sr.policyNumber || '-'} | {formatDate(sr.createdDate)}
                </p>
            </div>
            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    variant="ghost"
                    icon={<Eye className="w-4 h-4" />}
                    onClick={() =>
                        handleNavigateToDetail(sr.id, {
                            wfRequestId: sr.wfRequestId,
                            from: 'team',
                            mode: 'view',
                        })
                    }
                >
                    {t('srWorkspace.view', 'View')}
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    icon={<UserPlus className="w-4 h-4" />}
                    onClick={() => {
                        setSelectedSR(sr.id)
                        setSelectedWfRequestId(sr.wfRequestId)
                        setExcludeFromAssign(selectedTeamMember?.id || null)
                        setShowAssignModal(true)
                        setShowTeamMemberModal(false)
                    }}
                >
                    {t('srWorkspace.reassign', 'Reassign')}
                </Button>
            </div>
        </div>
    )

    return (
        <>
            <WorkspaceLayout
                // Header
                title={t('srWorkspace.title', 'Service Request Workspace')}
                subtitle={t(
                    'srWorkspace.subtitle',
                    'Manage and process customer service requests'
                )}
                icon={<FileQuestion className="w-6 h-6 text-white" />}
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
                items={paginatedServiceRequests}
                isLoading={isLoading}
                renderItem={renderItem}
                emptyStates={{
                    pool: {
                        icon: <ClipboardList className="w-12 h-12" />,
                        title: t(
                            'srWorkspace.noRequestsPool',
                            'No service requests in the pool'
                        ),
                    },
                    my_queue: {
                        icon: <Briefcase className="w-12 h-12" />,
                        title: t(
                            'srWorkspace.noRequestsQueue',
                            'No service requests in your queue'
                        ),
                    },
                    team: {
                        icon: <Users className="w-12 h-12" />,
                        title: t(
                            'srWorkspace.noTeamMembers',
                            'No team members found'
                        ),
                    },
                }}
                // Pagination
                pagination={{
                    currentPage,
                    pageSize,
                    totalCount: filteredServiceRequests.length,
                    onPageChange: setCurrentPage,
                }}
                // Team
                teamMembers={teamMembers}
                onTeamMemberClick={handleOpenTeamMemberModal}
            />

            {/* Assign Modal */}
            <WorkspaceAssignModal
                isOpen={showAssignModal}
                onClose={() => {
                    setShowAssignModal(false)
                    setExcludeFromAssign(null)
                }}
                title={t(
                    'srWorkspace.assignServiceRequest',
                    'Assign Service Request'
                )}
                itemId={selectedSR}
                itemLabel={t('srWorkspace.serviceRequest', 'service request')}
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
                    setTeamMemberSRs([])
                }}
                member={selectedTeamMember}
                items={teamMemberSRs}
                isLoading={isLoadingTeamMemberSRs}
                itemLabel={t('srWorkspace.serviceRequests', 'service requests')}
                emptyIcon={<ClipboardList className="w-12 h-12" />}
                renderItem={renderTeamModalItem}
            />

            {/* Test Mode: Add Service Request Modal */}
            <Modal
                isOpen={showTestSRModal}
                onClose={() => setShowTestSRModal(false)}
                title={t('srWorkspace.testAddSR', 'Test: Add Service Request')}
                subtitle={t(
                    'srWorkspace.testModeNote',
                    'Testing service request creation flow'
                )}
                size="xl"
            >
                <div className="min-h-[60vh]">
                    <Suspense
                        fallback={
                            <div className="flex items-center justify-center py-20">
                                <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                            </div>
                        }
                    >
                        <SaveServiceRequest />
                    </Suspense>
                </div>
            </Modal>
        </>
    )
}
