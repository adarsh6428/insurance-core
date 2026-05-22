/**
 * ServiceRequestDetailView - Service Request Detail & Processing View
 * Full detail view with workflow flow timeline, allowed actions, and processing capabilities
 * Used when clicking "Process" from workspace
 */
import { useQueryClient, useQuery } from '@tanstack/react-query'
import {
    ArrowLeft,
    FileQuestion,
    User,
    Calendar,
    Hash,
    FileText,
    RefreshCw,
    CheckCircle2,
    AlertTriangle,
    Workflow,
    History,
    Tag,
    Briefcase,
    Target,
    Play,
    X,
    MessageSquare,
    MessageCircle,
    Clock,
    Shield,
    GitBranch,
    Pencil,
    ClipboardList,
} from 'lucide-react'
import React, { useState, useCallback } from 'react'
import { useLocation } from 'react-router-dom'

import CommentSection from '@/components/CommentSection'
import {
    TabButton,
    ScrollableTabBar,
    PageLoader,
    InfoRow,
} from '@/components/ui'
import { WorkflowHistoryTimeline } from '@/components/shared/WorkflowHistoryTimeline'
import type { WorkflowInfoItem } from '@/types/workflow.types'
import {
    ActionResultModal,
    type ActionResultType,
} from '@/components/ui/ActionResultModal'
import { StatusBadge, type BadgeVariant } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { Modal } from '@/components/ui/Modal'
import { RelativeDate } from '@/components/ui/RelativeDate'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import { useDecryptedPayload } from '@/hooks/useSecureUrl'
import { ReferenceDetailsCard } from '@/modules/banking/components'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'

import { useFormatDate } from '@/utils/formatters'
import {
    getServiceRequestById,
    saveServiceRequestAction,
    executeWorkflowCompletionTransaction,
    type WorkflowInfo,
    type WorkflowAllowedAction,
    SERVICE_REQUEST_ACTION_CODES,
} from '@modules/banking/services/serviceRequestService'

import { ReviewFormResolver } from './ReviewFormResolver'
import { useServiceRequestReview } from './useServiceRequestReview'

// Tab types
type TabType = 'details' | 'submission' | 'workflow'

// Info required for detail view - includes WFREQUESTFLOW for timeline
const DETAIL_VIEW_INFO = {
    SERVICEDETAILS: {},
    INPUTDETAILS: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
        WFREQUESTFLOW: {},
        ALLOWEDACTIONS: {},
    },
}

// ===== Main Component =====
export const ServiceRequestDetailView: React.FC = () => {
    const location = useLocation()
    // Derive fallback from current route — go to parent listing, not a hardcoded path
    const fallbackPath = location.pathname.includes('service-request-list')
        ? '/banking/service-request-list'
        : '/banking/service-requests'
    const goBack = useGoBack(fallbackPath)
    const { t } = useTranslation()
    const formatDatePref = useFormatDate()
    const queryClient = useQueryClient()
    const { user } = useAuthStore()
    const { showToast } = useUIStore()

    // Decrypt service request ID and navigation context from encrypted URL
    const {
        id: serviceId,
        context: urlContext,
        isLoading: isDecrypting,
    } = useDecryptedPayload('id')
    const isFromPersonalQueue = urlContext?.from === 'my_queue'

    // Fetch master keywords for status and type display
    const { data: masterData } = useMasterKeywordOptions([
        'SERVICEREQUESTSTATUS',
        'TRANSACTIONCODE',
    ])

    // State
    const [activeTab, setActiveTab] = useState<TabType>('details')
    const [isRefreshing, setIsRefreshing] = useState(false)

    // Comment sidebar state
    const [isCommentSidebarOpen, setIsCommentSidebarOpen] = useState(false)

    // Workflow action state
    const [showActionModal, setShowActionModal] = useState(false)
    const [selectedAction, setSelectedAction] =
        useState<WorkflowAllowedAction | null>(null)
    const [actionRemarks, setActionRemarks] = useState('')
    const [isExecutingAction, setIsExecutingAction] = useState(false)
    const [showActionResult, setShowActionResult] = useState(false)
    const [actionResultType, setActionResultType] =
        useState<ActionResultType>('success')

    // Fetch service request details
    const {
        data: serviceRequest,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['serviceRequest', 'detail', serviceId],
        queryFn: () =>
            getServiceRequestById(String(serviceId), DETAIL_VIEW_INFO),
        enabled: !!serviceId && !isDecrypting,
    })

    const { getTransactionLabel } = useTransactionNames(
        serviceRequest?.transactioncode ? [serviceRequest.transactioncode] : []
    )

    // Parse input details
    const inputDetails = React.useMemo(() => {
        if (!serviceRequest?.inputstring) return null
        try {
            return JSON.parse(serviceRequest.inputstring)
        } catch {
            return null
        }
    }, [serviceRequest?.inputstring])

    // Parse reference details
    const referenceDetails = React.useMemo(() => {
        if (!serviceRequest?.referenceid) return null
        try {
            return typeof serviceRequest.referenceid === 'string'
                ? JSON.parse(serviceRequest.referenceid)
                : serviceRequest.referenceid
        } catch {
            return null
        }
    }, [serviceRequest?.referenceid])

    // Get all workflow info entries sorted by lowest wfrequestflowid in each entry (API order is not guaranteed)
    const allWorkflowInfos = React.useMemo<WorkflowInfo[]>(() => {
        if (!serviceRequest?.workflowinfo) return []
        const list = Array.isArray(serviceRequest.workflowinfo)
            ? [...serviceRequest.workflowinfo]
            : [serviceRequest.workflowinfo]
        const getMinFlowId = (wf: WorkflowInfo) => {
            const flows = wf.wfrequestflow
            if (!flows || flows.length === 0) return Infinity
            return Math.min(...flows.map((f) => f.wfrequestflowid))
        }
        return list.sort((a, b) => getMinFlowId(a) - getMinFlowId(b))
    }, [serviceRequest?.workflowinfo])

    // Use the latest (last) workflow entry for current state display
    const workflowInfo: WorkflowInfo | undefined =
        allWorkflowInfos[allWorkflowInfos.length - 1]

    // Extract wfrequestid from wfrequestmaster (backend returns nested structure)
    const wfRequestId = React.useMemo(() => {
        return (
            workflowInfo?.wfrequestmaster?.wfrequestid ||
            workflowInfo?.wfrequestid
        )
    }, [workflowInfo])

    // Get allowed actions from the latest workflow entry
    const allowedActions = React.useMemo<WorkflowAllowedAction[]>(() => {
        // Only the latest workflow entry has relevant allowed actions
        const latest = allWorkflowInfos[allWorkflowInfos.length - 1]
        if (!latest?.allowedactions) return []
        return latest.allowedactions
    }, [allWorkflowInfos])

    // Aggregate workflow flow steps from all workflow entries (sorted by flow id)
    const workflowFlows = React.useMemo<WFRequestFlow[]>(() => {
        const allFlows: WFRequestFlow[] = []
        for (const wf of allWorkflowInfos) {
            if (wf.wfrequestflow) {
                allFlows.push(...wf.wfrequestflow)
            }
        }
        return allFlows.sort(
            (a, b) => (a.wfrequestflowid || 0) - (b.wfrequestflowid || 0)
        )
    }, [allWorkflowInfos])

    // Check if user can take actions — only when viewing from personal queue (my_queue),
    // not from pool or team views where the SR hasn't been assigned to the user yet
    const canTakeAction = React.useMemo(() => {
        if (!user?.role || !serviceRequest) return false
        if (!isFromPersonalQueue) return false
        return allowedActions.length > 0
    }, [user?.role, serviceRequest, allowedActions, isFromPersonalQueue])

    // Edit modal hook
    const {
        isEditAvailable,
        isEditModalOpen,
        openEditModal,
        closeEditModal,
        isSaving,
        handleSaveReview,
    } = useServiceRequestReview({
        serviceRequest,
        canTakeAction,
    })

    // Get status option from master data
    const getStatusOption = useCallback(
        (status: string) => {
            const options = masterData?.SERVICEREQUESTSTATUS || []
            return options.find((opt) => opt.value === status)
        },
        [masterData]
    )

    // Get service type label — prefer transaction name from API, fallback to master keyword label
    const getServiceTypeLabel = useCallback(
        (type: string) => {
            const apiLabel = getTransactionLabel(type)
            if (apiLabel !== type) return apiLabel
            const options = masterData?.TRANSACTIONCODE || []
            const opt = options.find((o) => o.value === type)
            return opt?.label || type
        },
        [masterData, getTransactionLabel]
    )

    // Handle refresh
    const handleRefresh = useCallback(async () => {
        setIsRefreshing(true)
        await refetch()
        setIsRefreshing(false)
    }, [refetch])

    // Open action modal
    const openActionModal = useCallback((action: WorkflowAllowedAction) => {
        setSelectedAction(action)
        setActionRemarks('')
        setShowActionModal(true)
    }, [])

    // Close action modal
    const closeActionModal = useCallback(() => {
        setShowActionModal(false)
        setSelectedAction(null)
        setActionRemarks('')
    }, [])

    // Execute workflow action
    const handleWorkflowAction = useCallback(async () => {
        if (!serviceRequest || !user?.id || !user?.role || !selectedAction)
            return

        setIsExecutingAction(true)
        try {
            const actionResponse = await saveServiceRequestAction({
                serviceRequestId: serviceRequest.serviceid,
                userId: user.id,
                roleCode: user.role,
                actionCode: selectedAction.actioncode,
                wfRequestId,
                remarks: actionRemarks || undefined,
            })

            // Determine result type based on action
            if (
                selectedAction.actioncode ===
                SERVICE_REQUEST_ACTION_CODES.REJECT
            ) {
                setActionResultType('rejected')
            } else if (
                selectedAction.actioncode ===
                SERVICE_REQUEST_ACTION_CODES.APPROVE
            ) {
                setActionResultType('success')
            } else if (selectedAction.actioncode.startsWith('REF')) {
                setActionResultType('referred')
            } else {
                setActionResultType('success')
            }

            setShowActionResult(true)
            closeActionModal()

            // On workflow completion, execute the transaction-specific save API
            if (
                actionResponse[0]?.wfstatus === 'CMPL' &&
                serviceRequest.transactioncode &&
                serviceRequest.inputstring
            ) {
                const completionResult =
                    await executeWorkflowCompletionTransaction(
                        serviceRequest.transactioncode,
                        serviceRequest.inputstring,
                        {
                            serviceid: serviceRequest.serviceid,
                            approvedby: user.id,
                            approvedbyrole: user.role,
                            wfrequestid: String(wfRequestId ?? ''),
                            approvedondate: new Date()
                                .toISOString()
                                .split('T')[0],
                        }
                    )
                if (completionResult) {
                    if (completionResult.isSuccess) {
                        showToast(
                            t(
                                'serviceRequest.transactionCreated',
                                '{{label}} created successfully',
                                {
                                    label: completionResult.entityLabel,
                                }
                            ),
                            'success'
                        )
                    } else {
                        showToast(
                            t(
                                'serviceRequest.transactionFailed',
                                'Failed to create {{label}}: {{error}}',
                                {
                                    label: completionResult.entityLabel,
                                    error:
                                        completionResult.error ||
                                        'Unknown error',
                                }
                            ),
                            'error'
                        )
                    }
                }
            }

            // Invalidate and refetch
            await queryClient.invalidateQueries({
                queryKey: ['serviceRequest'],
            })
            await refetch()
        } catch (err) {
            showToast(
                t('serviceRequest.actionFailed', 'Failed to execute action'),
                'error'
            )
        } finally {
            setIsExecutingAction(false)
        }
    }, [
        serviceRequest,
        user,
        selectedAction,
        wfRequestId,
        actionRemarks,
        queryClient,
        refetch,
        showToast,
        t,
        closeActionModal,
    ])

    // Loading state
    if (isDecrypting || isLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Error state
    if (error || !serviceRequest) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <IconButton
                        variant="outline"
                        size="md"
                        onClick={goBack}
                        icon={<ArrowLeft />}
                        aria-label={t('common.back', 'Back')}
                    />
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t(
                            'serviceRequest.loadError',
                            'Failed to load service request'
                        )}
                    </h1>
                </div>
                <Card className="p-8 text-center">
                    <AlertTriangle className="w-12 h-12 mx-auto text-amber-500 mb-4" />
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">
                        {t(
                            'serviceRequest.loadErrorTitle',
                            'Unable to load service request details'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        {error?.message ||
                            t('common.tryAgain', 'Please try again')}
                    </p>
                    <Button onClick={() => refetch()} icon={<RefreshCw />}>
                        {t('common.retry', 'Retry')}
                    </Button>
                </Card>
            </div>
        )
    }

    const statusOpt = getStatusOption(serviceRequest.status || 'NEEW')
    const wfMaster = workflowInfo?.wfrequestmaster

    const hasActions =
        (canTakeAction && allowedActions.length > 0) ||
        (isEditAvailable && inputDetails)

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
            {/* Premium Header Card */}
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                {/* Top gradient line */}
                <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500 pointer-events-none" />
                <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03] pointer-events-none">
                    <div
                        className="absolute inset-0"
                        style={{
                            backgroundImage:
                                'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                            backgroundSize: '32px 32px',
                        }}
                    />
                </div>
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-secondary-400/10 to-transparent rounded-full blur-2xl pointer-events-none" />

                <div className="relative p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 sm:gap-6">
                        {/* Left side - Title and info */}
                        <div className="flex items-start gap-4">
                            <IconButton
                                variant="outline"
                                size="md"
                                onClick={goBack}
                                icon={<ArrowLeft />}
                                aria-label={t('common.back', 'Back')}
                                className="shrink-0"
                            />
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30">
                                <FileQuestion className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                        {serviceRequest.serviceid}
                                    </h1>
                                    <StatusBadge
                                        status={serviceRequest.status || 'NEEW'}
                                        label={statusOpt?.label}
                                        variant={
                                            statusOpt?.variant as
                                                | BadgeVariant
                                                | undefined
                                        }
                                        backgroundColor={
                                            statusOpt?.backgroundColor
                                        }
                                        textColor={statusOpt?.color}
                                    />
                                    {serviceRequest.wfstatus && (
                                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
                                            WF:{' '}
                                            {getStatusOption(
                                                serviceRequest.wfstatus
                                            )?.label || serviceRequest.wfstatus}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                                        <Tag className="w-4 h-4" />
                                        <span className="text-sm font-medium">
                                            {getServiceTypeLabel(
                                                serviceRequest.transactioncode ||
                                                    ''
                                            )}
                                        </span>
                                    </div>
                                    {inputDetails?.customername && (
                                        <>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                                <User className="w-4 h-4" />
                                                <span className="text-sm">
                                                    {inputDetails.customername}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Calendar className="w-4 h-4" />
                                        <span className="text-sm">
                                            {formatDatePref(
                                                serviceRequest.effectivedate
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right side - Utility only */}
                        <div className="flex items-center gap-1.5 shrink-0">
                            <IconButton
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsCommentSidebarOpen(true)}
                                icon={<MessageSquare className="w-4 h-4" />}
                                aria-label={t(
                                    'serviceRequest.addComment',
                                    'Add Comment'
                                )}
                            />
                            <IconButton
                                variant="ghost"
                                size="sm"
                                onClick={handleRefresh}
                                icon={
                                    <RefreshCw
                                        className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
                                    />
                                }
                                aria-label={t('common.refresh', 'Refresh')}
                            />
                        </div>
                    </div>
                </div>

                {/* Action Bar — separated concern, sits inside the header card but as its own row */}
                {hasActions && (
                    <div className="relative border-t border-slate-200/60 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/50 px-6 py-3">
                        <div className="flex items-center justify-end gap-3">
                            {/* Edit Submission */}
                            {isEditAvailable && inputDetails && (
                                <button
                                    type="button"
                                    onClick={openEditModal}
                                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/20 shadow-xs transition-colors"
                                >
                                    <Pencil className="w-3.5 h-3.5" />
                                    {t(
                                        'serviceRequest.editSubmission',
                                        'Edit Submission'
                                    )}
                                </button>
                            )}

                            {/* Divider between edit and workflow actions */}
                            {isEditAvailable &&
                                inputDetails &&
                                canTakeAction &&
                                allowedActions.length > 0 && (
                                    <div className="w-px h-6 bg-slate-300 dark:bg-slate-600" />
                                )}

                            {/* Workflow Actions — sorted: Approve first, then others, Reject last */}
                            {canTakeAction &&
                                [...allowedActions]
                                    .sort((a, b) => {
                                        const order = (code: string) => {
                                            if (
                                                code ===
                                                SERVICE_REQUEST_ACTION_CODES.APPROVE
                                            )
                                                return 0
                                            if (
                                                code ===
                                                SERVICE_REQUEST_ACTION_CODES.REJECT
                                            )
                                                return 2
                                            return 1
                                        }
                                        return (
                                            order(a.actioncode) -
                                            order(b.actioncode)
                                        )
                                    })
                                    .map((action) => {
                                        const isReject =
                                            action.actioncode ===
                                            SERVICE_REQUEST_ACTION_CODES.REJECT
                                        const isApprove =
                                            action.actioncode ===
                                            SERVICE_REQUEST_ACTION_CODES.APPROVE
                                        return (
                                            <Button
                                                key={action.actioncode}
                                                size="sm"
                                                variant={
                                                    isReject
                                                        ? 'danger'
                                                        : isApprove
                                                          ? 'primary'
                                                          : 'outline'
                                                }
                                                onClick={() =>
                                                    openActionModal(action)
                                                }
                                                icon={
                                                    isReject ? (
                                                        <X className="w-4 h-4" />
                                                    ) : isApprove ? (
                                                        <CheckCircle2 className="w-4 h-4" />
                                                    ) : (
                                                        <Play className="w-4 h-4" />
                                                    )
                                                }
                                                disabled={isExecutingAction}
                                            >
                                                {action.actionname ||
                                                    action.actioncode}
                                            </Button>
                                        )
                                    })}
                        </div>
                    </div>
                )}
            </div>

            {/* Main Content Grid - Two Column Layout */}
            <div className="grid xl:grid-cols-3 gap-6">
                {/* Main Content - Left Column */}
                <div className="xl:col-span-2 space-y-6 min-w-0">
                    {/* Tabs Card */}
                    <Card padding="none" variant="default">
                        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                            <ScrollableTabBar>
                                <TabButton
                                    active={activeTab === 'details'}
                                    onClick={() => setActiveTab('details')}
                                    icon={<FileText className="w-4 h-4" />}
                                    label={t(
                                        'serviceRequest.tabs.details',
                                        'Details'
                                    )}
                                />
                                {inputDetails && (
                                    <TabButton
                                        active={activeTab === 'submission'}
                                        onClick={() =>
                                            setActiveTab('submission')
                                        }
                                        icon={
                                            <ClipboardList className="w-4 h-4" />
                                        }
                                        label={t(
                                            'serviceRequest.tabs.submission',
                                            'Submission'
                                        )}
                                    />
                                )}
                                <TabButton
                                    active={activeTab === 'workflow'}
                                    onClick={() => setActiveTab('workflow')}
                                    icon={<History className="w-4 h-4" />}
                                    label={t(
                                        'serviceRequest.tabs.workflow',
                                        'Workflow'
                                    )}
                                    badge={
                                        workflowFlows.length > 0
                                            ? workflowFlows.length
                                            : undefined
                                    }
                                />
                            </ScrollableTabBar>
                        </div>

                        {/* Tab Content */}
                        <div className="p-6">
                            {activeTab === 'details' && (
                                <div className="space-y-6">
                                    {/* Service Request Details */}
                                    <div>
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-slate-700 flex items-center justify-center">
                                                <FileQuestion className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'serviceRequest.requestDetails',
                                                        'Request Details'
                                                    )}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'serviceRequest.requestDetailsDesc',
                                                        'Core service request information'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-4">
                                            <InfoRow
                                                icon={
                                                    <Hash className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'serviceRequest.serviceId',
                                                    'Service ID'
                                                )}
                                                value={serviceRequest.serviceid}
                                            />
                                            <InfoRow
                                                icon={
                                                    <Tag className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'serviceRequest.type',
                                                    'Type'
                                                )}
                                                value={getServiceTypeLabel(
                                                    serviceRequest.transactioncode ||
                                                        ''
                                                )}
                                            />
                                            <InfoRow
                                                icon={
                                                    <Calendar className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'serviceRequest.effectiveDate',
                                                    'Effective Date'
                                                )}
                                                value={formatDatePref(
                                                    serviceRequest.effectivedate
                                                )}
                                            />
                                            {serviceRequest.completiondate && (
                                                <InfoRow
                                                    icon={
                                                        <CheckCircle2 className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'serviceRequest.completionDate',
                                                        'Completion Date'
                                                    )}
                                                    value={formatDatePref(
                                                        serviceRequest.completiondate
                                                    )}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {/* Reference Details */}
                                    {referenceDetails &&
                                        Object.keys(referenceDetails).length >
                                            0 && (
                                            <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-slate-700 flex items-center justify-center">
                                                        <Briefcase className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                            {t(
                                                                'serviceRequest.referenceDetails',
                                                                'Reference Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                                            {t(
                                                                'serviceRequest.referenceDetailsDesc',
                                                                'Linked references'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    {Object.entries(
                                                        referenceDetails
                                                    ).map(([key, value]) => (
                                                        <InfoRow
                                                            key={key}
                                                            icon={
                                                                <Hash className="w-4 h-4" />
                                                            }
                                                            label={key}
                                                            value={String(
                                                                value
                                                            )}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                </div>
                            )}

                            {/* Submission Tab — read-only form view of submitted data */}
                            {activeTab === 'submission' && inputDetails && (
                                <div className="select-none opacity-90 cursor-not-allowed [&_*]:cursor-not-allowed! [&_input]:pointer-events-none [&_button]:pointer-events-none [&_select]:pointer-events-none [&_textarea]:pointer-events-none [&_a]:pointer-events-none">
                                    <ReviewFormResolver
                                        transactionCode={
                                            serviceRequest.transactioncode || ''
                                        }
                                        reviewData={inputDetails}
                                        onSave={handleSaveReview}
                                        onCancel={() => {}}
                                        isSaving={false}
                                        transactionLabel={getServiceTypeLabel(
                                            serviceRequest.transactioncode || ''
                                        )}
                                        readOnly
                                    />
                                </div>
                            )}

                            {activeTab === 'workflow' && (
                                <div className="space-y-6">
                                    {/* Current Workflow State — latest entry shown prominently */}
                                    {wfMaster && (
                                        <div>
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-slate-700 flex items-center justify-center">
                                                    <Workflow className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                        {t(
                                                            'serviceRequest.workflowState',
                                                            'Workflow State'
                                                        )}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'serviceRequest.workflowStateDesc',
                                                            'Current workflow request details'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="grid md:grid-cols-2 gap-4">
                                                <InfoRow
                                                    icon={
                                                        <Hash className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'serviceRequest.wfRequestId',
                                                        'Request ID'
                                                    )}
                                                    value={String(
                                                        wfMaster.wfrequestid ||
                                                            '—'
                                                    )}
                                                />
                                                <InfoRow
                                                    icon={
                                                        <Target className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'serviceRequest.currentState',
                                                        'Current State'
                                                    )}
                                                    value={
                                                        wfMaster.currentstatecode ||
                                                        '—'
                                                    }
                                                />
                                                <InfoRow
                                                    icon={
                                                        <Tag className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'serviceRequest.wfStatus',
                                                        'Status'
                                                    )}
                                                    value={
                                                        wfMaster.status || '—'
                                                    }
                                                />
                                                {wfMaster.lastactioncode && (
                                                    <InfoRow
                                                        icon={
                                                            <Play className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'serviceRequest.lastAction',
                                                            'Last Action'
                                                        )}
                                                        value={
                                                            wfMaster.lastactioncode
                                                        }
                                                    />
                                                )}
                                                {wfMaster.addeddate && (
                                                    <InfoRow
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'serviceRequest.createdDate',
                                                            'Created'
                                                        )}
                                                        value={
                                                            <RelativeDate
                                                                formattedDate={
                                                                    formatDatePref(
                                                                        wfMaster.addeddate
                                                                    ) || '-'
                                                                }
                                                                rawDate={
                                                                    wfMaster.addeddate
                                                                }
                                                                className="text-left"
                                                            />
                                                        }
                                                    />
                                                )}
                                                {wfMaster.updateddate && (
                                                    <InfoRow
                                                        icon={
                                                            <Clock className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'serviceRequest.lastUpdated',
                                                            'Last Updated'
                                                        )}
                                                        value={
                                                            <RelativeDate
                                                                formattedDate={
                                                                    formatDatePref(
                                                                        wfMaster.updateddate
                                                                    ) || '-'
                                                                }
                                                                rawDate={
                                                                    wfMaster.updateddate
                                                                }
                                                                className="text-left"
                                                            />
                                                        }
                                                    />
                                                )}
                                                {wfMaster.currentroles &&
                                                    wfMaster.currentroles
                                                        .length > 0 && (
                                                        <div className="md:col-span-2">
                                                            <InfoRow
                                                                icon={
                                                                    <Shield className="w-4 h-4" />
                                                                }
                                                                label={t(
                                                                    'serviceRequest.currentRoles',
                                                                    'Current Roles'
                                                                )}
                                                                value={wfMaster.currentroles
                                                                    .map(
                                                                        (r) =>
                                                                            r.rolecode
                                                                    )
                                                                    .join(', ')}
                                                            />
                                                        </div>
                                                    )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Workflow History Timeline — all rounds shown chronologically */}
                                    {allWorkflowInfos.length > 0 && (
                                        <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-slate-700 flex items-center justify-center">
                                                    <GitBranch className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                        {t(
                                                            'serviceRequest.workflowHistory',
                                                            'Workflow History'
                                                        )}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'serviceRequest.workflowHistoryDesc',
                                                            'Complete workflow progression'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <WorkflowHistoryTimeline
                                                entries={
                                                    allWorkflowInfos as unknown as WorkflowInfoItem[]
                                                }
                                            />
                                        </div>
                                    )}

                                    {/* Allowed Actions (from latest workflow entry) */}
                                    {allowedActions.length > 0 && (
                                        <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-slate-700 flex items-center justify-center">
                                                    <Briefcase className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                        {t(
                                                            'serviceRequest.allowedActions',
                                                            'Allowed Actions'
                                                        )}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'serviceRequest.allowedActionsDesc',
                                                            'Available workflow actions'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {[...allowedActions]
                                                    .sort((a, b) => {
                                                        const order = (
                                                            code: string
                                                        ) => {
                                                            if (
                                                                code ===
                                                                SERVICE_REQUEST_ACTION_CODES.APPROVE
                                                            )
                                                                return 0
                                                            if (
                                                                code ===
                                                                SERVICE_REQUEST_ACTION_CODES.REJECT
                                                            )
                                                                return 2
                                                            return 1
                                                        }
                                                        return (
                                                            order(
                                                                a.actioncode
                                                            ) -
                                                            order(b.actioncode)
                                                        )
                                                    })
                                                    .map((action) => {
                                                        const isReject =
                                                            action.actioncode ===
                                                            SERVICE_REQUEST_ACTION_CODES.REJECT
                                                        const isApprove =
                                                            action.actioncode ===
                                                            SERVICE_REQUEST_ACTION_CODES.APPROVE
                                                        return (
                                                            <Button
                                                                key={
                                                                    action.actioncode
                                                                }
                                                                size="sm"
                                                                variant={
                                                                    isReject
                                                                        ? 'danger'
                                                                        : isApprove
                                                                          ? 'primary'
                                                                          : 'outline'
                                                                }
                                                                onClick={() =>
                                                                    openActionModal(
                                                                        action
                                                                    )
                                                                }
                                                                icon={
                                                                    isReject ? (
                                                                        <X className="w-4 h-4" />
                                                                    ) : isApprove ? (
                                                                        <CheckCircle2 className="w-4 h-4" />
                                                                    ) : (
                                                                        <Play className="w-4 h-4" />
                                                                    )
                                                                }
                                                                disabled={
                                                                    isExecutingAction
                                                                }
                                                            >
                                                                {action.actionname ||
                                                                    action.actioncode}
                                                            </Button>
                                                        )
                                                    })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Empty state if no workflow info */}
                                    {allWorkflowInfos.length === 0 && (
                                        <div className="text-center py-8">
                                            <Workflow className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'serviceRequest.noWorkflowInfo',
                                                    'No workflow information available'
                                                )}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </Card>
                </div>

                {/* Sidebar - Right Column */}
                <div className="space-y-6">
                    {/* Quick Info Card */}
                    <Card>
                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">
                            {t('serviceRequest.quickInfo', 'Quick Info')}
                        </h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-start py-2 border-b border-slate-100 dark:border-slate-700">
                                <span className="text-sm text-slate-500">
                                    {t('serviceRequest.date', 'Date')}
                                </span>
                                <RelativeDate
                                    formattedDate={
                                        formatDatePref(
                                            serviceRequest.effectivedate
                                        ) || '-'
                                    }
                                    rawDate={serviceRequest.effectivedate || ''}
                                    className="text-sm font-medium text-slate-800 dark:text-slate-100 text-right"
                                />
                            </div>
                            {wfMaster?.lastactioncode && (
                                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500">
                                        {t(
                                            'serviceRequest.lastAction',
                                            'Last Action'
                                        )}
                                    </span>
                                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                        {wfMaster.lastactioncode}
                                    </span>
                                </div>
                            )}
                            {wfMaster?.currentroles &&
                                wfMaster.currentroles.length > 0 && (
                                    <div className="flex justify-between py-2">
                                        <span className="text-sm text-slate-500">
                                            {t(
                                                'serviceRequest.currentRoles',
                                                'Current Roles'
                                            )}
                                        </span>
                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                            {wfMaster.currentroles
                                                .map((r) => r.rolecode)
                                                .join(', ')}
                                        </span>
                                    </div>
                                )}
                        </div>
                    </Card>

                    {/* Reference Details */}
                    <ReferenceDetailsCard
                        referenceData={serviceRequest.referenceid}
                    />
                </div>
            </div>

            {/* Edit Submission Modal */}
            {isEditAvailable && inputDetails && (
                <Modal
                    isOpen={isEditModalOpen}
                    onClose={closeEditModal}
                    closeOnBackdropClick
                    customHeader={
                        <div className="flex items-center gap-3 px-2 pt-1">
                            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/10 flex items-center justify-center shrink-0">
                                <Pencil className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                    {t(
                                        'serviceRequest.editSubmission',
                                        'Edit Submission'
                                    )}
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {serviceRequest.serviceid} —{' '}
                                    {getServiceTypeLabel(
                                        serviceRequest.transactioncode || ''
                                    )}
                                </p>
                            </div>
                            <IconButton
                                variant="ghost"
                                size="md"
                                icon={<X />}
                                onClick={closeEditModal}
                                aria-label={t('common.close', 'Close')}
                            />
                        </div>
                    }
                    size="3xl"
                    noPaddingBottom
                >
                    <ReviewFormResolver
                        transactionCode={serviceRequest.transactioncode || ''}
                        reviewData={inputDetails}
                        onSave={handleSaveReview}
                        onCancel={closeEditModal}
                        isSaving={isSaving}
                        transactionLabel={getServiceTypeLabel(
                            serviceRequest.transactioncode || ''
                        )}
                    />
                </Modal>
            )}

            {/* Action Confirmation Modal */}
            <Modal
                isOpen={showActionModal}
                onClose={closeActionModal}
                customHeader={
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-500/10 flex items-center justify-center">
                            <Play className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                {selectedAction?.actionname ||
                                    t(
                                        'serviceRequest.confirmAction',
                                        'Confirm Action'
                                    )}
                            </h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {serviceRequest?.serviceid}
                            </p>
                        </div>
                    </div>
                }
                size="md"
            >
                <div className="space-y-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                        {t(
                            'serviceRequest.confirmActionDesc',
                            'Are you sure you want to {{action}} this service request?',
                            {
                                action:
                                    selectedAction?.actionname?.toLowerCase() ||
                                    'process',
                            }
                        )}
                    </p>

                    {/* Remarks Input */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            <div className="flex items-center gap-2">
                                <MessageSquare className="w-4 h-4" />
                                {t('common.remarks', 'Remarks')}
                                {selectedAction?.actioncode ===
                                    SERVICE_REQUEST_ACTION_CODES.REJECT && (
                                    <span className="text-rose-500">*</span>
                                )}
                            </div>
                        </label>
                        <textarea
                            value={actionRemarks}
                            onChange={(e) => setActionRemarks(e.target.value)}
                            placeholder={t(
                                'serviceRequest.remarksPlaceholder',
                                'Enter any comments or remarks...'
                            )}
                            className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                            rows={3}
                        />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <Button
                            variant="outline"
                            onClick={closeActionModal}
                            disabled={isExecutingAction}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant={
                                selectedAction?.actioncode ===
                                SERVICE_REQUEST_ACTION_CODES.REJECT
                                    ? 'danger'
                                    : 'primary'
                            }
                            onClick={handleWorkflowAction}
                            loading={isExecutingAction}
                            icon={
                                selectedAction?.actioncode ===
                                SERVICE_REQUEST_ACTION_CODES.REJECT ? (
                                    <X className="w-4 h-4" />
                                ) : (
                                    <CheckCircle2 className="w-4 h-4" />
                                )
                            }
                        >
                            {selectedAction?.actionname ||
                                t('common.confirm', 'Confirm')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Action Result Modal */}
            <ActionResultModal
                isOpen={showActionResult}
                onClose={() => {
                    setShowActionResult(false)
                    goBack()
                }}
                resultType={actionResultType}
                title={
                    actionResultType === 'success'
                        ? t('serviceRequest.actionSuccess', 'Action Completed')
                        : actionResultType === 'rejected'
                          ? t('serviceRequest.rejected', 'Request Rejected')
                          : t(
                                'serviceRequest.actionCompleted',
                                'Action Completed'
                            )
                }
                message={
                    actionResultType === 'success'
                        ? t(
                              'serviceRequest.actionSuccessMsg',
                              'The service request has been processed successfully.'
                          )
                        : actionResultType === 'rejected'
                          ? t(
                                'serviceRequest.rejectedMsg',
                                'The service request has been rejected.'
                            )
                          : t(
                                'serviceRequest.actionCompletedMsg',
                                'The action has been completed.'
                            )
                }
            />

            {/* Comment Sidebar */}
            {isCommentSidebarOpen && (
                <InformationSidebar
                    isOpen={isCommentSidebarOpen}
                    onClose={() => setIsCommentSidebarOpen(false)}
                    title={t('serviceRequest.comments', 'Comments')}
                    headerIcon={<MessageCircle className="w-4 h-4" />}
                >
                    <CommentSection
                        filterParam={{
                            serviceid: serviceRequest.serviceid,
                        }}
                    />
                </InformationSidebar>
            )}
        </div>
    )
}

export default ServiceRequestDetailView
