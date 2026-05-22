/**
 * CustomerInfoStep - Customer type and policy preferences
 * Maps to: Customer Information section
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { User, Building2, Check } from 'lucide-react'
import { clsx } from 'clsx'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    YesNoToggle,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../../Shared/components'
import { useStepFieldHandler } from '../../../../Shared/hooks'
import { MARINE_SECTIONS } from '../../../../Shared/constants/sectionNames'
import type { MsvFormData } from '../../types'

interface CustomerInfoStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const CustomerInfoStep: React.FC<CustomerInfoStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getKeywordOptions,
        checkFieldVisibility,
    } = useProductConfig()

    // Resolve from FormProvider context when props not provided
    const formContext = useFormContext()
    const formData = (propsFormData ?? formContext?.getValues()) as MsvFormData
    const updateFormData =
        propsUpdateFormData ??
        ((updates: Partial<MsvFormData>) => {
            if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        })

    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Get dynamic fields from ProductConfig
    const customerFields = getSectionFields(MARINE_SECTIONS.CUSTOMER_INFO)
    const preferenceFields = getSectionFields(
        MARINE_SECTIONS.POLICY_PREFERENCES
    )

    const customerTypes = [
        {
            key: 'INDIVIDUAL' as const,
            icon: User,
            label: t('common.individual', 'Individual'),
        },
        {
            key: 'CORPORATE' as const,
            icon: Building2,
            label: t('common.corporate', 'Corporate'),
        },
    ]

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.customerInfo', 'Customer Information')}
                subtitle={t(
                    'marine.customerInfoDesc',
                    'Select customer type and policy preferences'
                )}
            />

            {/* Customer Type Selection */}
            <Section
                title={t('common.customerType', 'Customer Type')}
                icon={<User className="w-5 h-5" />}
            >
                <div className="grid grid-cols-2 gap-3">
                    {customerTypes.map((type) => (
                        <button
                            key={type.key}
                            type="button"
                            disabled={readOnly}
                            onClick={() =>
                                updateFormData({ customerType: type.key })
                            }
                            className={clsx(
                                'relative px-4 py-2.5 rounded-lg border-2 transition-all duration-200',
                                'flex items-center gap-2.5',
                                formData.customerType === type.key
                                    ? 'border-primary-500 bg-primary-50-50 dark:bg-slate-700 dark:border-primary-400'
                                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/50',
                                readOnly && 'cursor-not-allowed opacity-75'
                            )}
                        >
                            <type.icon
                                className={clsx(
                                    'w-5 h-5',
                                    formData.customerType === type.key
                                        ? 'text-primary-600 dark:text-primary-400'
                                        : 'text-slate-400 dark:text-slate-500'
                                )}
                            />
                            <span
                                className={clsx(
                                    'text-sm font-medium',
                                    formData.customerType === type.key
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-600 dark:text-slate-400'
                                )}
                            >
                                {type.label}
                            </span>
                            {formData.customerType === type.key && (
                                <Check className="w-4 h-4 text-primary-600 dark:text-primary-400 ml-auto" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Dynamic fields from ProductConfig for customer section */}
                {customerFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={customerFields}
                            values={values}
                            onChange={handleFieldChange}
                            getOptions={getKeywordOptions}
                            checkVisibility={checkFieldVisibility}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            columns={3}
                        />
                    </div>
                )}
            </Section>

            {/* Policy Preferences */}
            <Section
                title={t('marine.policyPreferences', 'Policy Preferences')}
                icon={<Building2 className="w-5 h-5" />}
            >
                <div className="space-y-4">
                    {/* Voyage Started Toggle */}
                    <YesNoToggle
                        label={t(
                            'marine.voyageStarted',
                            'Is the voyage already started?'
                        )}
                        value={formData.isVoyageStarted}
                        onChange={(val) =>
                            updateFormData({
                                isVoyageStarted: val as 'Y' | 'N',
                            })
                        }
                        readOnly={readOnly}
                    />

                    {/* Co-Insurance Toggle */}
                    <YesNoToggle
                        label={t('marine.coInsurance', 'Co-Insurance Details?')}
                        value={formData.hasCoInsurance}
                        onChange={(val) =>
                            updateFormData({ hasCoInsurance: val as 'Y' | 'N' })
                        }
                        readOnly={readOnly}
                    />

                    {/* Dynamic fields from ProductConfig for preferences */}
                    {preferenceFields.length > 0 && (
                        <div className="mt-4">
                            <DynamicFieldGroup
                                fields={preferenceFields}
                                values={values}
                                onChange={handleFieldChange}
                                getOptions={getKeywordOptions}
                                checkVisibility={checkFieldVisibility}
                                errorFields={errorFields}
                                readOnly={readOnly}
                                columns={2}
                            />
                        </div>
                    )}
                </div>
            </Section>
        </div>
    )
}

export default CustomerInfoStep
