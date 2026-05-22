import clsx from 'clsx'
import {
    RefreshCw,
    CheckCircle2,
    XCircle,
    ArrowRightLeft,
    RotateCcw,
} from 'lucide-react'
import React, { useState, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

// =============================================================================
// Types
// =============================================================================

interface IUWPremiumSidebarProps {
    netPremiumBeforeTax: number
    taxAmount: number
    premiumWithTax: number
    totalLives: number
    ratePerMille?: number
    totalSA?: number
    isDirty: boolean
    isRecalculating: boolean
    onRecalculate: () => Promise<void>
    onResetAllChanges: () => void
    remarks: string
    onRemarksChange: (value: string) => void
    onSubmitAction: (actionCode: string, remarks: string) => Promise<void>
    allowedActions: Array<{ actioncode: string; actionname?: string }>
}

interface IWorkflowActionConfig {
    code: string
    label: string
    icon: React.ReactNode
    variant: 'success' | 'danger' | 'warning'
}

// =============================================================================
// Helpers
// =============================================================================

function getActionIcon(code: string): React.ReactNode {
    if (code === 'APPR') return <CheckCircle2 className="w-4 h-4" />
    if (code === 'REJT') return <XCircle className="w-4 h-4" />
    return <ArrowRightLeft className="w-4 h-4" />
}

function getActionVariant(code: string): IWorkflowActionConfig['variant'] {
    if (code === 'APPR') return 'success'
    if (code === 'REJT') return 'danger'
    return 'warning'
}

// =============================================================================
// Component
// =============================================================================

export const UWPremiumSidebar: React.FC<IUWPremiumSidebarProps> = ({
    netPremiumBeforeTax,
    taxAmount,
    premiumWithTax,
    totalLives,
    ratePerMille,
    totalSA,
    isDirty,
    isRecalculating,
    onRecalculate,
    onResetAllChanges,
    remarks,
    onRemarksChange,
    onSubmitAction,
    allowedActions,
}) => {
    const { t } = useTranslation()
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [showRemarksRequired, setShowRemarksRequired] = useState(false)

    const perLifeCost = totalLives > 0 ? premiumWithTax / totalLives : 0

    const workflowActions = useMemo<IWorkflowActionConfig[]>(() => {
        return allowedActions.map((a) => ({
            code: a.actioncode,
            label: a.actionname || a.actioncode,
            icon: getActionIcon(a.actioncode),
            variant: getActionVariant(a.actioncode),
        }))
    }, [allowedActions])

    const handleSubmit = useCallback(
        async (actionCode: string) => {
            if (actionCode === 'REJT' && !remarks.trim()) {
                setShowRemarksRequired(true)
                return
            }
            setShowRemarksRequired(false)
            setIsSubmitting(true)
            try {
                await onSubmitAction(actionCode, remarks)
            } finally {
                setIsSubmitting(false)
            }
        },
        [remarks, onSubmitAction]
    )

    return (
        <div className="sticky top-4 space-y-4">
            {/* Premium Summary */}
            <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                {/* Gradient accent bar */}
                <div className="h-1 bg-gradient-to-r from-primary-400 via-secondary-400 to-primary-500" />

                <div className="p-4">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 tracking-tight">
                        {t('gtl.uw.premiumSummary', 'Premium Summary')}
                    </h3>

                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center py-1">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Net Premium
                            </span>
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                {formatCurrency(netPremiumBeforeTax)}
                            </span>
                        </div>
                        <div className="flex justify-between items-center py-1">
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                GST Amount
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {formatCurrency(taxAmount)}
                            </span>
                        </div>
                        {ratePerMille !== undefined && (
                            <div className="flex justify-between items-center py-1">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Rate per Mille
                                </span>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                    {ratePerMille.toFixed(4)}
                                </span>
                            </div>
                        )}
                        {totalSA !== undefined && (
                            <div className="flex justify-between items-center py-1">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Total SA
                                </span>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                    {formatCurrency(totalSA)}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Total Premium highlighted box */}
                    <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 border border-primary-200/60 dark:border-primary-700/40">
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-semibold text-primary-700 dark:text-primary-400">
                                Total Premium
                            </span>
                            <span className="text-lg font-bold text-primary-700 dark:text-primary-400">
                                {formatCurrency(premiumWithTax)}
                            </span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                Per Life Cost
                            </span>
                            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                {formatCurrency(perLifeCost)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recalculate */}
            <Button
                variant="primary"
                size="md"
                fullWidth
                icon={
                    <RefreshCw
                        className={isRecalculating ? 'animate-spin' : ''}
                    />
                }
                loading={isRecalculating}
                disabled={!isDirty || isRecalculating}
                onClick={onRecalculate}
            >
                {isRecalculating
                    ? t('gtl.uw.recalculating', 'Recalculating...')
                    : t('gtl.uw.recalculate', 'Recalculate Premium')}
            </Button>

            {/* Workflow Actions */}
            {workflowActions.length > 0 && (
                <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] p-4 space-y-3">
                    <div className="space-y-1.5">
                        <label className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            Remarks
                        </label>
                        <textarea
                            value={remarks}
                            onChange={(e) => {
                                onRemarksChange(e.target.value)
                                if (
                                    showRemarksRequired &&
                                    e.target.value.trim()
                                )
                                    setShowRemarksRequired(false)
                            }}
                            placeholder={t(
                                'gtl.uw.remarksPlaceholder',
                                'Enter remarks...'
                            )}
                            rows={2}
                            className={clsx(
                                'w-full px-3 py-2 text-sm border rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/30 transition-all',
                                showRemarksRequired
                                    ? 'border-red-400 dark:border-red-500'
                                    : 'border-slate-200 dark:border-slate-600'
                            )}
                        />
                        {showRemarksRequired && (
                            <p className="text-xs text-red-500 dark:text-red-400">
                                {t(
                                    'gtl.uw.remarksRequired',
                                    'Remarks are required for rejection'
                                )}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {workflowActions
                            .filter((a) => a.variant !== 'success')
                            .map((action) => (
                                <Button
                                    key={action.code}
                                    variant={action.variant}
                                    size="sm"
                                    icon={action.icon}
                                    onClick={() => handleSubmit(action.code)}
                                    disabled={
                                        isSubmitting ||
                                        (action.code === 'REJT' &&
                                            !remarks.trim())
                                    }
                                    className="flex-1"
                                >
                                    {action.label}
                                </Button>
                            ))}
                    </div>

                    {/* Approve (full width) */}
                    {workflowActions
                        .filter((a) => a.variant === 'success')
                        .map((action) => (
                            <Button
                                key={action.code}
                                variant="success"
                                size="md"
                                fullWidth
                                icon={action.icon}
                                onClick={() => handleSubmit(action.code)}
                                disabled={isSubmitting}
                            >
                                {action.label}
                            </Button>
                        ))}
                </div>
            )}

            {/* Reset */}
            {isDirty && (
                <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    icon={<RotateCcw />}
                    onClick={onResetAllChanges}
                >
                    {t('gtl.uw.resetAll', 'Reset All Changes')}
                </Button>
            )}
        </div>
    )
}
