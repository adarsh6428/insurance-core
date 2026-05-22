/**
 * usePayoutDetail - Hook for payout detail page
 * Handles data fetching, workflow actions, and state management
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, useMemo, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import type { ActionResultType } from '@/components/ui/ActionResultModal'
import { useTranslation } from '@/context/LanguageContext'
import { useGoBack } from '@/hooks'
import { usePennyDrop } from '@/hooks/queries'
import { useSecureParamWithContext } from '@/hooks/useSecureUrl'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { logger } from '@/utils/logger'
import {
    getPayoutById,
    savePayoutAction,
    getPayoutApprovalStatusLabel,
    getPayoutPaymentStatusLabel,
    type WorkflowAllowedAction,
    type BankDetails,
    PAYOUT_ACTION_CODES,
} from '@modules/banking/services/payoutService'

/** Amount split details for display (dynamic key-value from AMOUNTSPLIT keywords) */
interface AmountSplit {
    entries: Array<{ key: string; amount: number }>
    total: number
}

/** Bank details with verification status - extends service BankDetails */
export interface BankDetailsWithVerification extends BankDetails {
    // Normalized verification status for UI display
    verificationStatus?: 'VERIFIED' | 'FAILED' | 'PENDING' | 'NOT_VERIFIED'
}

export const usePayoutDetail = () => {
    const navigate = useNavigate()
    const goBack = useGoBack('/banking/payouts')
    const [searchParams] = useSearchParams()
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    // Decrypt URL parameter using secure decryption - includes ID and context params
    const {
        id: decodedId,
        context,
        isLoading: isDecrypting,
    } = useSecureParamWithContext('id')
    const payoutId = decodedId !== null ? String(decodedId) : null

    // Get URL params from encrypted context, with fallback to plain query params for backward compatibility
    const mode = (context?.mode as string) || searchParams.get('mode')
    const isViewMode = mode === 'view'
    const isReviewMode = mode === 'review'
    const wfrequestid =
        (context?.wf as number) ||
        (searchParams.get('wf') ? Number(searchParams.get('wf')) : undefined)

    const { user } = useAuthStore()
    const { showToast } = useUIStore()

    // UI State
    const [activeTab, setActiveTab] = useState('details')
    const [isExecutingAction, setIsExecutingAction] = useState(false)
    const [showActionResult, setShowActionResult] = useState(false)
    const [actionResultType, setActionResultType] =
        useState<ActionResultType>('success')
    const [showActionModal, setShowActionModal] = useState(false)
    const [selectedAction, setSelectedAction] =
        useState<WorkflowAllowedAction | null>(null)
    const [actionRemarks, setActionRemarks] = useState('')
    const [verifyingBankIndex, setVerifyingBankIndex] = useState<number | null>(
        null
    )

    // Fetch payout details
    const {
        data: payoutData,
        isLoading,
        isError,
        error,
        refetch,
        isFetching,
    } = useQuery({
        queryKey: queryKeys.payouts.detail(payoutId || ''),
        queryFn: async () => {
            if (!payoutId) return null
            return getPayoutById(payoutId, {
                PAYOUTDETAILS: {},
                PAYEEDETAILS: {
                    BANKDETAILS: {
                        PENNYDROPDETAILS: {},
                    },
                },
                AMOUNTSPLIT: {},
                WORKFLOWDETAILS: {
                    WFREQUESTMASTER: {},
                    ALLOWEDACTIONS: {},
                },
                AUDITDETAILS: {},
            })
        },
        enabled: !!payoutId && !isDecrypting,
        ...CACHE_TIMES.DETAIL,
    })

    // Get allowed actions from workflow details
    const allowedActions = useMemo<WorkflowAllowedAction[]>(() => {
        if (!payoutData?.workflowdetails) return []

        let actions: WorkflowAllowedAction[] = []

        // Handle both array and single object
        const wfDetails = payoutData.workflowdetails
        if (Array.isArray(wfDetails) && wfDetails.length > 0) {
            const activeWf =
                wfDetails.find((wf) => wf.activestatus === true) ||
                wfDetails[wfDetails.length - 1]
            actions = activeWf?.allowedactions || []
        } else if (!Array.isArray(wfDetails)) {
            actions = wfDetails?.allowedactions || []
        }

        // Hide "Refer to L1" action
        return actions.filter(
            (a) => a.actioncode !== PAYOUT_ACTION_CODES.REFER_L1
        )
    }, [payoutData?.workflowdetails])

    // Get current workflow request ID
    const currentWfRequestId = useMemo(() => {
        if (wfrequestid) return wfrequestid

        if (!payoutData?.workflowdetails) return undefined

        const wfDetails = payoutData.workflowdetails
        if (Array.isArray(wfDetails) && wfDetails.length > 0) {
            const activeWf =
                wfDetails.find((wf) => wf.activestatus === true) ||
                wfDetails[wfDetails.length - 1]
            return activeWf?.wfrequestid
        } else if (!Array.isArray(wfDetails)) {
            return wfDetails?.wfrequestid
        }

        return undefined
    }, [payoutData?.workflowdetails, wfrequestid])

    // Check if user can take actions
    const canTakeAction = useMemo(() => {
        if (isViewMode) return false
        if (!user?.role || !payoutData) return false
        return allowedActions.length > 0
    }, [isViewMode, user?.role, payoutData, allowedActions])

    // Handle workflow action execution
    const handleWorkflowAction = useCallback(
        async (action: WorkflowAllowedAction, remarks?: string) => {
            if (!payoutData || !user?.id || !user?.role) return

            setIsExecutingAction(true)
            try {
                await savePayoutAction({
                    payoutId: payoutData.payoutid,
                    userId: user.id,
                    roleCode: user.role,
                    actionCode: action.actioncode,
                    wfRequestId: currentWfRequestId,
                    remarks,
                })

                // Determine result type
                if (action.actioncode === PAYOUT_ACTION_CODES.REJECT) {
                    setActionResultType('rejected')
                } else if (action.actioncode === PAYOUT_ACTION_CODES.APPROVE) {
                    setActionResultType('success')
                } else if (action.actioncode.startsWith('REF')) {
                    setActionResultType('referred')
                } else {
                    setActionResultType('success')
                }

                setShowActionModal(false)
                setActionRemarks('')

                // Reset cache then navigate to payout workspace
                await queryClient.resetQueries({
                    queryKey: queryKeys.payouts.all,
                })
                navigate('/banking/payout-workspace')
            } catch (err) {
                logger.error(
                    'PayoutDetail',
                    'Failed to execute workflow action',
                    err
                )
                showToast(
                    t('payoutDetail.actionFailed', 'Failed to execute action'),
                    'error'
                )
            } finally {
                setIsExecutingAction(false)
            }
        },
        [
            payoutData,
            user,
            currentWfRequestId,
            queryClient,
            refetch,
            showToast,
            t,
        ]
    )

    // Open action modal with selected action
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

    // Submit action from modal
    const submitAction = useCallback(async () => {
        if (!selectedAction) return
        await handleWorkflowAction(selectedAction, actionRemarks)
    }, [selectedAction, actionRemarks, handleWorkflowAction])

    // Handle action result close - navigate to payout workspace pool
    const handleActionResultClose = useCallback(() => {
        setShowActionResult(false)
        navigate('/banking/payout-workspace')
    }, [navigate])

    // Parse payee details
    const payeeDetails = useMemo(() => {
        if (!payoutData?.payeedetails) return null

        const pd = payoutData.payeedetails
        // Normalize bank details to always be an array with verification status
        let bankDetailsArray: BankDetailsWithVerification[] = []
        if (pd.bankdetails) {
            const rawBankDetails = Array.isArray(pd.bankdetails)
                ? pd.bankdetails
                : [pd.bankdetails]
            bankDetailsArray = rawBankDetails
                .map((bank: BankDetails): BankDetailsWithVerification => {
                    // Normalize verification status from API codes to UI-friendly values
                    let verificationStatus: BankDetailsWithVerification['verificationStatus'] =
                        'NOT_VERIFIED'
                    const apiStatus = bank.pennydropdetails?.status
                    if (apiStatus === 'VRFD') verificationStatus = 'VERIFIED'
                    else if (apiStatus === 'FAIL') verificationStatus = 'FAILED'
                    else if (apiStatus === 'PEND')
                        verificationStatus = 'PENDING'
                    else if (apiStatus) verificationStatus = 'NOT_VERIFIED'

                    return {
                        ...bank,
                        verificationStatus,
                    }
                })
                // Sort primary accounts first
                .sort((a, b) => (b.isprimary ? 1 : 0) - (a.isprimary ? 1 : 0))
        }

        return {
            name: pd.payeename || '',
            type: pd.payeetype || '',
            id: pd.payeeid || '',
            paymentMethod: pd.paymentmethod || '',
            bankDetails: bankDetailsArray,
        }
    }, [payoutData?.payeedetails])

    // Parse reference info
    const referenceInfo = useMemo(() => {
        if (!payoutData?.referenceid) return null
        return payoutData.referenceid
    }, [payoutData?.referenceid])

    // Parse amount split from API response (dynamic dictionary)
    const amountSplit = useMemo<AmountSplit | null>(() => {
        if (!payoutData?.amountsplit) return null

        const split = payoutData.amountsplit
        const parseAmount = (val: unknown): number => {
            if (typeof val === 'number') return val
            if (typeof val === 'string') return parseFloat(val) || 0
            return 0
        }

        const entries = Object.entries(split)
            .map(([key, val]) => ({ key, amount: parseAmount(val) }))
            .filter(({ amount }) => amount > 0)

        const total = entries.reduce((sum, { amount }) => sum + amount, 0)

        return entries.length > 0 ? { entries, total } : null
    }, [payoutData?.amountsplit])

    // Get approval status display info
    const approvalStatusInfo = useMemo(() => {
        const status = payoutData?.approvalstatus
        if (!status) return null
        return {
            label: getPayoutApprovalStatusLabel(status),
            variant:
                (
                    {
                        DRFT: 'default',
                        APPR: 'success',
                        REJT: 'danger',
                        HOLD: 'warning',
                        ESCL: 'warning',
                    } as Record<string, string>
                )[status] || 'default',
        }
    }, [payoutData?.approvalstatus])

    // Get payment status display info
    const paymentStatusInfo = useMemo(() => {
        const status = payoutData?.paymentstatus
        if (!status) return null
        return {
            label: getPayoutPaymentStatusLabel(status),
            variant:
                (
                    {
                        DRFT: 'default',
                        NA: 'default',
                        PYIP: 'primary',
                        PAID: 'success',
                        BREJ: 'danger',
                        PFAL: 'danger',
                        REIS: 'warning',
                    } as Record<string, string>
                )[status] || 'default',
        }
    }, [payoutData?.paymentstatus])

    // Penny drop verification using common hook
    const { verify: pennyDropVerify } = usePennyDrop()

    const verifyBankAccount = useCallback(
        async (bankIndex: number) => {
            if (!payeeDetails || !payeeDetails.bankDetails[bankIndex]) return

            const bank = payeeDetails.bankDetails[bankIndex]
            setVerifyingBankIndex(bankIndex)

            try {
                logger.info(
                    'PayoutDetail',
                    'Initiating penny drop verification',
                    {
                        accountNumber: bank.accountnumber,
                        ifsc: bank.ifsccode,
                    }
                )

                const result = await pennyDropVerify({
                    accountnumber: bank.accountnumber || '',
                    ifsccode: bank.ifsccode || '',
                    bankname: bank.bankname,
                    branchname: bank.branchname,
                })

                if (result?.status === 'VRFD') {
                    showToast(
                        t(
                            'payoutDetail.verificationSuccess',
                            'Bank account verified successfully'
                        ),
                        'success'
                    )
                } else {
                    showToast(
                        t(
                            'payoutDetail.verificationFailed',
                            'Bank account verification failed. Please check account details.'
                        ),
                        'error'
                    )
                }

                // Refetch to get updated verification status
                await refetch()
            } catch (err) {
                logger.error(
                    'PayoutDetail',
                    'Penny drop verification failed',
                    err
                )
                showToast(
                    t(
                        'payoutDetail.verificationError',
                        'Failed to verify bank account'
                    ),
                    'error'
                )
            } finally {
                setVerifyingBankIndex(null)
            }
        },
        [payeeDetails, pennyDropVerify, showToast, t, refetch]
    )

    return {
        // Navigation
        navigate,
        goBack,
        payoutId,
        isViewMode,
        isReviewMode,

        // Data
        payoutData,
        payeeDetails,
        amountSplit,
        referenceInfo,
        approvalStatusInfo,
        paymentStatusInfo,
        allowedActions,
        currentWfRequestId,

        // Loading/Error states
        isDecrypting,
        isLoading,
        isError,
        error,
        isFetching,
        refetch,

        // UI State
        activeTab,
        setActiveTab,
        isExecutingAction,
        showActionResult,
        actionResultType,
        showActionModal,
        selectedAction,
        actionRemarks,
        setActionRemarks,

        // Permissions
        canTakeAction,

        // Handlers
        handleWorkflowAction,
        openActionModal,
        closeActionModal,
        submitAction,
        handleActionResultClose,
        verifyBankAccount,
        verifyingBankIndex,

        // Translation
        t,
    }
}
