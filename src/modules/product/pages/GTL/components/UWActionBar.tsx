import { RefreshCw, CheckCircle2, XCircle, ArrowRightLeft } from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

// =============================================================================
// Types
// =============================================================================

interface IWorkflowActionConfig {
    code: string
    label: string
    icon: React.ReactNode
    variant: 'success' | 'danger' | 'warning'
}

interface IUWActionBarProps {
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

const ACTION_VARIANT_CLASSES: Record<IWorkflowActionConfig['variant'], string> =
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

export const UWActionBar: React.FC<IUWActionBarProps> = ({
    isDirty,
    isRecalculating,
    onRecalculate,
    remarks,
    onRemarksChange,
    onSubmit,
    availableActions,
}) => {
    const { t } = useTranslation()
    const [selectedAction, setSelectedAction] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const workflowActions: IWorkflowActionConfig[] = useMemo(() => {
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
                ): IWorkflowActionConfig['variant'] => {
                    if (code === 'APPR') return 'success'
                    if (code === 'REJT') return 'danger'
                    return 'warning'
                }
                return {
                    code: a.actioncode,
                    label: a.actionname || a.actioncode,
                    icon: getIcon(a.actioncode),
                    variant: getVariant(a.actioncode),
                }
            })
        }
        return []
    }, [availableActions])

    const handleActionSelect = useCallback((code: string) => {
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
                                'gtl.uw.remarksPlaceholder',
                                'Enter remarks for this action...'
                            )}
                            rows={2}
                            className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                        />
                    </div>
                )}

                <div className="flex items-center justify-between">
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<RefreshCw />}
                        onClick={onRecalculate}
                        disabled={!isDirty || isRecalculating}
                        loading={isRecalculating}
                        loadingText={t(
                            'gtl.uw.recalculating',
                            'Recalculating...'
                        )}
                    >
                        {t('gtl.uw.recalculate', 'Recalculate Premium')}
                    </Button>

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
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={handleSubmit}
                                disabled={!remarks.trim()}
                                loading={isSubmitting}
                                loadingText={t(
                                    'common.submitting',
                                    'Submitting...'
                                )}
                            >
                                {t('common.submit', 'Submit')}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
