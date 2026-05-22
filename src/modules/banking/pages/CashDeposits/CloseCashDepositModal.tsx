/**
 * CloseCashDepositModal - Modal to close a cash deposit account with bank details for payout
 */
import { Modal } from '@/components/ui/Modal'
import { API_ENDPOINTS } from '@/constants/api'
import { useTranslation } from '@/context/LanguageContext'
import { useMasterKeywordOptions } from '@/hooks/queries/useMasterKeywords'
import {
    BankDetailsSection,
    createEmptyBankDetail,
    toApiBankDetails,
    type BankDetailFormItem,
} from '@/modules/banking/components'
import { feedbackModal } from '@/store/feedbackModalStore'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { logger } from '@/utils/logger'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, Landmark, Loader2, X, XCircle } from 'lucide-react'
import React, { useCallback, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import {
    closeCashDepositSchema,
    type CloseCashDepositFormData,
} from './closeCashDeposit.schema'

interface CloseCashDepositModalProps {
    isOpen: boolean
    onClose: () => void
    accountType: string
    accountNo: string
    balanceAmount: number
    currencyCode: string
    onSuccess: () => void
}

export const CloseCashDepositModal: React.FC<CloseCashDepositModalProps> = ({
    isOpen,
    onClose,
    accountType,
    accountNo,
    balanceAmount,
    currencyCode,
    onSuccess,
}) => {
    const { t } = useTranslation()

    // Fetch penny drop statuses
    const { data: keywordsData } = useMasterKeywordOptions(['PENNYDROPSTATUS'])
    const pennyDropStatuses = keywordsData?.PENNYDROPSTATUS || []

    // Check if payout is required (balance > 0)
    const requiresPayout = balanceAmount > 0

    const form = useForm<CloseCashDepositFormData>({
        resolver: requiresPayout
            ? zodResolver(closeCashDepositSchema)
            : undefined,
        defaultValues: {
            bankDetails: [createEmptyBankDetail(true)],
        },
        mode: 'onSubmit',
    })

    const {
        setValue,
        watch,
        handleSubmit,
        reset,
        formState: { isSubmitting },
    } = form

    // Targeted watch for BankDetailsSection reactivity
    const bankDetails = watch('bankDetails') as BankDetailFormItem[]

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            reset({ bankDetails: [createEmptyBankDetail(true)] })
        }
    }, [isOpen, reset])

    // Bridge callbacks for BankDetailsSection (id-based → RHF state)
    const addBankDetail = useCallback(() => {
        const current = form.getValues('bankDetails') as BankDetailFormItem[]
        setValue('bankDetails', [...current, createEmptyBankDetail(false)])
    }, [form, setValue])

    const removeBankDetail = useCallback(
        (id: string) => {
            const current = form.getValues(
                'bankDetails'
            ) as BankDetailFormItem[]
            const filtered = current.filter((b) => b.id !== id)
            if (filtered.length > 0 && !filtered.some((b) => b.isprimary)) {
                filtered[0] = { ...filtered[0], isprimary: true }
            }
            setValue('bankDetails', filtered)
        },
        [form, setValue]
    )

    const updateBankDetail = useCallback(
        (
            id: string,
            field: keyof BankDetailFormItem,
            value: string | boolean
        ) => {
            const current = form.getValues(
                'bankDetails'
            ) as BankDetailFormItem[]
            setValue(
                'bankDetails',
                current.map((bank) =>
                    bank.id === id ? { ...bank, [field]: value } : bank
                )
            )
        },
        [form, setValue]
    )

    const setPrimaryBankDetail = useCallback(
        (id: string) => {
            const current = form.getValues(
                'bankDetails'
            ) as BankDetailFormItem[]
            setValue(
                'bankDetails',
                current.map((bank) => ({
                    ...bank,
                    isprimary: bank.id === id,
                }))
            )
        },
        [form, setValue]
    )

    // Derive validation errors for BankDetailsSection from RHF errors
    const formErrors = form.formState.errors
    const validationErrors: Record<string, string> = {}
    if (formErrors.bankDetails?.message) {
        const msg = formErrors.bankDetails.message
        if (msg.toLowerCase().includes('primary'))
            validationErrors.bankdetails = msg
        else if (msg.toLowerCase().includes('account number'))
            validationErrors.accountnumber = msg
        else if (msg.toLowerCase().includes('ifsc'))
            validationErrors.ifsccode = msg
        else validationErrors.bankdetails = msg
    }

    // Handle close action
    const onValid = async (data: CloseCashDepositFormData) => {
        try {
            const config = getSelectedConfig()
            const payload: Record<string, unknown> = {
                accounttype: accountType,
                cashdepositaccountno: accountNo,
                companycode: config.companycode,
            }

            if (requiresPayout) {
                payload.bankdetails = toApiBankDetails(
                    data.bankDetails as BankDetailFormItem[]
                )
            }

            await apiClient.post(API_ENDPOINTS.CASH_DEPOSITS.CLOSE, payload, {
                suppressToast: true,
            })

            feedbackModal.success({
                title: t('cashDeposits.accountClosed', 'Account Closed'),
                message: requiresPayout
                    ? t(
                          'cashDeposits.accountClosedDesc',
                          'The cash deposit account has been closed successfully. Payout will be processed to the provided bank account.'
                      )
                    : t(
                          'cashDeposits.accountClosedDescNoBalance',
                          'The cash deposit account has been closed successfully.'
                      ),
                entityId: accountNo,
                entityLabel: t('cashDeposits.accountNumber', 'Account Number'),
                secondaryAction: {
                    label: t('common.backToList', 'Back to List'),
                    path: '/banking/cash-deposits',
                },
            })
            onSuccess()
            onClose()
        } catch (error: unknown) {
            logger.error(
                'CloseCashDepositModal',
                'Failed to close cash deposit:',
                error
            )

            feedbackModal.apiError(error, {
                title: t('common.error', 'Error'),
                message: t(
                    'cashDeposits.closeError',
                    'Failed to close the cash deposit account.'
                ),
                onRetry: () => handleSubmit(onValid)(),
            })
        }
    }

    const handleCloseAccount = requiresPayout
        ? handleSubmit(onValid)
        : () => onValid({ bankDetails: [] })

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
                            {t(
                                'cashDeposits.closeAccount',
                                'Close Cash Deposit Account'
                            )}
                        </h4>
                        <p className="text-xs text-white/80 font-body">
                            {accountType} • {accountNo}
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
                        {t('cashDeposits.closeAccount', 'Close Account')}
                    </>
                )}
            </button>
        </div>
    )

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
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
                            {requiresPayout
                                ? t(
                                      'cashDeposits.closeWarningDesc',
                                      'This will close the cash deposit account and initiate a payout of the remaining balance to the bank account provided below.'
                                  )
                                : t(
                                      'cashDeposits.closeWarningDescNoBalance',
                                      'This will close the cash deposit account. No payout is required as the balance is zero.'
                                  )}
                        </p>
                    </div>
                </div>

                {/* Account Summary */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('cashDeposits.accountNo', 'Account No')}
                            </span>
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                                {accountNo}
                            </p>
                        </div>
                        <div>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t(
                                    'cashDeposits.balanceAmount',
                                    'Balance Amount'
                                )}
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

                {/* Payment Method Display - only if payout required */}
                {requiresPayout && (
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2 mb-1">
                            <Landmark className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                {t('banking.paymentMethod', 'Payment Method')}
                            </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t('banking.neft', 'NEFT')}
                        </p>
                    </div>
                )}

                {/* Bank Details Section - only if payout required */}
                {requiresPayout && (
                    <BankDetailsSection
                        bankDetails={bankDetails}
                        onAddBank={addBankDetail}
                        onRemoveBank={removeBankDetail}
                        onUpdateBank={updateBankDetail}
                        onSetPrimaryBank={setPrimaryBankDetail}
                        pennyDropStatuses={pennyDropStatuses}
                        errors={validationErrors}
                    />
                )}
            </div>
        </Modal>
    )
}

export default CloseCashDepositModal
