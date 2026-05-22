/**
 * useEndorsementDetail - Hook for endorsement detail view
 * Mirrors useApplicationDetail pattern with workflow parsing, role awareness, and action handling
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, useMemo, useCallback } from 'react'

import type { ActionResultType } from '@/components/ui/ActionResultModal'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import { useTransactionNames } from '@/hooks/queries/useTransactionNames'
import {
    useSecureParamWithContext,
    useSecureNavigate,
} from '@/hooks/useSecureUrl'
import { useNavigate, useParams } from 'react-router-dom'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { saveReceipt } from '@/modules/banking/services/financialInstrumentsService'
import {
    getEndorsementById,
    saveEndorsementAction,
    submitEndorsement,
} from '@/services/endorsementService'
import {
    fetchLobSubLobMaster,
    getLobDisplay,
    getSubLobDisplay,
} from '@/services/lobService'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import type {
    EndorsementInfoRequired,
    EndorsementWorkflowDetails,
    ISubmitEndorsementResponse,
} from '@/types/endorsement.types'
import type { StpRule } from '@/types/stpRules.types'
import type { PaymentInstrument } from '@/types/financialInstruments.types'
import type { AllowedAction, ParsedWorkflowInfo } from '@/types/workflow.types'
import type { WorkflowFinalStatus } from '@/hooks'
import { findWorkflowForRole } from '@/types/workflow.types'
import { useFormatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'

// Info required for full detail view
const DETAIL_VIEW_INFO: EndorsementInfoRequired = {
    ENDORSEMENTDETAILS: {},
    POLICYDETAILS: {},
    CUSTOMERDETAILS: { BASICDETAILS: {} },
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
        WFREQUESTFLOW: {},
        ALLOWEDACTIONS: {},
    },
    CALCOUTPUTVALUES: {},
    OUTPUTDETAILS: {},
    AUDITDETAILS: {},
    INPUTDETAILS: {},
    RECEIPTS: {},
    ACCOUNTING: {},
    STPDETAILS: {},
}

// Non-editable terminal statuses
const TERMINAL_STATUSES = ['APPR', 'REJT', 'CMPL', 'CNCL']

/**
 * Parse endorsement workflowdetails into ParsedWorkflowInfo[] format
 * The API returns workflowdetails as single object or array
 */
function parseEndorsementWorkflow(
    workflowdetails:
        | EndorsementWorkflowDetails
        | EndorsementWorkflowDetails[]
        | undefined
): ParsedWorkflowInfo[] {
    if (!workflowdetails) return []

    const details = Array.isArray(workflowdetails)
        ? workflowdetails
        : [workflowdetails]

    return details
        .filter((wd) => wd.wfrequestid)
        .map((wd) => ({
            wfrequestid: wd.wfrequestid,
            refnotype: wd.wfrequestmaster.refnotype,
            processtypecode: wd.wfrequestmaster.processtypecode,
            currentStatecode: wd.wfrequestmaster.currentstatecode,
            currentRoles: wd.wfrequestmaster.currentroles,
            status: wd.wfrequestmaster.status,
            lastActionCode: wd.wfrequestmaster.lastactioncode,
            lastActionBy: wd.wfrequestmaster.lastactionbyuserid,
            allowedActions: wd.allowedactions,
        }))
}

export const useEndorsementDetail = () => {
    const goBack = useGoBack('/product/operations/endorsements')
    const { t } = useTranslation()
    const formatDatePref = useFormatDate()
    const queryClient = useQueryClient()
    const { user } = useAuthStore()
    const { showToast } = useUIStore()
    const { navigateSecure } = useSecureNavigate()
    const navigate = useNavigate()
    const rawParams = useParams<{ id?: string }>()

    // Decrypt URL parameter
    const {
        id: decodedId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('id')
    const endorsementId = decodedId !== null ? String(decodedId) : null

    // Get mode from encrypted context
    const mode = context?.mode as string | undefined
    const isViewMode = mode === 'view'
    const isReviewMode = mode === 'review'
    const isOwnerContext = !isViewMode && !isReviewMode
    const wfrequestidFromUrl = context?.wf as number | undefined

    // UI State
    const [activeTab, setActiveTab] = useState('details')
    const [isCommentSidebarOpen, setIsCommentSidebarOpen] = useState(false)
    const [executingActionCode, setExecutingActionCode] = useState<
        string | null
    >(null)
    const [showActionResult, setShowActionResult] = useState(false)
    const [actionResultType, setActionResultType] =
        useState<ActionResultType>('success')

    // Payment + execute step (OPS completing post-UW-approval)
    const [savedReceiptId, setSavedReceiptId] = useState<string | null>(null)
    const [isExecutingEndorsement, setIsExecutingEndorsement] = useState(false)

    // Actions modal (shown when submitEndorsement returns allowedactions)
    const [showActionsModal, setShowActionsModal] = useState(false)
    const [submitEndorsementResponse, setSubmitEndorsementResponse] =
        useState<ISubmitEndorsementResponse | null>(null)

    // Fetch master keywords for status display
    const { data: masterData } = useMasterKeywordOptions([
        'ENDORSEMENTREQUESTSTATUS',
    ])

    // Fetch endorsement details with LOB/SubLOB enrichment
    const {
        data: endorsement,
        isLoading,
        error,
        refetch,
        isFetching,
    } = useQuery({
        queryKey: ['endorsement', 'detail', endorsementId],
        queryFn: async () => {
            const [item, lobData] = await Promise.all([
                getEndorsementById(String(endorsementId), DETAIL_VIEW_INFO),
                queryClient.ensureQueryData({
                    queryKey: queryKeys.lobSubLobMaster.all,
                    queryFn: () => fetchLobSubLobMaster(),
                    ...CACHE_TIMES.STATIC,
                }),
            ])
            if (item && lobData) {
                item.lobname = item.lob
                    ? getLobDisplay(lobData, item.lob)
                    : undefined
                item.sublobname = item.sublob
                    ? getSubLobDisplay(lobData, item.sublob)
                    : undefined
            }
            // Derive amount from calcoutputvalues when DB column is null
            if (item && item.amount == null && item.calcoutputvalues) {
                const calc = item.calcoutputvalues as Record<string, unknown>
                const proRata = calc?.ProRataEndorsementPremium as
                    | Record<string, unknown>
                    | undefined
                const pr = proRata?.PR as Record<string, unknown> | undefined
                const totalPayable = pr?.TOTAL_PAYABLE_PREM as
                    | Record<string, number>
                    | undefined
                const derived = totalPayable?.['0']
                if (derived != null) {
                    item.amount = derived
                }
            }
            return item
        },
        enabled: !!endorsementId && !isDecrypting,
    })

    // Resolve transaction names
    const { getTransactionLabel, getFinancialType } = useTransactionNames(
        endorsement?.transactioncode ? [endorsement.transactioncode] : []
    )

    // Extract customer details
    const customerDetails = useMemo(() => {
        const raw = endorsement as unknown as {
            customerdetails?: {
                basicdetails?: {
                    fullname?: string
                    email?: string
                    mobilenumber?: string
                    address?: string
                }
            }
        }
        return raw?.customerdetails?.basicdetails
    }, [endorsement])

    const customerName =
        customerDetails?.fullname || endorsement?.proposername || '-'

    // Parse submitted form values from inputstring
    const inputDetails = useMemo(() => {
        if (!endorsement?.inputstring) return null
        try {
            return JSON.parse(endorsement.inputstring) as Record<
                string,
                unknown
            >
        } catch {
            return null
        }
    }, [endorsement?.inputstring])

    // Get status option from master data
    const statusOpt = useMemo(() => {
        const options = masterData?.ENDORSEMENTREQUESTSTATUS || []
        return options.find((opt) => opt.value === (endorsement?.status || ''))
    }, [masterData, endorsement?.status])

    // Raw workflow details array for timeline display
    const workflowEntries = useMemo<EndorsementWorkflowDetails[]>(() => {
        if (!endorsement?.workflowdetails) return []
        const raw = Array.isArray(endorsement.workflowdetails)
            ? endorsement.workflowdetails
            : [endorsement.workflowdetails]
        return raw.filter((wd) => wd.wfrequestid)
    }, [endorsement?.workflowdetails])

    // Parse workflow info
    const workflowInfos = useMemo<ParsedWorkflowInfo[]>(() => {
        return parseEndorsementWorkflow(endorsement?.workflowdetails)
    }, [endorsement?.workflowdetails])

    // Find workflow matching user's role
    const userWorkflow = useMemo<ParsedWorkflowInfo | null>(() => {
        // If wfrequestid from URL, try to find that specific workflow
        if (wfrequestidFromUrl) {
            const wf = workflowInfos.find(
                (w) => w.wfrequestid === wfrequestidFromUrl
            )
            if (wf) return wf
        }
        return findWorkflowForRole(workflowInfos, user?.role)
    }, [workflowInfos, user?.role, wfrequestidFromUrl])

    // Parse STP details into flat StpRule list (same logic as ApplicationDetail)
    const stpRulesList = useMemo<StpRule[]>(() => {
        if (!endorsement?.stpdetail || endorsement.stpdetail.length === 0)
            return []
        const rules: StpRule[] = []
        endorsement.stpdetail.forEach((ruleSet) => {
            ruleSet?.ruleresult?.rulegroup?.forEach((group) => {
                group?.validationrules?.forEach((validation) => {
                    if (
                        validation?.errormessage?.includes(
                            'Additional Condition Not Met'
                        )
                    )
                        return
                    rules.push({
                        code: validation?.validationcode ?? '',
                        name: group?.rulegroup?.replace(/_/g, ' ') ?? '',
                        description:
                            validation?.errormessage ||
                            `Validation ${validation?.validationresult ? 'passed' : 'failed'}`,
                        severity: validation?.validationresult
                            ? 'info'
                            : 'error',
                        triggered: true,
                        ruleset: ruleSet?.ruleset ?? '',
                    })
                })
            })
        })
        return rules
    }, [endorsement?.stpdetail])

    // Can edit endorsement (owner or reviewer in my queue, non-terminal status, decision not yet complete)
    // After UW approval (decisioncomplete=CMPL), endorsement should not be editable
    const canEditEndorsement = useMemo(() => {
        if (!endorsement) return false
        if (!isOwnerContext && !isReviewMode) return false
        const isTerminal = TERMINAL_STATUSES.includes(
            endorsement.status?.toUpperCase() || ''
        )
        const decisionDone =
            endorsement.decisioncomplete?.toUpperCase() === 'CMPL'
        return !isTerminal && !decisionDone
    }, [isOwnerContext, isReviewMode, endorsement])

    // Endorsement ready for OPS to complete:
    // - OPS context (owner)
    // - Workflow completed (wfstatus=CMPL) — this already signals UW approval
    // - Issuance process still pending (not yet executed)
    // - Overall endorsement not yet in a terminal status
    const isReadyForCompletion = useMemo(() => {
        if (!isOwnerContext || !endorsement) return false
        const wfComplete = endorsement.wfstatus?.toUpperCase() === 'CMPL'
        const issuancePending =
            endorsement.issuanceprocesscomplete?.toUpperCase() === 'PEND'
        const notTerminal = !TERMINAL_STATUSES.includes(
            endorsement.status?.toUpperCase() || ''
        )
        return wfComplete && issuancePending && notTerminal
    }, [isOwnerContext, endorsement])

    // PRCD action available — check allowedactions across all workflow entries
    // Also guard against terminal statuses (e.g. Completed endorsement still has stale workflow data)
    const canProceedEndorsement = useMemo(() => {
        const notTerminal = !TERMINAL_STATUSES.includes(
            endorsement?.status?.toUpperCase() || ''
        )
        if (!notTerminal) return false
        return workflowEntries.some((wd) =>
            wd.allowedactions?.some((a) => a.actioncode === 'PRCD')
        )
    }, [workflowEntries, endorsement?.status])

    const rawAmount = endorsement?.amount ?? 0
    const completionAmount = useMemo(
        () => Math.round(Math.abs(rawAmount) * 100) / 100,
        [rawAmount]
    )

    // Only positive amounts require payment; zero and negative go directly to execute
    const requiresPayment = isReadyForCompletion && rawAmount > 0

    // Handle workflow action execution
    const handleWorkflowAction = useCallback(
        async (action: AllowedAction) => {
            if (!endorsement || !user?.id || !user?.role || !userWorkflow)
                return

            setExecutingActionCode(action.actioncode)
            try {
                await saveEndorsementAction({
                    endorsementId: endorsement.endorsementid,
                    userId: user.id,
                    roleCode: user.role,
                    actionCode: action.actioncode,
                    wfRequestId: userWorkflow.wfrequestid,
                    processTypeCode: userWorkflow.processtypecode,
                })

                if (action.actioncode === 'REJT') {
                    setActionResultType('rejected')
                } else if (
                    action.actioncode.startsWith('REF') ||
                    action.actioncode.startsWith('SNB')
                ) {
                    setActionResultType('referred')
                } else {
                    setActionResultType('success')
                }

                setShowActionResult(true)

                // Invalidate both workspace list and this detail so data refreshes
                await Promise.all([
                    queryClient.invalidateQueries({
                        queryKey: queryKeys.endorsements.all,
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['endorsement', 'detail', endorsementId],
                    }),
                ])
            } catch (err) {
                logger.error(
                    'EndorsementDetail',
                    'Failed to execute workflow action',
                    err
                )
                showToast(
                    t(
                        'endorsementDetail.actionFailed',
                        'Failed to execute action'
                    ),
                    'error'
                )
            } finally {
                setExecutingActionCode(null)
            }
        },
        [
            endorsement,
            user,
            userWorkflow,
            endorsementId,
            queryClient,
            showToast,
            t,
        ]
    )

    const handleActionResultClose = useCallback(() => {
        setShowActionResult(false)
        goBack()
    }, [goBack])

    const handlePaymentSuccess = useCallback((receiptId: string) => {
        setSavedReceiptId(receiptId)
    }, [])

    const handleExecuteEndorsement = useCallback(async () => {
        if (!endorsement) return
        setIsExecutingEndorsement(true)
        try {
            const response = await submitEndorsement({
                endorsementid: endorsement.endorsementid,
                policyid: endorsement.policyid,
                lob: endorsement.lob,
                sublob: endorsement.sublob,
                transactioncode: endorsement.transactioncode,
                actioncode: 'SBMT',
                userid: user?.id ?? '',
                onlyeligibilitycheck: false,
                effectivedate:
                    endorsement.effectivedate ??
                    new Date().toISOString().split('T')[0],
                request: {},
                executeendorsement: true,
            })

            // If API returns allowed actions, show action selection modal
            if (
                response?.allowedactions &&
                response.allowedactions.length > 0
            ) {
                setSubmitEndorsementResponse(response)
                setShowActionsModal(true)
            } else {
                // No further actions needed — endorsement completed
                setActionResultType('success')
                setShowActionResult(true)
                await Promise.all([
                    queryClient.invalidateQueries({
                        queryKey: queryKeys.endorsements.all,
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['endorsement', 'detail', endorsementId],
                    }),
                ])
            }
        } catch (err) {
            logger.error(
                'EndorsementDetail',
                'Failed to execute endorsement',
                err
            )
            showToast(
                t(
                    'endorsementDetail.executeFailed',
                    'Endorsement execution failed'
                ),
                'error'
            )
        } finally {
            setIsExecutingEndorsement(false)
        }
    }, [endorsement, user, queryClient, showToast, t])

    // Handle action selected from the actions modal (after submit returns allowedactions)
    const handleEndorsementActionSelect = useCallback(
        async (
            actionCode: string,
            _wfRequestId?: number,
            _comment?: string
        ): Promise<WorkflowFinalStatus> => {
            if (!endorsement || !user?.id || !user?.role) {
                return 'IN_PROGRESS'
            }

            // Use wfRequestId from the submit response or from the action parameter
            const wfId =
                _wfRequestId ??
                submitEndorsementResponse?.wfrequestid ??
                undefined ??
                userWorkflow?.wfrequestid

            await saveEndorsementAction({
                endorsementId: endorsement.endorsementid,
                userId: user.id,
                roleCode: user.role,
                actionCode,
                wfRequestId: wfId,
                processTypeCode: userWorkflow?.processtypecode,
            })

            // Invalidate both workspace list and detail data
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: queryKeys.endorsements.all,
                }),
                queryClient.invalidateQueries({
                    queryKey: ['endorsement', 'detail', endorsementId],
                }),
            ])

            if (actionCode === 'APPR' || actionCode === 'PRCD') {
                // Final approval — endorsement completed
                setShowActionsModal(false)
                setActionResultType('success')
                setShowActionResult(true)
                return 'COMPLETE'
            } else if (actionCode === 'REJT') {
                setShowActionsModal(false)
                setActionResultType('rejected')
                setShowActionResult(true)
                return 'REJECTED'
            } else {
                // Referral actions (REF*, SNB*)
                setShowActionsModal(false)
                setActionResultType('referred')
                setShowActionResult(true)
                return 'IN_PROGRESS'
            }
        },
        [
            endorsement,
            endorsementId,
            user,
            submitEndorsementResponse,
            userWorkflow,
            queryClient,
        ]
    )

    const handleSaveReceipt = useCallback(
        async (instrument: string, details: Record<string, string>) => {
            if (!endorsement) return
            try {
                const receipt = await saveReceipt({
                    effectivedate: new Date().toISOString().split('T')[0],
                    receivedamount: completionAmount,
                    instrument: instrument as PaymentInstrument,
                    currencycode: 'INR',
                    companycode: endorsement.companycode ?? '',
                    payerdetails: { payerid: '', payertype: 'CUST' },
                    instrumentdetails: details.referencenumber
                        ? { instrumentno: details.referencenumber }
                        : undefined,
                    sourcedetails: { source: 'DIRECT' },
                    receipts: [
                        {
                            referenceid: {
                                endorsementid: endorsement.endorsementid,
                            },
                            amount: completionAmount,
                            purpose: 'ENDR',
                        },
                    ],
                })
                if (receipt?.receiptid) {
                    handlePaymentSuccess(receipt.receiptid)
                }
            } catch (err) {
                logger.error('EndorsementDetail', 'Failed to save receipt', err)
                showToast(
                    t(
                        'endorsementDetail.receiptFailed',
                        'Failed to save receipt'
                    ),
                    'error'
                )
            }
        },
        [endorsement, completionAmount, handlePaymentSuccess, showToast, t]
    )

    // Navigate to payment page (OPS completing endorsement with amount > 0)
    // Reuse the already-encrypted :id param from the current URL
    const handleNavigateToPayment = useCallback(() => {
        const encryptedId = rawParams.id
        if (!encryptedId) return
        navigate(`/product/operations/endorsements/${encryptedId}/payment`)
    }, [rawParams.id, navigate])

    // Navigate to edit endorsement
    const handleEditEndorsement = useCallback(async () => {
        if (!endorsementId) return
        await navigateSecure(
            '/product/operations/endorsements/initiate',
            endorsementId,
            {
                queryParams: { mode: 'edit' },
            }
        )
    }, [endorsementId, navigateSecure])

    // Navigate to view endorsement (read-only in InitiateEndorsement)
    const handleViewEndorsement = useCallback(async () => {
        if (!endorsementId) return
        await navigateSecure(
            '/product/operations/endorsements/initiate',
            endorsementId,
            {
                queryParams: { mode: 'view' },
            }
        )
    }, [endorsementId, navigateSecure])

    return {
        // Navigation
        goBack,
        endorsementId,
        isViewMode,
        isReviewMode,
        isOwnerContext,

        // Data
        endorsement,
        customerName,
        customerDetails,
        inputDetails,
        statusOpt,
        workflowEntries,
        workflowInfos,
        userWorkflow,
        stpRulesList,
        canEditEndorsement,
        canProceedEndorsement,
        isReadyForCompletion,
        requiresPayment,
        completionAmount,

        // Loading/Error
        isDecrypting,
        isLoading,
        error,
        refetch,
        isFetching,

        // UI State
        activeTab,
        setActiveTab,
        isCommentSidebarOpen,
        setIsCommentSidebarOpen,
        executingActionCode,
        showActionResult,
        actionResultType,
        savedReceiptId,
        isExecutingEndorsement,
        showActionsModal,
        submitEndorsementResponse,

        // Handlers
        handleWorkflowAction,
        handleActionResultClose,
        handleEditEndorsement,
        handleViewEndorsement,
        handleNavigateToPayment,
        handlePaymentSuccess,
        handleSaveReceipt,
        handleExecuteEndorsement,
        handleEndorsementActionSelect,
        closeActionsModal: () => setShowActionsModal(false),

        // Utilities
        getTransactionLabel,
        getFinancialType,
        formatDatePref,
        t,
    }
}
