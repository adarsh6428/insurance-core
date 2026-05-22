/**
 * Motor UW Action Bar
 * Role-aware workflow action buttons for motor quotations
 */
import { CheckCircle, XCircle, RotateCcw, ArrowRight } from 'lucide-react'
import React, { useCallback, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import { motorWorkflowService } from '../services/motorWorkflowService'
import {
    MOTOR_WORKFLOW_ACTIONS,
    MOTOR_TERMINAL_STATUSES,
} from '../constants/motor'
import type { MotorWorkflowAction } from '../types/motor.types'

interface IMotorUWActionBarProps {
    quotationId: string
    isUWView?: boolean
    status?: string
    wfRequestId?: string
}

const MotorUWActionBar: React.FC<IMotorUWActionBarProps> = ({
    quotationId,
    isUWView = false,
    status,
    wfRequestId,
}) => {
    const { t } = useTranslation()
    const [isProcessing, setIsProcessing] = useState(false)
    const [confirmAction, setConfirmAction] =
        useState<MotorWorkflowAction | null>(null)

    const isTerminal = status ? MOTOR_TERMINAL_STATUSES.includes(status) : false

    const handleAction = useCallback(
        async (action: MotorWorkflowAction, remarks?: string) => {
            setIsProcessing(true)
            try {
                await motorWorkflowService.saveWorkflowAction({
                    quotationid: quotationId,
                    wfRequestId,
                    action,
                    remarks,
                })
                setConfirmAction(null)
            } finally {
                setIsProcessing(false)
            }
        },
        [quotationId, wfRequestId]
    )

    if (isTerminal) return null

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-4">
            <div className="flex flex-wrap gap-3 justify-end">
                {isUWView ? (
                    <>
                        {/* UW actions */}
                        <button
                            type="button"
                            onClick={() =>
                                handleAction(MOTOR_WORKFLOW_ACTIONS.REJECT)
                            }
                            disabled={isProcessing}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                                       border border-red-300 dark:border-red-700
                                       text-red-600 dark:text-red-400
                                       hover:bg-red-50 dark:hover:bg-red-900/20
                                       text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            <XCircle className="w-4 h-4" />
                            {t('motor.actions.reject', 'Reject')}
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                handleAction(MOTOR_WORKFLOW_ACTIONS.APPROVE)
                            }
                            disabled={isProcessing}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                                       bg-green-600 hover:bg-green-700
                                       dark:bg-green-500 dark:hover:bg-green-600
                                       text-white text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            <CheckCircle className="w-4 h-4" />
                            {t('motor.actions.approve', 'Approve')}
                        </button>
                    </>
                ) : (
                    <>
                        {/* Agent actions */}
                        <button
                            type="button"
                            onClick={() =>
                                setConfirmAction(
                                    MOTOR_WORKFLOW_ACTIONS.REFER_UW
                                )
                            }
                            disabled={isProcessing}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                                       border border-gray-300 dark:border-slate-600
                                       text-gray-700 dark:text-gray-300
                                       hover:bg-gray-50 dark:hover:bg-slate-700
                                       text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            <RotateCcw className="w-4 h-4" />
                            {t('motor.actions.referUW', 'Refer to UW')}
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                handleAction(MOTOR_WORKFLOW_ACTIONS.PROCEED)
                            }
                            disabled={isProcessing}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                                       bg-primary-600 hover:bg-primary-700
                                       dark:bg-primary-500 dark:hover:bg-primary-600
                                       text-white text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            <ArrowRight className="w-4 h-4" />
                            {t('motor.actions.proceed', 'Proceed')}
                        </button>
                    </>
                )}
            </div>

            {/* Confirmation prompt */}
            {confirmAction && (
                <div className="mt-3 pt-3 border-t border-gray-200 dark:border-slate-700">
                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                        {t(
                            'motor.actions.confirmReferUW',
                            'Confirm referral to underwriter?'
                        )}
                    </p>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => handleAction(confirmAction)}
                            disabled={isProcessing}
                            className="px-3 py-1.5 text-xs rounded-lg
                                       bg-primary-600 hover:bg-primary-700 text-white
                                       font-medium transition-colors disabled:opacity-50"
                        >
                            {t('common.confirm', 'Confirm')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setConfirmAction(null)}
                            className="px-3 py-1.5 text-xs rounded-lg
                                       border border-gray-300 dark:border-slate-600
                                       text-gray-700 dark:text-gray-300
                                       hover:bg-gray-50 dark:hover:bg-slate-700
                                       font-medium transition-colors"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export { MotorUWActionBar }
