/**
 * ClausesStep - Clauses, Warranties, and Exclusions
 * Maps to: Clauses, Warranties, Exclusions sections
 */
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import { FileCheck, Shield, AlertTriangle } from 'lucide-react'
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
import type { MsvFormData } from '../../types'

interface ClausesStepProps {
    formData?: MsvFormData
    updateFormData?: (updates: Partial<MsvFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

// Sample clause data (should come from ProductConfig in production)
const SAMPLE_CLAUSES = [
    { code: 'IWC', label: 'Institute War Clauses (Cargo)', selected: true },
    { code: 'ISC', label: 'Institute Strikes Clauses (Cargo)', selected: true },
    { code: 'ICC_A', label: 'Institute Cargo Clauses (A)', selected: false },
    { code: 'ICC_B', label: 'Institute Cargo Clauses (B)', selected: false },
    { code: 'ICC_C', label: 'Institute Cargo Clauses (C)', selected: false },
    { code: 'CLASSIFICATION', label: 'Classification Clause', selected: false },
    {
        code: 'TERMINATION',
        label: 'Termination of Transit Clause',
        selected: true,
    },
]

const SAMPLE_WARRANTIES = [
    {
        code: 'PACKING',
        label: 'Packing Warranty - Goods packed in seaworthy export packing',
        selected: true,
    },
    {
        code: 'CARRIER',
        label: 'Carrier Warranty - Carried by approved carriers only',
        selected: false,
    },
    {
        code: 'VESSEL_AGE',
        label: 'Vessel Age Warranty - Vessel not exceeding 25 years of age',
        selected: false,
    },
    {
        code: 'SURVEY',
        label: 'Survey Warranty - Survey to be conducted within 48 hours of loss',
        selected: true,
    },
]

const SAMPLE_EXCLUSIONS = [
    { code: 'DELAY', label: 'Delay', selected: true },
    {
        code: 'INHERENT_VICE',
        label: 'Inherent Vice or Nature of Goods',
        selected: true,
    },
    {
        code: 'INSUFFICIENCY',
        label: 'Insufficiency or Unsuitability of Packing',
        selected: false,
    },
    {
        code: 'WILFUL_MISCONDUCT',
        label: 'Wilful Misconduct of Assured',
        selected: true,
    },
    {
        code: 'ORDINARY_LEAKAGE',
        label: 'Ordinary Leakage, Loss of Weight or Volume',
        selected: false,
    },
    { code: 'WEAR_TEAR', label: 'Ordinary Wear and Tear', selected: true },
]

export const ClausesStep: React.FC<ClausesStepProps> = ({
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
    const clauseFields = getSectionFields(MARINE_SECTIONS.CLAUSES)
    const warrantyFields = getSectionFields(MARINE_SECTIONS.WARRANTIES)
    const exclusionFields = getSectionFields(MARINE_SECTIONS.EXCLUSIONS)
    const specialFields = getSectionFields(MARINE_SECTIONS.SPECIAL_CONDITIONS)

    // Toggle clause selection
    const toggleClause = (code: string) => {
        const newClauses = formData.selectedClauses.includes(code)
            ? formData.selectedClauses.filter((c) => c !== code)
            : [...formData.selectedClauses, code]
        updateFormData({ selectedClauses: newClauses })
    }

    // Toggle warranty selection
    const toggleWarranty = (code: string) => {
        const newWarranties = formData.selectedWarranties.includes(code)
            ? formData.selectedWarranties.filter((w) => w !== code)
            : [...formData.selectedWarranties, code]
        updateFormData({ selectedWarranties: newWarranties })
    }

    // Toggle exclusion selection
    const toggleExclusion = (code: string) => {
        const newExclusions = formData.selectedExclusions.includes(code)
            ? formData.selectedExclusions.filter((e) => e !== code)
            : [...formData.selectedExclusions, code]
        updateFormData({ selectedExclusions: newExclusions })
    }

    // Render checkbox item
    const renderCheckboxItem = (
        code: string,
        label: string,
        isSelected: boolean,
        onToggle: () => void,
        colorScheme: 'primary' | 'emerald' | 'amber'
    ) => {
        const colors = {
            primary: {
                bg: isSelected
                    ? 'bg-primary-50 dark:bg-slate-700'
                    : 'bg-white dark:bg-slate-800/50',
                border: isSelected
                    ? 'border-primary-300 dark:border-primary-700'
                    : 'border-slate-200 dark:border-slate-700',
                check: 'border-primary-500 bg-primary-500',
                text: isSelected
                    ? 'text-primary-700 dark:text-primary-300'
                    : 'text-slate-600 dark:text-slate-400',
            },
            emerald: {
                bg: isSelected
                    ? 'bg-emerald-50 dark:bg-emerald-900/20'
                    : 'bg-white dark:bg-slate-800/50',
                border: isSelected
                    ? 'border-emerald-300 dark:border-emerald-700'
                    : 'border-slate-200 dark:border-slate-700',
                check: 'border-emerald-500 bg-emerald-500',
                text: isSelected
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400',
            },
            amber: {
                bg: isSelected
                    ? 'bg-amber-50 dark:bg-amber-900/20'
                    : 'bg-white dark:bg-slate-800/50',
                border: isSelected
                    ? 'border-amber-300 dark:border-amber-700'
                    : 'border-slate-200 dark:border-slate-700',
                check: 'border-amber-500 bg-amber-500',
                text: isSelected
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-400',
            },
        }

        const scheme = colors[colorScheme]

        return (
            <label
                key={code}
                className={clsx(
                    'flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors border',
                    scheme.bg,
                    scheme.border,
                    readOnly && 'cursor-not-allowed opacity-75'
                )}
            >
                <div className="shrink-0 mt-0.5">
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={onToggle}
                        disabled={readOnly}
                        className="sr-only"
                    />
                    <div
                        className={clsx(
                            'w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
                            isSelected
                                ? scheme.check
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700'
                        )}
                    >
                        {isSelected && (
                            <svg
                                className="w-3 h-3 text-white"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={3}
                                    d="M5 13l4 4L19 7"
                                />
                            </svg>
                        )}
                    </div>
                </div>
                <span className={clsx('text-sm', scheme.text)}>{label}</span>
            </label>
        )
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('marine.clausesWarranties', 'Clauses & Warranties')}
                subtitle={t(
                    'marine.clausesWarrantiesDesc',
                    'Select applicable clauses, warranties, and exclusions'
                )}
            />

            {/* Clauses */}
            <Section
                title={t('marine.clausesApplicable', 'Clauses Applicable')}
                icon={<FileCheck className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                    {t(
                        'marine.clausesApplicableDesc',
                        'Select applicable standard clauses'
                    )}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {SAMPLE_CLAUSES.map((clause) =>
                        renderCheckboxItem(
                            clause.code,
                            clause.label,
                            formData.selectedClauses.includes(clause.code),
                            () => toggleClause(clause.code),
                            'primary'
                        )
                    )}
                </div>

                {/* Dynamic clause fields from ProductConfig */}
                {clauseFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={clauseFields}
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
            </Section>

            {/* Warranties */}
            <Section
                title={t(
                    'marine.warrantiesApplicable',
                    'Warranties Applicable'
                )}
                icon={<Shield className="w-5 h-5" />}
                iconColor="text-emerald-600 dark:text-emerald-400"
            >
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                    {t(
                        'marine.warrantiesApplicableDesc',
                        'Select applicable warranties'
                    )}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {SAMPLE_WARRANTIES.map((warranty) =>
                        renderCheckboxItem(
                            warranty.code,
                            warranty.label,
                            formData.selectedWarranties.includes(warranty.code),
                            () => toggleWarranty(warranty.code),
                            'emerald'
                        )
                    )}
                </div>

                {/* Dynamic warranty fields from ProductConfig */}
                {warrantyFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={warrantyFields}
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
            </Section>

            {/* Exclusions */}
            <Section
                title={t(
                    'marine.exclusionsApplicable',
                    'Exclusions Applicable'
                )}
                icon={<AlertTriangle className="w-5 h-5" />}
                iconColor="text-amber-600 dark:text-amber-400"
            >
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                    {t(
                        'marine.exclusionsApplicableDesc',
                        'Select applicable exclusions'
                    )}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {SAMPLE_EXCLUSIONS.map((exclusion) =>
                        renderCheckboxItem(
                            exclusion.code,
                            exclusion.label,
                            formData.selectedExclusions.includes(
                                exclusion.code
                            ),
                            () => toggleExclusion(exclusion.code),
                            'amber'
                        )
                    )}
                </div>

                {/* Dynamic exclusion fields from ProductConfig */}
                {exclusionFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={exclusionFields}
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
            </Section>

            {/* Special Conditions */}
            <Section
                title={t('marine.specialCondition', 'Special Condition')}
                icon={<FileCheck className="w-5 h-5" />}
            >
                <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                        {t(
                            'marine.enterCondition',
                            'Enter special condition...'
                        )}
                    </label>
                    <textarea
                        value={formData.specialConditions.join('\n')}
                        onChange={(e) =>
                            updateFormData({
                                specialConditions: e.target.value
                                    .split('\n')
                                    .filter((s) => s.trim()),
                            })
                        }
                        disabled={readOnly}
                        rows={4}
                        placeholder={t(
                            'marine.enterSpecialConditionsPlaceholder',
                            'Enter any special conditions, one per line...'
                        )}
                        className="w-full px-4 py-3 rounded-lg bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-400 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 resize-none"
                    />
                </div>

                {/* Dynamic special condition fields from ProductConfig */}
                {specialFields.length > 0 && (
                    <div className="mt-4">
                        <DynamicFieldGroup
                            fields={specialFields}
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
            </Section>
        </div>
    )
}

export default ClausesStep
