/**
 * RefundDetailsSection - Date, currency, and amount fields
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Calendar } from 'lucide-react'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import { formatCurrencyByCode } from '@/constants/currency'
import {
    RHFDateInput,
    RHFDropdown,
    RHFCurrencyInput,
} from '@/components/ui/form-inputs/rhf'
import type { RefundFormData } from './schemas/refund.schema'

interface SelectOption {
    value: string
    label: string
}

interface RefundDetailsSectionProps {
    currencyOptions: SelectOption[]
    isFieldDisabled?: (field: keyof RefundFormData) => boolean
    maxRefundAmount?: number
}

export const RefundDetailsSection: React.FC<RefundDetailsSectionProps> = ({
    currencyOptions,
    isFieldDisabled = () => false,
    maxRefundAmount,
}) => {
    const { t } = useTranslation()
    const { watch } = useFormContext<RefundFormData>()
    const currencycode = watch('currencycode')

    return (
        <TrackedFormSection
            sectionId="refund-details"
            icon={<Calendar />}
            title={t('refunds.refundDetails', 'Refund Details')}
            subtitle={t(
                'refunds.refundDetailsDesc',
                'Amount and date information'
            )}
            theme="blue"
            className="animate-fade-in animate-delay-1"
        >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <RHFDateInput
                    name="effectivedate"
                    label={t('refunds.effectiveDate', 'Effective Date')}
                    required
                    storeAsString
                    disabled={isFieldDisabled('effectivedate')}
                />

                <RHFDropdown
                    name="currencycode"
                    label={t('refunds.currency', 'Currency')}
                    options={currencyOptions}
                    disabled={isFieldDisabled('currencycode')}
                />

                <RHFCurrencyInput
                    name="refundamount"
                    label={t('refunds.refundAmount', 'Refund Amount')}
                    required
                    currency={currencycode}
                    min={0}
                    placeholder="0.00"
                    disabled={isFieldDisabled('refundamount')}
                    alignRight
                    helperText={
                        maxRefundAmount != null && maxRefundAmount > 0
                            ? `${t('refunds.maxRefundable', 'Max refundable')}: ${formatCurrencyByCode(maxRefundAmount, currencycode)}`
                            : undefined
                    }
                />
            </div>
        </TrackedFormSection>
    )
}

export default RefundDetailsSection
