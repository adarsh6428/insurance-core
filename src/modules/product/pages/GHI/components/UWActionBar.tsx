import React, { useState, useMemo, useCallback } from 'react'
import { RefreshCw, CheckCircle2, XCircle, ArrowRightLeft } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'

// =============================================================================
// Types
// =============================================================================

type WorkflowAction = 'APPR' | 'REJT' | 'REFSALE'

interface WorkflowActionConfig {
    code: WorkflowAction
    label: string
    icon: React.ReactNode
    variant: 'success' | 'danger' | 'warning'
}

interface UWActionBarProps {
    isDirty: boolean
    isRecalculating: boolean
    onRecalculate: () => void
    remarks: string
    onRemarksChange: (value: string) => void
    onSubmit?: (actionCode: string, remarks: string) => Promise<void>
    availableActions?: Array<{ actioncode: string; actionname?: string }>
}

// =============================================================================
// Constants
// =============================================================================

const ACTION_VARIANT_CLASSES: Record<WorkflowActionConfig['variant'], string> =
    {
        success:
            'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white',
        danger: 'bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 text-white',
        warning:
            'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white',
    }

// =============================================================================
// Component
// =============================================================================

export const UWActionBar: React.FC<UWActionBarProps> = ({
    isDirty,
    isRecalculating,
    onRecalculate,
    remarks,
    onRemarksChange,
    onSubmit,
    availableActions,
}) => {
    const { t } = useTranslation()
    const [selectedAction, setSelectedAction] = useState<WorkflowAction | null>(
        null
    )
    const [isSubmitting, setIsSubmitting] = useState(false)

    const DEFAULT_UW_ACTIONS: WorkflowActionConfig[] = useMemo(
        () => [
            {
                code: 'REFSALE',
                label: t('ghi.uw.actions.referSales', 'Refer to Sales'),
                icon: <ArrowRightLeft className="w-4 h-4" />,
                variant: 'warning',
            },
            {
                code: 'REJT',
                label: t('ghi.uw.actions.reject', 'Reject'),
                icon: <XCircle className="w-4 h-4" />,
                variant: 'danger',
            },
            {
                code: 'APPR',
                label: t('ghi.uw.actions.approve', 'Approve'),
                icon: <CheckCircle2 className="w-4 h-4" />,
                variant: 'success',
            },
        ],
        [t]
    )

    const workflowActions: WorkflowActionConfig[] = useMemo(() => {
        if (availableActions && availableActions.length > 0) {
            return availableActions.map((a) => {
                const getIcon = (code: string): React.ReactNode => {
                    if (code === 'APPR')
                        return <CheckCircle2 className="w-4 h-4" />
                    if (code === 'REJT') return <XCircle className="w-4 h-4" />
                    return <ArrowRightLeft className="w-4 h-4" />
                }
                const getVariant = (
                    code: string
                ): WorkflowActionConfig['variant'] => {
                    if (code === 'APPR') return 'success'
                    if (code === 'REJT') return 'danger'
                    return 'warning'
                }
                return {
                    code: a.actioncode as WorkflowAction,
                    label: a.actionname || a.actioncode,
                    icon: getIcon(a.actioncode),
                    variant: getVariant(a.actioncode),
                }
            })
        }
        return DEFAULT_UW_ACTIONS
    }, [availableActions, DEFAULT_UW_ACTIONS])

    const handleActionSelect = useCallback((code: WorkflowAction) => {
        setSelectedAction((prev) => (prev === code ? null : code))
    }, [])

    const handleSubmit = useCallback(async () => {
        if (!selectedAction) return
        if (selectedAction === 'REJT' && !remarks.trim()) return
        if (onSubmit) {
            setIsSubmitting(true)
            try {
                await onSubmit(selectedAction, remarks)
                setSelectedAction(null)
                onRemarksChange('')
            } catch {
                /* parent handles errors */
            } finally {
                setIsSubmitting(false)
            }
        } else {
            setSelectedAction(null)
            onRemarksChange('')
        }
    }, [selectedAction, remarks, onSubmit, onRemarksChange])

    return (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                {selectedAction && (
                    <div className="mb-3">
                        <textarea
                            value={remarks}
                            onChange={(e) => onRemarksChange(e.target.value)}
                            placeholder={t(
                                'ghi.uw.remarksPlaceholder',
                                'Enter remarks for this action...'
                            )}
                            rows={2}
                            className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 resize-none focus:outline-hidden focus:ring-2 focus:ring-primary-500/30"
                        />
                    </div>
                )}

                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        onClick={onRecalculate}
                        disabled={!isDirty || isRecalculating}
                        className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                            isDirty && !isRecalculating
                                ? 'bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white'
                                : 'bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-500 cursor-not-allowed'
                        }`}
                    >
                        <RefreshCw
                            className={`w-4 h-4 ${isRecalculating ? 'animate-spin' : ''}`}
                        />
                        {isRecalculating
                            ? t('ghi.uw.recalculating', 'Recalculating...')
                            : t('ghi.uw.recalculate', 'Recalculate Premium')}
                    </button>

                    <div className="flex items-center gap-2">
                        {workflowActions.map((action) => (
                            <button
                                key={action.code}
                                type="button"
                                onClick={() => handleActionSelect(action.code)}
                                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                                    selectedAction === action.code
                                        ? `${ACTION_VARIANT_CLASSES[action.variant]} ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900`
                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600'
                                }`}
                            >
                                {action.icon}
                                {action.label}
                            </button>
                        ))}

                        {selectedAction && (
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={!remarks.trim() || isSubmitting}
                                className={`flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg transition-colors ${
                                    remarks.trim() && !isSubmitting
                                        ? 'bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white'
                                        : 'bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-500 cursor-not-allowed'
                                }`}
                            >
                                {isSubmitting
                                    ? t('common.submitting', 'Submitting...')
                                    : t('common.submit', 'Submit')}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
