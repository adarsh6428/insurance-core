/**
 * PlanCard - Individual plan card in the Plans Manager grid view
 *
 * Shows plan name, quotationid, enabled coverage count, premium, status,
 * STP badge, and action buttons (edit, calculate, clone, delete, submit).
 */
import React, { useState, useCallback } from 'react'
import {
    Star,
    MoreVertical,
    Copy,
    Trash2,
    Calculator,
    Pencil,
    Loader2,
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Send,
    Eye,
    ArrowRight,
    ShieldCheck,
    Lock,
    ClipboardCheck,
} from 'lucide-react'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { formatCurrency } from '@/constants/currency'
import { ConfirmModal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import type { IGHIPlanVariant } from '../../../types/ghi.types'
import {
    GHI_PLAN_STATUS,
    GHI_PLAN_STATUS_LABELS,
    GHI_PLAN_STATUS_COLORS,
    GHI_POST_SUBMIT_STATUSES,
} from '../../../constants/ghi'

interface PlanCardProps {
    plan: IGHIPlanVariant
    isSelected: boolean
    totalCoversCount: number
    isAnyOperationInProgress: boolean
    onView: (planId: string) => void
    onEdit: (planId: string) => void
    onCalculate: (planId: string) => void
    onClone: (planId: string) => void
    onDelete: (planId: string) => void
    onToggleComparison: (planId: string) => void
    onSubmit: (planId: string) => void
    onViewSTPRules: (planId: string) => void
    onTakeAction?: (planId: string) => void
    onProceed?: (planId: string) => void
    onValidateMembers?: (planId: string) => void
    onFinalize?: (planId: string) => void
    onViewValidationResults?: (planId: string) => void
    onRename?: (planId: string, currentName: string) => void
    editingName?: string | null
    nameValue?: string
    onNameValueChange?: (value: string) => void
    onFinishRename?: () => void
    readOnly?: boolean
    hasMemberData?: boolean
    hasAnyFinalizedPlan?: boolean
}

const formatDateShort = (iso: string): string => {
    try {
        return new Date(iso).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    } catch {
        return iso
    }
}

export const PlanCard: React.FC<PlanCardProps> = ({
    plan,
    isSelected,
    totalCoversCount,
    isAnyOperationInProgress,
    onView,
    onEdit,
    onCalculate,
    onClone,
    onDelete,
    onToggleComparison,
    onSubmit,
    onViewSTPRules,
    onTakeAction,
    onProceed,
    onValidateMembers,
    onFinalize,
    onViewValidationResults,
    onRename,
    editingName,
    nameValue,
    onNameValueChange,
    onFinishRename,
    readOnly,
    hasMemberData,
    hasAnyFinalizedPlan,
}) => {
    const { t } = useTranslation()
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [confirmAction, setConfirmAction] = useState<
        'submit' | 'proceed' | 'finalize' | null
    >(null)
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
    const actionsDisabled = isAnyOperationInProgress || readOnly
    const workflowActionsDisabled = isAnyOperationInProgress // workflow buttons ignore readOnly
    const isUnconfiguredDraft =
        plan.status === GHI_PLAN_STATUS.DRAFT && plan.enabledCoversCount === 0
    const isFinalized =
        plan.isFinalized || plan.status === GHI_PLAN_STATUS.FINALIZED
    const isRejected = plan.status === GHI_PLAN_STATUS.REJECTED
    const isPostSubmit = GHI_POST_SUBMIT_STATUSES.has(plan.status)

    const handleMenuAction = useCallback((action: () => void) => {
        setIsMenuOpen(false)
        action()
    }, [])

    return (
        <div
            className={clsx(
                'rounded-xl border p-4 transition-all duration-200',
                isSelected
                    ? 'border-primary-400 dark:border-primary-500 ring-2 ring-primary-200 dark:ring-primary-800'
                    : 'border-gray-200 dark:border-slate-700',
                'bg-white dark:bg-slate-800 hover:shadow-md'
            )}
        >
            {/* Header row: checkbox + name + status + menu */}
            <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleComparison(plan.quotationid)}
                        className="w-4 h-4 rounded border-gray-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500"
                        aria-label={t(
                            'ghi.plans.selectForCompare',
                            'Select for comparison'
                        )}
                    />
                    {plan.isPrimary && (
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500 flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                        {editingName === plan.quotationid ? (
                            <input
                                type="text"
                                value={nameValue ?? ''}
                                onChange={(e) =>
                                    onNameValueChange?.(e.target.value)
                                }
                                onBlur={onFinishRename}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') onFinishRename?.()
                                    if (e.key === 'Escape') onFinishRename?.()
                                }}
                                autoFocus
                                className="text-sm font-semibold bg-transparent border-b-2 border-primary-500 outline-none text-gray-900 dark:text-gray-100 w-full"
                            />
                        ) : (
                            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate block">
                                {plan.planName}
                            </span>
                        )}
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">
                            {plan.quotationid}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                    {/* Status badge */}
                    <span
                        className={clsx(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                            GHI_PLAN_STATUS_COLORS[plan.status] ||
                                STATUS_COLORS.DRAFT
                        )}
                    >
                        {isFinalized && <Lock className="w-2.5 h-2.5" />}
                        {GHI_PLAN_STATUS_LABELS[plan.status] || plan.status}
                    </span>

                    {/* More menu (non-primary only) */}
                    {!plan.isPrimary && !readOnly && (
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400"
                                aria-label="Plan actions"
                            >
                                <MoreVertical className="w-4 h-4" />
                            </button>
                            {isMenuOpen && (
                                <>
                                    {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
                                    <div
                                        className="fixed inset-0 z-10"
                                        onClick={() => setIsMenuOpen(false)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Escape')
                                                setIsMenuOpen(false)
                                        }}
                                    />
                                    <div className="absolute right-0 mt-1 w-40 rounded-lg border shadow-lg z-20 bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 py-1">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleMenuAction(() =>
                                                    onClone(plan.quotationid)
                                                )
                                            }
                                            disabled={actionsDisabled}
                                            className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50"
                                        >
                                            <Copy className="w-3.5 h-3.5" />
                                            {t('ghi.plans.clone', 'Clone')}
                                        </button>
                                        {onRename && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleMenuAction(() =>
                                                        onRename(
                                                            plan.quotationid,
                                                            plan.planName
                                                        )
                                                    )
                                                }
                                                disabled={actionsDisabled}
                                                className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                                {t(
                                                    'ghi.plans.rename',
                                                    'Rename'
                                                )}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleMenuAction(() =>
                                                    setIsDeleteConfirmOpen(true)
                                                )
                                            }
                                            disabled={actionsDisabled}
                                            className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            {t('ghi.plans.delete', 'Delete')}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Coverage count */}
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                {plan.enabledCoversCount} / {totalCoversCount}{' '}
                {t('ghi.plans.coversEnabled', 'covers enabled')}
            </p>

            {/* Premium */}
            <div className="mb-2">
                {plan.premiumData ? (
                    <>
                        <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                            {formatCurrency(plan.premiumData.finalPremium)}
                        </p>
                        <p className="text-[11px] text-gray-400 dark:text-gray-500">
                            {t('ghi.plans.basePremLabel', 'Base')}:{' '}
                            {formatCurrency(plan.premiumData.basePremium)}
                            {' + '}
                            {t('ghi.plans.gstLabel', 'GST')}:{' '}
                            {formatCurrency(plan.premiumData.gstAmount)}
                        </p>
                    </>
                ) : (
                    <p className="text-sm text-gray-400 dark:text-gray-500 italic">
                        {t('ghi.plans.notCalculated', 'Not yet calculated')}
                    </p>
                )}
            </div>

            {/* STP Badge */}
            {plan.stpResult && (
                <div className="flex items-center gap-2 mb-2">
                    <span
                        className={clsx(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                            plan.stpResult === 'PASS'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        )}
                    >
                        {plan.stpResult === 'PASS' ? (
                            <CheckCircle2 className="w-3 h-3" />
                        ) : (
                            <XCircle className="w-3 h-3" />
                        )}
                        STP {plan.stpResult}
                    </span>
                    {plan.stpResult === 'FAIL' &&
                        plan.stpFailedRules &&
                        plan.stpFailedRules.length > 0 && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onViewSTPRules(plan.quotationid)
                                }}
                                className="text-[10px] text-primary-600 dark:text-primary-400 hover:underline"
                            >
                                {t('ghi.plans.viewRules', 'View Rules')} (
                                {plan.stpFailedRules.length})
                            </button>
                        )}
                </div>
            )}

            {/* Calculation error */}
            {plan.calculationError && (
                <p className="text-xs text-red-600 dark:text-red-400 mb-2 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                    {plan.calculationError}
                </p>
            )}

            {/* Dirty badge */}
            {plan.isDirty && plan.status === GHI_PLAN_STATUS.CALCULATED && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mb-2">
                    {t('ghi.plans.recalcNeeded', 'Recalculate needed')}
                </p>
            )}

            {/* Last calculated */}
            {plan.lastCalculatedAt && (
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mb-3">
                    {t('ghi.plans.lastCalc', 'Last calculated')}:{' '}
                    {formatDateShort(plan.lastCalculatedAt)}
                </p>
            )}

            {/* Workflow Timeline (last 2 entries) */}
            {plan.workflowHistory && plan.workflowHistory.length > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                    {plan.workflowHistory.slice(-2).map((entry, i) => (
                        <div
                            key={`wf-${i}`}
                            className="flex items-center gap-2 text-[10px] text-gray-500 dark:text-gray-400"
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600 flex-shrink-0" />
                            <span className="font-medium">
                                {entry.actionname}
                            </span>
                            <span>by {entry.rolecode}</span>
                            {entry.remarks && (
                                <span className="italic truncate max-w-[120px]">
                                    — {entry.remarks}
                                </span>
                            )}
                        </div>
                    ))}
                    {plan.workflowHistory.length > 2 && (
                        <button
                            type="button"
                            className="text-[10px] text-primary-500 hover:underline mt-0.5"
                            onClick={() => onView(plan.quotationid)}
                        >
                            View full history ({plan.workflowHistory.length})
                        </button>
                    )}
                </div>
            )}

            {/* Member validation summary */}
            {plan.memberValidationResult && (
                <div className="mt-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                    {plan.memberValidationResult.overallResult ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            <ShieldCheck className="w-3 h-3" />
                            {t(
                                'ghi.memberValidation.membersValidated',
                                'Members Validated'
                            )}
                        </span>
                    ) : (
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {plan.memberValidationResult.hardFailCount >
                                    0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                                        <XCircle className="w-3 h-3" />
                                        {
                                            plan.memberValidationResult
                                                .hardFailCount
                                        }{' '}
                                        {t(
                                            'ghi.memberValidation.hardErrors',
                                            'Hard Errors'
                                        )}
                                    </span>
                                )}
                                {plan.memberValidationResult.softFailCount >
                                    0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                        <AlertTriangle className="w-3 h-3" />
                                        {
                                            plan.memberValidationResult
                                                .softFailCount
                                        }{' '}
                                        {t(
                                            'ghi.memberValidation.warnings',
                                            'Warnings'
                                        )}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                                <span>
                                    {
                                        plan.memberValidationResult
                                            .failedMemberSerials.length
                                    }{' '}
                                    {t(
                                        'ghi.memberValidation.membersAffected',
                                        'members affected'
                                    )}
                                </span>
                                {onViewValidationResults && (
                                    <>
                                        <span>·</span>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                onViewValidationResults(
                                                    plan.quotationid
                                                )
                                            }}
                                            className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
                                        >
                                            {t(
                                                'ghi.memberValidation.viewDetails',
                                                'View Details'
                                            )}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-slate-700 flex-wrap">
                {/* View — always available */}
                <button
                    type="button"
                    onClick={() => onView(plan.quotationid)}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-50 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
                >
                    <Eye className="w-3 h-3" />
                    {t('ghi.plans.view', 'View')}
                </button>

                {/* Edit + Calculate + Clone — only for pre-submit and non-finalized */}
                {!isPostSubmit && !isFinalized && (
                    <>
                        <button
                            type="button"
                            onClick={() => onEdit(plan.quotationid)}
                            disabled={actionsDisabled}
                            className={clsx(
                                'flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg disabled:opacity-50 transition-colors',
                                isUnconfiguredDraft
                                    ? 'bg-primary-600 text-white hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600'
                                    : 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 hover:bg-primary-100 dark:hover:bg-primary-900/40'
                            )}
                        >
                            <Pencil className="w-3 h-3" />
                            {t('ghi.plans.edit', 'Edit')}
                        </button>
                        <button
                            type="button"
                            onClick={() => onCalculate(plan.quotationid)}
                            disabled={actionsDisabled || plan.isCalculating}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-50 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-600 disabled:opacity-50 transition-colors"
                        >
                            {plan.isCalculating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                                <Calculator className="w-3 h-3" />
                            )}
                            {t('ghi.plans.calculate', 'Calculate')}
                        </button>
                        {plan.isPrimary && !readOnly && (
                            <button
                                type="button"
                                onClick={() => onClone(plan.quotationid)}
                                disabled={actionsDisabled}
                                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-50 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-600 disabled:opacity-50 transition-colors"
                            >
                                <Copy className="w-3 h-3" />
                                {t('ghi.plans.clone', 'Clone')}
                            </button>
                        )}
                    </>
                )}

                {/* Submit — CALCULATED only */}
                {plan.status === GHI_PLAN_STATUS.CALCULATED && !readOnly && (
                    <button
                        type="button"
                        onClick={() => setConfirmAction('submit')}
                        disabled={actionsDisabled || plan.isSubmitting}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/40 disabled:opacity-50 transition-colors"
                    >
                        {plan.isSubmitting ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                            <Send className="w-3 h-3" />
                        )}
                        {t('ghi.plans.submit', 'Submit')}
                    </button>
                )}

                {/* Take Action — SUBMITTED with actions */}
                {plan.allowedActions &&
                    plan.allowedActions.length > 0 &&
                    plan.status === GHI_PLAN_STATUS.SUBMITTED && (
                        <button
                            type="button"
                            onClick={() => onTakeAction?.(plan.quotationid)}
                            disabled={workflowActionsDisabled}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 disabled:opacity-50 transition-colors"
                        >
                            <Send className="w-3 h-3" />
                            {t('ghi.plans.takeAction', 'Take Action')}
                        </button>
                    )}

                {/* Proceed — APPROVED with PRCD action */}
                {plan.status === GHI_PLAN_STATUS.APPROVED && onProceed && (
                    <button
                        type="button"
                        onClick={() => setConfirmAction('proceed')}
                        disabled={workflowActionsDisabled}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 disabled:opacity-50 transition-colors"
                    >
                        <ArrowRight className="w-3 h-3" />
                        {t('ghi.plans.proceed', 'Proceed')}
                    </button>
                )}

                {/* Validate Members — PROCEEDED */}
                {plan.status === GHI_PLAN_STATUS.PROCEEDED &&
                    onValidateMembers && (
                        <button
                            type="button"
                            onClick={() => onValidateMembers(plan.quotationid)}
                            disabled={
                                workflowActionsDisabled ||
                                !hasMemberData ||
                                plan.isSubmitting
                            }
                            title={
                                !hasMemberData
                                    ? t(
                                          'ghi.plans.uploadMemberFirst',
                                          'Upload member data first'
                                      )
                                    : undefined
                            }
                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 disabled:opacity-50 transition-colors"
                        >
                            {plan.isSubmitting ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                                <ShieldCheck className="w-3 h-3" />
                            )}
                            {t('ghi.plans.validateMembers', 'Validate Members')}
                        </button>
                    )}

                {/* Take Action — MEMBER_REVIEW with actions */}
                {plan.status === GHI_PLAN_STATUS.MEMBER_REVIEW &&
                    plan.allowedActions &&
                    plan.allowedActions.length > 0 && (
                        <button
                            type="button"
                            onClick={() => onTakeAction?.(plan.quotationid)}
                            disabled={workflowActionsDisabled}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 disabled:opacity-50 transition-colors"
                        >
                            <Send className="w-3 h-3" />
                            {t('ghi.plans.referToUW', 'Refer to UW')}
                        </button>
                    )}

                {/* Finalize — MEMBER_VALIDATED, MEMBER_APPROVED, or MEMBER_REVIEW (temporary: remove MEMBER_REVIEW once backend UW routing is ready) */}
                {(plan.status === GHI_PLAN_STATUS.MEMBER_VALIDATED ||
                    plan.status === GHI_PLAN_STATUS.MEMBER_APPROVED ||
                    plan.status === GHI_PLAN_STATUS.MEMBER_REVIEW) &&
                    onFinalize &&
                    !hasAnyFinalizedPlan && (
                        <button
                            type="button"
                            onClick={() => setConfirmAction('finalize')}
                            disabled={
                                workflowActionsDisabled || plan.isSubmitting
                            }
                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 disabled:opacity-50 transition-colors"
                        >
                            {plan.isSubmitting ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                                <ClipboardCheck className="w-3 h-3" />
                            )}
                            {t('ghi.plans.finalize', 'Finalize')}
                        </button>
                    )}

                {/* Finalized — view only + Proceed to Payment */}
                {isFinalized && (
                    <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        {t('ghi.plans.locked', 'Locked')}
                    </span>
                )}

                {/* Rejected info */}
                {isRejected && (
                    <span className="text-xs text-red-600 dark:text-red-400 font-medium flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        {t('ghi.plans.rejectedInfo', 'Rejected')}
                    </span>
                )}
            </div>

            {/* Confirmation Modals */}
            <ConfirmModal
                isOpen={confirmAction !== null}
                onClose={() => setConfirmAction(null)}
                onConfirm={() => {
                    if (confirmAction === 'submit') onSubmit(plan.quotationid)
                    else if (confirmAction === 'proceed')
                        onProceed?.(plan.quotationid)
                    else if (confirmAction === 'finalize')
                        onFinalize?.(plan.quotationid)
                    setConfirmAction(null)
                }}
                title={
                    confirmAction === 'submit'
                        ? t('ghi.plans.submitTitle', 'Submit Plan')
                        : confirmAction === 'proceed'
                          ? t('ghi.plans.proceedTitle', 'Proceed with Plan')
                          : t('ghi.plans.finalizeTitle', 'Finalize Plan')
                }
                message={
                    confirmAction === 'submit'
                        ? t(
                              'ghi.plans.submitConfirm',
                              'Submit this plan for approval? This will trigger workflow evaluation.'
                          )
                        : confirmAction === 'proceed'
                          ? t(
                                'ghi.plans.proceedConfirm',
                                "Proceed with this approved quote? You'll need to validate member data next."
                            )
                          : t(
                                'ghi.plans.finalizeConfirm',
                                'Finalize this plan? This will lock the plan and create a proposal. Other plans will not be finalized. This action cannot be undone.'
                            )
                }
                variant={confirmAction === 'finalize' ? 'danger' : 'warning'}
                icon={
                    confirmAction === 'finalize' ? (
                        <Lock className="w-5 h-5" />
                    ) : (
                        <AlertTriangle className="w-5 h-5" />
                    )
                }
                loading={plan.isSubmitting}
                confirmText={
                    confirmAction === 'submit'
                        ? t('ghi.plans.submit', 'Submit')
                        : confirmAction === 'proceed'
                          ? t('ghi.plans.proceed', 'Proceed')
                          : t('ghi.plans.finalize', 'Finalize')
                }
            />

            <DeleteConfirmModal
                isOpen={isDeleteConfirmOpen}
                onClose={() => setIsDeleteConfirmOpen(false)}
                onConfirm={() => {
                    setIsDeleteConfirmOpen(false)
                    onDelete(plan.quotationid)
                }}
                isDeleting={false}
                title={t('ghi.plans.deleteTitle', 'Delete Plan')}
                message={t(
                    'ghi.plans.deleteConfirm',
                    'Are you sure you want to delete this plan? This action cannot be undone.'
                )}
                details={plan.planName}
            />
        </div>
    )
}
