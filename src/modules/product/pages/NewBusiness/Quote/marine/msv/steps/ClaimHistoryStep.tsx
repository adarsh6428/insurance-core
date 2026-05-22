/**
 * ClaimHistoryStep - Previous claims history
 * Maps to: Claim History section
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { History, Plus, Trash2 } from 'lucide-react'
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
import { Button, IconButton } from '@/components/ui/Button'
import { Select } from '@/components/ui'
import { formatCurrency } from '@/constants/currency'
import type { MsvFormData, ClaimYearDetails } from '../../types'

interface ClaimHistoryStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const ClaimHistoryStep: React.FC<ClaimHistoryStepProps> = ({
    formData: propsFormData,
    updateFormData: propsUpdateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()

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
    const {
        config,
        getSectionFields,
        getKeywordOptions,
        checkFieldVisibility,
    } = useProductConfig()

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
    const claimsFields = getSectionFields(MARINE_SECTIONS.CLAIMS_HISTORY)
    const lossFields = getSectionFields(MARINE_SECTIONS.LOSS_EXPERIENCE)

    // Current year for default
    const currentYear = new Date().getFullYear()

    // Add a new claim year
    const addClaimYear = () => {
        const lastYear =
            formData.claimYears.length > 0
                ? formData.claimYears[formData.claimYears.length - 1].year - 1
                : currentYear - 1

        const newYear: ClaimYearDetails = {
            year: lastYear,
            claimsAmount: '',
            premiumAmount: '',
        }
        updateFormData({ claimYears: [...formData.claimYears, newYear] })
    }

    // Remove a claim year
    const removeClaimYear = (index: number) => {
        const newYears = formData.claimYears.filter((_, i) => i !== index)
        updateFormData({ claimYears: newYears })
    }

    // Update a claim year
    const updateClaimYear = (
        index: number,
        field: keyof ClaimYearDetails,
        value: string | number
    ) => {
        const newYears = formData.claimYears.map((year, i) => {
            if (i === index) {
                return { ...year, [field]: value }
            }
            return year
        })
        updateFormData({ claimYears: newYears })
    }

    // Calculate loss ratio
    const calculateLossRatio = () => {
        const totalClaims = formData.claimYears.reduce(
            (sum, y) => sum + (parseFloat(y.claimsAmount) || 0),
            0
        )
        const totalPremium = formData.claimYears.reduce(
            (sum, y) => sum + (parseFloat(y.premiumAmount) || 0),
            0
        )
        if (totalPremium === 0) return 0
        return ((totalClaims / totalPremium) * 100).toFixed(2)
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.claimDetails', 'Claim Details')}
                subtitle={t(
                    'marine.claimDetailsDesc',
                    'Previous claim history for experience rating'
                )}
            />

            {/* Claims History Toggle */}
            <Section
                title={t('marine.claimsHistory', 'Claims History')}
                icon={<History className="w-5 h-5" />}
            >
                <div className="space-y-4">
                    <YesNoToggle
                        label={t(
                            'marine.hasClaimsHistory',
                            'Have there been any Marine Transit claims in the past?'
                        )}
                        value={formData.hasClaimsHistory}
                        onChange={(val) =>
                            updateFormData({
                                hasClaimsHistory: val as 'Y' | 'N',
                            })
                        }
                        readOnly={readOnly}
                    />

                    {/* Claims Table - shown if hasClaimsHistory is Y */}
                    {formData.hasClaimsHistory === 'Y' && (
                        <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="font-medium text-slate-700 dark:text-slate-300">
                                    {t(
                                        'marine.claimYearDetails',
                                        'Claim Year Details'
                                    )}
                                </h4>
                                {!readOnly && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={addClaimYear}
                                        className="flex items-center gap-2"
                                    >
                                        <Plus className="w-4 h-4" />
                                        {t('common.addYear', 'Add Year')}
                                    </Button>
                                )}
                            </div>

                            {formData.claimYears.length === 0 ? (
                                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                                    <History className="w-10 h-10 mx-auto mb-2 opacity-50" />
                                    <p>
                                        {t(
                                            'marine.noClaimsAdded',
                                            'No claim years added. Click "Add Year" to add claim history.'
                                        )}
                                    </p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200 dark:border-slate-600">
                                                <th className="text-left py-2 px-3 font-semibold text-slate-600 dark:text-slate-400">
                                                    {t('marine.year', 'Year')}
                                                </th>
                                                <th className="text-right py-2 px-3 font-semibold text-slate-600 dark:text-slate-400">
                                                    {t(
                                                        'marine.claimsAmount',
                                                        'Claims Amount'
                                                    )}
                                                </th>
                                                <th className="text-right py-2 px-3 font-semibold text-slate-600 dark:text-slate-400">
                                                    {t(
                                                        'marine.premiumAmount',
                                                        'Premium Amount'
                                                    )}
                                                </th>
                                                {!readOnly && (
                                                    <th className="text-center py-2 px-3 font-semibold text-slate-600 dark:text-slate-400">
                                                        {t(
                                                            'common.actions',
                                                            'Actions'
                                                        )}
                                                    </th>
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {formData.claimYears.map(
                                                (year, index) => (
                                                    <tr
                                                        key={index}
                                                        className="border-b border-slate-100 dark:border-slate-700/50"
                                                    >
                                                        <td className="py-2 px-3">
                                                            {readOnly ? (
                                                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                                                    {year.year}
                                                                </span>
                                                            ) : (
                                                                <Select
                                                                    value={String(
                                                                        year.year
                                                                    )}
                                                                    onChange={(
                                                                        value
                                                                    ) =>
                                                                        updateClaimYear(
                                                                            index,
                                                                            'year',
                                                                            parseInt(
                                                                                value as string
                                                                            )
                                                                        )
                                                                    }
                                                                    options={Array.from(
                                                                        {
                                                                            length: 10,
                                                                        },
                                                                        (
                                                                            _,
                                                                            i
                                                                        ) =>
                                                                            currentYear -
                                                                            1 -
                                                                            i
                                                                    ).map(
                                                                        (
                                                                            y
                                                                        ) => ({
                                                                            value: String(
                                                                                y
                                                                            ),
                                                                            label: String(
                                                                                y
                                                                            ),
                                                                        })
                                                                    )}
                                                                    size="sm"
                                                                    className="w-24"
                                                                />
                                                            )}
                                                        </td>
                                                        <td className="py-2 px-3 text-right">
                                                            {readOnly ? (
                                                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                                                    {formatCurrency(
                                                                        parseFloat(
                                                                            year.claimsAmount
                                                                        ) || 0
                                                                    )}
                                                                </span>
                                                            ) : (
                                                                <input
                                                                    type="number"
                                                                    value={
                                                                        year.claimsAmount
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateClaimYear(
                                                                            index,
                                                                            'claimsAmount',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    placeholder="0"
                                                                    className="w-32 h-9 px-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-right"
                                                                />
                                                            )}
                                                        </td>
                                                        <td className="py-2 px-3 text-right">
                                                            {readOnly ? (
                                                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                                                    {formatCurrency(
                                                                        parseFloat(
                                                                            year.premiumAmount
                                                                        ) || 0
                                                                    )}
                                                                </span>
                                                            ) : (
                                                                <input
                                                                    type="number"
                                                                    value={
                                                                        year.premiumAmount
                                                                    }
                                                                    onChange={(
                                                                        e
                                                                    ) =>
                                                                        updateClaimYear(
                                                                            index,
                                                                            'premiumAmount',
                                                                            e
                                                                                .target
                                                                                .value
                                                                        )
                                                                    }
                                                                    placeholder="0"
                                                                    className="w-32 h-9 px-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm text-right"
                                                                />
                                                            )}
                                                        </td>
                                                        {!readOnly && (
                                                            <td className="py-2 px-3 text-center">
                                                                <IconButton
                                                                    icon={
                                                                        <Trash2 />
                                                                    }
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() =>
                                                                        removeClaimYear(
                                                                            index
                                                                        )
                                                                    }
                                                                    className="text-rose-600! dark:text-rose-400! hover:bg-rose-50! dark:hover:bg-rose-900/20!"
                                                                />
                                                            </td>
                                                        )}
                                                    </tr>
                                                )
                                            )}
                                        </tbody>
                                        {formData.claimYears.length > 0 && (
                                            <tfoot>
                                                <tr className="bg-primary-50 dark:bg-slate-700">
                                                    <td className="py-2 px-3 font-semibold text-primary-700 dark:text-primary-300">
                                                        {t(
                                                            'common.total',
                                                            'Total'
                                                        )}
                                                    </td>
                                                    <td className="py-2 px-3 text-right font-bold text-primary-800 dark:text-primary-200">
                                                        {formatCurrency(
                                                            formData.claimYears.reduce(
                                                                (sum, y) =>
                                                                    sum +
                                                                    (parseFloat(
                                                                        y.claimsAmount
                                                                    ) || 0),
                                                                0
                                                            )
                                                        )}
                                                    </td>
                                                    <td className="py-2 px-3 text-right font-bold text-primary-800 dark:text-primary-200">
                                                        {formatCurrency(
                                                            formData.claimYears.reduce(
                                                                (sum, y) =>
                                                                    sum +
                                                                    (parseFloat(
                                                                        y.premiumAmount
                                                                    ) || 0),
                                                                0
                                                            )
                                                        )}
                                                    </td>
                                                    {!readOnly && <td></td>}
                                                </tr>
                                            </tfoot>
                                        )}
                                    </table>
                                </div>
                            )}

                            {/* Loss Ratio Summary */}
                            {formData.claimYears.length > 0 && (
                                <div className="mt-4 p-4 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="text-center">
                                            <div className="text-xs text-slate-500 dark:text-slate-400 uppercase mb-1">
                                                {t(
                                                    'marine.lossRatio',
                                                    'Loss Ratio'
                                                )}
                                            </div>
                                            <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                                                {calculateLossRatio()}%
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                                {t(
                                                    'marine.claimExperienceAdjustment',
                                                    'Claim Experience Adjustment'
                                                )}
                                            </label>
                                            <Select
                                                value={
                                                    formData.claimExperienceAdjustment ||
                                                    ''
                                                }
                                                onChange={(value) =>
                                                    updateFormData({
                                                        claimExperienceAdjustment:
                                                            value as string,
                                                    })
                                                }
                                                options={[
                                                    {
                                                        value: '-20%',
                                                        label: '-20% (Excellent)',
                                                    },
                                                    {
                                                        value: '-10%',
                                                        label: '-10% (Good)',
                                                    },
                                                    {
                                                        value: '0%',
                                                        label: '0% (Average)',
                                                    },
                                                    {
                                                        value: '+10%',
                                                        label: '+10% (Poor)',
                                                    },
                                                    {
                                                        value: '+20%',
                                                        label: '+20% (Bad)',
                                                    },
                                                ]}
                                                placeholder={t(
                                                    'common.select',
                                                    'Select...'
                                                )}
                                                disabled={readOnly}
                                                size="md"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                                                {t(
                                                    'marine.overrideLossRatio',
                                                    'Override Loss Ratio'
                                                )}
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    value={
                                                        formData.lossRatio || ''
                                                    }
                                                    onChange={(e) =>
                                                        updateFormData({
                                                            lossRatio:
                                                                e.target.value,
                                                        })
                                                    }
                                                    disabled={readOnly}
                                                    placeholder={String(
                                                        calculateLossRatio()
                                                    )}
                                                    className="w-full h-10 px-3 pr-8 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm"
                                                />
                                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                                                    %
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Dynamic claims fields from ProductConfig */}
                    {claimsFields.length > 0 && (
                        <div className="mt-4">
                            <DynamicFieldGroup
                                fields={claimsFields}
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

            {/* Loss Experience from ProductConfig */}
            {lossFields.length > 0 && (
                <Section
                    title={t('marine.lossExperience', 'Loss Experience')}
                    icon={<History className="w-5 h-5" />}
                >
                    <DynamicFieldGroup
                        fields={lossFields}
                        values={values}
                        onChange={handleFieldChange}
                        getOptions={getKeywordOptions}
                        checkVisibility={checkFieldVisibility}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        columns={3}
                    />
                </Section>
            )}
        </div>
    )
}

export default ClaimHistoryStep
