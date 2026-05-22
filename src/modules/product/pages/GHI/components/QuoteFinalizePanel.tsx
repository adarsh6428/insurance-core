/**
 * QuoteFinalizePanel - Panel for finalizing a GHI quote before proposal creation.
 *
 * Displays a checklist of mandatory prerequisites (sections saved, member data,
 * premium calculated, member validated) and provides a confirmation flow to
 * finalize the quote via finalizeQuote + createProposal APIs.
 */
import React, { useState, useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import {
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Loader2,
    Lock,
} from 'lucide-react'
import { GHI_PLAN_STATUS } from '../constants/ghi'

// =============================================================================
// Types
// =============================================================================

interface QuoteFinalizePanelProps {
    quotationid: string
    hasMemberData: boolean
    hasPremium: boolean
    hasMemberValidation: boolean
    planStatus: string
    onFinalized: (proposalId: string) => void
    readOnly?: boolean
}

interface ChecklistItem {
    id: string
    labelKey: string
    fallback: string
    checked: boolean
}

// =============================================================================
// Component
// =============================================================================

export const QuoteFinalizePanel: React.FC<QuoteFinalizePanelProps> = ({
    quotationid,
    hasMemberData,
    hasPremium,
    hasMemberValidation,
    planStatus,
    onFinalized,
    readOnly = false,
}) => {
    const { t } = useTranslation()

    // --- State -----------------------------------------------------------------
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // --- Checklist -------------------------------------------------------------
    const checklistItems: ChecklistItem[] = useMemo(
        () => [
            {
                id: 'sections_saved',
                labelKey: 'ghi.finalize.sectionsSaved',
                fallback: 'All required sections saved',
                checked: true, // Always true at finalization stage
            },
            {
                id: 'member_data',
                labelKey: 'ghi.finalize.memberData',
                fallback: 'Member data uploaded',
                checked: hasMemberData,
            },
            {
                id: 'premium_calculated',
                labelKey: 'ghi.finalize.premiumCalculated',
                fallback: 'Premium calculated',
                checked: hasPremium,
            },
            {
                id: 'member_validated',
                labelKey: 'ghi.finalize.memberValidated',
                fallback: 'Member data validated',
                checked: hasMemberValidation,
            },
        ],
        [hasMemberData, hasPremium, hasMemberValidation]
    )

    const allChecked = useMemo(
        () => checklistItems.every((item) => item.checked),
        [checklistItems]
    )

    const isAlreadyFinalized = planStatus === GHI_PLAN_STATUS.FINALIZED

    // --- Handlers --------------------------------------------------------------
    const handleToggleConfirm = useCallback(() => {
        setIsConfirmOpen((prev) => !prev)
    }, [])

    const handleFinalize = useCallback(async () => {
        if (!allChecked || isSubmitting || isAlreadyFinalized) return

        setIsSubmitting(true)

        try {
            const { finalizeQuote, createProposal } =
                await import('../services/ghiProposalService')
            const { getTodayApiFormat } = await import('@/constants/date')

            // Step 1: Finalize the quote
            await finalizeQuote(quotationid, getTodayApiFormat())

            // Step 2: Create proposal
            const proposalResp = await createProposal(quotationid, quotationid)
            const proposalId =
                proposalResp.data?.response?.quotationid || quotationid

            toast.success(
                t('ghi.finalize.success', 'Quote finalized. Proposal created.')
            )
            setIsConfirmOpen(false)
            onFinalized(proposalId)
        } catch (error) {
            logger.error('QuoteFinalizePanel', 'Finalization failed', error)
            toast.error(
                t(
                    'ghi.finalize.error',
                    'Failed to finalize quote. Please try again.'
                )
            )
        } finally {
            setIsSubmitting(false)
        }
    }, [
        allChecked,
        isSubmitting,
        isAlreadyFinalized,
        quotationid,
        onFinalized,
        t,
    ])

    // --- Render ----------------------------------------------------------------
    return (
        <div className="rounded-xl border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm">
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-700">
                <div className="w-9 h-9 rounded-lg bg-primary-50 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                    <Lock className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {t('ghi.finalize.title', 'Finalize Quote')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {isAlreadyFinalized
                            ? t(
                                  'ghi.finalize.alreadyFinalized',
                                  'This quote has been finalized'
                              )
                            : t(
                                  'ghi.finalize.subtitle',
                                  'Complete all items before finalizing'
                              )}
                    </p>
                </div>
            </div>

            {/* Checklist */}
            <div className="px-5 py-4 space-y-3">
                {checklistItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                        {item.checked ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
                        ) : (
                            <XCircle className="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0" />
                        )}
                        <span
                            className={`text-sm ${
                                item.checked
                                    ? 'text-slate-700 dark:text-slate-300'
                                    : 'text-red-600 dark:text-red-400 font-medium'
                            }`}
                        >
                            {t(item.labelKey, item.fallback)}
                        </span>
                    </div>
                ))}
            </div>

            {/* Status indicator */}
            {!allChecked && !isAlreadyFinalized && (
                <div className="mx-5 mb-4 flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary-50 dark:bg-slate-700 border border-secondary-200 dark:border-slate-600">
                    <AlertTriangle className="w-4 h-4 text-secondary-600 dark:text-secondary-400 flex-shrink-0" />
                    <span className="text-xs font-medium text-secondary-700 dark:text-secondary-300">
                        {t(
                            'ghi.finalize.incompleteWarning',
                            'Complete all checklist items to enable finalization'
                        )}
                    </span>
                </div>
            )}

            {/* Finalize Button */}
            {!readOnly && !isAlreadyFinalized && (
                <div className="px-5 pb-4 space-y-3">
                    <button
                        type="button"
                        onClick={handleToggleConfirm}
                        disabled={!allChecked || isSubmitting}
                        className="w-full px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors
                       bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600
                       text-white
                       disabled:opacity-50 disabled:cursor-not-allowed
                       flex items-center justify-center gap-2"
                    >
                        <Lock className="w-4 h-4" />
                        {t('ghi.finalize.finalizeButton', 'Finalize Quote')}
                    </button>

                    {/* Confirmation section (collapsible) */}
                    {isConfirmOpen && (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 p-4 space-y-3">
                            <p className="text-sm text-slate-700 dark:text-slate-300">
                                {t(
                                    'ghi.finalize.confirmText',
                                    'Are you sure you want to finalize this quote? This action cannot be undone. The quote will be locked and a proposal will be created.'
                                )}
                            </p>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={handleFinalize}
                                    disabled={isSubmitting}
                                    className="flex-1 px-4 py-2 text-sm font-semibold rounded-lg transition-colors
                             bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600
                             text-white
                             disabled:opacity-50 disabled:cursor-not-allowed
                             flex items-center justify-center gap-2"
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="w-4 h-4" />
                                    )}
                                    {isSubmitting
                                        ? t(
                                              'ghi.finalize.processing',
                                              'Processing...'
                                          )
                                        : t(
                                              'ghi.finalize.confirmButton',
                                              'Confirm Finalization'
                                          )}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleToggleConfirm}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 text-sm font-medium rounded-lg transition-colors
                             bg-slate-200 hover:bg-slate-300 dark:bg-slate-600 dark:hover:bg-slate-500
                             text-slate-700 dark:text-slate-300
                             disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {t('common.cancel', 'Cancel')}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Read-only locked state */}
            {(readOnly || isAlreadyFinalized) && (
                <div className="px-5 pb-4">
                    <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600">
                        <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {t(
                                'ghi.finalize.readOnly',
                                'This quote has been finalized'
                            )}
                        </span>
                    </div>
                </div>
            )}
        </div>
    )
}
