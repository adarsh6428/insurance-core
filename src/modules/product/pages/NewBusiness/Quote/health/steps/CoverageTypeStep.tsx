/**
 * CoverageTypeStep - Coverage type selection for Health LOB
 *
 * Renders coverage type options (Family Floater, Individual, Family Individual)
 * as selectable cards. Options come from COVERAGETYPESECTION via ProductConfig API.
 * Uses getDynamicKeywordOptions for chkfieldsource-aware option loading.
 */
import React, { useMemo, useCallback, useEffect } from 'react'
import { Shield, Users, User, Heart, Check, Info } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { Tooltip } from '@/components/ui/Tooltip'
import { StepHeader, ConfigLoadingSpinner } from '../../../Shared/components'
import type { HealthFormData } from '@/types'

const SECTION = 'COVERAGETYPESECTION'
const COVERAGE_TYPE_KEYWORD = 'COVERAGETYPE'

/** Icon mapping for known coverage types */
const COVERAGE_ICONS: Record<
    string,
    React.ComponentType<{ className?: string }>
> = {
    INFF: Users,
    INDI: User,
    INFI: Heart,
}

interface CoverageTypeStepProps {
    formData: HealthFormData
    updateFormData: (updates: Partial<HealthFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const CoverageTypeStep: React.FC<CoverageTypeStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields, getDynamicKeywordOptions } =
        useProductConfig()

    // Get coverage type field from API section
    const coverageTypeField = useMemo(() => {
        const fields = getSectionFields(SECTION)
        return fields.find(
            (f) => f.keyword.toUpperCase() === COVERAGE_TYPE_KEYWORD
        )
    }, [getSectionFields])

    const values = formData as unknown as Record<string, string>

    // Get dropdown options via getDynamicKeywordOptions (handles chkfieldsource)
    const options = useMemo(() => {
        if (!coverageTypeField) return []
        const keywordValues = getDynamicKeywordOptions(
            coverageTypeField.keyword,
            values
        )
        if (keywordValues.length === 0) return []
        return keywordValues.map((kv) => ({
            value: kv.keywordvalue,
            label: kv.keyworddisplay || kv.keywordvalue,
            description: kv.keywordvaluecaption || '',
            code: kv.keywordvalue.toUpperCase().replace(/[\s-]/g, ''),
        }))
    }, [coverageTypeField, getDynamicKeywordOptions, values])

    const selectedValue =
        ((formData as Record<string, unknown>)[
            COVERAGE_TYPE_KEYWORD
        ] as string) || ''

    // Help text from metadata field (if populated in product config)
    const fieldHelpText = coverageTypeField?.metadata || ''

    const handleSelect = useCallback(
        (value: string) => {
            if (readOnly) return
            updateFormData({
                [COVERAGE_TYPE_KEYWORD]: value,
            } as Partial<HealthFormData>)
        },
        [readOnly, updateFormData]
    )

    // Item 11: Auto-select if only one option exists
    useEffect(() => {
        if (options.length === 1 && !selectedValue && !readOnly) {
            handleSelect(options[0].value)
        }
    }, [options, selectedValue, readOnly, handleSelect])

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    const hasError = errorFields?.has(COVERAGE_TYPE_KEYWORD)

    return (
        <div className="space-y-6">
            <StepHeader
                title={t(
                    'quote.health.coverageType.title',
                    'Select Coverage Type'
                )}
                subtitle={
                    <span className="inline-flex items-center gap-1.5">
                        {t(
                            'quote.health.coverageType.subtitle',
                            'Choose the type of health coverage for this policy'
                        )}
                        {fieldHelpText && (
                            <Tooltip
                                content={fieldHelpText}
                                position="bottom"
                                maxWidth={320}
                            >
                                <Info className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 hover:text-primary-500 dark:hover:text-primary-400 cursor-help transition-colors" />
                            </Tooltip>
                        )}
                    </span>
                }
            />

            {options.length > 0 ? (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {options.map((option, index) => {
                            const isSelected = selectedValue === option.value
                            const IconComponent =
                                COVERAGE_ICONS[option.code] || Shield

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    disabled={readOnly}
                                    onClick={() => handleSelect(option.value)}
                                    className="group relative text-left animate-fade-in-up"
                                    style={{
                                        animationDelay: `${index * 80}ms`,
                                    }}
                                >
                                    {/* Card */}
                                    <div
                                        className={`
                    relative overflow-hidden rounded-2xl border-2 p-6 pb-5 transition-all duration-300 ease-out
                    ${
                        isSelected
                            ? 'border-primary-500 dark:border-primary-400 bg-primary-50/60 dark:bg-primary-950/40 shadow-lg shadow-primary-500/10 dark:shadow-primary-400/5 scale-[1.02]'
                            : `border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90
                         ${!readOnly ? 'hover:border-primary-300 dark:hover:border-primary-500/60 hover:shadow-md hover:shadow-slate-200/60 dark:hover:shadow-black/20 hover:-translate-y-0.5' : ''}
                        `
                    }
                    ${readOnly ? 'cursor-default opacity-80' : 'cursor-pointer'}
                    ${hasError && !selectedValue ? 'border-red-300 dark:border-red-500/60' : ''}
                  `}
                                    >
                                        {/* Subtle gradient overlay on selected */}
                                        {isSelected && (
                                            <div className="absolute inset-0 bg-gradient-to-br from-primary-500/[0.04] via-transparent to-primary-500/[0.06] dark:from-primary-400/[0.06] dark:to-primary-400/[0.03] pointer-events-none" />
                                        )}

                                        {/* Top row: icon + check indicator */}
                                        <div className="relative flex items-start justify-between mb-5">
                                            {/* Icon container */}
                                            <div
                                                className={`
                        w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300
                        ${
                            isSelected
                                ? 'bg-primary-100 dark:bg-primary-800/50 text-primary-600 dark:text-primary-300 shadow-sm shadow-primary-200/50 dark:shadow-primary-800/30'
                                : `bg-slate-100 dark:bg-slate-700/70 text-slate-400 dark:text-slate-500
                             ${!readOnly ? 'group-hover:bg-primary-50 dark:group-hover:bg-primary-900/30 group-hover:text-primary-500 dark:group-hover:text-primary-400' : ''}`
                        }
                      `}
                                            >
                                                <IconComponent className="w-6 h-6" />
                                            </div>

                                            {/* Check indicator */}
                                            <div
                                                className={`
                        w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300
                        ${
                            isSelected
                                ? 'bg-primary-500 dark:bg-primary-500 text-white scale-100 shadow-sm shadow-primary-500/30'
                                : `border-2 border-slate-300 dark:border-slate-600 scale-90
                             ${!readOnly ? 'group-hover:border-primary-300 dark:group-hover:border-primary-500/60' : ''}`
                        }
                      `}
                                            >
                                                {isSelected && (
                                                    <Check
                                                        className="w-3.5 h-3.5"
                                                        strokeWidth={3}
                                                    />
                                                )}
                                            </div>
                                        </div>

                                        {/* Label */}
                                        <h3
                                            className={`
                      text-[0.95rem] font-semibold leading-snug mb-1.5 transition-colors duration-300
                      ${
                          isSelected
                              ? 'text-primary-700 dark:text-primary-300'
                              : 'text-slate-800 dark:text-slate-200'
                      }
                    `}
                                        >
                                            {t(
                                                `quote.health.coverageType.${option.code.toLowerCase()}`,
                                                option.label
                                            )}
                                        </h3>

                                        {/* Description */}
                                        {option.description && (
                                            <p
                                                className={`
                        text-sm leading-relaxed transition-colors duration-300
                        ${
                            isSelected
                                ? 'text-primary-600/80 dark:text-primary-400/80'
                                : 'text-slate-500 dark:text-slate-400'
                        }
                      `}
                                            >
                                                {option.description}
                                            </p>
                                        )}
                                    </div>
                                </button>
                            )
                        })}
                    </div>

                    {/* Error message */}
                    {hasError && !selectedValue && (
                        <p className="text-sm text-red-500 dark:text-red-400 mt-1">
                            {t(
                                'quote.health.coverageType.required',
                                'Please select a coverage type'
                            )}
                        </p>
                    )}
                </>
            ) : (
                <div className="text-center py-8 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60">
                    <p>
                        {t(
                            'quote.health.coverageType.noOptions',
                            'No coverage types configured.'
                        )}
                    </p>
                    <p className="text-sm mt-2">
                        {t(
                            'steps.configureKeywords',
                            'Configure keywords with'
                        )}{' '}
                        <code className="bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-xs">
                            keywordsection = &apos;COVERAGETYPESECTION&apos;
                        </code>
                    </p>
                </div>
            )}
        </div>
    )
}
