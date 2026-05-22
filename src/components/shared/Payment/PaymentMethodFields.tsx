/**
 * PaymentMethodFields - Dynamic form fields based on selected payment method
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Shield } from 'lucide-react'
import { Input, Select } from '@/components/ui'
import { formatCurrency } from '@/constants/currency'
import { getClientConfig } from '@/config/client'
import { useAuthStore } from '@/store/authStore'
import { useFinancialAccountOptions } from '@/hooks/queries/useFinancialAccountOptions'
import type { PaymentMethodType, PaymentDetails } from './types'

interface PaymentMethodFieldsProps {
    selectedMethod: PaymentMethodType
    payment?: PaymentDetails
    proposerName?: string
    premiumAmount: number
    onFieldChange: (field: string, value: string) => void
    /** Compact mode for modals */
    compact?: boolean
    /** Payment purpose — affects note text */
    purpose?: string
}

export const PaymentMethodFields: React.FC<PaymentMethodFieldsProps> = ({
    selectedMethod,
    payment,
    proposerName,
    premiumAmount,
    onFieldChange,
    compact = false,
    purpose,
}) => {
    const { t } = useTranslation()
    const { user } = useAuthStore()

    // Fetch ACD accounts for the logged-in agent (always called — Rules of Hooks)
    const { options: acdOptions, isLoading: acdLoading } =
        useFinancialAccountOptions({
            payerId: user?.id,
            payerType: 'AGNT',
            instrument: 'CHDP',
            enabled: selectedMethod === 'acd' && !!user?.id,
        })

    // Fetch CCD accounts for the logged-in customer (always called — Rules of Hooks)
    const { options: ccdOptions, isLoading: ccdLoading } =
        useFinancialAccountOptions({
            payerId: user?.id,
            payerType: 'CUST',
            instrument: 'CHDP',
            enabled: selectedMethod === 'ccd' && !!user?.id,
        })

    const containerClass = compact ? 'mt-4 space-y-3' : 'mt-6 space-y-4'
    const gridClass = compact
        ? 'grid grid-cols-1 gap-3'
        : 'grid grid-cols-1 md:grid-cols-2 gap-4'

    switch (selectedMethod) {
        case 'gateway':
            return (
                <div
                    className={`${compact ? 'mt-4 p-4' : 'mt-6 p-5'} bg-linear-to-br from-primary-50-50 to-transparent dark:from-slate-700 dark:to-slate-800 rounded-xl border border-primary-100 dark:border-primary-800`}
                >
                    <div className="flex items-center gap-3 mb-3">
                        <div
                            className={`${compact ? 'p-1.5' : 'p-2'} bg-primary-100 dark:bg-slate-700 rounded-lg`}
                        >
                            <Shield
                                className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} text-primary-600 dark:text-primary-400`}
                            />
                        </div>
                        <div>
                            <p
                                className={`font-medium text-gray-900 dark:text-gray-100 ${compact ? 'text-sm' : ''}`}
                            >
                                {t('payment.securePayment')}
                            </p>
                            <p
                                className={`${compact ? 'text-xs' : 'text-sm'} text-gray-500 dark:text-gray-400`}
                            >
                                {t('payment.poweredByRazorpay')}
                            </p>
                        </div>
                    </div>
                    <p
                        className={`${compact ? 'text-xs' : 'text-sm'} text-gray-600 dark:text-gray-400`}
                    >
                        {t('payment.gatewayDescription')}
                    </p>
                </div>
            )

        case 'acd': {
            const selectedAcdAccount = acdOptions.find(
                (a) => a.value === payment?.agentCode
            )
            return (
                <div className={containerClass}>
                    <div className={gridClass}>
                        <div>
                            <label
                                className={`block ${compact ? 'text-xs' : 'text-sm'} font-medium text-gray-700 dark:text-gray-300 mb-1`}
                            >
                                {t('payment.selectDepositAccount')}
                                <span className="text-rose-500 ml-1 font-semibold">
                                    *
                                </span>
                            </label>
                            <Select
                                value={payment?.agentCode || ''}
                                onChange={(value) =>
                                    onFieldChange('agentCode', value as string)
                                }
                                options={acdOptions.map((a) => ({
                                    value: a.value,
                                    label: a.label,
                                }))}
                                placeholder={
                                    acdLoading
                                        ? t('common.loading', 'Loading...')
                                        : t('payment.selectAccount')
                                }
                                size={compact ? 'sm' : 'md'}
                                clearable
                                disabled={acdLoading}
                            />
                        </div>
                        <div className="flex items-end">
                            <div
                                className={`${compact ? 'p-2' : 'p-3'} rounded-lg border w-full ${
                                    selectedAcdAccount
                                        ? 'bg-green-50 dark:bg-slate-700 border-green-200 dark:border-green-800'
                                        : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-gray-700'
                                }`}
                            >
                                <p
                                    className={`${compact ? 'text-[10px]' : 'text-xs'} text-gray-500 dark:text-gray-400 mb-0.5`}
                                >
                                    {t('payment.availableBalance')}
                                </p>
                                <p
                                    className={`${compact ? 'text-base' : 'text-lg'} font-semibold ${
                                        selectedAcdAccount
                                            ? 'text-green-700 dark:text-green-400'
                                            : 'text-gray-900 dark:text-gray-100'
                                    }`}
                                >
                                    {selectedAcdAccount
                                        ? formatCurrency(
                                              selectedAcdAccount.balance
                                          )
                                        : '--'}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className={gridClass}>
                        <Input
                            label={t('payment.branchCode')}
                            placeholder={t('payment.enterBranchCode')}
                            value={payment?.branchCode || ''}
                            onChange={(e) =>
                                onFieldChange('branchCode', e.target.value)
                            }
                            required
                        />
                    </div>
                    {selectedAcdAccount &&
                        selectedAcdAccount.balance < premiumAmount && (
                            <div
                                className={`${compact ? 'p-3' : 'p-4'} bg-red-50 dark:bg-slate-700 rounded-lg border border-red-200 dark:border-red-800`}
                            >
                                <p
                                    className={`${compact ? 'text-xs' : 'text-sm'} text-red-800 dark:text-red-200`}
                                >
                                    {t('payment.insufficientBalance')}
                                </p>
                            </div>
                        )}
                </div>
            )
        }

        case 'ccd': {
            const selectedCcdAccount = ccdOptions.find(
                (a) => a.value === payment?.referenceNumber
            )
            return (
                <div className={containerClass}>
                    <div className={gridClass}>
                        <div>
                            <label
                                className={`block ${compact ? 'text-xs' : 'text-sm'} font-medium text-gray-700 dark:text-gray-300 mb-1`}
                            >
                                {t('payment.selectDepositAccount')}
                                <span className="text-rose-500 ml-1 font-semibold">
                                    *
                                </span>
                            </label>
                            <Select
                                value={payment?.referenceNumber || ''}
                                onChange={(value) =>
                                    onFieldChange(
                                        'referenceNumber',
                                        value as string
                                    )
                                }
                                options={ccdOptions.map((a) => ({
                                    value: a.value,
                                    label: a.label,
                                }))}
                                placeholder={
                                    ccdLoading
                                        ? t('common.loading', 'Loading...')
                                        : t('payment.selectAccount')
                                }
                                size={compact ? 'sm' : 'md'}
                                clearable
                                disabled={ccdLoading}
                            />
                        </div>
                        <div className="flex items-end">
                            <div
                                className={`${compact ? 'p-2' : 'p-3'} rounded-lg border w-full ${
                                    selectedCcdAccount
                                        ? 'bg-green-50 dark:bg-slate-700 border-green-200 dark:border-green-800'
                                        : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-gray-700'
                                }`}
                            >
                                <p
                                    className={`${compact ? 'text-[10px]' : 'text-xs'} text-gray-500 dark:text-gray-400 mb-0.5`}
                                >
                                    {t('payment.availableBalance')}
                                </p>
                                <p
                                    className={`${compact ? 'text-base' : 'text-lg'} font-semibold ${
                                        selectedCcdAccount
                                            ? 'text-green-700 dark:text-green-400'
                                            : 'text-gray-900 dark:text-gray-100'
                                    }`}
                                >
                                    {selectedCcdAccount
                                        ? formatCurrency(
                                              selectedCcdAccount.balance
                                          )
                                        : '--'}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className={gridClass}>
                        <Input
                            label={t('payment.branchCode')}
                            placeholder={t('payment.enterBranchCode')}
                            value={payment?.branchCode || ''}
                            onChange={(e) =>
                                onFieldChange('branchCode', e.target.value)
                            }
                            required
                        />
                    </div>
                    {selectedCcdAccount &&
                        selectedCcdAccount.balance < premiumAmount && (
                            <div
                                className={`${compact ? 'p-3' : 'p-4'} bg-red-50 dark:bg-slate-700 rounded-lg border border-red-200 dark:border-red-800`}
                            >
                                <p
                                    className={`${compact ? 'text-xs' : 'text-sm'} text-red-800 dark:text-red-200`}
                                >
                                    {t('payment.insufficientBalance')}
                                </p>
                            </div>
                        )}
                </div>
            )
        }

        case 'cheque':
            return (
                <div className={containerClass}>
                    {/* Cheque Details */}
                    <div className={gridClass}>
                        <Input
                            label={t('payment.chequeNumber')}
                            placeholder={t('payment.enterChequeNumber')}
                            value={payment?.chequeNumber || ''}
                            onChange={(e) =>
                                onFieldChange('chequeNumber', e.target.value)
                            }
                            required
                        />
                        <Input
                            label={t('payment.chequeDate')}
                            type="date"
                            value={payment?.chequeDate || ''}
                            onChange={(e) =>
                                onFieldChange('chequeDate', e.target.value)
                            }
                            required
                        />
                    </div>
                    {/* Bank Details */}
                    <div
                        className={`${compact ? 'p-3' : 'p-4'} bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700`}
                    >
                        <h4
                            className={`font-medium text-gray-700 dark:text-gray-300 ${compact ? 'mb-2 text-xs' : 'mb-3 text-sm'}`}
                        >
                            {t('payment.bankDetails')}
                        </h4>
                        <div className={gridClass}>
                            <Input
                                label={t('payment.bankName')}
                                placeholder={t('payment.enterBankName')}
                                value={payment?.chequeBankName || ''}
                                onChange={(e) =>
                                    onFieldChange(
                                        'chequeBankName',
                                        e.target.value
                                    )
                                }
                                required
                            />
                            <Input
                                label={t('payment.branchName')}
                                placeholder={t('payment.enterBranchName')}
                                value={payment?.branchName || ''}
                                onChange={(e) =>
                                    onFieldChange('branchName', e.target.value)
                                }
                                required
                            />
                            <Input
                                label={t('payment.accountNumber')}
                                placeholder={t('payment.enterAccountNumber')}
                                value={payment?.bankAccountNumber || ''}
                                onChange={(e) =>
                                    onFieldChange(
                                        'bankAccountNumber',
                                        e.target.value
                                    )
                                }
                                required
                            />
                            <Input
                                label={t('payment.ifscCode')}
                                placeholder={t('payment.enterIfscCode')}
                                value={payment?.ifscCode || ''}
                                onChange={(e) =>
                                    onFieldChange(
                                        'ifscCode',
                                        e.target.value.toUpperCase()
                                    )
                                }
                                required
                            />
                            <Input
                                label={t('payment.micrNumber')}
                                placeholder={t('payment.enterMicrNumber')}
                                value={payment?.micrNumber || ''}
                                onChange={(e) =>
                                    onFieldChange('micrNumber', e.target.value)
                                }
                            />
                        </div>
                    </div>
                    <div
                        className={`${compact ? 'p-3' : 'p-4'} bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-gray-700`}
                    >
                        <p
                            className={`${compact ? 'text-xs' : 'text-sm'} text-gray-600 dark:text-gray-400`}
                        >
                            <strong>{t('payment.note')}:</strong>{' '}
                            {purpose === 'ENDORSEMENT'
                                ? t('payment.chequeNoteEndorsement')
                                : t('payment.chequeNote')}
                        </p>
                    </div>
                </div>
            )

        case 'neft':
            return (
                <div className={containerClass}>
                    <div
                        className={`${compact ? 'p-3' : 'p-4'} bg-linear-to-r from-primary-50 to-primary-100-50 dark:from-slate-700 dark:to-slate-800 rounded-lg border border-primary-200 dark:border-primary-700`}
                    >
                        <h4
                            className={`font-semibold text-gray-900 dark:text-gray-100 ${compact ? 'mb-2 text-sm' : 'mb-3'}`}
                        >
                            {t('payment.companyBankDetails')}
                        </h4>
                        <div
                            className={`grid grid-cols-2 ${compact ? 'gap-2 text-xs' : 'gap-3 text-sm'}`}
                        >
                            <div>
                                <span className="text-gray-500 dark:text-gray-400">
                                    {t('payment.accountName')}:
                                </span>
                                <p className="font-medium text-gray-900 dark:text-gray-100">
                                    {getClientConfig().name}
                                </p>
                            </div>
                            <div>
                                <span className="text-gray-500 dark:text-gray-400">
                                    {t('payment.accountNumber')}:
                                </span>
                                <p className="font-mono font-medium text-gray-900 dark:text-gray-100">
                                    1234567890123456
                                </p>
                            </div>
                            <div>
                                <span className="text-gray-500 dark:text-gray-400">
                                    {t('payment.ifscCode')}:
                                </span>
                                <p className="font-mono font-medium text-gray-900 dark:text-gray-100">
                                    HDFC0001234
                                </p>
                            </div>
                            <div>
                                <span className="text-gray-500 dark:text-gray-400">
                                    {t('payment.bankName')}:
                                </span>
                                <p className="font-medium text-gray-900 dark:text-gray-100">
                                    HDFC Bank Ltd.
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className={gridClass}>
                        <Input
                            label={t('payment.utrNumber')}
                            placeholder={t('payment.enterUTR')}
                            value={payment?.referenceNumber || ''}
                            onChange={(e) =>
                                onFieldChange('referenceNumber', e.target.value)
                            }
                            required
                        />
                        <Input
                            label={t('payment.transferDate')}
                            type="date"
                            value={payment?.depositDate || ''}
                            onChange={(e) =>
                                onFieldChange('depositDate', e.target.value)
                            }
                            required
                        />
                    </div>
                </div>
            )

        case 'cash':
            return (
                <div className={containerClass}>
                    <div className={gridClass}>
                        <Input
                            label={t('payment.branchCode')}
                            placeholder={t('payment.enterBranchCode')}
                            value={payment?.branchCode || ''}
                            onChange={(e) =>
                                onFieldChange('branchCode', e.target.value)
                            }
                            required
                        />
                        <Input
                            label={t('payment.receiptNumber')}
                            placeholder={t('payment.enterReceiptNumber')}
                            value={payment?.referenceNumber || ''}
                            onChange={(e) =>
                                onFieldChange('referenceNumber', e.target.value)
                            }
                            required
                        />
                    </div>
                    <div
                        className={`${compact ? 'p-3' : 'p-4'} bg-green-50 dark:bg-slate-700 rounded-lg border border-green-200 dark:border-green-800`}
                    >
                        <p
                            className={`${compact ? 'text-xs' : 'text-sm'} text-green-800 dark:text-green-200`}
                        >
                            <strong>{t('payment.note')}:</strong>{' '}
                            {t('payment.cashNote')}
                        </p>
                    </div>
                </div>
            )

        default:
            return null
    }
}
