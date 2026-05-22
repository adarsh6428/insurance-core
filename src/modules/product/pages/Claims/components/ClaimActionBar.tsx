/**
 * ClaimActionBar - Workflow action buttons with confirmation modals
 */
import React, { useState, useCallback } from 'react'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import {
    CheckCircle,
    XCircle,
    PauseCircle,
    Lock,
    UserPlus,
    FileText,
    Loader2,
    X,
} from 'lucide-react'
import type { ClaimItem, ClaimWorkflowDetails } from '@/services/claimService'
import type { ActionType, IActionParams } from '../hooks/useClaimActions'

interface IClaimActionBarProps {
    claim: ClaimItem
    isProcessing: boolean
    onAction: (action: ActionType) => void
    onConfirm: (params: IActionParams) => Promise<boolean>
    onCancel: () => void
    confirmation: {
        isOpen: boolean
        action: ActionType
        title: string
        message: string
    }
}

const ACTION_BUTTONS: Array<{
    code: string
    action: ActionType
    icon: React.ElementType
    labelKey: string
    fallback: string
    variant: string
}> = [
    {
        code: 'APPROVE',
        action: 'approve',
        icon: CheckCircle,
        labelKey: 'claims.actions.approve',
        fallback: 'Approve',
        variant: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
    {
        code: 'REJECT',
        action: 'reject',
        icon: XCircle,
        labelKey: 'claims.actions.reject',
        fallback: 'Reject',
        variant: 'bg-rose-600 hover:bg-rose-700 text-white',
    },
    {
        code: 'HOLD',
        action: 'hold',
        icon: PauseCircle,
        labelKey: 'claims.actions.hold',
        fallback: 'Hold',
        variant: 'bg-amber-500 hover:bg-amber-600 text-white',
    },
    {
        code: 'CLOSE',
        action: 'close',
        icon: Lock,
        labelKey: 'claims.actions.close',
        fallback: 'Close',
        variant: 'bg-slate-600 hover:bg-slate-700 text-white',
    },
    {
        code: 'ASSIGN',
        action: 'assign',
        icon: UserPlus,
        labelKey: 'claims.actions.assign',
        fallback: 'Assign',
        variant: 'bg-blue-600 hover:bg-blue-700 text-white',
    },
]

const ClaimActionBar: React.FC<IClaimActionBarProps> = ({
    claim,
    isProcessing,
    onAction,
    onConfirm,
    onCancel,
    confirmation,
}) => {
    const { t } = useTranslation()
    const [remarks, setRemarks] = useState('')
    const [approvedAmount, setApprovedAmount] = useState('')
    const [assignTo, setAssignTo] = useState('')

    const wf = claim.workflowdetails as ClaimWorkflowDetails
    const allowedActions = wf?.allowedactions || []
    const allowedCodes = new Set(allowedActions.map((a) => a.actioncode))

    const visibleButtons = ACTION_BUTTONS.filter((btn) =>
        allowedCodes.has(btn.code)
    )

    const handleConfirm = useCallback(async () => {
        const params: IActionParams = {
            claimId: claim.claimid,
            remarks,
        }

        if (confirmation.action === 'approve' && approvedAmount) {
            params.approvedAmount = parseFloat(approvedAmount)
        }
        if (confirmation.action === 'reject') {
            params.rejectionReason = remarks
        }
        if (confirmation.action === 'close') {
            params.closureReason = remarks
        }
        if (confirmation.action === 'assign') {
            params.assignTo = assignTo
        }

        const success = await onConfirm(params)
        if (success) {
            setRemarks('')
            setApprovedAmount('')
            setAssignTo('')
        }
    }, [
        claim.claimid,
        remarks,
        approvedAmount,
        assignTo,
        confirmation.action,
        onConfirm,
    ])

    const handleCancel = useCallback(() => {
        setRemarks('')
        setApprovedAmount('')
        setAssignTo('')
        onCancel()
    }, [onCancel])

    if (visibleButtons.length === 0) {
        return null
    }

    return (
        <>
            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2">
                {visibleButtons.map(
                    ({ action, icon: Icon, labelKey, fallback, variant }) => (
                        <button
                            key={action}
                            type="button"
                            onClick={() => onAction(action)}
                            disabled={isProcessing}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${variant} disabled:opacity-50`}
                        >
                            <Icon className="w-4 h-4" />
                            {t(labelKey, fallback)}
                        </button>
                    )
                )}
                <button
                    type="button"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:hover:bg-indigo-900/50 transition-colors"
                >
                    <FileText className="w-4 h-4" />
                    {t('claims.actions.requestDocs', 'Request Documents')}
                </button>
            </div>

            {/* Confirmation modal */}
            {confirmation.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                {confirmation.title}
                            </h3>
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                            {confirmation.message}
                        </p>

                        {confirmation.action === 'approve' && (
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    {t(
                                        'claims.actions.approvedAmount',
                                        'Approved Amount'
                                    )}
                                </label>
                                <input
                                    type="number"
                                    value={approvedAmount}
                                    onChange={(e) =>
                                        setApprovedAmount(e.target.value)
                                    }
                                    placeholder={String(
                                        claim.claimamount || ''
                                    )}
                                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />
                            </div>
                        )}

                        {confirmation.action === 'assign' && (
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    {t(
                                        'claims.actions.assignToHandler',
                                        'Assign to Handler'
                                    )}
                                </label>
                                <input
                                    type="text"
                                    value={assignTo}
                                    onChange={(e) =>
                                        setAssignTo(e.target.value)
                                    }
                                    placeholder="e.g. CLMH002"
                                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />
                            </div>
                        )}

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                {t('claims.actions.remarks', 'Remarks')}
                                {(confirmation.action === 'reject' ||
                                    confirmation.action === 'close') && (
                                    <span className="text-rose-500 ml-0.5">
                                        *
                                    </span>
                                )}
                            </label>
                            <textarea
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                rows={3}
                                placeholder={t(
                                    'claims.actions.enterRemarks',
                                    'Enter remarks...'
                                )}
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                            />
                        </div>

                        <div className="flex justify-end gap-2">
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={handleCancel}
                                disabled={isProcessing}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleConfirm}
                                disabled={
                                    isProcessing ||
                                    ((confirmation.action === 'reject' ||
                                        confirmation.action === 'close') &&
                                        !remarks) ||
                                    (confirmation.action === 'assign' &&
                                        !assignTo)
                                }
                                loading={isProcessing}
                            >
                                {t('common.confirm', 'Confirm')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

export { ClaimActionBar }
