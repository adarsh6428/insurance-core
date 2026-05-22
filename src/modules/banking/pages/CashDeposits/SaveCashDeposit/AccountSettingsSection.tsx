/**
 * AccountSettingsSection - Account dates, currency, and limits
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Banknote, Calendar } from 'lucide-react'
import { TrackedFormSection, Select, Input } from '@/components/ui'
import { CURRENCY_OPTIONS } from '@/constants/currency'
import { overridable } from '@/lib/overridable'
import type { FormData, FormErrors } from './types'

export interface AccountSettingsSectionProps {
    formData: Pick<
        FormData,
        | 'effectivedate'
        | 'enddate'
        | 'currencycode'
        | 'limitamount'
        | 'thresholdamount'
    >
    onFieldChange: (field: keyof FormData, value: string) => void
    errors: FormErrors
    isFieldEditable: (field: string) => boolean
    /** @deprecated Not used internally but may be passed by parent */
    isEditMode?: boolean
    hideLimitAmount?: boolean
}

export const AccountSettingsSectionBase: React.FC<
    AccountSettingsSectionProps
> = ({ formData, onFieldChange, errors, isFieldEditable, hideLimitAmount }) => {
    const { t } = useTranslation()

    return (
        <TrackedFormSection
            sectionId="accountSettings"
            icon={<Banknote />}
            title={t('cashDeposits.accountSettings', 'Account Settings')}
            subtitle={t(
                'cashDeposits.accountSettingsDesc',
                'Configure account dates and limits'
            )}
            theme="amber"
            className="animate-fade-in animate-delay-3"
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <Input
                    name="effectivedate"
                    type="date"
                    label={t('cashDeposits.effectiveDate', 'Effective Date')}
                    required={isFieldEditable('effectivedate')}
                    value={formData.effectivedate}
                    onChange={(e) =>
                        isFieldEditable('effectivedate') &&
                        onFieldChange('effectivedate', e.target.value)
                    }
                    leftIcon={<Calendar />}
                    error={errors.effectivedate}
                    locked={!isFieldEditable('effectivedate')}
                />
                <Input
                    name="enddate"
                    type="date"
                    label={t('cashDeposits.endDate', 'End Date')}
                    value={formData.enddate}
                    onChange={(e) =>
                        isFieldEditable('enddate') &&
                        onFieldChange('enddate', e.target.value)
                    }
                    leftIcon={<Calendar />}
                    locked={!isFieldEditable('enddate')}
                />
                <Select
                    name="currencycode"
                    label={t('common.currency', 'Currency')}
                    value={formData.currencycode}
                    onChange={(value) =>
                        isFieldEditable('currencycode') &&
                        onFieldChange('currencycode', value as string)
                    }
                    options={CURRENCY_OPTIONS}
                    size="md"
                    locked={!isFieldEditable('currencycode')}
                />
                {!hideLimitAmount && (
                    <Input
                        name="limitamount"
                        type="number"
                        label={t('cashDeposits.limitAmount', 'Limit Amount')}
                        value={formData.limitamount}
                        onChange={(e) =>
                            isFieldEditable('limitamount') &&
                            onFieldChange('limitamount', e.target.value)
                        }
                        placeholder={t(
                            'cashDeposits.enterLimitAmount',
                            'Enter limit amount'
                        )}
                        leftIcon={<Banknote />}
                        error={errors.limitamount}
                        min={0}
                        step={0.01}
                        locked={!isFieldEditable('limitamount')}
                    />
                )}
                <Input
                    name="thresholdamount"
                    type="number"
                    label={t(
                        'cashDeposits.thresholdAmount',
                        'Threshold Amount'
                    )}
                    value={formData.thresholdamount}
                    onChange={(e) =>
                        isFieldEditable('thresholdamount') &&
                        onFieldChange('thresholdamount', e.target.value)
                    }
                    placeholder={t(
                        'cashDeposits.enterThresholdAmount',
                        'Low balance alert threshold'
                    )}
                    leftIcon={<Banknote />}
                    min={0}
                    step={0.01}
                    locked={!isFieldEditable('thresholdamount')}
                />
            </div>
        </TrackedFormSection>
    )
}

export const AccountSettingsSection = overridable(
    'AccountSettingsSection',
    AccountSettingsSectionBase
)

export default AccountSettingsSection
