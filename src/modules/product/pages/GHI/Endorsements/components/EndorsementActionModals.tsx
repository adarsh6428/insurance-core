import React from 'react'
import { Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Modal } from '@/components/ui/Modal'

interface IEndorsementActionModalsProps {
    showRejectModal: boolean
    showReferBackModal: boolean
    actionRemarks: string
    isSubmitting: boolean
    onCloseRejectModal: () => void
    onCloseReferBackModal: () => void
    onRemarksChange: (value: string) => void
    onReject: () => void
    onReferBack: () => void
}

export const EndorsementActionModals: React.FC<
    IEndorsementActionModalsProps
> = ({
    showRejectModal,
    showReferBackModal,
    actionRemarks,
    isSubmitting,
    onCloseRejectModal,
    onCloseReferBackModal,
    onRemarksChange,
    onReject,
    onReferBack,
}) => {
    const { t } = useTranslation()

    return (
        <>
            {/* Reject Modal */}
            <Modal
                isOpen={showRejectModal}
                onClose={onCloseRejectModal}
                title={t('endorsement.rejectEndorsement', 'Reject Endorsement')}
                size="sm"
                footer={
                    <div className="flex items-center justify-end gap-2 p-4">
                        <button
                            type="button"
                            onClick={onCloseRejectModal}
                            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={onReject}
                            disabled={!actionRemarks.trim() || isSubmitting}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors"
                        >
                            {isSubmitting && (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            {t('endorsement.confirmReject', 'Confirm Reject')}
                        </button>
                    </div>
                }
            >
                <div className="p-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {t('endorsement.rejectionReason', 'Rejection Reason')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                        value={actionRemarks}
                        onChange={(e) => onRemarksChange(e.target.value)}
                        rows={3}
                        placeholder={t(
                            'endorsement.enterReason',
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
                    'endorsement.referBackEndorsement',
                    'Refer Back Endorsement'
                )}
                size="sm"
                footer={
                    <div className="flex items-center justify-end gap-2 p-4">
                        <button
                            type="button"
                            onClick={onCloseReferBackModal}
                            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={onReferBack}
                            disabled={!actionRemarks.trim() || isSubmitting}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg transition-colors"
                        >
                            {isSubmitting && (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            {t(
                                'endorsement.confirmReferBack',
                                'Confirm Refer Back'
                            )}
                        </button>
                    </div>
                }
            >
                <div className="p-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {t('endorsement.referBackRemarks', 'Remarks')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                        value={actionRemarks}
                        onChange={(e) => onRemarksChange(e.target.value)}
                        rows={3}
                        placeholder={t(
                            'endorsement.enterRemarks',
                            'Enter remarks for referring back...'
                        )}
                        className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm py-2 px-3 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500"
                    />
                </div>
            </Modal>
        </>
    )
}
