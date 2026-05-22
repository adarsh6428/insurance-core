/**
 * TreatySetupStep - Step 1 of AddTreatyModal
 * Uses useFormContext + RHF wrappers (Phase 4A migration)
 * Contains: Basic Info, Classification, Period, Settlement & Rate, Financial Limits
 */
import { Input } from '@/components/ui'
import {
    RHFCheckbox,
    RHFDateInput,
    RHFNumberInput,
    RHFSelect,
    RHFTextInput,
} from '@/components/ui/form-inputs/rhf'
import { CURRENCY_OPTIONS } from '@/constants/currency'
import {
    BUSINESS_TYPE_OPTIONS,
    REINSURANCE_TYPE_OPTIONS,
} from '@/constants/reinsurance/types'
import { useTranslation } from '@/context/LanguageContext'
import type { TreatyTypeMaster } from '@/types/reinsurance/masters.types'
import {
    Calendar,
    ChevronDown,
    ChevronUp,
    DollarSign,
    FileText,
    Settings,
} from 'lucide-react'
import { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import type { TreatyTypeFormData } from '../../../types'
import {
    ACCOUNTING_BASIS_OPTIONS,
    BASIS_FOR_CALCULATION_OPTIONS,
    RATE_BASIS_OPTIONS,
    SETTLEMENT_FREQUENCY_OPTIONS,
} from '../../../types'

interface TreatySetupStepProps {
    treatyTypeMasters?: TreatyTypeMaster[]
    isViewMode?: boolean
}

// Section Header Component
function SectionHeader({
    icon: Icon,
    title,
    isOpen,
    onToggle,
}: {
    icon: React.ElementType
    title: string
    isOpen: boolean
    onToggle: () => void
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            className="w-full flex items-center justify-between px-3 py-2 bg-slate-100 dark:bg-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
        >
            <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {title}
                </span>
            </div>
            {isOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
        </button>
    )
}

export function TreatySetupStep({
    treatyTypeMasters = [],
    isViewMode = false,
}: TreatySetupStepProps) {
    const { t } = useTranslation()
    const { watch, setValue } = useFormContext<TreatyTypeFormData>()

    // Section collapse states
    const [openSections, setOpenSections] = useState({
        basic: true,
        classification: true,
        period: true,
        settlement: false,
        financial: false,
    })

    const toggleSection = (section: keyof typeof openSections) => {
        setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }))
    }

    // Auto-fill category when treaty type changes
    const handleTreatyTypeChange = (selectedCode: unknown) => {
        const code = String(selectedCode)
        const selected = treatyTypeMasters.find(
            (tt) => tt.treatytypecode === code
        )
        if (selected?.treatycategory) {
            const cat = selected.treatycategory.toLowerCase()
            setValue(
                'treatycategory',
                cat === 'prop' || cat === 'proportional'
                    ? 'proportional'
                    : 'nonproportional'
            )
        }
    }

    // Watch ratebasis for conditional fields
    const ratebasis = watch('ratebasis')
    const isONR = ratebasis === 'ONR'
    const treatycategory = watch('treatycategory')

    // Treaty type options for dropdown
    const treatyTypeOptions = treatyTypeMasters.map((tt) => ({
        value: tt.treatytypecode,
        label: `${tt.treatytypename} (${tt.treatytypecode})`,
    }))

    const businessTypeOptions = BUSINESS_TYPE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t(`reinsurance.businessTypes.${opt.value}`, opt.label),
    }))

    const reinsuranceTypeOptions = REINSURANCE_TYPE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: t(`reinsurance.reinsuranceTypes.${opt.value}`, opt.label),
    }))

    const settlementOptions = SETTLEMENT_FREQUENCY_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
    }))

    const accountingBasisOptions = ACCOUNTING_BASIS_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
    }))

    const rateBasisOptions = RATE_BASIS_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
    }))

    const basisForCalcOptions = BASIS_FOR_CALCULATION_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
    }))

    const currencyOptions = CURRENCY_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
    }))

    return (
        <div className="space-y-3">
            {/* Basic Information Section */}
            <div>
                <SectionHeader
                    icon={FileText}
                    title={t(
                        'reinsurance.treaty.sections.basicInfo',
                        'Basic Information'
                    )}
                    isOpen={openSections.basic}
                    onToggle={() => toggleSection('basic')}
                />
                {openSections.basic && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 px-1">
                        <RHFTextInput
                            name="treatyname"
                            label={t(
                                'reinsurance.treaty.treatyName',
                                'Treaty Name'
                            )}
                            placeholder="Enter treaty name"
                            required
                            disabled={isViewMode}
                            size="sm"
                        />

                        <RHFSelect
                            name="treatytypecode"
                            label={t(
                                'reinsurance.treaty.treatyType',
                                'Treaty Type'
                            )}
                            options={treatyTypeOptions}
                            placeholder={t(
                                'common.select',
                                'Select Treaty Type...'
                            )}
                            required
                            disabled={isViewMode}
                            searchable
                            size="sm"
                            onAfterChange={handleTreatyTypeChange}
                        />

                        {/* Treaty Category - Auto-filled, disabled */}
                        <div>
                            <Input
                                label={t(
                                    'reinsurance.treaty.treatyCategory',
                                    'Treaty Category'
                                )}
                                value={
                                    treatycategory === 'proportional' ||
                                    treatycategory === 'PROP'
                                        ? 'Proportional'
                                        : treatycategory ===
                                                'nonproportional' ||
                                            treatycategory === 'NONPROP'
                                          ? 'Non Proportional'
                                          : ''
                                }
                                disabled
                                size="sm"
                            />
                        </div>

                        <RHFTextInput
                            name="treatyuin"
                            label={t(
                                'reinsurance.treaty.treatyUin',
                                'Treaty UIN'
                            )}
                            placeholder="Optional"
                            disabled={isViewMode}
                            size="sm"
                        />

                        {/* Flags - Checkboxes */}
                        <div className="sm:col-span-2 flex gap-6 pt-2">
                            <RHFCheckbox
                                name="isreciprocal"
                                label={t(
                                    'reinsurance.treaty.isReciprocal',
                                    'Reciprocal Treaty'
                                )}
                                disabled={isViewMode}
                            />
                            <RHFCheckbox
                                name="isretrocession"
                                label={t(
                                    'reinsurance.treaty.isRetrocession',
                                    'Retrocession Treaty'
                                )}
                                disabled={isViewMode}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Classification Section */}
            <div>
                <SectionHeader
                    icon={Settings}
                    title={t(
                        'reinsurance.treaty.sections.classification',
                        'Classification'
                    )}
                    isOpen={openSections.classification}
                    onToggle={() => toggleSection('classification')}
                />
                {openSections.classification && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 px-1">
                        <RHFSelect
                            name="businesstype"
                            label={t(
                                'reinsurance.treaty.businessType',
                                'Business Type'
                            )}
                            options={businessTypeOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={isViewMode}
                            required
                            size="sm"
                        />

                        <RHFSelect
                            name="reinsurancetype"
                            label={t(
                                'reinsurance.treaty.reinsuranceType',
                                'Reinsurance Type'
                            )}
                            options={reinsuranceTypeOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={isViewMode}
                            required
                            size="sm"
                        />

                        <RHFNumberInput
                            name="noticeperiodforcancellation"
                            label={t(
                                'reinsurance.treaty.noticePeriod',
                                'Notice Period (days)'
                            )}
                            disabled={isViewMode}
                            placeholder="e.g., 90"
                            min={0}
                            integer
                        />
                    </div>
                )}
            </div>

            {/* Period & Currency Section */}
            <div>
                <SectionHeader
                    icon={Calendar}
                    title={t(
                        'reinsurance.treaty.sections.period',
                        'Period & Currency'
                    )}
                    isOpen={openSections.period}
                    onToggle={() => toggleSection('period')}
                />
                {openSections.period && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 px-1">
                        <RHFDateInput
                            name="fromeffectivedate"
                            label={t(
                                'reinsurance.treaty.fromEffectiveDate',
                                'From Effective Date'
                            )}
                            placeholder="Select effective from date"
                            required
                            disabled={isViewMode}
                            storeAsString
                            size="sm"
                        />

                        <RHFDateInput
                            name="toeffectivedate"
                            label={t(
                                'reinsurance.treaty.toEffectiveDate',
                                'To Effective Date'
                            )}
                            placeholder="Select effective to date"
                            disabled={isViewMode}
                            storeAsString
                            size="sm"
                        />

                        <RHFDateInput
                            name="fromunderwritingdate"
                            label={t(
                                'reinsurance.treaty.fromUnderwritingDate',
                                'From Underwriting Date'
                            )}
                            placeholder="Select underwriting from date"
                            disabled={isViewMode}
                            storeAsString
                            size="sm"
                        />

                        <RHFDateInput
                            name="tounderwritingdate"
                            label={t(
                                'reinsurance.treaty.toUnderwritingDate',
                                'To Underwriting Date'
                            )}
                            placeholder="Select underwriting to date"
                            disabled={isViewMode}
                            storeAsString
                            size="sm"
                        />

                        <RHFSelect
                            name="currencycode"
                            label={t('reinsurance.treaty.currency', 'Currency')}
                            options={currencyOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={isViewMode}
                            required
                            searchable
                            size="sm"
                        />
                    </div>
                )}
            </div>

            {/* Settlement & Rate Section */}
            <div>
                <SectionHeader
                    icon={Settings}
                    title={t(
                        'reinsurance.treaty.sections.settlement',
                        'Settlement & Rate'
                    )}
                    isOpen={openSections.settlement}
                    onToggle={() => toggleSection('settlement')}
                />
                {openSections.settlement && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 px-1">
                        <RHFSelect
                            name="settlementfrequency"
                            label={t(
                                'reinsurance.treaty.settlementFrequency',
                                'Settlement Frequency'
                            )}
                            options={settlementOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={isViewMode}
                            required
                            size="sm"
                        />

                        <RHFSelect
                            name="accountingbasis"
                            label={t(
                                'reinsurance.treaty.accountingBasis',
                                'Accounting Basis'
                            )}
                            options={accountingBasisOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={isViewMode}
                            required
                            size="sm"
                        />

                        <RHFSelect
                            name="ratebasis"
                            label={t(
                                'reinsurance.treaty.rateBasis',
                                'Rate Basis'
                            )}
                            options={rateBasisOptions}
                            placeholder={t('common.select', 'Select...')}
                            disabled={isViewMode}
                            required
                            size="sm"
                        />

                        {/* Rate - Only visible with ONR */}
                        {isONR && (
                            <RHFNumberInput
                                name="rate"
                                label={t('reinsurance.treaty.rate', 'Rate (%)')}
                                disabled={isViewMode}
                                required={isONR}
                                placeholder="0.00"
                                min={0}
                                max={100}
                                step={0.01}
                            />
                        )}

                        {/* Basis for Calculation - Only visible with ONR */}
                        {isONR && (
                            <RHFSelect
                                name="basisforcalculation"
                                label={t(
                                    'reinsurance.treaty.basisForCalculation',
                                    'Basis for Calculation'
                                )}
                                options={basisForCalcOptions}
                                placeholder={t('common.select', 'Select...')}
                                disabled={isViewMode}
                                required={isONR}
                                size="sm"
                            />
                        )}
                    </div>
                )}
            </div>

            {/* Financial Limits Section */}
            <div>
                <SectionHeader
                    icon={DollarSign}
                    title={t(
                        'reinsurance.treaty.sections.financial',
                        'Financial Limits'
                    )}
                    isOpen={openSections.financial}
                    onToggle={() => toggleSection('financial')}
                />
                {openSections.financial && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 px-1">
                        <RHFNumberInput
                            name="aggregateannualtreatylimit"
                            label={t(
                                'reinsurance.treaty.aggregateAnnualLimit',
                                'Aggregate Annual Treaty Limit'
                            )}
                            disabled={isViewMode}
                            placeholder="0.00"
                            min={0}
                            step={0.01}
                            maxDecimals={2}
                        />

                        <RHFNumberInput
                            name="premiumreserve"
                            label={t(
                                'reinsurance.treaty.premiumReserve',
                                'Premium Reserve %'
                            )}
                            disabled={isViewMode}
                            placeholder="0"
                            min={0}
                            max={100}
                            step={1}
                        />

                        <RHFNumberInput
                            name="premiumreserveholdingperiod"
                            label={t(
                                'reinsurance.treaty.premiumReserveHoldingPeriod',
                                'Premium Reserve Holding Period (days)'
                            )}
                            disabled={isViewMode}
                            placeholder="e.g., 90"
                            min={0}
                            integer
                        />

                        <RHFNumberInput
                            name="lossreserve"
                            label={t(
                                'reinsurance.treaty.lossReserve',
                                'Loss Reserve %'
                            )}
                            disabled={isViewMode}
                            placeholder="0"
                            min={0}
                            max={100}
                            step={1}
                        />

                        <RHFNumberInput
                            name="lossreserveholdingperiod"
                            label={t(
                                'reinsurance.treaty.lossReserveHoldingPeriod',
                                'Loss Reserve Holding Period (days)'
                            )}
                            disabled={isViewMode}
                            placeholder="e.g., 90"
                            min={0}
                            integer
                        />
                    </div>
                )}
            </div>
        </div>
    )
}
