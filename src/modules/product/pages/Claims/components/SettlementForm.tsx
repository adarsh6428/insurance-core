import React from 'react'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { Loader2 } from 'lucide-react'
import { formatAmount } from '@/utils/formatters'

interface ISettlementFormProps {
    settlementAmount: string
    deductions: string
    netPayable: number
    payeeName: string
    paymentMode: string
    accountNumber: string
    bankName: string
    ifscCode: string
    remarks: string
    isProcessing: boolean
    onSettlementAmountChange: (value: string) => void
    onDeductionsChange: (value: string) => void
    onPayeeNameChange: (value: string) => void
    onPaymentModeChange: (value: string) => void
    onAccountNumberChange: (value: string) => void
    onBankNameChange: (value: string) => void
    onIfscCodeChange: (value: string) => void
    onRemarksChange: (value: string) => void
    onCancel: () => void
    onSubmit: () => void
}

const PAYMENT_MODE_KEYS = [
    {
        value: 'NEFT',
        labelKey: 'claims.paymentMode.neft',
        labelFallback: 'NEFT',
    },
    {
        value: 'RTGS',
        labelKey: 'claims.paymentMode.rtgs',
        labelFallback: 'RTGS',
    },
    {
        value: 'IMPS',
        labelKey: 'claims.paymentMode.imps',
        labelFallback: 'IMPS',
    },
    {
        value: 'CHEQUE',
        labelKey: 'claims.paymentMode.cheque',
        labelFallback: 'Cheque',
    },
    {
        value: 'DD',
        labelKey: 'claims.paymentMode.demandDraft',
        labelFallback: 'Demand Draft',
    },
]

export const SettlementForm: React.FC<ISettlementFormProps> = ({
    settlementAmount,
    deductions,
    netPayable,
    payeeName,
    paymentMode,
    accountNumber,
    bankName,
    ifscCode,
    remarks,
    isProcessing,
    onSettlementAmountChange,
    onDeductionsChange,
    onPayeeNameChange,
    onPaymentModeChange,
    onAccountNumberChange,
    onBankNameChange,
    onIfscCodeChange,
    onRemarksChange,
    onCancel,
    onSubmit,
}) => {
    const { t } = useTranslation()

    return (
        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-4">
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {t('claims.settlement.form', 'New Settlement Entry')}
            </h4>

            {/* Amount section */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.settlement.amount', 'Settlement Amount')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="number"
                        value={settlementAmount}
                        onChange={(e) =>
                            onSettlementAmountChange(e.target.value)
                        }
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.settlement.deductions', 'Deductions')}
                    </label>
                    <input
                        type="number"
                        value={deductions}
                        onChange={(e) => onDeductionsChange(e.target.value)}
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.settlement.netPayable', 'Net Payable')}
                    </label>
                    <div className="px-3 py-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                        {formatAmount(netPayable)}
                    </div>
                </div>
            </div>

            {/* Payee section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.settlement.payee', 'Payee Name')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={payeeName}
                        onChange={(e) => onPayeeNameChange(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.settlement.paymentMode', 'Payment Mode')}{' '}
                        <span className="text-rose-500">*</span>
                    </label>
                    <select
                        value={paymentMode}
                        onChange={(e) => onPaymentModeChange(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                        {PAYMENT_MODE_KEYS.map((pm) => (
                            <option key={pm.value} value={pm.value}>
                                {t(pm.labelKey, pm.labelFallback)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Bank details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.settlement.accountNumber', 'Account Number')}
                    </label>
                    <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => onAccountNumberChange(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.settlement.bankName', 'Bank Name')}
                    </label>
                    <input
                        type="text"
                        value={bankName}
                        onChange={(e) => onBankNameChange(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        {t('claims.settlement.ifsc', 'IFSC Code')}
                    </label>
                    <input
                        type="text"
                        value={ifscCode}
                        onChange={(e) => onIfscCodeChange(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                </div>
            </div>

            {/* Remarks */}
            <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('claims.settlement.remarks', 'Remarks')}
                </label>
                <textarea
                    value={remarks}
                    onChange={(e) => onRemarksChange(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                />
            </div>

            <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={onCancel}>
                    {t('common.cancel', 'Cancel')}
                </Button>
                <Button
                    variant="primary"
                    size="sm"
                    onClick={onSubmit}
                    disabled={
                        isProcessing ||
                        !settlementAmount ||
                        !payeeName ||
                        !paymentMode
                    }
                    loading={isProcessing}
                >
                    {t(
                        'claims.settlement.submitForApproval',
                        'Submit for Approval'
                    )}
                </Button>
            </div>
        </div>
    )
}
