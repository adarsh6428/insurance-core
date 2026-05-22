import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Calendar } from 'lucide-react'
import { FormField, Select, CurrencyInput, Input } from '@/components/ui'
import { TrackedFormSection } from '@/components/ui/form-inputs/TrackedFormSection'
import { CURRENCY_OPTIONS } from './constants'
import type { PayoutFormData } from './schema'

export const PayoutDetailsSection: React.FC = () => {
    const { t } = useTranslation()
    const {
        watch,
        setValue,
        formState: { errors },
    } = useFormContext<PayoutFormData>()

    const effectivedate = watch('effectivedate')
    const currencycode = watch('currencycode')
    const payoutamount = watch('payoutamount')

    return (
        <TrackedFormSection
            sectionId="payout-details"
            icon={<Calendar />}
            title={t('payouts.payoutDetails', 'Payout Details')}
            subtitle={t(
                'payouts.payoutDetailsDesc',
                'Amount and date information'
            )}
            theme="emerald"
        >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                    name="effectivedate"
                    type="date"
                    label={t('payouts.effectiveDate', 'Effective Date')}
                    required
                    value={effectivedate}
                    onChange={(e) => setValue('effectivedate', e.target.value)}
                    leftIcon={<Calendar />}
                    error={errors.effectivedate?.message}
                />

                <FormField label={t('payouts.currency', 'Currency')}>
                    <Select
                        name="currencycode"
                        value={currencycode}
                        onChange={(value) =>
                            setValue('currencycode', value as string)
                        }
                        options={CURRENCY_OPTIONS}
                        size="md"
                    />
                </FormField>

                <FormField
                    label={t('payouts.payoutAmount', 'Payout Amount')}
                    required
                    error={errors.payoutamount?.message}
                >
                    <CurrencyInput
                        currency={currencycode}
                        value={payoutamount}
                        onChange={(val) => setValue('payoutamount', val)}
                        min={0}
                        placeholder="0.00"
                        error={!!errors.payoutamount}
                        alignRight
                    />
                </FormField>
            </div>
        </TrackedFormSection>
    )
}
