/**
 * BaseHistoryStep - Shared history step for all LOBs
 *
 * ARCHITECTURE:
 * - Extracts common Y/N toggle + child fields pattern
 * - Handles repeater management
 * - Supports field grouping by keyword patterns
 * - LOB-specific sections configured via props
 */
import React, { useMemo, useCallback } from 'react'
import { History, AlertCircle, FileText, CheckCircle } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { Section, StepHeader, YesNoToggle } from './Section'
import { DynamicField } from './DynamicField'
import { DynamicRepeater } from './DynamicRepeater'
import { ConfigLoadingSpinner } from './ConfigLoadingSpinner'
import type { RepeaterRecord } from './DynamicRepeater'
import type {
    BaseFormData,
    RepeaterRecord as FormRepeaterRecord,
} from '../types'
import type { ProductKeyword } from '@/services/productConfig'

// ============================================================================
// Types
// ============================================================================

/** Configuration for a history section group */
export interface HistorySectionConfig {
    /** Section title i18n key */
    titleKey: string
    /** Section title fallback */
    titleFallback: string
    /** Icon component */
    icon: React.ReactNode
    /** Icon color class */
    iconColor: string
    /** Keyword patterns to match for this section (case-insensitive) */
    keywordPatterns: string[]
    /** Whether this is a claims section with repeater */
    isClaimsSection?: boolean
}

/** Props for BaseHistoryStep */
export interface BaseHistoryStepProps<T extends BaseFormData = BaseFormData> {
    /** Form data */
    formData: T
    /** Update form data callback */
    updateFormData: (updates: Partial<T>) => void
    /** Set of field keywords with validation errors */
    errorFields?: Set<string>
    /** Read-only mode */
    readOnly?: boolean
    /** API section name for fields */
    sectionName: string
    /** Section configurations for grouping fields */
    sections?: HistorySectionConfig[]
    /** Show "No Claim Discount" banner when no claims */
    showNoClaimDiscount?: boolean
    /** Custom warning condition (if not provided, shows when claims field = Y) */
    warningCondition?: (formData: T) => boolean
    /** Custom warning title i18n key */
    warningTitleKey?: string
    /** Custom warning text i18n key */
    warningTextKey?: string
}

// ============================================================================
// Default Section Configurations
// ============================================================================

const DEFAULT_SECTIONS: HistorySectionConfig[] = [
    {
        titleKey: 'steps.history.previousInsurance',
        titleFallback: 'Insurance History',
        icon: <History className="w-5 h-5" />,
        iconColor: 'text-blue-600 dark:text-blue-400',
        keywordPatterns: ['PREV', 'INSURER'],
    },
    {
        titleKey: 'steps.history.claimsHistory',
        titleFallback: 'Claims History',
        icon: <AlertCircle className="w-5 h-5" />,
        iconColor: 'text-orange-600 dark:text-orange-400',
        keywordPatterns: ['CLAIM'],
        isClaimsSection: true,
    },
    {
        titleKey: 'steps.history.otherInsuranceDetails',
        titleFallback: 'Other Insurance Details',
        icon: <FileText className="w-5 h-5" />,
        iconColor: 'text-primary-600 dark:text-primary-400',
        keywordPatterns: [], // Catch-all for remaining fields
    },
]

// ============================================================================
// Component
// ============================================================================

export function BaseHistoryStep<T extends BaseFormData = BaseFormData>({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
    sectionName,
    sections = DEFAULT_SECTIONS,
    showNoClaimDiscount = false,
    warningCondition,
    warningTitleKey = 'steps.history.importantNote',
    warningTextKey = 'steps.history.importantNoteText',
}: BaseHistoryStepProps<T>): React.ReactElement {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getKeywordOptions,
        checkFieldVisibility,
        getRepeaterChildFields,
        getChildFields,
    } = useProductConfig()

    // Get value from form data
    const getValue = useCallback(
        (keyword: string) =>
            (formData as unknown as Record<string, string>)[keyword] || '',
        [formData]
    )

    // Handle field change - clear child repeater data when Y/N is set to No
    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            const updates: Partial<T> = { [keyword]: value } as Partial<T>

            // If setting to No, clear any child repeater data
            if (value === 'N' || value === 'NO') {
                const fieldsWithRepeaters = getSectionFields(sectionName, {
                    excludeRepeaters: false,
                })
                const childRepeaters = fieldsWithRepeaters.filter(
                    (f) =>
                        f.keywordtype === 'Repeater' &&
                        f.parentkeyword === keyword
                )
                if (childRepeaters.length > 0 && formData.repeaters) {
                    const clearedRepeaters = { ...formData.repeaters }
                    childRepeaters.forEach((rep) => {
                        delete clearedRepeaters[rep.keyword]
                    })
                    ;(updates as BaseFormData).repeaters = clearedRepeaters
                }
            }

            updateFormData(updates)
        },
        [getSectionFields, sectionName, formData.repeaters, updateFormData]
    )

    // Handle repeater records change
    const handleRepeaterChange = useCallback(
        (repeaterKeyword: string, records: RepeaterRecord[]) => {
            updateFormData({
                repeaters: {
                    ...formData.repeaters,
                    [repeaterKeyword]: records as FormRepeaterRecord[],
                },
            } as Partial<T>)
        },
        [formData.repeaters, updateFormData]
    )

    // Memoize field computations
    const { rootFields, fieldGroups, claimHistoryField, claimsRepeater } =
        useMemo(() => {
            if (!config) {
                return {
                    rootFields: [],
                    fieldGroups: {},
                    claimHistoryField: null,
                    claimsRepeater: null,
                }
            }

            const allFields = getSectionFields(sectionName)
            const allFieldsWithRepeaters = getSectionFields(sectionName, {
                excludeRepeaters: false,
            })

            // Separate root fields (no parent) from child fields
            const roots = allFields.filter(
                (f) =>
                    (!f.parentkeyword || f.parentkeyword === 'RISK_COVERAGE') &&
                    f.keywordtype !== 'Repeater' &&
                    !f.keyword.endsWith('_PCT') &&
                    !f.keyword.endsWith('_CVRAMT') &&
                    !f.keyword.endsWith('_MONTHS') &&
                    !f.keyword.endsWith('_LIMIT')
            )

            // Find repeaters
            const reps = allFieldsWithRepeaters.filter(
                (f) => f.keywordtype === 'Repeater'
            )

            // Group fields by section patterns
            const groups: Record<string, ProductKeyword[]> = {}
            const assignedFields = new Set<string>()

            sections.forEach((section, idx) => {
                const sectionKey = `section_${idx}`
                groups[sectionKey] = []

                if (section.keywordPatterns.length === 0) {
                    // Catch-all section - will be filled with remaining fields
                    return
                }

                roots.forEach((field) => {
                    if (assignedFields.has(field.keyword)) return

                    const keywordUpper = field.keyword.toUpperCase()
                    const matches = section.keywordPatterns.some((pattern) =>
                        keywordUpper.includes(pattern.toUpperCase())
                    )

                    if (matches) {
                        groups[sectionKey].push(field)
                        assignedFields.add(field.keyword)
                    }
                })
            })

            // Fill catch-all section with remaining fields
            const catchAllIdx = sections.findIndex(
                (s) => s.keywordPatterns.length === 0
            )
            if (catchAllIdx >= 0) {
                const catchAllKey = `section_${catchAllIdx}`
                roots.forEach((field) => {
                    if (!assignedFields.has(field.keyword)) {
                        groups[catchAllKey].push(field)
                    }
                })
            }

            // Find claims history field and repeater
            const claimsSection = sections.find((s) => s.isClaimsSection)
            let claimField: ProductKeyword | null = null
            let claimRepeater: ProductKeyword | null = null

            if (claimsSection) {
                const claimsSectionIdx = sections.indexOf(claimsSection)
                const claimsSectionFields =
                    groups[`section_${claimsSectionIdx}`] || []
                claimField =
                    claimsSectionFields.length > 0
                        ? claimsSectionFields[0]
                        : null

                // Find repeater that's a child of the claims field
                if (claimField) {
                    claimRepeater =
                        reps.find(
                            (r) =>
                                r.parentkeyword === claimField?.keyword ||
                                r.parentkeyword?.toUpperCase().includes('CLAIM')
                        ) || null
                }
            }

            return {
                rootFields: roots,
                fieldGroups: groups,
                claimHistoryField: claimField,
                claimsRepeater: claimRepeater,
            }
        }, [config, getSectionFields, sectionName, sections])

    // Render a field with its visible children
    const renderFieldWithChildren = useCallback(
        (field: ProductKeyword) => {
            const value = getValue(field.keyword)
            const childFields = getChildFields(field.keyword)

            // Filter visible children based on keydependency
            const visibleChildren = childFields.filter((child) =>
                checkFieldVisibility(
                    child.keyword,
                    formData as unknown as Record<string, string>
                )
            )

            // Get nested children (children of children)
            const allVisibleChildren: ProductKeyword[] = []
            visibleChildren.forEach((child) => {
                allVisibleChildren.push(child)
                const nestedChildren = getChildFields(child.keyword).filter(
                    (nested) =>
                        checkFieldVisibility(
                            nested.keyword,
                            formData as unknown as Record<string, string>
                        )
                )
                allVisibleChildren.push(...nestedChildren)
            })

            // Check if field is Yes/No type
            const options = getKeywordOptions(field.keyword)
            const isYesNoField =
                field.keywordtype === 'List' &&
                (options.length === 0 ||
                    options.some(
                        (o) => o.keywordvalue === 'Y' || o.keywordvalue === 'N'
                    ))

            // Y/N fields - use YesNoToggle
            if (isYesNoField) {
                return (
                    <div key={field.keyword} data-keyword={field.keyword}>
                        <YesNoToggle
                            label={field.keywordcaption}
                            value={value}
                            onChange={(val: string) =>
                                handleFieldChange(field.keyword, val)
                            }
                            options={options}
                            readOnly={readOnly}
                        >
                            {allVisibleChildren.length > 0 && (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {allVisibleChildren.map((child) => (
                                        <DynamicField
                                            key={child.keyword}
                                            field={child}
                                            value={getValue(child.keyword)}
                                            onChange={(val: string) =>
                                                handleFieldChange(
                                                    child.keyword,
                                                    val
                                                )
                                            }
                                            options={getKeywordOptions(
                                                child.keyword
                                            )}
                                            readOnly={readOnly}
                                        />
                                    ))}
                                </div>
                            )}
                        </YesNoToggle>
                    </div>
                )
            }

            // Non-Y/N fields - use DynamicField
            return (
                <DynamicField
                    key={field.keyword}
                    field={field}
                    value={value}
                    onChange={(val: string) =>
                        handleFieldChange(field.keyword, val)
                    }
                    options={options}
                    readOnly={readOnly}
                />
            )
        },
        [
            getValue,
            getChildFields,
            checkFieldVisibility,
            formData,
            getKeywordOptions,
            handleFieldChange,
            readOnly,
        ]
    )

    // Loading state
    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Check if claims repeater should show
    const showClaimsRepeater =
        claimsRepeater &&
        checkFieldVisibility(
            claimsRepeater.keyword,
            formData as unknown as Record<string, string>
        )

    // Warning condition - custom or default (claims = Y)
    const showWarning = warningCondition
        ? warningCondition(formData)
        : claimHistoryField
          ? getValue(claimHistoryField.keyword) === 'Y'
          : false

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.history.title', 'Previous Policy & Claims')}
                subtitle={t(
                    'steps.history.subtitle',
                    'Provide previous insurance and claims history'
                )}
            />

            {/* Render each configured section */}
            {sections.map((sectionConfig, idx) => {
                const sectionKey = `section_${idx}`
                const sectionFields = fieldGroups[sectionKey] || []

                // Skip empty sections (except claims which may have just the toggle)
                if (
                    sectionFields.length === 0 &&
                    !sectionConfig.isClaimsSection
                ) {
                    return null
                }

                // Claims section has special rendering
                if (sectionConfig.isClaimsSection && claimHistoryField) {
                    return (
                        <Section
                            key={sectionKey}
                            title={t(
                                sectionConfig.titleKey,
                                sectionConfig.titleFallback
                            )}
                            icon={sectionConfig.icon}
                            iconColor={sectionConfig.iconColor}
                        >
                            <div data-keyword={claimHistoryField.keyword}>
                                <YesNoToggle
                                    label={claimHistoryField.keywordcaption}
                                    value={getValue(claimHistoryField.keyword)}
                                    onChange={(val: string) =>
                                        handleFieldChange(
                                            claimHistoryField.keyword,
                                            val
                                        )
                                    }
                                    options={getKeywordOptions(
                                        claimHistoryField.keyword
                                    )}
                                    readOnly={readOnly}
                                >
                                    {showClaimsRepeater && claimsRepeater && (
                                        <DynamicRepeater
                                            repeaterField={claimsRepeater}
                                            childFields={getRepeaterChildFields(
                                                claimsRepeater.keyword
                                            )}
                                            records={
                                                formData.repeaters?.[
                                                    claimsRepeater.keyword
                                                ] || []
                                            }
                                            onRecordsChange={(records) =>
                                                handleRepeaterChange(
                                                    claimsRepeater.keyword,
                                                    records
                                                )
                                            }
                                            getOptions={getKeywordOptions}
                                            recordLabel={t(
                                                'steps.history.claim',
                                                'Claim'
                                            )}
                                            readOnly={readOnly}
                                            errorFields={errorFields}
                                        />
                                    )}
                                </YesNoToggle>
                            </div>
                        </Section>
                    )
                }

                // Regular sections
                if (sectionFields.length === 0) return null

                // Check if all fields are grid-layout (non-Y/N)
                const allGridLayout = sectionFields.every((f) => {
                    const opts = getKeywordOptions(f.keyword)
                    return !(
                        f.keywordtype === 'List' &&
                        (opts.length === 0 ||
                            opts.some(
                                (o) =>
                                    o.keywordvalue === 'Y' ||
                                    o.keywordvalue === 'N'
                            ))
                    )
                })

                return (
                    <Section
                        key={sectionKey}
                        title={t(
                            sectionConfig.titleKey,
                            sectionConfig.titleFallback
                        )}
                        icon={sectionConfig.icon}
                        iconColor={sectionConfig.iconColor}
                    >
                        {allGridLayout ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {sectionFields.map((field) => (
                                    <DynamicField
                                        key={field.keyword}
                                        field={field}
                                        value={getValue(field.keyword)}
                                        onChange={(val: string) =>
                                            handleFieldChange(
                                                field.keyword,
                                                val
                                            )
                                        }
                                        options={getKeywordOptions(
                                            field.keyword
                                        )}
                                        readOnly={readOnly}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {sectionFields.map((field) => {
                                    // Check visibility for child fields
                                    if (field.parentkeyword) {
                                        if (
                                            !checkFieldVisibility(
                                                field.keyword,
                                                formData as unknown as Record<
                                                    string,
                                                    string
                                                >
                                            )
                                        ) {
                                            return null
                                        }
                                    }
                                    return renderFieldWithChildren(field)
                                })}
                            </div>
                        )}
                    </Section>
                )
            })}

            {/* Warning Banner */}
            {showWarning && (
                <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 dark:bg-slate-800 dark:border-primary-800">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-primary-600 shrink-0 mt-0.5 dark:text-primary-400" />
                        <div>
                            <h4 className="font-medium text-primary-800 dark:text-primary-300">
                                {t(warningTitleKey, 'Important Note')}
                            </h4>
                            <p className="text-sm text-primary-700 mt-1 dark:text-primary-400">
                                {t(
                                    warningTextKey,
                                    'Claims history may affect premium rates and acceptance. Please ensure all information provided is accurate and complete.'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* No Claim Discount Banner */}
            {showNoClaimDiscount && !showWarning && rootFields.length > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 dark:bg-slate-800 dark:border-green-800">
                    <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                        <CheckCircle className="w-5 h-5" />
                        <span className="font-medium">
                            {t(
                                'steps.history.noClaimDiscount',
                                'Eligible for No Claim Discount based on claim-free history'
                            )}
                        </span>
                    </div>
                </div>
            )}

            {/* No fields message */}
            {rootFields.length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-slate-700 rounded-lg">
                    <p>
                        {t(
                            'steps.history.noFieldsConfigured',
                            'No fields configured for history section.'
                        )}
                    </p>
                    <p className="text-sm mt-2">
                        {t(
                            'steps.configureKeywords',
                            'Configure keywords with'
                        )}{' '}
                        <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                            keywordsection = '{sectionName}'
                        </code>
                    </p>
                </div>
            )}
        </div>
    )
}

export default BaseHistoryStep
