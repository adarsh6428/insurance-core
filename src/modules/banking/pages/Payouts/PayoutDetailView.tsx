/**
 * PayoutDetailView - Payout Detail View with Tabs
 * Design: 2-pane layout similar to ReceiptDetail
 * Tabs: Details, Accounting
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { clsx } from 'clsx'
import {
    ArrowLeft,
    Wallet,
    User,
    Calendar,
    Hash,
    FileText,
    Building2,
    CreditCard,
    Banknote,
    RefreshCw,
    BookOpen,
    Waypoints,
    Clock,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Send,
    Landmark,
    BadgeCheck,
    MessageSquare,
    MessageCircle,
    ShieldCheck,
    RotateCcw,
    PauseCircle,
    ArrowLeftCircle,
} from 'lucide-react'
import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { useSearchParams } from 'react-router-dom'

import CommentSection from '@/components/CommentSection'
import {
    TabButton,
    ScrollableTabBar,
    PageLoader,
    InfoRow,
} from '@/components/ui'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { RHFTextarea } from '@/components/ui/form-inputs/rhf'
import { Modal } from '@/components/ui/Modal'
import { formatCurrency, convertNumberToWords } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useSecureParamWithContext } from '@/hooks/useSecureUrl'
import { queryKeys } from '@/lib/queryClient'
import {
    AccountingEntriesTab,
    StatusManagementTab,
    ReferenceDetailsBlock,
} from '@/modules/banking/components'
import type { StatusCard } from '@/modules/banking/components'
import { formatRefKey } from '@/modules/banking/components/utils/referenceUtils'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { useFormatDate } from '@/utils/formatters'
import {
    getPayoutById,
    getPayoutSourceLabel,
    getPayoutApprovalStatusLabel,
    getPayoutApprovalStatusColor,
    getPayoutPaymentStatusLabel,
    getPayoutPaymentStatusColor,
    savePayoutAction,
    PAYOUT_ACTION_CODES,
    type PayoutInfoRequired,
    type WorkflowAllowedAction,
} from '@modules/banking/services/payoutService'
import {
    payoutActionSchema,
    type PayoutActionFormData,
} from './payoutAction.schema'

// Tab types
type TabType = 'details' | 'payment' | 'status' | 'accounting'

// Info required for detail view
const DETAIL_VIEW_INFO: PayoutInfoRequired = {
    PAYOUTDETAILS: {},
    PAYEEDETAILS: {
        BANKDETAILS: {
            PENNYDROPDETAILS: {},
        },
    },
    AMOUNTSPLIT: {},
    STATUSDETAILS: {},
    PAYMENTDETAILS: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
        ALLOWEDACTIONS: {},
    },
    ACCOUNTING: {},
    SOURCEDETAILS: {},
}

// Action button style helper
const getActionStyle = (actioncode: string) => {
    switch (actioncode) {
        case PAYOUT_ACTION_CODES.APPROVE:
            return {
                icon: <CheckCircle2 className="w-4 h-4" />,
                className:
                    'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600',
            }
        case PAYOUT_ACTION_CODES.REJECT:
            return {
                icon: <XCircle className="w-4 h-4" />,
                className:
                    'border-rose-300 dark:border-rose-600 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-900/20',
            }
        case PAYOUT_ACTION_CODES.HOLD:
            return {
                icon: <PauseCircle className="w-4 h-4" />,
                className:
                    'border-amber-300 dark:border-amber-600 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20',
            }
        case PAYOUT_ACTION_CODES.SEND_BACK:
            return {
                icon: <ArrowLeftCircle className="w-4 h-4" />,
                className:
                    'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50',
            }
        case PAYOUT_ACTION_CODES.REASSIGN:
            return {
                icon: <RotateCcw className="w-4 h-4" />,
                className:
                    'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50',
            }
        default:
            if (actioncode.startsWith('REF')) {
                return {
                    icon: <RotateCcw className="w-4 h-4" />,
                    className:
                        'border-amber-300 dark:border-amber-600 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20',
                }
            }
            return {
                icon: <ShieldCheck className="w-4 h-4" />,
                className:
                    'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300',
            }
    }
}

export const PayoutDetailView: React.FC = () => {
    const goBack = useGoBack('/banking/payouts')
    const { t } = useTranslation()
    const formatDatePref = useFormatDate()
    const [searchParams] = useSearchParams()
    const { user } = useAuthStore()
    const { showToast } = useUIStore()
    const queryClient = useQueryClient()

    // Decrypt payout ID and context from URL (mode, wf are encrypted in context)
    const {
        id: payoutId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('id')

    // Get URL params from encrypted context, with fallback to plain query params
    const mode = (context?.mode as string) || searchParams.get('mode')
    const isViewMode = mode === 'view'
    const urlWfRequestId =
        (context?.wf as number) ||
        (searchParams.get('wf') ? Number(searchParams.get('wf')) : undefined)

    // Fetch master keywords for status and payment method display
    const { data: masterData, getOptions } = useMasterKeywordOptions([
        'PAYOUTSOURCE',
        'PAYMENTMETHOD',
        'PENNYDROPSTATUS',
    ])
    const pennyDropStatusOptions = getOptions('PENNYDROPSTATUS')

    // State
    const [activeTab, setActiveTab] = useState<TabType>('details')
    const [isExecutingAction, setIsExecutingAction] = useState(false)
    const [isCommentSidebarOpen, setIsCommentSidebarOpen] = useState(false)
    const [showActionModal, setShowActionModal] = useState(false)
    const [selectedAction, setSelectedAction] =
        useState<WorkflowAllowedAction | null>(null)

    // RHF for action modal
    const actionForm = useForm<PayoutActionFormData>({
        resolver: zodResolver(payoutActionSchema),
        defaultValues: { remarks: '' },
    })
    const {
        handleSubmit: handleActionSubmit,
        reset: resetActionForm,
        setError: setActionError,
    } = actionForm

    // Reset action form when modal opens
    useEffect(() => {
        if (showActionModal) {
            resetActionForm({ remarks: '' })
        }
    }, [showActionModal, resetActionForm])

    // Fetch payout details
    const {
        data: payout,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.payouts.detail(String(payoutId || '')),
        queryFn: () => getPayoutById(String(payoutId), DETAIL_VIEW_INFO),
        enabled: !!payoutId && !isDecrypting,
    })

    // Extract allowed actions from workflow details for current user's role
    const { allowedActions, currentWfRequestId } = useMemo(() => {
        if (!payout?.workflowdetails)
            return {
                allowedActions: [] as WorkflowAllowedAction[],
                currentWfRequestId: urlWfRequestId,
            }

        const wfDetails = payout.workflowdetails
        const wfArray = Array.isArray(wfDetails) ? wfDetails : [wfDetails]

        // Find workflow entry matching current user's role
        const userRole = user?.role
        const userEntry = wfArray.find(
            (wf) =>
                wf.wfrequestmaster?.currentroles?.some(
                    (r: { rolecode: string }) => r.rolecode === userRole
                ) && (wf.allowedactions?.length ?? 0) > 0
        )

        // Fallback: find any entry with allowed actions
        const activeEntry =
            userEntry ||
            wfArray.find((wf) => (wf.allowedactions?.length ?? 0) > 0)

        const actions = (activeEntry?.allowedactions ||
            []) as WorkflowAllowedAction[]

        return {
            allowedActions: actions.filter(
                (a) => a.actioncode !== PAYOUT_ACTION_CODES.REFER_L1
            ),
            currentWfRequestId: urlWfRequestId || activeEntry?.wfrequestid,
        }
    }, [payout?.workflowdetails, user?.role, urlWfRequestId])

    const canTakeAction = !isViewMode && allowedActions.length > 0

    // Get payment method label from master data
    const getPaymentMethodLabel = useCallback(
        (method: string) => {
            const options = masterData?.PAYMENTMETHOD || []
            const opt = options.find((o) => o.value === method)
            return opt?.label || method
        },
        [masterData]
    )

    // Open action confirmation modal
    const openActionModal = useCallback((action: WorkflowAllowedAction) => {
        setSelectedAction(action)
        setShowActionModal(true)
    }, [])

    // Actions that require remarks
    const REMARKS_REQUIRED_ACTIONS: string[] = [
        PAYOUT_ACTION_CODES.REJECT,
        PAYOUT_ACTION_CODES.HOLD,
        PAYOUT_ACTION_CODES.ESCALATE,
    ]
    const isRemarksRequired = selectedAction
        ? REMARKS_REQUIRED_ACTIONS.includes(selectedAction.actioncode)
        : false

    // Execute workflow action (called via handleSubmit)
    const executeAction = useCallback(
        async (data: PayoutActionFormData) => {
            if (!selectedAction || !payout || !user?.id || !user?.role) return

            // Conditional remarks validation
            if (
                REMARKS_REQUIRED_ACTIONS.includes(selectedAction.actioncode) &&
                !data.remarks.trim()
            ) {
                setActionError('remarks', {
                    message: t(
                        'payoutDetail.remarksRequired',
                        'Remarks are required for this action'
                    ),
                })
                return
            }

            setIsExecutingAction(true)
            try {
                await savePayoutAction({
                    payoutId: payout.payoutid,
                    userId: user.id,
                    roleCode: user.role,
                    actionCode: selectedAction.actioncode,
                    wfRequestId: currentWfRequestId,
                    remarks: data.remarks || undefined,
                })

                showToast(
                    t(
                        'payoutDetail.actionSuccess',
                        `${selectedAction.actionname} completed successfully`
                    ),
                    'success'
                )
                setShowActionModal(false)
                setSelectedAction(null)

                // Invalidate and refetch
                await queryClient.invalidateQueries({
                    queryKey: queryKeys.payouts.all,
                })
                await refetch()
            } catch (err) {
                showToast(
                    t('payoutDetail.actionFailed', 'Failed to execute action'),
                    'error'
                )
            } finally {
                setIsExecutingAction(false)
            }
        },
        [
            selectedAction,
            payout,
            user,
            currentWfRequestId,
            setActionError,
            showToast,
            t,
            queryClient,
            refetch,
        ]
    )

    // Loading state
    if (isDecrypting || isLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Error state
    if (error || !payout) {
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
                        {t('payouts.loadError', 'Failed to load payout')}
                    </h1>
                </div>
                <Card className="p-8 text-center">
                    <AlertTriangle className="w-12 h-12 mx-auto text-amber-500 mb-4" />
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">
                        {t(
                            'payouts.loadErrorTitle',
                            'Unable to load payout details'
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

    const payeeDetails = payout.payeedetails
    const bankDetails = payeeDetails?.bankdetails
    const bankArray = Array.isArray(bankDetails)
        ? bankDetails
        : bankDetails
          ? [bankDetails]
          : []

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
            {/* Premium Header Card */}
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                {/* Top gradient line */}
                <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500 pointer-events-none" />
                {/* Subtle dot pattern */}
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
                {/* Decorative blur */}
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-secondary-400/10 to-transparent rounded-full blur-2xl pointer-events-none" />

                <div className="relative p-4 sm:p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 sm:gap-6">
                        {/* Left side - Title and info */}
                        <div className="flex items-start gap-3 sm:gap-4">
                            <IconButton
                                variant="outline"
                                size="md"
                                onClick={goBack}
                                icon={<ArrowLeft />}
                                aria-label={t('common.back', 'Back')}
                                className="shrink-0"
                            />
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/30">
                                <Wallet className="w-5 h-5 sm:w-6 sm:h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                                    <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                        {payout.payoutid}
                                    </h1>
                                    {payout.approvalstatus && (
                                        <span
                                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${getPayoutApprovalStatusColor(payout.approvalstatus).bg} ${getPayoutApprovalStatusColor(payout.approvalstatus).text} ${getPayoutApprovalStatusColor(payout.approvalstatus).darkBg} ${getPayoutApprovalStatusColor(payout.approvalstatus).darkText}`}
                                        >
                                            {getPayoutApprovalStatusLabel(
                                                payout.approvalstatus
                                            )}
                                        </span>
                                    )}
                                    {payout.paymentstatus &&
                                        payout.paymentstatus !== 'NA' && (
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${getPayoutPaymentStatusColor(payout.paymentstatus).bg} ${getPayoutPaymentStatusColor(payout.paymentstatus).text} ${getPayoutPaymentStatusColor(payout.paymentstatus).darkBg} ${getPayoutPaymentStatusColor(payout.paymentstatus).darkText}`}
                                            >
                                                {getPayoutPaymentStatusLabel(
                                                    payout.paymentstatus
                                                )}
                                            </span>
                                        )}
                                </div>
                                <div className="flex items-center gap-2 sm:gap-3 mt-2 flex-wrap text-xs sm:text-sm">
                                    <div className="flex items-center gap-1 sm:gap-1.5 text-slate-600 dark:text-slate-400">
                                        <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        <span className="font-medium">
                                            {payeeDetails?.payeename || '-'}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="flex items-center gap-1 sm:gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        <span>
                                            {getPayoutSourceLabel(
                                                payout.payoutsource
                                            )}
                                        </span>
                                    </div>
                                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                    <div className="flex items-center gap-1 sm:gap-1.5 text-slate-500 dark:text-slate-400">
                                        <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        <span>
                                            {formatDatePref(
                                                payout.effectivedate
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right side - Actions */}
                        <div className="flex flex-col gap-3 shrink-0">
                            {/* Top row: Utility actions */}
                            <div className="flex items-center justify-end gap-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    icon={<MessageSquare className="w-4 h-4" />}
                                    onClick={() =>
                                        setIsCommentSidebarOpen(true)
                                    }
                                >
                                    <span className="hidden sm:inline">
                                        {t(
                                            'payoutDetail.addComment',
                                            'Add Comment'
                                        )}
                                    </span>
                                </Button>
                            </div>

                            {/* Bottom row: Workflow actions */}
                            {canTakeAction && (
                                <div className="flex items-center justify-end gap-2 flex-wrap">
                                    {/* Referral/subtle actions (ghost) */}
                                    {allowedActions
                                        .filter(
                                            (a) =>
                                                [
                                                    PAYOUT_ACTION_CODES.SEND_BACK,
                                                    PAYOUT_ACTION_CODES.REASSIGN,
                                                    PAYOUT_ACTION_CODES.RETURN_TO_POOL,
                                                ].includes(
                                                    a.actioncode as never
                                                ) ||
                                                a.actioncode.startsWith('REF')
                                        )
                                        .map((action) => (
                                            <Button
                                                key={action.actioncode}
                                                variant="ghost"
                                                size="sm"
                                                icon={
                                                    getActionStyle(
                                                        action.actioncode
                                                    ).icon
                                                }
                                                onClick={() =>
                                                    openActionModal(action)
                                                }
                                                disabled={isExecutingAction}
                                            >
                                                <span className="hidden sm:inline">
                                                    {action.actionname}
                                                </span>
                                            </Button>
                                        ))}
                                    {/* Primary actions (Reject, Hold, Approve - prominent) */}
                                    {allowedActions
                                        .filter(
                                            (a) =>
                                                ![
                                                    PAYOUT_ACTION_CODES.SEND_BACK,
                                                    PAYOUT_ACTION_CODES.REASSIGN,
                                                    PAYOUT_ACTION_CODES.RETURN_TO_POOL,
                                                ].includes(
                                                    a.actioncode as never
                                                ) &&
                                                !a.actioncode.startsWith('REF')
                                        )
                                        .map((action) => {
                                            const style = getActionStyle(
                                                action.actioncode
                                            )
                                            const isPrimary =
                                                action.actioncode ===
                                                PAYOUT_ACTION_CODES.APPROVE
                                            return (
                                                <button
                                                    key={action.actioncode}
                                                    type="button"
                                                    onClick={() =>
                                                        openActionModal(action)
                                                    }
                                                    disabled={isExecutingAction}
                                                    className={clsx(
                                                        'flex items-center justify-center gap-1.5 sm:gap-2',
                                                        'px-2.5 sm:px-4 py-2 rounded-xl',
                                                        'font-semibold text-sm',
                                                        'transition-all duration-200',
                                                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2',
                                                        'disabled:opacity-60 disabled:cursor-not-allowed',
                                                        isPrimary
                                                            ? style.className
                                                            : 'border ' +
                                                                  style.className
                                                    )}
                                                >
                                                    {style.icon}
                                                    <span className="hidden sm:inline">
                                                        {action.actionname}
                                                    </span>
                                                </button>
                                            )
                                        })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid - Two Column Layout */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Main Content - Left Column */}
                <div className="lg:col-span-2 space-y-6 min-w-0">
                    {/* Tabs Card */}
                    <Card padding="none" variant="default">
                        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                            <ScrollableTabBar>
                                <TabButton
                                    active={activeTab === 'details'}
                                    onClick={() => setActiveTab('details')}
                                    icon={<FileText className="w-4 h-4" />}
                                    label={t('payouts.tabs.details', 'Details')}
                                />
                                <TabButton
                                    active={activeTab === 'payment'}
                                    onClick={() => setActiveTab('payment')}
                                    icon={<Banknote className="w-4 h-4" />}
                                    label={t('payouts.tabs.payment', 'Payment')}
                                />
                                <TabButton
                                    active={activeTab === 'accounting'}
                                    onClick={() => setActiveTab('accounting')}
                                    icon={<BookOpen className="w-4 h-4" />}
                                    label={t(
                                        'payouts.tabs.accounting',
                                        'Accounting'
                                    )}
                                />
                                <TabButton
                                    active={activeTab === 'status'}
                                    onClick={() => setActiveTab('status')}
                                    icon={<Waypoints className="w-4 h-4" />}
                                    label={t('payouts.tabs.status', 'Status')}
                                />
                            </ScrollableTabBar>
                        </div>

                        {/* Tab Content */}
                        <div className="p-6">
                            {activeTab === 'details' && (
                                <div className="space-y-6">
                                    {/* Payout Details */}
                                    <div>
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-slate-700 flex items-center justify-center">
                                                <Wallet className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'payouts.payoutDetails',
                                                        'Payout Details'
                                                    )}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'payouts.payoutDetailsDesc',
                                                        'Core payout information'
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
                                                    'payouts.payoutId',
                                                    'Payout ID'
                                                )}
                                                value={payout.payoutid}
                                            />
                                            <InfoRow
                                                icon={
                                                    <Wallet className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'payouts.source',
                                                    'Source'
                                                )}
                                                value={getPayoutSourceLabel(
                                                    payout.payoutsource
                                                )}
                                            />
                                            <InfoRow
                                                icon={
                                                    <Calendar className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'payouts.effectiveDate',
                                                    'Effective Date'
                                                )}
                                                value={formatDatePref(
                                                    payout.effectivedate
                                                )}
                                            />
                                            <InfoRow
                                                icon={
                                                    <CreditCard className="w-4 h-4" />
                                                }
                                                label={t(
                                                    'payouts.currency',
                                                    'Currency'
                                                )}
                                                value={
                                                    payout.currencycode || 'INR'
                                                }
                                            />
                                            {payout.lob && (
                                                <InfoRow
                                                    icon={
                                                        <FileText className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'payouts.lob',
                                                        'LOB'
                                                    )}
                                                    value={payout.lob}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {/* Source Details */}
                                    {payout.sourcedetails &&
                                        Object.keys(payout.sourcedetails)
                                            .length > 0 && (
                                            <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-slate-700 flex items-center justify-center">
                                                        <Send className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                            {t(
                                                                'payouts.sourceDetails',
                                                                'Source Details'
                                                            )}
                                                        </h3>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                                            {t(
                                                                'payouts.sourceDetailsDesc',
                                                                'Origin and source information'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    {Object.entries(
                                                        payout.sourcedetails
                                                    )
                                                        .filter(
                                                            ([, val]) =>
                                                                val != null &&
                                                                val !== ''
                                                        )
                                                        .map(([key, val]) => (
                                                            <InfoRow
                                                                key={key}
                                                                icon={
                                                                    <Hash className="w-4 h-4" />
                                                                }
                                                                label={formatRefKey(
                                                                    key
                                                                )}
                                                                value={String(
                                                                    val
                                                                )}
                                                            />
                                                        ))}
                                                </div>
                                            </div>
                                        )}

                                    {/* Payee Details */}
                                    {payeeDetails && (
                                        <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-slate-700 flex items-center justify-center">
                                                    <User className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                        {t(
                                                            'payouts.payeeDetails',
                                                            'Payee Details'
                                                        )}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'payouts.payeeDetailsDesc',
                                                            'Beneficiary information'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="grid md:grid-cols-2 gap-4">
                                                <InfoRow
                                                    icon={
                                                        <User className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'payouts.payeeName',
                                                        'Payee Name'
                                                    )}
                                                    value={
                                                        payeeDetails.payeename
                                                    }
                                                />
                                                <InfoRow
                                                    icon={
                                                        <Hash className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'payouts.payeeId',
                                                        'Payee ID'
                                                    )}
                                                    value={payeeDetails.payeeid}
                                                />
                                                <InfoRow
                                                    icon={
                                                        <FileText className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'payouts.payeeType',
                                                        'Payee Type'
                                                    )}
                                                    value={
                                                        payeeDetails.payeetype
                                                    }
                                                />
                                                <InfoRow
                                                    icon={
                                                        <Send className="w-4 h-4" />
                                                    }
                                                    label={t(
                                                        'payouts.paymentMethod',
                                                        'Payment Method'
                                                    )}
                                                    value={
                                                        payeeDetails.paymentmethod
                                                            ? getPaymentMethodLabel(
                                                                  payeeDetails.paymentmethod
                                                              )
                                                            : '-'
                                                    }
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Bank Details */}
                                    {bankArray.length > 0 && (
                                        <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-slate-700 flex items-center justify-center">
                                                    <Landmark className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                        {t(
                                                            'payouts.bankDetails',
                                                            'Bank Details'
                                                        )}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'payouts.bankDetailsDesc',
                                                            'Payment destination account'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            {bankArray.map((bank, idx) => (
                                                <div
                                                    key={idx}
                                                    className={clsx(
                                                        'grid md:grid-cols-2 gap-4',
                                                        idx > 0 &&
                                                            'mt-6 pt-6 border-t border-slate-200 dark:border-slate-700'
                                                    )}
                                                >
                                                    <InfoRow
                                                        icon={
                                                            <Landmark className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.bankName',
                                                            'Bank Name'
                                                        )}
                                                        value={bank.bankname}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Hash className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.accountNumber',
                                                            'Account Number'
                                                        )}
                                                        value={
                                                            bank.accountnumber
                                                        }
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Building2 className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.branchName',
                                                            'Branch'
                                                        )}
                                                        value={bank.branchname}
                                                    />
                                                    <InfoRow
                                                        icon={
                                                            <Hash className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.ifscCode',
                                                            'IFSC Code'
                                                        )}
                                                        value={bank.ifsccode?.toUpperCase()}
                                                    />
                                                    {bank.swiftcode && (
                                                        <InfoRow
                                                            icon={
                                                                <Hash className="w-4 h-4" />
                                                            }
                                                            label={t(
                                                                'payouts.swiftCode',
                                                                'SWIFT Code'
                                                            )}
                                                            value={bank.swiftcode?.toUpperCase()}
                                                        />
                                                    )}
                                                    {bank.micrno && (
                                                        <InfoRow
                                                            icon={
                                                                <Hash className="w-4 h-4" />
                                                            }
                                                            label={t(
                                                                'payouts.micrNo',
                                                                'MICR No'
                                                            )}
                                                            value={bank.micrno}
                                                        />
                                                    )}
                                                    <InfoRow
                                                        icon={
                                                            <ShieldCheck className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.isPrimary',
                                                            'Primary Account'
                                                        )}
                                                        value={
                                                            bank.isprimary
                                                                ? t(
                                                                      'common.yes',
                                                                      'Yes'
                                                                  )
                                                                : t(
                                                                      'common.no',
                                                                      'No'
                                                                  )
                                                        }
                                                    />
                                                    {bank.pennydropdetails &&
                                                        bank.pennydropdetails
                                                            .status && (
                                                            <InfoRow
                                                                icon={
                                                                    <BadgeCheck className="w-4 h-4" />
                                                                }
                                                                label={t(
                                                                    'payouts.verificationStatus',
                                                                    'Verification'
                                                                )}
                                                                value={
                                                                    <span
                                                                        className={clsx(
                                                                            'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
                                                                            bank
                                                                                .pennydropdetails
                                                                                .status ===
                                                                                'VRFD' &&
                                                                                'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
                                                                            bank
                                                                                .pennydropdetails
                                                                                .status ===
                                                                                'FAIL' &&
                                                                                'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
                                                                            bank
                                                                                .pennydropdetails
                                                                                .status ===
                                                                                'PEND' &&
                                                                                'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                                                        )}
                                                                    >
                                                                        {bank
                                                                            .pennydropdetails
                                                                            .status ===
                                                                            'VRFD' && (
                                                                            <CheckCircle2 className="w-3 h-3" />
                                                                        )}
                                                                        {bank
                                                                            .pennydropdetails
                                                                            .status ===
                                                                            'FAIL' && (
                                                                            <XCircle className="w-3 h-3" />
                                                                        )}
                                                                        {bank
                                                                            .pennydropdetails
                                                                            .status ===
                                                                            'PEND' && (
                                                                            <Clock className="w-3 h-3" />
                                                                        )}
                                                                        {pennyDropStatusOptions.find(
                                                                            (
                                                                                opt
                                                                            ) =>
                                                                                opt.value ===
                                                                                bank
                                                                                    .pennydropdetails
                                                                                    ?.status
                                                                        )
                                                                            ?.label ||
                                                                            bank
                                                                                .pennydropdetails
                                                                                ?.status}
                                                                    </span>
                                                                }
                                                            />
                                                        )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'payment' && (
                                <div className="space-y-6">
                                    <div>
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-slate-700 flex items-center justify-center">
                                                <Banknote className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                                    {t(
                                                        'payouts.paymentDetails',
                                                        'Payment Details'
                                                    )}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'payouts.paymentDetailsDesc',
                                                        'Payment execution information'
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        {payout.paymentdetails &&
                                        Object.keys(payout.paymentdetails)
                                            .length > 0 ? (
                                            <div className="grid md:grid-cols-2 gap-4">
                                                {payout.paymentdetails
                                                    .utrno && (
                                                    <InfoRow
                                                        icon={
                                                            <Hash className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.utrNo',
                                                            'UTR No'
                                                        )}
                                                        value={
                                                            payout
                                                                .paymentdetails
                                                                .utrno
                                                        }
                                                    />
                                                )}
                                                {payout.paymentdetails
                                                    .receiptid && (
                                                    <InfoRow
                                                        icon={
                                                            <FileText className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.receiptId',
                                                            'Receipt ID'
                                                        )}
                                                        value={
                                                            payout
                                                                .paymentdetails
                                                                .receiptid
                                                        }
                                                    />
                                                )}
                                                {payout.paymentdetails
                                                    .transferdate && (
                                                    <InfoRow
                                                        icon={
                                                            <Calendar className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.transferDate',
                                                            'Transfer Date'
                                                        )}
                                                        value={formatDatePref(
                                                            payout
                                                                .paymentdetails
                                                                .transferdate
                                                        )}
                                                    />
                                                )}
                                                {payout.paymentdetails
                                                    .paymentmethod && (
                                                    <InfoRow
                                                        icon={
                                                            <CreditCard className="w-4 h-4" />
                                                        }
                                                        label={t(
                                                            'payouts.paymentMethod',
                                                            'Payment Method'
                                                        )}
                                                        value={
                                                            payout
                                                                .paymentdetails
                                                                .paymentmethod
                                                                ? getPaymentMethodLabel(
                                                                      payout
                                                                          .paymentdetails
                                                                          .paymentmethod
                                                                  )
                                                                : '-'
                                                        }
                                                    />
                                                )}
                                                {/* Render any additional dynamic fields */}
                                                {Object.entries(
                                                    payout.paymentdetails
                                                )
                                                    .filter(
                                                        ([key]) =>
                                                            ![
                                                                'utrno',
                                                                'receiptid',
                                                                'transferdate',
                                                                'paymentmethod',
                                                            ].includes(key)
                                                    )
                                                    .filter(
                                                        ([, val]) =>
                                                            val != null &&
                                                            val !== ''
                                                    )
                                                    .map(([key, val]) => (
                                                        <InfoRow
                                                            key={key}
                                                            icon={
                                                                <Hash className="w-4 h-4" />
                                                            }
                                                            label={formatRefKey(
                                                                key
                                                            )}
                                                            value={String(val)}
                                                        />
                                                    ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8 text-slate-400 dark:text-slate-500">
                                                <Banknote className="w-10 h-10 mx-auto mb-2 opacity-40" />
                                                <p className="text-sm">
                                                    {t(
                                                        'payouts.noPaymentDetails',
                                                        'No payment details available'
                                                    )}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {activeTab === 'accounting' && (
                                <AccountingEntriesTab
                                    entries={payout?.accounting}
                                    accountsentryids={payout?.accountsentryids}
                                    loading={isLoading}
                                />
                            )}

                            {activeTab === 'status' && (
                                <StatusManagementTab
                                    currentStatus={
                                        payout.approvalstatus || 'DRFT'
                                    }
                                    instrumentType="payout"
                                    statusCards={
                                        [
                                            {
                                                title: t(
                                                    'payouts.approvalStatus',
                                                    'Approval Status'
                                                ),
                                                subtitle: t(
                                                    'payouts.approvalStatusDesc',
                                                    'Workflow and approval lifecycle'
                                                ),
                                                currentStatus:
                                                    payout.approvalstatus ||
                                                    'DRFT',
                                                statusDetails:
                                                    payout.approvalstatusdetails,
                                                getStatusColor:
                                                    getPayoutApprovalStatusColor,
                                                getStatusLabel:
                                                    getPayoutApprovalStatusLabel,
                                                failureStatuses: ['REJT'],
                                                successStatuses: ['APPR'],
                                            },
                                            {
                                                title: t(
                                                    'payouts.paymentStatus',
                                                    'Payment Status'
                                                ),
                                                subtitle: t(
                                                    'payouts.paymentStatusDesc',
                                                    'Payment processing lifecycle'
                                                ),
                                                currentStatus:
                                                    payout.paymentstatus ||
                                                    'NA',
                                                statusDetails:
                                                    payout.paymentstatusdetails,
                                                getStatusColor:
                                                    getPayoutPaymentStatusColor,
                                                getStatusLabel:
                                                    getPayoutPaymentStatusLabel,
                                                failureStatuses: [
                                                    'BREJ',
                                                    'PFAL',
                                                ],
                                                successStatuses: ['PAID'],
                                            },
                                        ] satisfies StatusCard[]
                                    }
                                />
                            )}
                        </div>
                    </Card>
                </div>

                {/* Sidebar - Right Column */}
                <div className="space-y-6">
                    {/* Amount Summary Card */}
                    <Card className="bg-linear-to-br from-primary-600 via-primary-700 to-primary-900 dark:from-primary-700 dark:via-primary-800 dark:to-primary-950 text-white border-0">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
                                <Banknote className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold">
                                    {t(
                                        'payouts.amountSummary',
                                        'Amount Summary'
                                    )}
                                </h3>
                                <p className="text-xs text-white/60">
                                    {payout.currencycode || 'INR'}
                                </p>
                            </div>
                        </div>
                        <div>
                            <div className="text-xs uppercase tracking-wider text-white/50 mb-2">
                                {t('payouts.payoutAmount', 'Payout Amount')}
                            </div>
                            <div className="text-3xl font-bold tracking-tight">
                                {formatCurrency(payout.payoutamount || 0)}
                            </div>
                            {(payout.payoutamount ?? 0) > 0 && (
                                <p className="text-sm text-white/70 mt-1 italic">
                                    {convertNumberToWords(
                                        payout.payoutamount ?? 0,
                                        payout.currencycode || 'INR'
                                    )}
                                </p>
                            )}
                        </div>

                        {/* Amount split if available */}
                        {payout.amountsplit &&
                            Object.keys(payout.amountsplit).length > 0 && (
                                <div className="mt-6 pt-4 border-t border-white/20 space-y-2">
                                    {Object.entries(payout.amountsplit).map(
                                        ([key, value]) => (
                                            <div
                                                key={key}
                                                className="flex justify-between text-sm"
                                            >
                                                <span className="text-white/70 capitalize">
                                                    {key}
                                                </span>
                                                <span className="text-white/90 font-medium">
                                                    {formatCurrency(
                                                        value as number
                                                    )}
                                                </span>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                    </Card>

                    {/* Quick Info Card */}
                    <Card>
                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">
                            {t('payouts.quickInfo', 'Quick Info')}
                        </h3>
                        <div className="space-y-3">
                            {payout.approvalstatus && (
                                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500">
                                        {t(
                                            'payouts.approvalStatus',
                                            'Approval'
                                        )}
                                    </span>
                                    <span
                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getPayoutApprovalStatusColor(payout.approvalstatus).bg} ${getPayoutApprovalStatusColor(payout.approvalstatus).text} ${getPayoutApprovalStatusColor(payout.approvalstatus).darkBg} ${getPayoutApprovalStatusColor(payout.approvalstatus).darkText}`}
                                    >
                                        {getPayoutApprovalStatusLabel(
                                            payout.approvalstatus
                                        )}
                                    </span>
                                </div>
                            )}
                            {payout.paymentstatus && (
                                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                    <span className="text-sm text-slate-500">
                                        {t('payouts.paymentStatus', 'Payment')}
                                    </span>
                                    <span
                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getPayoutPaymentStatusColor(payout.paymentstatus).bg} ${getPayoutPaymentStatusColor(payout.paymentstatus).text} ${getPayoutPaymentStatusColor(payout.paymentstatus).darkBg} ${getPayoutPaymentStatusColor(payout.paymentstatus).darkText}`}
                                    >
                                        {getPayoutPaymentStatusLabel(
                                            payout.paymentstatus
                                        )}
                                    </span>
                                </div>
                            )}
                            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                                <span className="text-sm text-slate-500">
                                    {t('payouts.source', 'Source')}
                                </span>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                    {getPayoutSourceLabel(payout.payoutsource)}
                                </span>
                            </div>
                            <div className="flex justify-between py-2">
                                <span className="text-sm text-slate-500">
                                    {t('payouts.effectiveDate', 'Date')}
                                </span>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                    {formatDatePref(payout.effectivedate)}
                                </span>
                            </div>
                        </div>
                    </Card>

                    {/* Reference Details */}
                    {payout.referenceid &&
                        Object.keys(payout.referenceid).length > 0 && (
                            <ReferenceDetailsBlock
                                referenceData={payout.referenceid}
                                variant="card"
                            />
                        )}
                </div>
            </div>

            {/* Workflow Action Confirmation Modal */}
            <Modal
                isOpen={showActionModal}
                onClose={() => {
                    setShowActionModal(false)
                    setSelectedAction(null)
                }}
                size="md"
                gradientHeader={{
                    icon: <ShieldCheck className="w-5 h-5" />,
                    title:
                        selectedAction?.actionname ||
                        t('payoutDetail.confirmAction', 'Confirm Action'),
                    subtitle: `${t('payoutDetail.payout', 'Payout')} • ${payout.payoutid}`,
                }}
                showCloseButton={false}
            >
                <FormProvider {...actionForm}>
                    <div className="space-y-4">
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            {t(
                                'payoutDetail.confirmActionDesc',
                                'Are you sure you want to {{action}} this payout?',
                                {
                                    action: selectedAction?.actionname?.toLowerCase(),
                                }
                            )}
                        </p>
                        <RHFTextarea
                            name="remarks"
                            label={t('payoutDetail.remarks', 'Remarks')}
                            required={isRemarksRequired}
                            rows={3}
                            placeholder={
                                isRemarksRequired
                                    ? t(
                                          'payoutDetail.enterRemarksRequired',
                                          'Enter remarks (required)'
                                      )
                                    : t(
                                          'payoutDetail.enterRemarks',
                                          'Enter remarks (optional)'
                                      )
                            }
                        />
                        <div className="flex items-center justify-end gap-3 pt-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setShowActionModal(false)
                                    setSelectedAction(null)
                                }}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                size="sm"
                                onClick={handleActionSubmit(executeAction)}
                                loading={isExecutingAction}
                                disabled={isExecutingAction}
                            >
                                {selectedAction?.actionname ||
                                    t('common.confirm', 'Confirm')}
                            </Button>
                        </div>
                    </div>
                </FormProvider>
            </Modal>

            {/* Comment Sidebar */}
            {isCommentSidebarOpen && (
                <InformationSidebar
                    isOpen={isCommentSidebarOpen}
                    onClose={() => setIsCommentSidebarOpen(false)}
                    title={t('nav.messages', 'Comments')}
                    headerIcon={<MessageCircle className="w-4 h-4" />}
                >
                    <CommentSection
                        readOnly={isViewMode}
                        filterParam={{
                            payoutid: payout.payoutid,
                        }}
                    />
                </InformationSidebar>
            )}
        </div>
    )
}

export default PayoutDetailView
