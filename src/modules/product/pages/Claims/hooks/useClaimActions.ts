/**
 * useClaimActions - Hook for claim workflow actions (approve, reject, hold, close, assign)
 */
import { useState, useCallback, useMemo } from 'react'
import { useAuthStore } from '@/store'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/i18n'
import {
    saveClaimAction,
    saveClaimAssignment,
    closeClaim,
    saveClaimReserve,
    saveClaimSettlement,
    saveClaimNote,
} from '@/services/claimService'
import type { ClaimNoteType } from '@/services/claimService'

type ActionType = 'approve' | 'reject' | 'hold' | 'close' | 'assign' | null

interface IConfirmationState {
    isOpen: boolean
    action: ActionType
    title: string
    message: string
}

interface IUseClaimActionsReturn {
    isProcessing: boolean
    confirmation: IConfirmationState
    requestAction: (action: ActionType) => void
    confirmAction: (params: IActionParams) => Promise<boolean>
    cancelAction: () => void
    handleSaveReserve: (params: IReserveParams) => Promise<boolean>
    handleSaveSettlement: (params: ISettlementParams) => Promise<boolean>
    handleSaveNote: (params: INoteParams) => Promise<boolean>
}

interface IActionParams {
    claimId: string
    remarks?: string
    approvedAmount?: number
    rejectionReason?: string
    assignTo?: string
    closureReason?: string
}

interface IReserveParams {
    claimId: string
    reserveType: string
    amount: number
    remarks?: string
}

interface ISettlementParams {
    claimId: string
    settlementAmount: number
    deductions?: number
    payeeName: string
    paymentMode: string
    remarks?: string
}

interface INoteParams {
    claimId: string
    noteType: ClaimNoteType
    subject: string
    description: string
}

// ACTION_CONFIG is now computed inside the hook to support i18n (see useClaimActions)

const DEFAULT_CONFIRMATION: IConfirmationState = {
    isOpen: false,
    action: null,
    title: '',
    message: '',
}

const useClaimActions = (): IUseClaimActionsReturn => {
    const { t } = useTranslation()
    const user = useAuthStore((s) => s.user)
    const [isProcessing, setIsProcessing] = useState(false)
    const [confirmation, setConfirmation] =
        useState<IConfirmationState>(DEFAULT_CONFIRMATION)

    const ACTION_CONFIG: Record<string, { title: string; message: string }> =
        useMemo(
            () => ({
                approve: {
                    title: t(
                        'ghi.claimActions.confirm.approveTitle',
                        'Approve Claim'
                    ),
                    message: t(
                        'ghi.claimActions.confirm.approveMessage',
                        'Are you sure you want to approve this claim? This action will move the claim to approved status.'
                    ),
                },
                reject: {
                    title: t(
                        'ghi.claimActions.confirm.rejectTitle',
                        'Reject Claim'
                    ),
                    message: t(
                        'ghi.claimActions.confirm.rejectMessage',
                        'Are you sure you want to reject this claim? Please provide a reason for rejection.'
                    ),
                },
                hold: {
                    title: t(
                        'ghi.claimActions.confirm.holdTitle',
                        'Put Claim on Hold'
                    ),
                    message: t(
                        'ghi.claimActions.confirm.holdMessage',
                        'Are you sure you want to put this claim on hold? Please provide remarks.'
                    ),
                },
                close: {
                    title: t(
                        'ghi.claimActions.confirm.closeTitle',
                        'Close Claim'
                    ),
                    message: t(
                        'ghi.claimActions.confirm.closeMessage',
                        'Are you sure you want to close this claim? This action cannot be easily undone.'
                    ),
                },
                assign: {
                    title: t(
                        'ghi.claimActions.confirm.assignTitle',
                        'Assign Claim'
                    ),
                    message: t(
                        'ghi.claimActions.confirm.assignMessage',
                        'Enter the handler ID to assign this claim to.'
                    ),
                },
            }),
            [t]
        )

    const userId = user?.id || 'CLMH001'
    const roleCode = user?.role || 'CLMH'

    const requestAction = useCallback((action: ActionType) => {
        if (!action) return
        const config = ACTION_CONFIG[action]
        if (config) {
            setConfirmation({
                isOpen: true,
                action,
                title: config.title,
                message: config.message,
            })
        }
    }, [])

    const cancelAction = useCallback(() => {
        setConfirmation(DEFAULT_CONFIRMATION)
    }, [])

    const confirmAction = useCallback(
        async (params: IActionParams): Promise<boolean> => {
            const { action } = confirmation
            if (!action) return false

            setIsProcessing(true)
            try {
                if (action === 'assign' && params.assignTo) {
                    await saveClaimAssignment({
                        claimid: params.claimId,
                        assignedto: params.assignTo,
                        assignedby: userId,
                        remarks: params.remarks,
                    })
                    toast.success(
                        t(
                            'ghi.claimActions.toast.assignSuccess',
                            'Claim assigned successfully'
                        )
                    )
                } else if (action === 'close' && params.closureReason) {
                    await closeClaim({
                        claimid: params.claimId,
                        closurereason: params.closureReason,
                        remarks: params.remarks,
                        userid: userId,
                    })
                    toast.success(
                        t(
                            'ghi.claimActions.toast.closeSuccess',
                            'Claim closed successfully'
                        )
                    )
                } else {
                    const actionCodeMap: Record<string, string> = {
                        approve: 'APPR',
                        reject: 'REJT',
                        hold: 'HOLD',
                    }
                    const actionCode =
                        actionCodeMap[action] || action.toUpperCase()
                    await saveClaimAction({
                        claimid: params.claimId,
                        actioncode: actionCode,
                        userid: userId,
                        rolecode: roleCode,
                        remarks: params.remarks || params.rejectionReason,
                    })
                    toast.success(
                        t(
                            'ghi.claimActions.toast.actionSuccess',
                            'Claim {{action}}ed successfully',
                            { action }
                        )
                    )
                }

                setConfirmation(DEFAULT_CONFIRMATION)
                return true
            } catch (error) {
                logger.error(
                    'useClaimActions',
                    `Failed to ${action} claim`,
                    error
                )
                toast.error(
                    t(
                        'ghi.claimActions.toast.actionFailed',
                        'Failed to {{action}} claim. Please try again.',
                        { action: action || '' }
                    )
                )
                return false
            } finally {
                setIsProcessing(false)
            }
        },
        [confirmation, userId, roleCode]
    )

    const handleSaveReserve = useCallback(
        async (params: IReserveParams): Promise<boolean> => {
            setIsProcessing(true)
            try {
                await saveClaimReserve({
                    claimid: params.claimId,
                    reservetype: params.reserveType,
                    amount: params.amount,
                    remarks: params.remarks,
                    userid: userId,
                })
                toast.success(
                    t(
                        'ghi.claimActions.toast.reserveSuccess',
                        'Reserve updated successfully'
                    )
                )
                return true
            } catch (error) {
                logger.error('useClaimActions', 'Failed to save reserve', error)
                toast.error(
                    t(
                        'ghi.claimActions.toast.reserveFailed',
                        'Failed to update reserve'
                    )
                )
                return false
            } finally {
                setIsProcessing(false)
            }
        },
        [userId]
    )

    const handleSaveSettlement = useCallback(
        async (params: ISettlementParams): Promise<boolean> => {
            setIsProcessing(true)
            try {
                await saveClaimSettlement({
                    claimid: params.claimId,
                    settlementamount: params.settlementAmount,
                    deductions: params.deductions,
                    payeename: params.payeeName,
                    paymentmode: params.paymentMode,
                    remarks: params.remarks,
                    userid: userId,
                })
                toast.success(
                    t(
                        'ghi.claimActions.toast.settlementSuccess',
                        'Settlement submitted for approval'
                    )
                )
                return true
            } catch (error) {
                logger.error(
                    'useClaimActions',
                    'Failed to save settlement',
                    error
                )
                toast.error(
                    t(
                        'ghi.claimActions.toast.settlementFailed',
                        'Failed to submit settlement'
                    )
                )
                return false
            } finally {
                setIsProcessing(false)
            }
        },
        [userId]
    )

    const handleSaveNote = useCallback(
        async (params: INoteParams): Promise<boolean> => {
            setIsProcessing(true)
            try {
                await saveClaimNote({
                    claimid: params.claimId,
                    notetype: params.noteType,
                    subject: params.subject,
                    description: params.description,
                    userid: userId,
                })
                toast.success(
                    t(
                        'ghi.claimActions.toast.noteSuccess',
                        'Note added successfully'
                    )
                )
                return true
            } catch (error) {
                logger.error('useClaimActions', 'Failed to save note', error)
                toast.error(
                    t('ghi.claimActions.toast.noteFailed', 'Failed to add note')
                )
                return false
            } finally {
                setIsProcessing(false)
            }
        },
        [userId]
    )

    return {
        isProcessing,
        confirmation,
        requestAction,
        confirmAction,
        cancelAction,
        handleSaveReserve,
        handleSaveSettlement,
        handleSaveNote,
    }
}

export { useClaimActions }
export type {
    IActionParams,
    IReserveParams,
    ISettlementParams,
    INoteParams,
    ActionType,
}
