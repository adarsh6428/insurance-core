/**
 * RiskAssessmentStep - Geological conditions and natural perils assessment
 * Maps to PDF section 13 (Natural Perils)
 *
 * Sections from API:
 * - GEOLOGICAL_CONDITION: Geological details, elevation, affected before
 * - NATURAL_PERILS: Earthquake, Storm, Flood, Landslide, Collapse, Wet Risk
 * - SPECIAL_WORKS: Special risk exposure question
 *
 * Uses DynamicSectionRenderer with custom renderField for consistent default handling
 * while maintaining the visual PerilCard UI
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { AlertTriangle, Mountain, Wind, Waves, Droplets } from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { RenderFieldProps } from '../../../Shared/components'
import type { EngineeringFormData } from '../../../Shared/types'
import type { ProductKeyword } from '@/services/productConfig'

// Section names matching API keywordsection values
const SECTIONS = {
    GEOLOGICAL: ['GEOLOGICAL_CONDITION'],
    NATURAL_PERILS: ['NATURAL_PERILS'],
    SPECIAL_WORKS: ['SPECIAL_WORKS'],
}

// Icon mapping for Natural Perils
const PERIL_ICONS: Record<string, React.ReactNode> = {
    mountain: <Mountain className="w-4 h-4" />,
    wind: <Wind className="w-4 h-4" />,
    waves: <Waves className="w-4 h-4" />,
    droplets: <Droplets className="w-4 h-4" />,
    'alert-triangle': <AlertTriangle className="w-4 h-4" />,
}

// Color mapping for peril cards - with dark mode support
// Using solid colors in dark mode for better visibility (no opacity modifiers)
const PERIL_COLORS: Record<
    string,
    { bg: string; border: string; icon: string; text: string }
> = {
    red: {
        bg: 'bg-red-50 dark:bg-slate-800',
        border: 'border-red-200 dark:border-red-700',
        icon: 'text-red-600 dark:text-red-400',
        text: 'text-red-800 dark:text-red-300',
    },
    primary: {
        bg: 'bg-primary-50 dark:bg-slate-800',
        border: 'border-primary-200 dark:border-primary-700',
        icon: 'text-primary-600 dark:text-primary-400',
        text: 'text-primary-800 dark:text-primary-300',
    },
    blue: {
        bg: 'bg-blue-50 dark:bg-slate-800',
        border: 'border-blue-200 dark:border-blue-700',
        icon: 'text-blue-600 dark:text-blue-400',
        text: 'text-blue-800 dark:text-blue-300',
    },
    orange: {
        bg: 'bg-orange-50 dark:bg-slate-800',
        border: 'border-orange-200 dark:border-orange-700',
        icon: 'text-orange-600 dark:text-orange-400',
        text: 'text-orange-800 dark:text-orange-300',
    },
    gray: {
        bg: 'bg-gray-50 dark:bg-slate-800',
        border: 'border-gray-200 dark:border-slate-700',
        icon: 'text-gray-600 dark:text-gray-400',
        text: 'text-gray-800 dark:text-gray-200',
    },
    cyan: {
        bg: 'bg-cyan-50 dark:bg-slate-800',
        border: 'border-cyan-200 dark:border-cyan-700',
        icon: 'text-cyan-600 dark:text-cyan-400',
        text: 'text-cyan-800 dark:text-cyan-300',
    },
}

interface RiskAssessmentStepProps {
    formData?: EngineeringFormData
    updateFormData?: (updates: Partial<EngineeringFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

/**
 * Parse metadata from field
 */
const parseMetadata = (
    field: ProductKeyword
): { icon?: string; color?: string; shortName?: string } => {
    try {
        if (field.metadata) {
            return typeof field.metadata === 'string'
                ? JSON.parse(field.metadata)
                : field.metadata
        }
    } catch {
        // Ignore parse errors
    }
    return {}
}

/**
 * PerilCard - Custom renderer for Natural Peril fields
 * Shows colored card with Yes/No toggle and optional detail input
 */
const PerilCardRenderer: React.FC<RenderFieldProps> = ({
    field,
    value,
    onChange,
    childFields,
    childValues,
    onChildChange,
    checkVisibility,
    readOnly,
}) => {
    const metadata = parseMetadata(field)
    const icon = metadata.icon || 'alert-triangle'
    const color = metadata.color || 'gray'
    const shortName = metadata.shortName || field.keywordcaption
    const colors = PERIL_COLORS[color] || PERIL_COLORS.gray

    const isYes = value === 'Y' || value === 'YES'
    const isNo = value === 'N' || value === 'NO'

    // Find detail field (child field that's visible)
    const detailField = childFields.find((f) => checkVisibility(f.keyword))
    const detailValue = detailField
        ? childValues[detailField.keyword] || ''
        : ''

    // Read-only mode - simple display
    if (readOnly) {
        return (
            <div
                className={`${colors.bg} border ${colors.border} rounded-lg p-3 overflow-hidden`}
                data-keyword={field.keyword}
            >
                <div className="flex items-start gap-2">
                    <span className={`${colors.icon} shrink-0 mt-0.5`}>
                        {PERIL_ICONS[icon] || (
                            <AlertTriangle className="w-4 h-4" />
                        )}
                    </span>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                            <span
                                className={`text-sm font-medium ${colors.text} truncate`}
                            >
                                {shortName}
                            </span>
                            <span
                                className={`shrink-0 font-medium text-sm ${isYes ? 'text-emerald-600 dark:text-emerald-400' : isNo ? 'text-gray-500 dark:text-gray-400' : 'text-gray-400'}`}
                            >
                                {isYes ? 'Yes' : isNo ? 'No' : '-'}
                            </span>
                        </div>
                        {detailValue && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 break-words">
                                {detailValue}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div
            className={`${colors.bg} border ${colors.border} rounded-xl p-4`}
            data-keyword={field.keyword}
        >
            <div className="flex items-center gap-2 mb-3">
                <span className={colors.icon}>
                    {PERIL_ICONS[icon] || <AlertTriangle className="w-4 h-4" />}
                </span>
                <span className={`font-medium ${colors.text}`}>
                    {shortName}
                </span>
            </div>
            <div className="flex gap-1.5 p-1 bg-slate-100/80 backdrop-blur-xs dark:bg-slate-900/50 dark:backdrop-blur-md rounded-lg shadow-inner shadow-slate-200/50 dark:shadow-slate-950/30">
                <button
                    type="button"
                    onClick={() => onChange('Y')}
                    className={`flex-1 px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${
                        isYes
                            ? 'bg-emerald-500 dark:bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                >
                    Yes
                </button>
                <button
                    type="button"
                    onClick={() => onChange('N')}
                    className={`flex-1 px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${
                        isNo
                            ? 'bg-rose-500 dark:bg-rose-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                >
                    No
                </button>
            </div>
            {/* Show detail input based on keydependency visibility */}
            {detailField && (
                <div className="mt-3" data-keyword={detailField.keyword}>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {detailField.keywordcaption}
                        {detailField.ismandatory && (
                            <span className="text-red-500 ml-1">*</span>
                        )}
                    </label>
                    <input
                        type="text"
                        placeholder="Enter details..."
                        value={detailValue}
                        onChange={(e) =>
                            onChildChange(detailField.keyword, e.target.value)
                        }
                        required={detailField.ismandatory}
                        className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 ${
                            detailField.ismandatory && !detailValue
                                ? 'border-red-300 dark:border-red-700'
                                : 'border-gray-300 dark:border-slate-600'
                        }`}
                    />
                </div>
            )}
        </div>
    )
}

export const RiskAssessmentStep: React.FC<RiskAssessmentStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { getSectionFields } = useProductConfig()

    // Use shared field handler hook
    const {
        handleFieldChange,
        values,
        isReadOnly,
        errorFields: errors,
    } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    // Get peril fields for risk summary
    const perilFields = getSectionFields(SECTIONS.NATURAL_PERILS).filter(
        (f) => !f.parentkeyword
    )

    // Build list of identified risks for summary
    const identifiedRisks: Array<{ label: string; color: string }> = []
    perilFields.forEach((field) => {
        const value = (formData as Record<string, string>)[field.keyword] || ''
        if (value === 'Y' || value === 'YES') {
            const metadata = parseMetadata(field)
            identifiedRisks.push({
                label: metadata.shortName || field.keywordcaption,
                color: metadata.color || 'gray',
            })
        }
    })

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.riskAssessment.title')}
                subtitle={t('steps.riskAssessment.subtitle')}
            />

            {/* Special Risk Exposure - 1 field per line */}
            <Section
                title={t('steps.riskAssessment.specialRiskExposure')}
                icon={<AlertTriangle className="w-5 h-5" />}
                iconColor="text-orange-600 dark:text-orange-400"
            >
                <DynamicSectionRenderer
                    sections={SECTIONS.SPECIAL_WORKS}
                    values={values}
                    onChange={handleFieldChange}
                    errorFields={errors}
                    readOnly={isReadOnly}
                    noGrid={true}
                />
            </Section>

            {/* Natural Perils - Custom PerilCard rendering */}
            <Section
                title={t('steps.riskAssessment.naturalPerilExposure')}
                icon={<Wind className="w-5 h-5" />}
                iconColor="text-blue-600 dark:text-blue-400"
                subtitle={
                    !isReadOnly
                        ? t('steps.riskAssessment.naturalPerilHint')
                        : undefined
                }
            >
                <DynamicSectionRenderer
                    sections={SECTIONS.NATURAL_PERILS}
                    values={values}
                    onChange={handleFieldChange}
                    errorFields={errors}
                    readOnly={isReadOnly}
                    columns={3}
                    renderField={PerilCardRenderer}
                />
            </Section>

            {/* Geological Condition */}
            <Section
                title={t('steps.riskAssessment.geologicalCondition')}
                icon={<Mountain className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                <DynamicSectionRenderer
                    sections={SECTIONS.GEOLOGICAL}
                    values={values}
                    onChange={handleFieldChange}
                    errorFields={errors}
                    readOnly={isReadOnly}
                    columns={3}
                />
            </Section>

            {/* Risk Summary */}
            {identifiedRisks.length > 0 && (
                <div className="bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-slate-600 rounded-xl p-4">
                    <h4 className="font-medium text-primary-800 dark:text-primary-200 mb-3 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        {t('steps.riskAssessment.identifiedRiskFactors')}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                        {identifiedRisks.map((risk, index) => {
                            const bgColor =
                                risk.color === 'red'
                                    ? 'bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200'
                                    : risk.color === 'primary'
                                      ? 'bg-primary-100 dark:bg-primary-800 text-primary-700 dark:text-primary-200'
                                      : risk.color === 'blue'
                                        ? 'bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200'
                                        : risk.color === 'orange'
                                          ? 'bg-orange-100 dark:bg-orange-800 text-orange-700 dark:text-orange-200'
                                          : risk.color === 'cyan'
                                            ? 'bg-cyan-100 dark:bg-cyan-800 text-cyan-700 dark:text-cyan-200'
                                            : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-gray-200'
                            return (
                                <span
                                    key={index}
                                    className={`px-3 py-1 ${bgColor} rounded-full text-sm font-medium`}
                                >
                                    {risk.label}
                                </span>
                            )
                        })}
                    </div>
                    <p className="text-sm text-primary-700 dark:text-gray-300 mt-3">
                        {t('steps.riskAssessment.riskFactorsNote')}
                    </p>
                </div>
            )}
        </div>
    )
}

export default RiskAssessmentStep
