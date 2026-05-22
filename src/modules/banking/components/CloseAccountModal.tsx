/**
 * CloseAccountModal - Simple confirmation modal to close financial accounts
 * Used for Bank Guarantees and Credit Lines (no bank details required)
 */
import React, { useState } from 'react'
import { logger } from '@/utils/logger'
import { useTranslation } from '@/context/LanguageContext'
import { Loader2, XCircle, AlertTriangle, X } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { feedbackModal } from '@/store/feedbackModalStore'

type AccountType = 'BG' | 'CL'

interface CloseAccountModalProps {
    isOpen: boolean
    onClose: () => void
    accountType: AccountType
    accountNo: string
    accountLabel: string
    balanceAmount?: number
    limitAmount?: number
    currencyCode?: string
    onSuccess: () => void
}

export const CloseAccountModal: React.FC<CloseAccountModalProps> = ({
    isOpen,
    onClose,
    accountType,
    accountNo,
    balanceAmount = 0,
    currencyCode = 'INR',
    onSuccess,
}) => {
    const { t } = useTranslation()
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Get account type specific labels
    const getLabels = () => {
        switch (accountType) {
            case 'BG':
                return {
                    title: t(
                        'bankGuarantees.closeAccount',
                        'Close Bank Guarantee'
                    ),
                    subtitle: t(
                        'bankGuarantees.bankGuarantee',
                        'Bank Guarantee'
                    ),
                    accountLabel: t(
                        'bankGuarantees.guaranteeNo',
                        'Guarantee No'
                    ),
                    successTitle: t(
                        'bankGuarantees.accountClosed',
                        'Bank Guarantee Closed'
                    ),
                    successMessage: t(
                        'bankGuarantees.accountClosedDesc',
                        'The bank guarantee has been closed successfully.'
                    ),
                    basePath: '/banking/bank-guarantees',
                }
            case 'CL':
                return {
                    title: t('creditLines.closeAccount', 'Close Credit Line'),
                    subtitle: t('creditLines.creditLine', 'Credit Line'),
                    accountLabel: t('creditLines.accountNo', 'Account No'),
                    successTitle: t(
                        'creditLines.accountClosed',
                        'Credit Line Closed'
                    ),
                    successMessage: t(
                        'creditLines.accountClosedDesc',
                        'The credit line has been closed successfully.'
                    ),
                    basePath: '/banking/credit-lines',
                }
            default:
                return {
                    title: t('common.closeAccount', 'Close Account'),
                    subtitle: t('common.account', 'Account'),
                    accountLabel: t('common.accountNo', 'Account No'),
                    successTitle: t('common.accountClosed', 'Account Closed'),
                    successMessage: t(
                        'common.accountClosedDesc',
                        'The account has been closed successfully.'
                    ),
                    basePath: '/banking',
                }
        }
    }

    const labels = getLabels()

    // Handle close action
    const handleCloseAccount = async () => {
        setIsSubmitting(true)
        try {
            const config = getSelectedConfig()
            let endpoint: string
            let payload: Record<string, unknown>

            if (accountType === 'BG') {
                endpoint = API_ENDPOINTS.BANK_GUARANTEES.CLOSE
                payload = {
                    bankguaranteeno: accountNo,
                    companycode: config.companycode,
                }
            } else {
                endpoint = API_ENDPOINTS.CREDIT_LINES.CLOSE
                payload = {
                    creditlineaccountno: accountNo,
                    companycode: config.companycode,
                }
            }

            await apiClient.post(endpoint, payload)

            feedbackModal.success({
                title: labels.successTitle,
                message: labels.successMessage,
                entityId: accountNo,
                entityLabel: labels.accountLabel,
                secondaryAction: {
                    label: t('common.backToList', 'Back to List'),
                    path: labels.basePath,
                },
            })
            onSuccess()
            onClose()
        } catch (error) {
            logger.error('CloseAccountModal', 'Failed to close account:', error)
            feedbackModal.apiError(error, {
                title: t('common.error', 'Error'),
                message: t(
                    'common.closeError',
                    'Failed to close the account. Please try again.'
                ),
                onRetry: handleCloseAccount,
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    // Custom header with rose gradient for destructive action
    const customHeader = (
        <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-rose-500 to-rose-600">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                        <XCircle className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h4 className="font-display text-base font-semibold text-white">
                            {labels.title}
                        </h4>
                        <p className="text-xs text-white/80 font-body">
                            {labels.subtitle} • {accountNo}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                >
                    <X className="w-4 h-4 text-white" />
                </button>
            </div>
        </div>
    )

    // Footer with action buttons
    const footer = (
        <div className="flex items-center justify-end gap-3">
            <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
                {t('common.cancel', 'Cancel')}
            </button>
            <button
                type="button"
                onClick={handleCloseAccount}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors"
            >
                {isSubmitting ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t('common.processing', 'Processing...')}
                    </>
                ) : (
                    <>
                        <XCircle className="w-4 h-4" />
                        {t('common.closeAccount', 'Close Account')}
                    </>
                )}
            </button>
        </div>
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="md"
            customHeader={customHeader}
            footer={footer}
            showCloseButton={false}
        >
            <div className="space-y-5">
                {/* Warning Banner */}
                <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                            {t('common.closeWarningTitle', 'Permanent Action')}
                        </h4>
                        <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                            {t(
                                'common.closeWarningDesc',
                                'This action will permanently close the account. This cannot be undone.'
                            )}
                        </p>
                    </div>
                </div>

                {/* Account Summary */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {labels.accountLabel}
                            </span>
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                                {accountNo}
                            </p>
                        </div>
                        <div>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('common.balance', 'Balance')}
                            </span>
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                                {currencyCode}{' '}
                                {balanceAmount.toLocaleString('en-IN', {
                                    minimumFractionDigits: 2,
                                })}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default CloseAccountModal
