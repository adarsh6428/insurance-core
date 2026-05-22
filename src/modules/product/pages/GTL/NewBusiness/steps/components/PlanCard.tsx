/**
 * PlanCard - Plan variant card in grid view for GTL Plans Manager
 *
 * Shows: plan name, SA type, enabled covers count, premium, rate per mille,
 * status badge, edit/clone/delete actions, compare checkbox.
 * Mirrors GHI PlanCard pattern adapted for GTL domain.
 */
import clsx from 'clsx'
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
    Lock,
    ExternalLink,
} from 'lucide-react'
import React, { useState, useCallback } from 'react'

import { Button, IconButton } from '@/components/ui/Button'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { ConfirmModal } from '@/components/ui/Modal'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import {
    GTL_PLAN_STATUS,
    GTL_PLAN_STATUS_LABELS,
    GTL_PLAN_STATUS_COLORS,
    GTL_POST_SUBMIT_STATUSES,
    GTL_SA_TYPES,
} from '../../../constants/gtl'
import type { IGTLPlanVariant } from '../../../types/gtl.types'

interface IPlanCardProps {
    plan: IGTLPlanVariant
    isSelected: boolean
    isAnyOperationInProgress: boolean
    onView: (planId: string) => void
    onEdit: (planId: string) => void
    onCalculate: (planId: string) => void
    onClone: (planId: string) => void
    onDelete: (planId: string) => void
    onToggleComparison: (planId: string) => void
    onSubmit: (planId: string) => void
    onViewSTPRules: (planId: string) => void
    onGoToUW?: (planId: string) => void
    readOnly?: boolean
}

const SA_TYPE_LABELS: Record<string, string> = {
    [GTL_SA_TYPES.FLAT]: 'Flat',
    [GTL_SA_TYPES.GRADED]: 'Graded',
    [GTL_SA_TYPES.MULTIPLE_OF_SALARY]: 'Salary Multiple',
}

export const PlanCard: React.FC<IPlanCardProps> = ({
    plan,
    isSelected,
    isAnyOperationInProgress,
    onView,
    onEdit,
    onCalculate,
    onClone,
    onDelete,
    onToggleComparison,
    onSubmit,
    onViewSTPRules,
    onGoToUW,
    readOnly,
}) => {
    const { t } = useTranslation()
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [confirmAction, setConfirmAction] = useState<'submit' | null>(null)
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
    const actionsDisabled = isAnyOperationInProgress || readOnly
    const isFinalized =
        plan.isFinalized || plan.status === GTL_PLAN_STATUS.FINALIZED
    const isPostSubmit = GTL_POST_SUBMIT_STATUSES.has(plan.status)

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
            {/* Header: checkbox + name + status + menu */}
            <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleComparison(plan.quotationid)}
                        className="w-4 h-4 rounded border-gray-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500"
                        aria-label={t(
                            'gtl.wizard.plans.selectForCompare',
                            'Select for comparison'
                        )}
                    />
                    {plan.isPrimary && (
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500 flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate block">
                            {plan.planName}
                        </span>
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
                            GTL_PLAN_STATUS_COLORS[plan.status] ||
                                GTL_PLAN_STATUS_COLORS.DRAFT
                        )}
                    >
                        {isFinalized && <Lock className="w-2.5 h-2.5" />}
                        {GTL_PLAN_STATUS_LABELS[plan.status] || plan.status}
                    </span>

                    {/* More menu */}
                    {!plan.isPrimary && !readOnly && (
                        <div className="relative">
                            <IconButton
                                icon={<MoreVertical />}
                                size="sm"
                                variant="ghost"
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                className="text-gray-400! hover:bg-gray-100! dark:hover:bg-slate-700!"
                                aria-label="Plan actions"
                            />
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
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                handleMenuAction(() =>
                                                    onClone(plan.quotationid)
                                                )
                                            }
                                            disabled={actionsDisabled}
                                            className="flex items-center gap-2 w-full! px-3! py-1.5! text-sm! text-gray-700! dark:text-gray-300! hover:bg-gray-50! dark:hover:bg-slate-700! rounded-none! justify-start!"
                                        >
                                            <Copy className="w-3.5 h-3.5" />
                                            {t(
                                                'gtl.wizard.plans.clone',
                                                'Clone'
                                            )}
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                handleMenuAction(() =>
                                                    setIsDeleteConfirmOpen(true)
                                                )
                                            }
                                            disabled={actionsDisabled}
                                            className="flex items-center gap-2 w-full! px-3! py-1.5! text-sm! text-red-600! dark:text-red-400! hover:bg-red-50! dark:hover:bg-red-900/20! rounded-none! justify-start!"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            {t(
                                                'gtl.wizard.plans.delete',
                                                'Delete'
                                            )}
                                        </Button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* SA Type + Covers */}
            <div className="flex items-center gap-3 mb-2 text-xs text-gray-500 dark:text-gray-400">
                <span>
                    SA:{' '}
                    {SA_TYPE_LABELS[plan.saType || GTL_SA_TYPES.FLAT] ||
                        plan.saType ||
                        'Flat'}
                </span>
                <span className="text-gray-300 dark:text-gray-600">|</span>
                <span>
                    {plan.enabledCoversCount}{' '}
                    {t('gtl.wizard.plans.coversEnabled', 'covers enabled')}
                </span>
            </div>

            {/* Premium */}
            <div className="mb-2">
                {plan.premiumData ? (
                    <>
                        <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                            {formatAmount(plan.premiumData.finalPremium)}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-gray-400 dark:text-gray-500">
                            <span>
                                {t('gtl.wizard.plans.basePremLabel', 'Base')}:{' '}
                                {formatAmount(plan.premiumData.basePremium)}
                            </span>
                            {plan.premiumData.ratePerMille !== undefined && (
                                <>
                                    <span className="text-gray-300 dark:text-gray-600">
                                        |
                                    </span>
                                    <span>
                                        Rate:{' '}
                                        {plan.premiumData.ratePerMille.toFixed(
                                            2
                                        )}{' '}
                                        &#x2030;
                                    </span>
                                </>
                            )}
                        </div>
                    </>
                ) : (
                    <p className="text-sm text-gray-400 dark:text-gray-500 italic">
                        {t(
                            'gtl.wizard.plans.notCalculated',
                            'Not yet calculated'
                        )}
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
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onViewSTPRules(plan.quotationid)
                                }}
                                className="text-[10px]! text-primary-600! dark:text-primary-400! hover:underline! p-0! h-auto!"
                            >
                                {t('gtl.wizard.plans.viewRules', 'View Rules')}{' '}
                                ({plan.stpFailedRules.length})
                            </Button>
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
            {plan.isDirty && plan.status === GTL_PLAN_STATUS.CALCULATED && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mb-2">
                    {t('gtl.wizard.plans.recalcNeeded', 'Recalculate needed')}
                </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-slate-700 flex-wrap">
                <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onView(plan.quotationid)}
                    className="flex items-center gap-1 px-3! py-1.5! text-xs! font-medium! bg-gray-50! dark:bg-slate-700! text-gray-700! dark:text-gray-300! hover:bg-gray-100! dark:hover:bg-slate-600!"
                >
                    <Eye className="w-3 h-3" />
                    {t('gtl.wizard.plans.view', 'View')}
                </Button>

                {!isPostSubmit && !isFinalized && (
                    <>
                        <Button
                            size="sm"
                            onClick={() => onEdit(plan.quotationid)}
                            disabled={actionsDisabled}
                            className="flex items-center gap-1 px-3! py-1.5! text-xs! font-medium! bg-primary-50! dark:bg-primary-900/20! text-primary-700! dark:text-primary-300! hover:bg-primary-100! dark:hover:bg-primary-900/40!"
                        >
                            <Pencil className="w-3 h-3" />
                            {t('gtl.wizard.plans.edit', 'Edit')}
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onCalculate(plan.quotationid)}
                            disabled={actionsDisabled || plan.isCalculating}
                            className="flex items-center gap-1 px-3! py-1.5! text-xs! font-medium! bg-gray-50! dark:bg-slate-700! text-gray-700! dark:text-gray-300! hover:bg-gray-100! dark:hover:bg-slate-600!"
                        >
                            {plan.isCalculating ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                                <Calculator className="w-3 h-3" />
                            )}
                            {t('gtl.wizard.plans.calculate', 'Calculate')}
                        </Button>
                    </>
                )}

                {plan.status === GTL_PLAN_STATUS.CALCULATED && !readOnly && (
                    <Button
                        size="sm"
                        onClick={() => setConfirmAction('submit')}
                        disabled={actionsDisabled || plan.isSubmitting}
                        className="flex items-center gap-1 px-3! py-1.5! text-xs! font-medium! bg-green-50! dark:bg-green-900/20! text-green-700! dark:text-green-300! hover:bg-green-100! dark:hover:bg-green-900/40!"
                    >
                        {plan.isSubmitting ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                            <Send className="w-3 h-3" />
                        )}
                        {t('gtl.wizard.plans.submit', 'Submit')}
                    </Button>
                )}

                {isFinalized && (
                    <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        {t('gtl.wizard.plans.locked', 'Locked')}
                    </span>
                )}

                {isPostSubmit && onGoToUW && (
                    <Button
                        size="sm"
                        onClick={() => onGoToUW(plan.quotationid)}
                        className="flex items-center gap-1 px-3! py-1.5! text-xs! font-medium! bg-indigo-50! dark:bg-indigo-900/20! text-indigo-700! dark:text-indigo-300! hover:bg-indigo-100! dark:hover:bg-indigo-900/40!"
                    >
                        <ExternalLink className="w-3 h-3" />
                        {t('gtl.wizard.plans.goToUW', 'Go to UW Review')}
                    </Button>
                )}
            </div>

            {/* Confirmation Modal */}
            <ConfirmModal
                isOpen={confirmAction !== null}
                onClose={() => setConfirmAction(null)}
                onConfirm={() => {
                    if (confirmAction === 'submit') onSubmit(plan.quotationid)
                    setConfirmAction(null)
                }}
                title={t('gtl.wizard.plans.submitTitle', 'Submit Plan')}
                message={t(
                    'gtl.wizard.plans.submitConfirm',
                    'Submit this plan for approval? This will trigger workflow evaluation.'
                )}
                variant="warning"
                icon={<AlertTriangle className="w-5 h-5" />}
                loading={plan.isSubmitting}
                confirmText={t('gtl.wizard.plans.submit', 'Submit')}
            />

            <DeleteConfirmModal
                isOpen={isDeleteConfirmOpen}
                onClose={() => setIsDeleteConfirmOpen(false)}
                onConfirm={() => {
                    setIsDeleteConfirmOpen(false)
                    onDelete(plan.quotationid)
                }}
                isDeleting={false}
                title={t('gtl.wizard.plans.deleteTitle', 'Delete Plan')}
                message={t(
                    'gtl.wizard.plans.deleteConfirm',
                    'Are you sure you want to delete this plan? This action cannot be undone.'
                )}
                details={plan.planName}
            />
        </div>
    )
}
