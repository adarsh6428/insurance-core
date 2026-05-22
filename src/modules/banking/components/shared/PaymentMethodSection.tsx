/**
 * PaymentMethodSection - Shared payment method selection with bank details
 * Used by: SaveRefund, SavePayout
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    CreditCard,
    ArrowDownToLine,
    Send,
    FileCheck,
    FileText,
    Banknote,
    Receipt,
    Undo2,
    Zap,
    Globe,
    Network,
    type LucideIcon,
} from 'lucide-react'
import { TrackedFormSection, Input, Select } from '@/components/ui'
import { InlineSelectionField } from './InlineSelectionField'
import { BankDetailsSection } from '@/modules/banking/components'
import { PAYMENT_METHOD_COLORS } from '@/modules/banking/constants/entityColors'
import type { KeywordOption } from '@/services/masterKeywordService'
import type { BankDetailFormItem } from '@/modules/banking/components'

// Icon mapping for payment methods
const PAYMENT_METHOD_ICONS: Record<string, LucideIcon> = {
    NEFT: ArrowDownToLine,
    RTGS: Send,
    CHEQ: FileCheck,
    DD: FileText,
    UPI: CreditCard,
    CHDP: Banknote,
    RECEIPT: Receipt,
    BTS: Undo2,
    IMPS: Zap,
    DIRD: ArrowDownToLine,
    SWFT: Globe,
    EFTP: Network,
}

export interface PaymentMethodSectionProps {
    /** Currently selected payment method */
    value: string
    /** Called when payment method changes */
    onChange: (value: string) => void
    /** Bank details array */
    bankDetails: BankDetailFormItem[]
    /** Add new bank detail */
    onAddBank: () => void
    /** Remove bank detail by id */
    onRemoveBank: (id: string) => void
    /** Update bank detail field */
    onUpdateBank: (
        id: string,
        field: keyof BankDetailFormItem,
        value: string | boolean
    ) => void
    /** Set primary bank detail */
    onSetPrimaryBank: (id: string) => void
    /** Available payment methods */
    paymentMethods: KeywordOption[]
    /** Penny drop status options */
    pennyDropStatuses: KeywordOption[]
    /** Form errors */
    errors: Record<string, string>
    /** Section title */
    title?: string
    /** Section subtitle */
    subtitle?: string
    /** Selected description shown in badge */
    selectedDescription?: string
    /** Cash deposit account number (for CHDP method) */
    cashDepositAccountNo?: string
    /** Called when cash deposit account number changes */
    onCashDepositAccountChange?: (value: string) => void
    /** EFT sub-method options (from EFTMETHOD keyword, e.g. IMPS/NEFT/RTGS) */
    eftSubMethods?: KeywordOption[]
    /** Selected EFT sub-method */
    eftSubMethod?: string
    /** Called when EFT sub-method changes */
    onEftSubMethodChange?: (value: string) => void
    /** Additional className */
    className?: string
    /** Context data needed for bank verification API */
    verificationContext?: Record<string, unknown>
    /** Whether all required form fields are filled (enables verify button) */
    isFormComplete?: boolean
}

export const PaymentMethodSection: React.FC<PaymentMethodSectionProps> = ({
    value,
    onChange,
    bankDetails,
    onAddBank,
    onRemoveBank,
    onUpdateBank,
    onSetPrimaryBank,
    paymentMethods,
    pennyDropStatuses,
    errors,
    title,
    subtitle,
    cashDepositAccountNo,
    onCashDepositAccountChange,
    eftSubMethods,
    eftSubMethod,
    onEftSubMethodChange,
    selectedDescription,
    className,
    verificationContext,
    isFormComplete,
}) => {
    const { t } = useTranslation()

    return (
        <TrackedFormSection
            sectionId="payment-method"
            icon={<CreditCard />}
            title={title || t('common.paymentMethod', 'Payment Method')}
            subtitle={
                subtitle ||
                t('common.paymentMethodDesc', 'Where the payment will go')
            }
            theme="violet"
            className={className}
        >
            <InlineSelectionField
                name="paymentmethod"
                required
                value={value}
                onChange={onChange}
                options={paymentMethods}
                icons={PAYMENT_METHOD_ICONS}
                colors={PAYMENT_METHOD_COLORS}
                error={errors.paymentmethod}
                selectedDescription={
                    selectedDescription ||
                    t('common.selectedPaymentMethod', 'Selected payment method')
                }
                gridCols={5}
            >
                {(selectedValue: string) => {
                    const isEftMethod = selectedValue === 'EFTP'
                    const effectiveMethod = isEftMethod
                        ? eftSubMethod || ''
                        : selectedValue
                    const needsBankDetails =
                        effectiveMethod === 'NEFT' || effectiveMethod === 'RTGS'
                    const needsCashDeposit = selectedValue === 'CHDP'

                    return (
                        <>
                            {/* EFT sub-method dropdown */}
                            {isEftMethod && (
                                <div className="p-4 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-900/20 mb-3">
                                    <Select
                                        name="eftsubmethod"
                                        label={t(
                                            'payouts.eftMethod',
                                            'EFT Transfer Method'
                                        )}
                                        required
                                        value={eftSubMethod || ''}
                                        onChange={(val) =>
                                            onEftSubMethodChange?.(String(val))
                                        }
                                        options={(eftSubMethods || []).map(
                                            (opt) => ({
                                                value: opt.value,
                                                label: opt.label,
                                            })
                                        )}
                                        placeholder={t(
                                            'payouts.selectEftMethod',
                                            'Select EFT method'
                                        )}
                                        error={errors.eftsubmethod}
                                    />
                                </div>
                            )}
                            {/* Bank details for direct NEFT/RTGS or EFT + NEFT/RTGS sub-method */}
                            {needsBankDetails && (
                                <BankDetailsSection
                                    bankDetails={bankDetails}
                                    onAddBank={onAddBank}
                                    onRemoveBank={onRemoveBank}
                                    onUpdateBank={onUpdateBank}
                                    onSetPrimaryBank={onSetPrimaryBank}
                                    pennyDropStatuses={pennyDropStatuses}
                                    errors={errors}
                                    verificationContext={verificationContext}
                                    isFormComplete={isFormComplete}
                                />
                            )}
                            {/* Cash deposit account for CHDP */}
                            {needsCashDeposit &&
                                cashDepositAccountNo !== undefined && (
                                    <div className="mt-4 p-4 rounded-lg border border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-900/20">
                                        <Input
                                            label={t(
                                                'payouts.cashDepositAccountNo',
                                                'Cash Deposit Account No'
                                            )}
                                            required
                                            value={cashDepositAccountNo || ''}
                                            onChange={(e) =>
                                                onCashDepositAccountChange?.(
                                                    e.target.value
                                                )
                                            }
                                            placeholder={t(
                                                'payouts.enterCashDepositAccount',
                                                'Enter cash deposit account number'
                                            )}
                                            leftIcon={<Banknote />}
                                            error={
                                                errors.paymentcashdepositaccountno
                                            }
                                        />
                                    </div>
                                )}
                        </>
                    )
                }}
            </InlineSelectionField>
        </TrackedFormSection>
    )
}

export default PaymentMethodSection
