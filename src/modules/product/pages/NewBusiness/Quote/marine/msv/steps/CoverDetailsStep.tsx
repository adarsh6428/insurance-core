/**
 * CoverDetailsStep - Coverage selection and deductibles
 * Maps to: Basic Cover, Additional Coverages, Deductibles
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { Shield, CheckCircle, AlertCircle } from 'lucide-react'
import { clsx } from 'clsx'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicFieldGroup,
    ConfigLoadingSpinner,
} from '../../../../Shared/components'
import { useStepFieldHandler } from '../../../../Shared/hooks'
import { MARINE_SECTIONS } from '../../../../Shared/constants/sectionNames'
import { Input } from '@/components/ui'
import type { MsvFormData } from '../../types'
import { BASIC_COVER_OPTIONS } from '../../types'

interface CoverDetailsStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

// Additional coverage options (hardcoded for now, should come from ProductConfig)
const ADDITIONAL_COVERAGE_OPTIONS = [
    {
        code: 'SRCC',
        label: 'SRCC (Strikes, Riots & Civil Commotion)',
        hasSubField: true,
    },
    {
        code: 'SPONTANEOUS_COMBUSTION',
        label: 'Spontaneous Combustion',
        hasSubField: false,
    },
    {
        code: 'THEFT_PILFERAGE',
        label: 'Theft, Pilferage, Short and/or Non Delivery',
        hasSubField: true,
    },
    {
        code: 'LOADING_UNLOADING',
        label: 'Loading & Unloading',
        hasSubField: false,
    },
    {
        code: 'UNPAID_VENDOR',
        label: 'Unpaid Vendor Coverage',
        hasSubField: true,
    },
    {
        code: 'WAIVER_SUBROGATION',
        label: 'Waiver of Subrogation',
        hasSubField: true,
    },
    { code: 'REMOVAL_DEBRIS', label: 'Removal of Debris', hasSubField: true },
    { code: 'WAR', label: 'War', hasSubField: true },
    { code: 'CUSTOM_DUTY', label: 'Custom Duty', hasSubField: true },
]

export const CoverDetailsStep: React.FC<CoverDetailsStepProps> = ({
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
    const coverFields = getSectionFields(MARINE_SECTIONS.COVER_DETAILS)
    const deductibleFields = getSectionFields(MARINE_SECTIONS.DEDUCTIBLES)
    const additionalFields = getSectionFields(
        MARINE_SECTIONS.ADDITIONAL_COVERAGES
    )

    // Toggle additional coverage
    const toggleCoverage = (code: string) => {
        const newCoverages = { ...formData.additionalCoverages }
        newCoverages[code] = !newCoverages[code]
        updateFormData({ additionalCoverages: newCoverages })
    }

    // Update coverage data
    const updateCoverageData = (code: string, value: string) => {
        const newData = { ...formData.coverageData }
        newData[code] = value
        updateFormData({ coverageData: newData })
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.coverDetails', 'Cover Details')}
                subtitle={t(
                    'marine.coverDetailsDesc',
                    'Select coverage type and additional covers'
                )}
            />

            {/* Basic Cover Selection */}
            <Section
                title={t('marine.basicCover', 'Basic Cover')}
                icon={<Shield className="w-5 h-5" />}
            >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {BASIC_COVER_OPTIONS.map((cover) => (
                        <button
                            key={cover.value}
                            type="button"
                            disabled={readOnly}
                            onClick={() =>
                                updateFormData({ basicCover: cover.value })
                            }
                            className={clsx(
                                'relative p-4 rounded-xl border-2 transition-all duration-200 text-left',
                                formData.basicCover === cover.value
                                    ? 'border-primary-500 bg-primary-50 dark:bg-slate-700 dark:border-primary-400'
                                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/50',
                                readOnly && 'cursor-not-allowed opacity-75'
                            )}
                        >
                            {formData.basicCover === cover.value && (
                                <div className="absolute top-3 right-3">
                                    <CheckCircle className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                </div>
                            )}
                            <div
                                className={clsx(
                                    'font-semibold text-sm',
                                    formData.basicCover === cover.value
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-700 dark:text-slate-300'
                                )}
                            >
                                {cover.label}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                {cover.value === 'ITC_A' &&
                                    t(
                                        'marine.itcADesc',
                                        'All risks coverage - most comprehensive'
                                    )}
                                {cover.value === 'ITC_B' &&
                                    t(
                                        'marine.itcBDesc',
                                        'Named perils with additional coverage'
                                    )}
                                {cover.value === 'ITC_C' &&
                                    t(
                                        'marine.itcCDesc',
                                        'Basic named perils only'
                                    )}
                            </div>
                        </button>
                    ))}
                </div>

                {/* Dynamic cover fields from ProductConfig */}
                {coverFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={coverFields}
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

            {/* Additional Coverages */}
            <Section
                title={t('marine.additionalCoverages', 'Additional Coverages')}
                icon={<Shield className="w-5 h-5" />}
                iconColor="text-emerald-600 dark:text-emerald-400"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {ADDITIONAL_COVERAGE_OPTIONS.map((coverage) => {
                        const isEnabled =
                            formData.additionalCoverages[coverage.code] || false

                        return (
                            <div
                                key={coverage.code}
                                className={clsx(
                                    'rounded-xl border-2 transition-all duration-200',
                                    isEnabled
                                        ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-900/10'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50'
                                )}
                            >
                                <div className="p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-3 flex-1">
                                            <div
                                                className={clsx(
                                                    'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all',
                                                    isEnabled
                                                        ? 'bg-emerald-500 dark:bg-emerald-600 text-white'
                                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                                                )}
                                            >
                                                {isEnabled ? (
                                                    <CheckCircle className="w-4 h-4" />
                                                ) : (
                                                    <Shield className="w-4 h-4" />
                                                )}
                                            </div>
                                            <span
                                                className={clsx(
                                                    'text-sm font-medium',
                                                    isEnabled
                                                        ? 'text-emerald-800 dark:text-emerald-300'
                                                        : 'text-slate-700 dark:text-slate-300'
                                                )}
                                            >
                                                {t(
                                                    `marine.coverages.${coverage.code.toLowerCase()}`,
                                                    coverage.label
                                                )}
                                            </span>
                                        </div>

                                        {!readOnly && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleCoverage(
                                                        coverage.code
                                                    )
                                                }
                                                className={clsx(
                                                    'relative w-11 h-6 rounded-full transition-colors shrink-0',
                                                    isEnabled
                                                        ? 'bg-emerald-500 dark:bg-emerald-600'
                                                        : 'bg-slate-200 dark:bg-slate-600'
                                                )}
                                            >
                                                <span
                                                    className={clsx(
                                                        'absolute w-5 h-5 bg-white rounded-full top-0.5 transition-transform shadow-sm',
                                                        isEnabled
                                                            ? 'translate-x-5'
                                                            : 'translate-x-0.5'
                                                    )}
                                                />
                                            </button>
                                        )}
                                    </div>

                                    {/* Sub-field for coverage with data entry */}
                                    {isEnabled && coverage.hasSubField && (
                                        <div className="mt-3 pt-3 border-t border-emerald-200 dark:border-emerald-800">
                                            <Input
                                                label={t(
                                                    'marine.siHelperText',
                                                    'Enter as % of SI or fixed amount'
                                                )}
                                                value={
                                                    formData.coverageData[
                                                        coverage.code
                                                    ] || ''
                                                }
                                                onChange={(e) =>
                                                    updateCoverageData(
                                                        coverage.code,
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="e.g., 10% or 50000"
                                                size="sm"
                                                disabled={readOnly}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {/* Dynamic additional coverage fields from ProductConfig */}
                {additionalFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={additionalFields}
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

            {/* Deductibles */}
            <Section
                title={t('marine.deductibles', 'Deductibles')}
                icon={<AlertCircle className="w-5 h-5" />}
                iconColor="text-amber-600 dark:text-amber-400"
            >
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
                                {t(
                                    'marine.deductiblePercent',
                                    'Policy Deductible %'
                                )}
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    value={formData.policyDeductiblePercent}
                                    onChange={(e) =>
                                        updateFormData({
                                            policyDeductiblePercent:
                                                e.target.value,
                                        })
                                    }
                                    disabled={readOnly}
                                    placeholder="0"
                                    className="w-full h-11 px-4 pr-8 rounded-lg bg-white dark:bg-slate-800 border-2 border-amber-200 dark:border-amber-700 focus:border-amber-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400">
                                    %
                                </span>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
                                {t(
                                    'marine.policyDeductible',
                                    'Policy Deductible (Min)'
                                )}
                            </label>
                            <input
                                type="number"
                                value={formData.policyDeductible}
                                onChange={(e) =>
                                    updateFormData({
                                        policyDeductible: e.target.value,
                                    })
                                }
                                disabled={readOnly}
                                placeholder="0"
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-amber-200 dark:border-amber-700 focus:border-amber-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
                                {t(
                                    'marine.totalSumInsured',
                                    'Total Sum Insured'
                                )}
                            </label>
                            <input
                                type="number"
                                value={formData.totalSumInsured}
                                onChange={(e) =>
                                    updateFormData({
                                        totalSumInsured: e.target.value,
                                    })
                                }
                                disabled={readOnly}
                                placeholder="0"
                                className="w-full h-11 px-4 rounded-lg bg-white dark:bg-slate-800 border-2 border-amber-200 dark:border-amber-700 focus:border-amber-500 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
                            />
                        </div>
                    </div>

                    {/* Dynamic deductible fields from ProductConfig */}
                    {deductibleFields.length > 0 && (
                        <div className="mt-4">
                            <DynamicFieldGroup
                                fields={deductibleFields}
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
                </div>
            </Section>

            {/* Special Conditions */}
            <Section
                title={t('marine.specialConditions', 'Special Conditions')}
                icon={<AlertCircle className="w-5 h-5" />}
            >
                <div className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                            {t(
                                'marine.specialLcCondition',
                                'Special LC Condition'
                            )}
                        </label>
                        <textarea
                            value={formData.specialLcCondition || ''}
                            onChange={(e) =>
                                updateFormData({
                                    specialLcCondition: e.target.value,
                                })
                            }
                            disabled={readOnly}
                            rows={3}
                            placeholder={t(
                                'marine.enterSpecialConditions',
                                'Enter any special LC conditions...'
                            )}
                            className="w-full px-4 py-3 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 resize-none"
                        />
                    </div>
                </div>
            </Section>
        </div>
    )
}

export default CoverDetailsStep
