/**
 * NewBusinessWorkspace - Underwriting workspace using shared workspace components
 */
import { useState, useCallback, useMemo } from 'react'
import {
    ClipboardList,
    Briefcase,
    Users,
    ChevronRight,
    Eye,
    UserPlus,
    RotateCcw,
    Activity,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { formatCurrency } from '@/constants/currency'
import {
    getWorkspaceItems,
    saveWfAssignment,
    saveBatchWfAssignment,
    type WorkspaceItem as ServiceWorkspaceItem,
} from '@/services/applicationService'
import { useProductsList, useWorkspaceQuery, type WorkspaceTab } from '@/hooks'
import type { ProductMaster } from '@/services/productService'
import { logger } from '@/utils/logger'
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
    WorkspaceItem,
} from '@/components/workspace'
import { RECORD_STATUS } from '@/constants/status'

// Application item interface extending WorkspaceItem
interface ApplicationItem extends WorkspaceItem {
    quotationid?: string
    quotationgroupid?: string
    lob?: string
    proposalid?: string
    proposername?: string
    customerid?: string
    prospectid?: string
    productid?: number
    productname?: string
    sublob?: string
    suminsured?: number
    totalpremium?: number
    premium?: number
    premiumAmount?: number
    journeystatus?: string
    createddate?: string
    wfrequestid?: number
    wfdetaillevel?: string
}

// Resolve the primary ID from a workspace/application item
const getItemId = (item: ApplicationItem): string =>
    item.quotationid || item.proposalid || item.id || ''

// Map raw workspace API item to ApplicationItem with consistent id/status
const toApplicationItem = (item: ServiceWorkspaceItem): ApplicationItem =>
    ({
        ...item,
        id: item.quotationid || item.proposalid || item.id || '',
        status: item.journeystatus || item.status || RECORD_STATUS.DRAFT,
    }) as ApplicationItem

// Generate team member ID based on role prefix and index
const generateTeamMemberId = (rolePrefix: string, index: number): string => {
    return `${rolePrefix}${String(index + 2).padStart(3, '0')}`
}

// Team members data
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

// Filter options
const STATUS_OPTIONS = [
    { value: '', label: 'All Statuses' },
    { value: RECORD_STATUS.ACTIVE, label: 'Active' },
    { value: RECORD_STATUS.INACTIVE, label: 'Inactive' },
    { value: RECORD_STATUS.DRAFT, label: 'Draft' },
]

export const NewBusinessWorkspace: React.FC = () => {
    const { t } = useTranslation()
    const { user } = useAuthStore()
    const { showToast } = useUIStore()
    const { navigateSecure } = useSecureNavigate()

    // Tab and pagination state
    const [activeTab, setActiveTab] = useState<WorkspaceTabId>('pool')
    const [currentPage, setCurrentPage] = useState(1)
    const pageSize = 10

    // Filter state
    const [filterValues, setFilterValues] = useState<Record<string, string>>({
        search: '',
        status: '',
        dateFrom: '',
        dateTo: '',
        premiumFrom: '',
        premiumTo: '',
    })

    // Assignment modal state
    const [showAssignModal, setShowAssignModal] = useState(false)
    const [selectedApp, setSelectedApp] = useState<string | null>(null)
    const [selectedWfRequestId, setSelectedWfRequestId] = useState<
        number | undefined
    >(undefined)
    const [selectedMember, setSelectedMember] = useState('')
    const [isAssigning, setIsAssigning] = useState(false)
    const [releasingAppId, setReleasingAppId] = useState<string | null>(null)
    const [excludeFromAssign, setExcludeFromAssign] = useState<string | null>(
        null
    )
    const [selectedProposalId, setSelectedProposalId] = useState<
        string | undefined
    >(undefined)
    const [selectedWfDetailLevel, setSelectedWfDetailLevel] = useState<
        string | undefined
    >(undefined)

    // Team member modal state
    const [showTeamMemberModal, setShowTeamMemberModal] = useState(false)
    const [selectedTeamMember, setSelectedTeamMember] =
        useState<WorkspaceTeamMember | null>(null)
    const [teamMemberApplications, setTeamMemberApplications] = useState<
        ApplicationItem[]
    >([])
    const [isLoadingTeamMemberApps, setIsLoadingTeamMemberApps] =
        useState(false)

    // Use TanStack Query for workspace data
    const workspaceQuery = useWorkspaceQuery({
        tab: activeTab as WorkspaceTab,
        pageNumber: currentPage,
        pageSize,
        enabled: activeTab !== 'team',
    })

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

    // Fetch products list for product name lookup
    const { data: products } = useProductsList()

    // Create product name lookup map
    const productNameMap = useMemo(() => {
        const map = new Map<number, string>()
        products?.forEach((p: ProductMaster) => {
            map.set(p.productid, p.productname)
        })
        return map
    }, [products])

    // Helper to get product name by ID
    const getProductName = (
        productId: number | string | undefined,
        fallback: string
    ): string => {
        if (!productId) return fallback
        const id =
            typeof productId === 'string' ? parseInt(productId, 10) : productId
        return productNameMap.get(id) || fallback
    }

    // Navigate to application detail (GHI-aware: routes to GHI UW page if applicable)
    const handleNavigateToApplication = useCallback(
        async (
            appId: string,
            options?: {
                wfrequestid?: number
                from?: string
                mode?: 'view' | 'review'
                lob?: string
                quotationgroupid?: string
                /** Proposal ID — present for MOTO proposal-level items */
                proposalid?: string
            }
        ) => {
            const queryParams: Record<string, string | number> = {}
            if (options?.wfrequestid) queryParams.wf = options.wfrequestid
            if (options?.from) queryParams.from = options.from
            if (options?.mode) queryParams.mode = options.mode
            if (options?.proposalid) queryParams.pid = options.proposalid

            // GHI quotations navigate to the GHI UW review page
            if (options?.lob === 'GHI' && options?.quotationgroupid) {
                await navigateSecure(
                    '/product/ghi/uw',
                    options.quotationgroupid,
                    {
                        queryParams:
                            Object.keys(queryParams).length > 0
                                ? queryParams
                                : undefined,
                    }
                )
                return
            }

            await navigateSecure('/product/application', appId, {
                queryParams:
                    Object.keys(queryParams).length > 0
                        ? queryParams
                        : undefined,
            })
        },
        [navigateSecure]
    )

    // Get workspace items
    const workspaceItems: ApplicationItem[] = (
        workspaceQuery.data?.items || []
    ).map(toApplicationItem)

    // Client-side filtering
    const filteredApps = workspaceItems.filter((app) => {
        const { search, status, dateFrom, dateTo, premiumFrom, premiumTo } =
            filterValues
        const customerName =
            app.proposername || app.customerid || app.prospectid || ''
        const appId = app.quotationid || app.proposalid || ''
        const premium =
            app.totalpremium || app.premium || app.premiumAmount || 0
        const createdDate = app.createddate || app.assignedOn

        if (
            search &&
            !(customerName ?? '')
                .toLowerCase()
                .includes(search.toLowerCase()) &&
            !(appId ?? '').toLowerCase().includes(search.toLowerCase())
        ) {
            return false
        }
        if (status && app.journeystatus !== status && app.status !== status) {
            return false
        }
        // Date range filter
        if (dateFrom && createdDate) {
            const appDate = new Date(createdDate)
            const fromDate = new Date(dateFrom)
            if (appDate < fromDate) return false
        }
        if (dateTo && createdDate) {
            const appDate = new Date(createdDate)
            const toDate = new Date(dateTo)
            toDate.setHours(23, 59, 59, 999)
            if (appDate > toDate) return false
        }
        // Premium range filter
        if (premiumFrom && premium < parseFloat(premiumFrom)) return false
        if (premiumTo && premium > parseFloat(premiumTo)) return false
        return true
    })

    // Find sibling quotations in the same quotation group (excluding the given appId)
    const getSiblingQuotations = useCallback(
        (
            appId: string
        ): Array<{ quotationid: string; wfrequestid?: number }> => {
            const target = workspaceItems.find(
                (item) => getItemId(item) === appId
            )
            const groupId = target?.quotationgroupid
            if (!groupId) return []

            return workspaceItems
                .filter(
                    (item) =>
                        item.quotationgroupid === groupId &&
                        getItemId(item) !== appId
                )
                .map((item) => ({
                    quotationid: getItemId(item),
                    wfrequestid: item.wfrequestid,
                }))
        },
        [workspaceItems]
    )

    // Tab configuration
    const tabs = [
        {
            id: 'pool' as WorkspaceTabId,
            label: t('uwWorkspace.pool'),
            icon: <ClipboardList className="w-4 h-4" />,
        },
        {
            id: 'my_queue' as WorkspaceTabId,
            label: t('uwWorkspace.myQueue'),
            icon: <Briefcase className="w-4 h-4" />,
        },
        {
            id: 'team' as WorkspaceTabId,
            label: t('uwWorkspace.teamView'),
            icon: <Users className="w-4 h-4" />,
        },
    ]

    // Filter configuration
    const filters: WorkspaceFilterField[] = [
        {
            key: 'search',
            type: 'search',
            placeholder: t('uwWorkspace.searchPlaceholder'),
        },
        {
            key: 'status',
            type: 'select',
            options: STATUS_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.value
                    ? t(`status.${opt.value.toLowerCase()}`, opt.label)
                    : t('uwWorkspace.allStatuses', opt.label),
            })),
        },
        {
            key: 'dateFrom',
            type: 'date-range',
            label: t('uwWorkspace.dateRange', 'Date Range'),
            toKey: 'dateTo',
            inSidebar: true,
        },
        {
            key: 'premiumFrom',
            type: 'amount-range',
            label: t('uwWorkspace.premiumRange', 'Premium Range'),
            toKey: 'premiumTo',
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
            premiumFrom: '',
            premiumTo: '',
        }))
    }

    // Tab change handler
    const handleTabChange = (tabId: WorkspaceTabId) => {
        setActiveTab(tabId)
        setCurrentPage(1)
    }

    // Release to pool (group-aware: releases sibling quotations too)
    const releaseToPool = async (
        appId: string,
        wfRequestId?: number,
        userId?: string,
        proposalId?: string,
        wfDetailLevel?: string
    ): Promise<boolean> => {
        if (!user?.id || !user?.role) return false
        const effectiveUser = userId || user.id

        try {
            // Release the primary quotation
            await saveWfAssignment({
                quotationid: appId,
                proposalid: proposalId,
                wfdetaillevel: wfDetailLevel,
                userid: effectiveUser,
                assigntouserid: '',
                assigntorolecode: user.role,
                wfrequestid: wfRequestId,
            })

            // Best-effort: release sibling quotations in the same group
            const siblings = getSiblingQuotations(appId)
            if (siblings.length > 0) {
                try {
                    await saveBatchWfAssignment({
                        userid: effectiveUser,
                        assigntouserid: '',
                        assigntorolecode: user.role,
                        applications: siblings,
                    })
                } catch (siblingError) {
                    logger.error(
                        'UWWorkspace',
                        'Failed to release sibling quotations in group',
                        siblingError
                    )
                }
            }

            showToast(
                t('uwWorkspace.releasedToPool', 'Released to pool'),
                'success'
            )
            return true
        } catch (error) {
            logger.error('UWWorkspace', 'Failed to release to pool', error)
            showToast(
                t('uwWorkspace.releaseError', 'Failed to release to pool'),
                'error'
            )
            return false
        }
    }

    // Handle release to pool from row button
    const handleReleaseToPool = async (
        appId: string,
        wfRequestId?: number,
        proposalId?: string,
        wfDetailLevel?: string
    ) => {
        setReleasingAppId(appId)
        const success = await releaseToPool(
            appId,
            wfRequestId,
            undefined,
            proposalId,
            wfDetailLevel
        )
        if (success) {
            workspaceQuery.invalidateWorkspace()
        }
        setReleasingAppId(null)
    }

    // Handle refresh
    const handleRefresh = () => {
        workspaceQuery.refetch()
    }

    // Fetch team member's applications
    const fetchTeamMemberApplications = useCallback(
        async (memberId: string) => {
            if (!user?.role) return

            setIsLoadingTeamMemberApps(true)
            setTeamMemberApplications([])
            try {
                const response = await getWorkspaceItems({
                    workspacefilter: 'mytasks',
                    wfrolecode: user.role,
                    wfuserid: memberId,
                    pagesize: 50,
                    pagenumber: 1,
                })
                setTeamMemberApplications(
                    (response.data || []).map(toApplicationItem)
                )
            } catch (error) {
                logger.error(
                    'UWWorkspace',
                    'Failed to fetch team member applications',
                    error
                )
                setTeamMemberApplications([])
            } finally {
                setIsLoadingTeamMemberApps(false)
            }
        },
        [user?.role]
    )

    // Handle opening team member modal
    const handleOpenTeamMemberModal = (member: WorkspaceTeamMember) => {
        setSelectedTeamMember(member)
        setShowTeamMemberModal(true)
        fetchTeamMemberApplications(member.id)
    }

    // Handle assign
    const handleAssign = (
        appId: string,
        wfRequestId?: number,
        proposalId?: string,
        wfDetailLevel?: string
    ) => {
        setSelectedApp(appId)
        setSelectedWfRequestId(wfRequestId)
        setSelectedProposalId(proposalId)
        setSelectedWfDetailLevel(wfDetailLevel)
        setExcludeFromAssign(null)
        setShowAssignModal(true)
    }

    // Handle assign submit (group-aware: assigns sibling quotations too)
    const handleAssignSubmit = async () => {
        if (!selectedApp || !user?.id || !selectedMember) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user.id

        try {
            await saveWfAssignment({
                quotationid: selectedApp,
                proposalid: selectedProposalId,
                wfdetaillevel: selectedWfDetailLevel,
                userid: effectiveUserId,
                assigntouserid: selectedMember,
                assigntorolecode: userRole,
                wfrequestid: selectedWfRequestId,
            })

            // Best-effort: assign sibling quotations in the same group
            const siblings = getSiblingQuotations(selectedApp)
            if (siblings.length > 0) {
                try {
                    await saveBatchWfAssignment({
                        userid: effectiveUserId,
                        assigntouserid: selectedMember,
                        assigntorolecode: userRole,
                        applications: siblings,
                    })
                } catch (siblingError) {
                    logger.error(
                        'UWWorkspace',
                        'Failed to assign sibling quotations in group',
                        siblingError
                    )
                }
            }

            showToast(
                t('uwWorkspace.assignedSuccess', 'Application assigned'),
                'success'
            )
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setSelectedProposalId(undefined)
            setSelectedWfDetailLevel(undefined)
            setExcludeFromAssign(null)
            workspaceQuery.invalidateWorkspace()
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberApplications(selectedTeamMember.id)
            }
        } catch (error) {
            logger.error('UWWorkspace', 'Failed to assign application', error)
            showToast(
                t('uwWorkspace.assignError', 'Failed to assign application'),
                'error'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Handle assign to self (group-aware: assigns sibling quotations too)
    const handleAssignToSelf = async () => {
        if (!selectedApp || !user?.id || !user?.role) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user.id

        try {
            await saveWfAssignment({
                quotationid: selectedApp,
                proposalid: selectedProposalId,
                wfdetaillevel: selectedWfDetailLevel,
                userid: effectiveUserId,
                assigntouserid: user.id,
                assigntorolecode: user.role,
                wfrequestid: selectedWfRequestId,
            })

            // Best-effort: assign sibling quotations in the same group
            const siblings = getSiblingQuotations(selectedApp)
            if (siblings.length > 0) {
                try {
                    await saveBatchWfAssignment({
                        userid: effectiveUserId,
                        assigntouserid: user.id,
                        assigntorolecode: user.role,
                        applications: siblings,
                    })
                } catch (siblingError) {
                    logger.error(
                        'UWWorkspace',
                        'Failed to assign sibling quotations in group',
                        siblingError
                    )
                }
            }

            showToast(
                t('uwWorkspace.assignedSuccess', 'Application assigned'),
                'success'
            )
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setSelectedProposalId(undefined)
            setSelectedWfDetailLevel(undefined)
            setExcludeFromAssign(null)
            workspaceQuery.invalidateWorkspace()
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberApplications(selectedTeamMember.id)
            }
        } catch (error) {
            logger.error('UWWorkspace', 'Failed to assign application', error)
            showToast(
                t('uwWorkspace.assignError', 'Failed to assign application'),
                'error'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Handle release from modal
    const handleReleaseToPoolFromModal = async () => {
        if (!selectedApp) return

        setIsAssigning(true)
        const effectiveUserId = selectedTeamMember?.id || user?.id
        const success = await releaseToPool(
            selectedApp,
            selectedWfRequestId,
            effectiveUserId,
            selectedProposalId,
            selectedWfDetailLevel
        )

        if (success) {
            setShowAssignModal(false)
            setSelectedMember('')
            setSelectedWfRequestId(undefined)
            setSelectedProposalId(undefined)
            setSelectedWfDetailLevel(undefined)
            setExcludeFromAssign(null)
            workspaceQuery.invalidateWorkspace()
            if (showTeamMemberModal && selectedTeamMember) {
                fetchTeamMemberApplications(selectedTeamMember.id)
            }
        }
        setIsAssigning(false)
    }

    // Render list item
    const renderItem = (app: ApplicationItem, index: number) => {
        const appId = getItemId(app)
        const customerName =
            app.proposername || app.customerid || app.prospectid || '-'
        const status = app.journeystatus || app.status || RECORD_STATUS.DRAFT
        const sumInsured = app.suminsured || 0
        const premium =
            app.totalpremium || app.premium || app.premiumAmount || 0
        const productName = getProductName(
            app.productid,
            app.productname || app.sublob || '-'
        )
        const wfRequestId = app.wfrequestid
        const lob = app.lob
        const quotationgroupid = app.quotationgroupid

        return (
            <WorkspaceListItem
                key={appId || `item-${index}`}
                primaryId={appId || '-'}
                primaryName={customerName}
                statusBadge={<StatusBadge status={status} />}
                secondaryInfo={[
                    { value: productName },
                    {
                        value: `${t('uwWorkspace.sumInsured')}: ${formatCurrency(sumInsured)}`,
                    },
                    {
                        value: `${t('uwWorkspace.premium')}: ${formatCurrency(premium)}`,
                    },
                ]}
                assignmentInfo={{
                    assignedOn: app.assignedOn,
                    assignedBy: app.assignedBy,
                }}
                onIdClick={() =>
                    handleNavigateToApplication(appId || '', {
                        wfrequestid: wfRequestId,
                        lob,
                        quotationgroupid,
                        proposalid: app.proposalid,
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
                                        appId || '',
                                        wfRequestId,
                                        app.proposalid,
                                        app.wfdetaillevel
                                    )
                                }
                            >
                                {t('uwWorkspace.assign')}
                            </Button>
                            <Button
                                size="sm"
                                icon={<ChevronRight className="w-4 h-4" />}
                                iconPosition="right"
                                onClick={() =>
                                    handleNavigateToApplication(appId || '', {
                                        wfrequestid: wfRequestId,
                                        from: 'pool',
                                        mode: 'view',
                                        lob,
                                        quotationgroupid,
                                        proposalid: app.proposalid,
                                    })
                                }
                            >
                                {t('uwWorkspace.review')}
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
                                        appId || '',
                                        wfRequestId,
                                        app.proposalid,
                                        app.wfdetaillevel
                                    )
                                }
                                disabled={releasingAppId === appId}
                                loading={releasingAppId === appId}
                            >
                                {t('uwWorkspace.sendToPool')}
                            </Button>
                            <Button
                                size="sm"
                                icon={<ChevronRight className="w-4 h-4" />}
                                iconPosition="right"
                                onClick={() =>
                                    handleNavigateToApplication(appId || '', {
                                        wfrequestid: wfRequestId,
                                        from: 'myqueue',
                                        mode: 'review',
                                        lob,
                                        quotationgroupid,
                                        proposalid: app.proposalid,
                                    })
                                }
                            >
                                {t('uwWorkspace.continueReview')}
                            </Button>
                        </>
                    )
                }
            />
        )
    }

    // Render team modal item
    const renderTeamModalItem = (app: ApplicationItem) => {
        const appId = getItemId(app)
        const customerName =
            app.proposername || app.customerid || app.prospectid || '-'
        const status = app.journeystatus || app.status || RECORD_STATUS.DRAFT
        const premium =
            app.totalpremium || app.premium || app.premiumAmount || 0
        const productName = getProductName(
            app.productid,
            app.productname || app.sublob || '-'
        )

        return (
            <div className="flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-primary-600 dark:text-primary-400 text-sm">
                            {appId}
                        </span>
                        <StatusBadge status={status} />
                    </div>
                    <p className="text-sm text-gray-900 dark:text-gray-100 font-medium">
                        {customerName}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {productName} | {formatCurrency(premium)}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        size="sm"
                        variant="ghost"
                        icon={<Eye className="w-4 h-4" />}
                        onClick={() => {
                            handleNavigateToApplication(appId || '', {
                                mode: 'view',
                                lob: app.lob,
                                quotationgroupid: app.quotationgroupid,
                            })
                            setShowTeamMemberModal(false)
                        }}
                    >
                        {t('common.view', 'View')}
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        icon={<UserPlus className="w-4 h-4" />}
                        onClick={() => {
                            setSelectedApp(appId || '')
                            setSelectedWfRequestId(app.wfrequestid)
                            setExcludeFromAssign(selectedTeamMember?.id || null)
                            setShowAssignModal(true)
                            setShowTeamMemberModal(false)
                        }}
                    >
                        {t('uwWorkspace.reassign', 'Reassign')}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <>
            <WorkspaceLayout
                // Header
                title={t('uwWorkspace.title')}
                subtitle={t('uwWorkspace.subtitle')}
                icon={<Activity className="w-6 h-6 text-white" />}
                onRefresh={handleRefresh}
                isFetching={workspaceQuery.isFetching}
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
                items={filteredApps}
                isLoading={workspaceQuery.isLoading}
                renderItem={renderItem}
                emptyStates={{
                    pool: {
                        icon: <ClipboardList className="w-12 h-12" />,
                        title: t('uwWorkspace.noApplicationsPool'),
                    },
                    my_queue: {
                        icon: <Briefcase className="w-12 h-12" />,
                        title: t('uwWorkspace.noApplicationsQueue'),
                    },
                    team: {
                        icon: <Users className="w-12 h-12" />,
                        title: t(
                            'uwWorkspace.noTeamMembers',
                            'No team members found'
                        ),
                    },
                }}
                // Pagination
                pagination={{
                    currentPage,
                    pageSize,
                    totalCount:
                        workspaceQuery.data?.totalCount || filteredApps.length,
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
                title={t('uwWorkspace.assignApplication')}
                itemId={selectedApp}
                itemLabel={t('uwWorkspace.application', 'application')}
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
                    setTeamMemberApplications([])
                }}
                member={selectedTeamMember}
                items={teamMemberApplications}
                isLoading={isLoadingTeamMemberApps}
                itemLabel={t('uwWorkspace.applications', 'applications')}
                emptyIcon={<ClipboardList className="w-12 h-12" />}
                renderItem={renderTeamModalItem}
            />
        </>
    )
}
