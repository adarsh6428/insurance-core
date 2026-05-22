/**
 * EndorsementWorkspace - Endorsement management workspace using shared workspace components
 */
import {
    FileEdit,
    Briefcase,
    Users,
    ChevronRight,
    Eye,
    UserPlus,
    RotateCcw,
    Inbox,
} from 'lucide-react'
import { useState, useCallback } from 'react'

import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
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
import { useEndorsementWorkspace } from '@/hooks/queries'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import {
    saveEndorsementAssignment,
    getWorkspaceEndorsements,
} from '@/services/endorsementService'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import type { EndorsementRequestItem as ApiEndorsementItem } from '@/types/endorsement.types'

// Internal endorsement item interface (mapped from API)
interface EndorsementItem {
    id: string
    endorsementNumber: string
    policyId: string
    endorsementType: string
    endorsementTypeName?: string
    proposerName: string
    premiumImpact: number
    date: string
    status: string
    statusName?: string
    assignedTo?: string
    assignedOn?: string
    assignedBy?: string
    wfRequestId?: number
    processTypeCode?: string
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

// Map API endorsement to internal format
const mapApiEndorsementToItem = (
    endorsement: ApiEndorsementItem
): EndorsementItem => {
    // Extract workflow details — API returns wfrequestinforesponsedto structure
    const workflowDetails = Array.isArray(endorsement.workflowdetails)
        ? endorsement.workflowdetails[0]
        : endorsement.workflowdetails

    const master = workflowDetails?.wfrequestmaster
    const currentRoles = master?.currentroles

    // Extract customer name from customerdetails
    const customer = endorsement.customerdetails as
        | { basicdetails?: { fullname?: string } }
        | undefined
    const customerName =
        customer?.basicdetails?.fullname || endorsement.proposername || '-'

    return {
        id: endorsement.endorsementid,
        endorsementNumber: endorsement.companyrequestnumber || '',
        policyId: endorsement.policyid,
        endorsementType: endorsement.transactioncode,
        endorsementTypeName: endorsement.transactionname,
        proposerName: customerName,
        premiumImpact: (() => {
            if (endorsement.amount != null) return endorsement.amount
            // Derive from calcoutputvalues when DB column is null
            const calc = endorsement.calcoutputvalues as
                | Record<string, unknown>
                | undefined
            const proRata = calc?.ProRataEndorsementPremium as
                | Record<string, unknown>
                | undefined
            const pr = proRata?.PR as Record<string, unknown> | undefined
            const totalPayable = pr?.TOTAL_PAYABLE_PREM as
                | Record<string, number>
                | undefined
            return totalPayable?.['0'] ?? 0
        })(),
        date: endorsement.effectivedate || new Date().toISOString(),
        status: endorsement.status,
        statusName: endorsement.statusname,
        assignedTo:
            currentRoles?.[0]?.userid?.[0] ||
            currentRoles?.[0]?.rolecode ||
            undefined,
        assignedOn: master?.updateddate,
        assignedBy: master?.lastactionbyuserid ?? undefined,
        wfRequestId: workflowDetails?.wfrequestid,
        processTypeCode: master?.processtypecode,
    }
}

export function EndorsementWorkspace() {
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const { showToast } = useUIStore()
    const { navigateSecure } = useSecureNavigate()

    // Load master keywords for status display
    const { data: masterData } = useMasterKeywordOptions([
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

    // Tab and pagination state
    const [activeTab, setActiveTab] = useState<WorkspaceTabId>('pool')
    const [currentPage, setCurrentPage] = useState(1)
    const pageSize = 10

    // Filter state
    const [filterValues, setFilterValues] = useState<Record<string, string>>({
        search: '',
        status: '',
        endorsementType: '',
        dateFrom: '',
        dateTo: '',
    })

    // Fetch workspace data with caching
    const {
        endorsements: apiEndorsements,
        isLoading,
        isFetching,
        invalidate,
    } = useEndorsementWorkspace({ tab: activeTab })

    // Resolve transaction codes to names (cached globally)
    const transactionCodes = apiEndorsements
        .map((e) => e.transactioncode)
        .filter(Boolean)
    const { getTransactionLabel, getFinancialType } =
        useTransactionNames(transactionCodes)

    // Map API endorsements to internal format
    const currentEndorsements = apiEndorsements.map(mapApiEndorsementToItem)

    // Assignment modal state
    const [showAssignModal, setShowAssignModal] = useState(false)
    const [selectedEndorsement, setSelectedEndorsement] = useState<
        string | null
    >(null)
    const [selectedWfRequestId, setSelectedWfRequestId] = useState<
        number | undefined
    >(undefined)
    const [selectedProcessTypeCode, setSelectedProcessTypeCode] = useState<
        string | undefined
    >(undefined)
    const [selectedMember, setSelectedMember] = useState('')
    const [isAssigning, setIsAssigning] = useState(false)
    const [releasingEndorsementId, setReleasingEndorsementId] = useState<
        string | null
    >(null)
    const [excludeFromAssign, setExcludeFromAssign] = useState<string | null>(
        null
    )

    // Team member modal state
    const [showTeamMemberModal, setShowTeamMemberModal] = useState(false)
    const [selectedTeamMember, setSelectedTeamMember] =
        useState<WorkspaceTeamMember | null>(null)
    const [teamMemberEndorsements, setTeamMemberEndorsements] = useState<
        EndorsementItem[]
    >([])
    const [
        isLoadingTeamMemberEndorsements,
        setIsLoadingTeamMemberEndorsements,
    ] = useState(false)

    // Generate team members based on logged-in user's role
    const userRole = user?.role || 'UW'
    const roleDisplayName = t(
        ROLE_TRANSLATION_KEYS[userRole] || 'roles.underwriter'
    )
    const teamMembers: WorkspaceTeamMember[] = TEAM_MEMBER_NAMES.map(
        (name, index) => ({
            id: generateTeamMemberId(userRole, index),
            name,
            role: roleDisplayName,
        })
    )

    // Navigate to endorsement detail page — all modes use unified EndorsementDetailView
    const handleNavigateToDetail = useCallback(
        async (
            endorsementId: string,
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

            await navigateSecure(
                '/product/operations/endorsements',
                endorsementId,
                {
                    queryParams:
                        Object.keys(queryParams).length > 0
                            ? queryParams
                            : undefined,
                }
            )
        },
        [navigateSecure]
    )

    // Client-side filtering
    const filteredEndorsements = currentEndorsements.filter((endorsement) => {
        const { search, status, endorsementType, dateFrom, dateTo } =
            filterValues

        if (
            search &&
            !endorsement.id.toLowerCase().includes(search.toLowerCase()) &&
            !endorsement.endorsementNumber
                .toLowerCase()
                .includes(search.toLowerCase()) &&
            !endorsement.policyId
                .toLowerCase()
                .includes(search.toLowerCase()) &&
            !endorsement.proposerName
                .toLowerCase()
                .includes(search.toLowerCase())
        ) {
            return false
        }
        if (status && endorsement.status !== status) return false
        if (endorsementType && endorsement.endorsementType !== endorsementType)
            return false

        // Date range filter
        if (dateFrom && endorsement.date) {
            const endorsementDate = new Date(endorsement.date)
            const fromDate = new Date(dateFrom)
            if (endorsementDate < fromDate) return false
        }
        if (dateTo && endorsement.date) {
            const endorsementDate = new Date(endorsement.date)
            const toDate = new Date(dateTo)
            toDate.setHours(23, 59, 59, 999)
            if (endorsementDate > toDate) return false
        }

        return true
    })

    // Paginated endorsements
    const paginatedEndorsements = filteredEndorsements.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    )

    // Tab configuration
    const tabs = [
        {
            id: 'pool' as WorkspaceTabId,
            label: t('endorsementWorkspace.pool', 'Pool'),
            icon: <Inbox className="w-4 h-4" />,
        },
        {
            id: 'my_queue' as WorkspaceTabId,
            label: t('endorsementWorkspace.myQueue', 'My Queue'),
            icon: <Briefcase className="w-4 h-4" />,
        },
        {
            id: 'team' as WorkspaceTabId,
            label: t('endorsementWorkspace.teamView', 'Team'),
            icon: <Users className="w-4 h-4" />,
        },
    ]

    // Filter configuration
    const filters: WorkspaceFilterField[] = [
        {
            key: 'search',
            type: 'search',
            placeholder: t(
                'endorsementWorkspace.searchPlaceholder',
                'Search by ID, policy, customer...'
            ),
        },
        {
            key: 'dateFrom',
            type: 'date-range',
            label: t('endorsementWorkspace.dateRange', 'Date Range'),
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
            dateFrom: '',
            dateTo: '',
        }))
    }

    // Tab change handler
    const handleTabChange = (tabId: WorkspaceTabId) => {
        setActiveTab(tabId)
        setCurrentPage(1)
    }

    // Release endorsement to pool
    const releaseToPool = async (
        endorsementId: string,
        wfRequestId?: number,
        userId?: string,
        processTypeCode?: string
    ): Promise<boolean> => {
        if (!user?.id || !user?.role) return false

        if (!wfRequestId) {
            showToast(
                t(
                    'endorsementWorkspace.missingWfRequestId',
                    'Workflow request ID is missing'
                ),
                'error'
            )
            return false
        }

        try {
            await saveEndorsementAssignment({
                endorsementId,
                userId: userId || user.id,
                assignToUserId: '',
                assignToRoleCode: user.role,
                wfRequestId,
                processTypeCode,
            })

            await invalidate()
            showToast(
                t('endorsementWorkspace.releasedToPool', 'Released to pool'),
                'success'
            )
            return true
        } catch {
            showToast(
                t(
                    'endorsementWorkspace.releaseError',
                    'Failed to release to pool'
                ),
                'error'
            )
            return false
        }
    }

    // Handle release to pool from MyQueue row button
    const handleReleaseToPool = async (
        endorsementId: string,
        wfRequestId?: number,
        processTypeCode?: string
    ) => {
        setReleasingEndorsementId(endorsementId)
        await releaseToPool(
            endorsementId,
            wfRequestId,
            undefined,
            processTypeCode
        )
        setReleasingEndorsementId(null)
    }

    // Handle refresh
    const handleRefresh = async () => {
        await invalidate()
        showToast(
            t('endorsementWorkspace.refreshed', 'Data refreshed'),
            'success'
        )
    }

    // Fetch team member's endorsements when modal opens
    const fetchTeamMemberEndorsements = useCallback(
        async (memberId: string) => {
            if (!user?.role) return

            setIsLoadingTeamMemberEndorsements(true)
            setTeamMemberEndorsements([])
            try {
                const memberEndorsements = await getWorkspaceEndorsements({
                    usertype: 'wf',
                    workspacefilter: 'mytasks',
                    wfrolecode: user.role,
                    wfuserid: memberId,
                })
                setTeamMemberEndorsements(
                    memberEndorsements.map(mapApiEndorsementToItem)
                )
            } catch {
                setTeamMemberEndorsements([])
            } finally {
                setIsLoadingTeamMemberEndorsements(false)
            }
        },
        [user?.role]
    )

    // Handle opening team member modal
    const handleOpenTeamMemberModal = (member: WorkspaceTeamMember) => {
        setSelectedTeamMember(member)
        setShowTeamMemberModal(true)
        fetchTeamMemberEndorsements(member.id)
    }

    // Handle assign endorsement
    const handleAssign = (
        endorsementId: string,
        wfRequestId?: number,
        processTypeCode?: string
    ) => {
        setSelectedEndorsement(endorsementId)
        setSelectedWfRequestId(wfRequestId)
        setSelectedProcessTypeCode(processTypeCode)
        setExcludeFromAssign(null)
        setShowAssignModal(true)
    }

    // Handle assign modal submit
    const handleAssignSubmit = async () => {
        if (!selectedEndorsement || !user?.id || !selectedMember) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user.id

        if (!selectedWfRequestId) {
            showToast(
                t(
                    'endorsementWorkspace.missingWfRequestId',
                    'Workflow request ID is missing'
                ),
                'error'
            )
            setIsAssigning(false)
            return
        }

        try {
            await saveEndorsementAssignment({
                endorsementId: selectedEndorsement,
                userId: effectiveUserId,
                assignToUserId: selectedMember,
                assignToRoleCode: userRole,
                wfRequestId: selectedWfRequestId,
                processTypeCode: selectedProcessTypeCode,
            })

            await invalidate()
            showToast(
                t(
                    'endorsementWorkspace.assignedSuccess',
                    'Endorsement assigned'
                ),
                'success'
            )
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setSelectedProcessTypeCode(undefined)
            setExcludeFromAssign(null)
            // Only refetch if team member modal is still open
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberEndorsements(selectedTeamMember.id)
            }
        } catch {
            showToast(
                t(
                    'endorsementWorkspace.assignError',
                    'Failed to assign endorsement'
                ),
                'error'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Handle assign to self
    const handleAssignToSelf = async () => {
        if (!selectedEndorsement || !user?.id || !user?.role) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user.id

        if (!selectedWfRequestId) {
            showToast(
                t(
                    'endorsementWorkspace.missingWfRequestId',
                    'Workflow request ID is missing'
                ),
                'error'
            )
            setIsAssigning(false)
            return
        }

        try {
            await saveEndorsementAssignment({
                endorsementId: selectedEndorsement,
                userId: effectiveUserId,
                assignToUserId: user.id,
                assignToRoleCode: user.role,
                wfRequestId: selectedWfRequestId,
                processTypeCode: selectedProcessTypeCode,
            })

            await invalidate()
            showToast(
                t(
                    'endorsementWorkspace.assignedSuccess',
                    'Endorsement assigned'
                ),
                'success'
            )
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setSelectedProcessTypeCode(undefined)
            setExcludeFromAssign(null)
            // Only refetch if team member modal is still open
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberEndorsements(selectedTeamMember.id)
            }
        } catch {
            showToast(
                t(
                    'endorsementWorkspace.assignError',
                    'Failed to assign endorsement'
                ),
                'error'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Handle release to pool from modal
    const handleReleaseToPoolFromModal = async () => {
        if (!selectedEndorsement) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user?.id
        const success = await releaseToPool(
            selectedEndorsement,
            selectedWfRequestId,
            effectiveUserId,
            selectedProcessTypeCode
        )

        if (success) {
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setSelectedProcessTypeCode(undefined)
            setExcludeFromAssign(null)
            // Only refetch if team member modal is still open
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberEndorsements(selectedTeamMember.id)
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

    // Render list item
    const renderItem = (endorsement: EndorsementItem, index: number) => {
        const statusOpt = getStatusOption(endorsement.status)
        return (
            <WorkspaceListItem
                key={endorsement.id}
                primaryId={endorsement.id}
                primaryName={endorsement.proposerName}
                typeBadge={
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {endorsement.endorsementTypeName ||
                                getTransactionLabel(
                                    endorsement.endorsementType
                                )}
                        </span>
                        {getFinancialType(endorsement.endorsementType) && (
                            <Badge
                                variant={
                                    getFinancialType(
                                        endorsement.endorsementType
                                    ) === 'FIN'
                                        ? 'warning'
                                        : 'info'
                                }
                                size="xs"
                            >
                                {getFinancialType(
                                    endorsement.endorsementType
                                ) === 'FIN'
                                    ? t(
                                          'endorsements.categories.financial',
                                          'Financial'
                                      )
                                    : t(
                                          'endorsements.categories.nonFinancial',
                                          'Non-Financial'
                                      )}
                            </Badge>
                        )}
                    </div>
                }
                statusBadge={
                    <StatusBadge
                        status={endorsement.status}
                        label={statusOpt?.label || endorsement.statusName}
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
                    />
                }
                secondaryInfo={[
                    { value: `Policy: ${endorsement.policyId}` },
                    {
                        value: `${t('endorsementWorkspace.premium', 'Premium')}: ${formatCurrency(endorsement.premiumImpact)}`,
                    },
                    { value: formatDate(endorsement.date) },
                ]}
                assignmentInfo={{
                    assignedOn: endorsement.assignedOn,
                    assignedBy: endorsement.assignedBy,
                }}
                onIdClick={() =>
                    handleNavigateToDetail(endorsement.id, {
                        wfRequestId: endorsement.wfRequestId,
                        from: activeTab,
                        mode: activeTab === 'my_queue' ? 'review' : 'view',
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
                                    handleAssign(
                                        endorsement.id,
                                        endorsement.wfRequestId,
                                        endorsement.processTypeCode
                                    )
                                }
                            >
                                {t('endorsementWorkspace.assign', 'Assign')}
                            </Button>
                            <Button
                                size="sm"
                                icon={<ChevronRight className="w-4 h-4" />}
                                iconPosition="right"
                                onClick={() =>
                                    handleNavigateToDetail(endorsement.id, {
                                        wfRequestId: endorsement.wfRequestId,
                                        from: 'pool',
                                        mode: 'view',
                                    })
                                }
                            >
                                {t('endorsementWorkspace.review', 'Review')}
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
                                        endorsement.id,
                                        endorsement.wfRequestId,
                                        endorsement.processTypeCode
                                    )
                                }
                                disabled={
                                    releasingEndorsementId === endorsement.id
                                }
                                loading={
                                    releasingEndorsementId === endorsement.id
                                }
                            >
                                {t(
                                    'endorsementWorkspace.sendToPool',
                                    'Release'
                                )}
                            </Button>
                            <Button
                                size="sm"
                                icon={<ChevronRight className="w-4 h-4" />}
                                iconPosition="right"
                                onClick={() =>
                                    handleNavigateToDetail(endorsement.id, {
                                        wfRequestId: endorsement.wfRequestId,
                                        from: 'my_queue',
                                        mode: 'review',
                                    })
                                }
                            >
                                {t('endorsementWorkspace.continue', 'Continue')}
                            </Button>
                        </>
                    )
                }
            />
        )
    }

    // Render team modal item
    const renderTeamModalItem = (endorsement: EndorsementItem) => {
        const statusOpt = getStatusOption(endorsement.status)
        return (
            <div className="flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-primary-600 dark:text-primary-400 text-sm">
                            {endorsement.id}
                        </span>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {endorsement.endorsementTypeName ||
                                getTransactionLabel(
                                    endorsement.endorsementType
                                )}
                        </span>
                        {getFinancialType(endorsement.endorsementType) && (
                            <Badge
                                variant={
                                    getFinancialType(
                                        endorsement.endorsementType
                                    ) === 'FIN'
                                        ? 'warning'
                                        : 'info'
                                }
                                size="xs"
                            >
                                {getFinancialType(
                                    endorsement.endorsementType
                                ) === 'FIN'
                                    ? t(
                                          'endorsements.categories.financial',
                                          'Financial'
                                      )
                                    : t(
                                          'endorsements.categories.nonFinancial',
                                          'Non-Financial'
                                      )}
                            </Badge>
                        )}
                        <StatusBadge
                            status={endorsement.status}
                            label={statusOpt?.label || endorsement.statusName}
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
                        />
                    </div>
                    <p className="text-sm text-gray-900 dark:text-gray-100 font-medium">
                        {endorsement.proposerName}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {endorsement.policyId} |{' '}
                        {formatCurrency(endorsement.premiumImpact)} |{' '}
                        {formatDate(endorsement.date)}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        size="sm"
                        variant="ghost"
                        icon={<Eye className="w-4 h-4" />}
                        onClick={() =>
                            handleNavigateToDetail(endorsement.id, {
                                wfRequestId: endorsement.wfRequestId,
                                from: 'team',
                                mode: 'view',
                            })
                        }
                    >
                        {t('endorsementWorkspace.view', 'View')}
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        icon={<UserPlus className="w-4 h-4" />}
                        onClick={() => {
                            setSelectedEndorsement(endorsement.id)
                            setSelectedWfRequestId(endorsement.wfRequestId)
                            setSelectedProcessTypeCode(
                                endorsement.processTypeCode
                            )
                            setExcludeFromAssign(selectedTeamMember?.id || null)
                            setShowAssignModal(true)
                            setShowTeamMemberModal(false)
                        }}
                    >
                        {t('endorsementWorkspace.reassign', 'Reassign')}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <>
            <WorkspaceLayout
                // Header
                title={t('endorsementWorkspace.title', 'Endorsement Workspace')}
                subtitle={t(
                    'endorsementWorkspace.subtitle',
                    'Manage and process endorsement requests'
                )}
                icon={<FileEdit className="w-6 h-6 text-white" />}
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
                items={paginatedEndorsements}
                isLoading={isLoading}
                renderItem={renderItem}
                emptyStates={{
                    pool: {
                        icon: <Inbox className="w-12 h-12" />,
                        title: t(
                            'endorsementWorkspace.noEndorsementsPool',
                            'No endorsements available in the pool'
                        ),
                    },
                    my_queue: {
                        icon: <Briefcase className="w-12 h-12" />,
                        title: t(
                            'endorsementWorkspace.noEndorsementsQueue',
                            'No endorsements in your queue'
                        ),
                    },
                    team: {
                        icon: <Users className="w-12 h-12" />,
                        title: t(
                            'endorsementWorkspace.noTeamMembers',
                            'No team members found'
                        ),
                    },
                }}
                // Pagination
                pagination={{
                    currentPage,
                    pageSize,
                    totalCount: filteredEndorsements.length,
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
                    'endorsementWorkspace.assignEndorsement',
                    'Assign Endorsement'
                )}
                itemId={selectedEndorsement}
                itemLabel={t('endorsementWorkspace.endorsement', 'endorsement')}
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
                    setTeamMemberEndorsements([])
                }}
                member={selectedTeamMember}
                items={teamMemberEndorsements}
                isLoading={isLoadingTeamMemberEndorsements}
                itemLabel={t(
                    'endorsementWorkspace.endorsements',
                    'endorsements'
                )}
                emptyIcon={<FileEdit className="w-12 h-12" />}
                renderItem={renderTeamModalItem}
            />
        </>
    )
}

export default EndorsementWorkspace
