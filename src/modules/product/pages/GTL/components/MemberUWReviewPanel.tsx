/**
 * MemberUWReviewPanel -- Member-level UW review for GTL.
 *
 * Displays member validation results with above-FCL flagging,
 * filter chips (all/failed/hard/soft), and UW action submission.
 */
import clsx from 'clsx'
import {
    CheckCircle2,
    XCircle,
    ArrowRightLeft,
    Loader2,
    AlertTriangle,
    ShieldCheck,
    Filter,
    Shield,
} from 'lucide-react'
import React, { useState, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import { GTL_WORKFLOW_ACTIONS } from '../constants/gtl'
import type { IGTLMemberValidationResult } from '../types/gtl.types'

// =============================================================================
// Types
// =============================================================================

interface IMemberUWReviewPanelProps {
    validationResult: IGTLMemberValidationResult
    onSubmitAction: (actionCode: string, remarks: string) => Promise<void>
    allowedActions: Array<{ actioncode: string; actionname?: string }>
    isSubmitting?: boolean
}

type FilterMode = 'all' | 'failed' | 'soft' | 'hard'

// =============================================================================
// Constants
// =============================================================================

const ACTION_CONFIG: Record<
    string,
    {
        labelKey: string
        labelFallback: string
        variant: 'success' | 'danger' | 'warning'
        icon: React.ReactNode
        confirmKey: string
        confirmFallback: string
    }
> = {
    [GTL_WORKFLOW_ACTIONS.APPROVE]: {
        labelKey: 'gtl.uw.memberValidation.approveLabel',
        labelFallback: 'Approve Members',
        variant: 'success',
        icon: <CheckCircle2 className="w-4 h-4" />,
        confirmKey: 'gtl.uw.memberValidation.approveConfirm',
        confirmFallback:
            'Approve all member validation failures for this plan?',
    },
    [GTL_WORKFLOW_ACTIONS.REJECT]: {
        labelKey: 'gtl.uw.memberValidation.rejectLabel',
        labelFallback: 'Reject',
        variant: 'danger',
        icon: <XCircle className="w-4 h-4" />,
        confirmKey: 'gtl.uw.memberValidation.rejectConfirm',
        confirmFallback: 'Reject this plan? This is a terminal action.',
    },
    [GTL_WORKFLOW_ACTIONS.REFER_TO_SALES]: {
        labelKey: 'gtl.uw.memberValidation.referToSalesLabel',
        labelFallback: 'Refer to Sales',
        variant: 'warning',
        icon: <ArrowRightLeft className="w-4 h-4" />,
        confirmKey: 'gtl.uw.memberValidation.referToSalesConfirm',
        confirmFallback: 'Refer back to sales for member data corrections?',
    },
}

const VARIANT_CLASSES: Record<string, string> = {
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    danger: 'bg-red-600 hover:bg-red-700 text-white',
    warning: 'bg-amber-500 hover:bg-amber-600 text-white',
}

// =============================================================================
// Component
// =============================================================================

export const MemberUWReviewPanel: React.FC<IMemberUWReviewPanelProps> = ({
    validationResult,
    onSubmitAction,
    allowedActions,
    isSubmitting = false,
}) => {
    const { t } = useTranslation()
    const [selectedAction, setSelectedAction] = useState<string | null>(null)
    const [remarks, setRemarks] = useState('')
    const [filterMode, setFilterMode] = useState<FilterMode>('all')
    const [isConfirming, setIsConfirming] = useState(false)

    const filteredRules = useMemo(() => {
        if (filterMode === 'all') return validationResult.rules
        if (filterMode === 'failed')
            return validationResult.rules.filter((r) => !r.result)
        if (filterMode === 'soft')
            return validationResult.rules.filter(
                (r) => r.ruleGroup === 'SOFTMEMBERDATAVALIDATION'
            )
        if (filterMode === 'hard')
            return validationResult.rules.filter(
                (r) => r.ruleGroup === 'HARDMEMBERDATAVALIDATION'
            )
        return validationResult.rules
    }, [validationResult.rules, filterMode])

    const availableActions = useMemo(() => {
        return allowedActions
            .filter((a) => ACTION_CONFIG[a.actioncode])
            .map((a) => {
                const cfg = ACTION_CONFIG[a.actioncode]
                return {
                    code: a.actioncode,
                    ...cfg,
                    label: a.actionname || t(cfg.labelKey, cfg.labelFallback),
                }
            })
    }, [allowedActions, t])

    const handleSubmit = useCallback(async () => {
        if (!selectedAction || !remarks.trim()) return
        setIsConfirming(true)
        try {
            await onSubmitAction(selectedAction, remarks.trim())
            setSelectedAction(null)
            setRemarks('')
        } finally {
            setIsConfirming(false)
        }
    }, [selectedAction, remarks, onSubmitAction])

    const canSubmit =
        selectedAction &&
        remarks.trim().length > 0 &&
        !isSubmitting &&
        !isConfirming

    return (
        <div className="space-y-6">
            {/* Summary Header */}
            <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4">
                <div className="flex items-center gap-3 mb-3">
                    <div
                        className={clsx(
                            'w-10 h-10 rounded-xl flex items-center justify-center',
                            validationResult.overallResult
                                ? 'bg-green-100 dark:bg-green-900/30'
                                : 'bg-red-100 dark:bg-red-900/30'
                        )}
                    >
                        {validationResult.overallResult ? (
                            <ShieldCheck className="w-5 h-5 text-green-600 dark:text-green-400" />
                        ) : (
                            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                        )}
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {validationResult.overallResult
                                ? t(
                                      'gtl.uw.memberValidation.allPassed',
                                      'All Members Validated'
                                  )
                                : t(
                                      'gtl.uw.memberValidation.failures',
                                      'Member Validation Failures'
                                  )}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.uw.memberValidation.validatedAt',
                                'Validated'
                            )}
                            :{' '}
                            {new Date(
                                validationResult.validatedAt
                            ).toLocaleString()}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-4 gap-3">
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-700/50 p-2.5 text-center">
                        <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                            {validationResult.rules.length}
                        </span>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.uw.memberValidation.totalRules',
                                'Total Rules'
                            )}
                        </p>
                    </div>
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-700/50 p-2.5 text-center">
                        <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                            {validationResult.failedMemberSerials.length}
                        </span>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.uw.memberValidation.failedMembers',
                                'Failed Members'
                            )}
                        </p>
                    </div>
                    <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-2.5 text-center">
                        <span className="text-lg font-bold text-red-600 dark:text-red-400">
                            {validationResult.hardFailCount}
                        </span>
                        <p className="text-[10px] text-red-500 dark:text-red-400">
                            {t(
                                'gtl.uw.memberValidation.hardFailures',
                                'Hard Failures'
                            )}
                        </p>
                    </div>
                    <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-2.5 text-center">
                        <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
                            {validationResult.softFailCount}
                        </span>
                        <p className="text-[10px] text-amber-500 dark:text-amber-400">
                            {t(
                                'gtl.uw.memberValidation.softFailures',
                                'Soft Failures'
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* Filter Chips */}
            <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-gray-400" />
                {(['all', 'failed', 'hard', 'soft'] as FilterMode[]).map(
                    (mode) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => setFilterMode(mode)}
                            className={clsx(
                                'px-3 py-1 rounded-full text-xs font-medium transition-all',
                                filterMode === mode
                                    ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                                    : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                            )}
                        >
                            {mode === 'all' &&
                                t('gtl.uw.memberValidation.filterAll', 'All')}
                            {mode === 'failed' &&
                                t(
                                    'gtl.uw.memberValidation.filterFailed',
                                    'Failed Only'
                                )}
                            {mode === 'hard' && (
                                <>
                                    {t(
                                        'gtl.uw.memberValidation.filterHard',
                                        'Hard'
                                    )}
                                    {validationResult.hardFailCount > 0 && (
                                        <span className="ml-1 text-[10px]">
                                            ({validationResult.hardFailCount})
                                        </span>
                                    )}
                                </>
                            )}
                            {mode === 'soft' && (
                                <>
                                    {t(
                                        'gtl.uw.memberValidation.filterSoft',
                                        'Soft'
                                    )}
                                    {validationResult.softFailCount > 0 && (
                                        <span className="ml-1 text-[10px]">
                                            ({validationResult.softFailCount})
                                        </span>
                                    )}
                                </>
                            )}
                        </button>
                    )
                )}
            </div>

            {/* Validation Rules Table */}
            <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 overflow-hidden">
                <div className="max-h-[400px] overflow-y-auto">
                    {filteredRules.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-gray-400 dark:text-gray-500">
                            <ShieldCheck className="w-8 h-8 mb-2" />
                            <p className="text-sm">
                                {t(
                                    'gtl.uw.memberValidation.noFailures',
                                    'No failures found'
                                )}
                            </p>
                        </div>
                    ) : (
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-700/50 sticky top-0">
                                <tr>
                                    <th className="text-left px-3 py-2 font-medium text-gray-500 dark:text-gray-400">
                                        {t(
                                            'gtl.uw.memberValidation.serialNo',
                                            'Serial No'
                                        )}
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-gray-500 dark:text-gray-400">
                                        {t(
                                            'gtl.uw.memberValidation.ruleCode',
                                            'Rule Code'
                                        )}
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-gray-500 dark:text-gray-400">
                                        {t(
                                            'gtl.uw.memberValidation.message',
                                            'Message'
                                        )}
                                    </th>
                                    <th className="text-left px-3 py-2 font-medium text-gray-500 dark:text-gray-400">
                                        {t(
                                            'gtl.uw.memberValidation.severity',
                                            'Severity'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                {filteredRules.map((rule, idx) => (
                                    <tr
                                        key={`${rule.serialNo}-${rule.validationCode}-${idx}`}
                                        className={clsx(
                                            'transition-colors',
                                            rule.ruleGroup ===
                                                'HARDMEMBERDATAVALIDATION'
                                                ? 'border-l-2 border-l-red-400'
                                                : 'border-l-2 border-l-amber-400'
                                        )}
                                    >
                                        <td className="px-3 py-2 font-mono text-gray-700 dark:text-gray-300">
                                            {rule.serialNo}
                                        </td>
                                        <td className="px-3 py-2">
                                            <span className="font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400">
                                                {rule.validationCode}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2 text-gray-700 dark:text-gray-300 max-w-[300px] truncate">
                                            {rule.message}
                                        </td>
                                        <td className="px-3 py-2">
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                                    rule.ruleGroup ===
                                                        'HARDMEMBERDATAVALIDATION'
                                                        ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                )}
                                            >
                                                {rule.ruleGroup ===
                                                'HARDMEMBERDATAVALIDATION'
                                                    ? t(
                                                          'gtl.uw.memberValidation.severityHard',
                                                          'Hard'
                                                      )
                                                    : t(
                                                          'gtl.uw.memberValidation.severitySoft',
                                                          'Soft'
                                                      )}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* UW Action Bar */}
            {availableActions.length > 0 && (
                <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 p-4 space-y-4">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {t('gtl.uw.memberValidation.takeAction', 'Take Action')}
                    </h4>

                    <div className="flex items-center gap-2">
                        {availableActions.map((action) => (
                            <button
                                key={action.code}
                                type="button"
                                onClick={() =>
                                    setSelectedAction(
                                        action.code === selectedAction
                                            ? null
                                            : action.code
                                    )
                                }
                                className={clsx(
                                    'flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all border-2',
                                    selectedAction === action.code
                                        ? `${VARIANT_CLASSES[action.variant]} border-transparent`
                                        : 'bg-transparent border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-500'
                                )}
                            >
                                {action.icon}
                                {action.label}
                            </button>
                        ))}
                    </div>

                    {selectedAction && ACTION_CONFIG[selectedAction] && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 italic">
                            {t(
                                ACTION_CONFIG[selectedAction].confirmKey,
                                ACTION_CONFIG[selectedAction].confirmFallback
                            )}
                        </p>
                    )}

                    <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                            {t('gtl.uw.remarks', 'Remarks')}{' '}
                            <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            placeholder={t(
                                'gtl.uw.memberValidation.remarksPlaceholder',
                                'Enter remarks for this action...'
                            )}
                            rows={3}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
                        />
                    </div>

                    <div className="flex justify-end">
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleSubmit}
                            disabled={!canSubmit}
                            icon={
                                isSubmitting || isConfirming ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : undefined
                            }
                        >
                            {isSubmitting || isConfirming
                                ? t('gtl.uw.submitting', 'Submitting...')
                                : t('gtl.uw.submitAction', 'Submit Action')}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    )
}
