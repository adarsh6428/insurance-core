/**
 * EndorsementActionModals - Confirmation modals for GTL endorsement actions
 * Submit, Approve, Reject with remarks
 */
import { Loader2 } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

interface IEndorsementActionModalsProps {
    /** Show/hide submit confirmation modal */
    showSubmitModal?: boolean
    /** Show/hide reject modal */
    showRejectModal: boolean
    /** Show/hide refer back modal */
    showReferBackModal: boolean
    /** Current remarks text */
    actionRemarks: string
    /** Whether an action is in progress */
    isSubmitting: boolean
    /** Close submit modal */
    onCloseSubmitModal?: () => void
    /** Close reject modal */
    onCloseRejectModal: () => void
    /** Close refer back modal */
    onCloseReferBackModal: () => void
    /** Update remarks */
    onRemarksChange: (value: string) => void
    /** Confirm submit */
    onSubmit?: () => void
    /** Confirm reject */
    onReject: () => void
    /** Confirm refer back */
    onReferBack: () => void
}

// ============================================================================
// Component
// ============================================================================

export const EndorsementActionModals: React.FC<
    IEndorsementActionModalsProps
> = ({
    showSubmitModal = false,
    showRejectModal,
    showReferBackModal,
    actionRemarks,
    isSubmitting,
    onCloseSubmitModal,
    onCloseRejectModal,
    onCloseReferBackModal,
    onRemarksChange,
    onSubmit,
    onReject,
    onReferBack,
}) => {
    const { t } = useTranslation()

    return (
        <>
            {/* Submit Confirmation Modal */}
            {onCloseSubmitModal && onSubmit && (
                <Modal
                    isOpen={showSubmitModal}
                    onClose={onCloseSubmitModal}
                    title={t(
                        'gtl.endorsement.submitEndorsement',
                        'Submit Endorsement'
                    )}
                    size="sm"
                    footer={
                        <div className="flex items-center justify-end gap-2 p-4">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={onCloseSubmitModal}
                                className="px-4! py-2! text-sm! font-medium! text-gray-700! dark:text-gray-300! hover:bg-gray-100! dark:hover:bg-slate-700!"
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                size="sm"
                                onClick={onSubmit}
                                disabled={isSubmitting}
                                className="inline-flex items-center gap-1.5 px-4! py-2! text-sm! font-medium! text-white! bg-primary-600! hover:bg-primary-700!"
                            >
                                {isSubmitting && (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                )}
                                {t(
                                    'gtl.endorsement.confirmSubmit',
                                    'Confirm Submit'
                                )}
                            </Button>
                        </div>
                    }
                >
                    <div className="p-4">
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                            {t(
                                'gtl.endorsement.submitConfirmation',
                                'Are you sure you want to submit this endorsement for review? This action cannot be undone.'
                            )}
                        </p>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mt-4 mb-2">
                            {t(
                                'gtl.endorsement.submitRemarks',
                                'Remarks (optional)'
                            )}
                        </label>
                        <textarea
                            value={actionRemarks}
                            onChange={(e) => onRemarksChange(e.target.value)}
                            rows={2}
                            placeholder={t(
                                'gtl.endorsement.enterRemarks',
                                'Enter optional remarks...'
                            )}
                            className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-2 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500"
                        />
                    </div>
                </Modal>
            )}

            {/* Reject Modal */}
            <Modal
                isOpen={showRejectModal}
                onClose={onCloseRejectModal}
                title={t(
                    'gtl.endorsement.rejectEndorsement',
                    'Reject Endorsement'
                )}
                size="sm"
                footer={
                    <div className="flex items-center justify-end gap-2 p-4">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onCloseRejectModal}
                            className="px-4! py-2! text-sm! font-medium! text-gray-700! dark:text-gray-300! hover:bg-gray-100! dark:hover:bg-slate-700!"
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            size="sm"
                            onClick={onReject}
                            disabled={!actionRemarks.trim() || isSubmitting}
                            className="inline-flex items-center gap-1.5 px-4! py-2! text-sm! font-medium! text-white! bg-rose-600! hover:bg-rose-700!"
                        >
                            {isSubmitting && (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            {t(
                                'gtl.endorsement.confirmReject',
                                'Confirm Reject'
                            )}
                        </Button>
                    </div>
                }
            >
                <div className="p-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {t(
                            'gtl.endorsement.rejectionReason',
                            'Rejection Reason'
                        )}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                        value={actionRemarks}
                        onChange={(e) => onRemarksChange(e.target.value)}
                        rows={3}
                        placeholder={t(
                            'gtl.endorsement.enterReason',
                            'Enter reason for rejection...'
                        )}
                        className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-2 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500"
                    />
                </div>
            </Modal>

            {/* Refer Back Modal */}
            <Modal
                isOpen={showReferBackModal}
                onClose={onCloseReferBackModal}
                title={t(
                    'gtl.endorsement.referBackEndorsement',
                    'Refer Back Endorsement'
                )}
                size="sm"
                footer={
                    <div className="flex items-center justify-end gap-2 p-4">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onCloseReferBackModal}
                            className="px-4! py-2! text-sm! font-medium! text-gray-700! dark:text-gray-300! hover:bg-gray-100! dark:hover:bg-slate-700!"
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            size="sm"
                            onClick={onReferBack}
                            disabled={!actionRemarks.trim() || isSubmitting}
                            className="inline-flex items-center gap-1.5 px-4! py-2! text-sm! font-medium! text-white! bg-amber-600! hover:bg-amber-700!"
                        >
                            {isSubmitting && (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            {t(
                                'gtl.endorsement.confirmReferBack',
                                'Confirm Refer Back'
                            )}
                        </Button>
                    </div>
                }
            >
                <div className="p-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {t('gtl.endorsement.referBackRemarks', 'Remarks')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                        value={actionRemarks}
                        onChange={(e) => onRemarksChange(e.target.value)}
                        rows={3}
                        placeholder={t(
                            'gtl.endorsement.enterReferBackRemarks',
                            'Enter remarks for referring back...'
                        )}
                        className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-2 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500"
                    />
                </div>
            </Modal>
        </>
    )
}
