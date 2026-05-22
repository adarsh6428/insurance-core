/**
 * CoveragesStep - Sum insured, TPL coverage, and deductibles
 * Fully dynamic - all fields from database configuration
 * Groups coverages by riskitemcode (Section I - Material Damage, Section II - TPL)
 */
import React, { useEffect, useCallback } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    Shield,
    AlertCircle,
    Plus,
    Trash2,
    CheckCircle,
    HardHat,
    Users,
} from 'lucide-react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicField,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { Input } from '@/components/ui'
import { formatCurrency, CURRENCY_CONFIG } from '@/constants/currency'
import { CurrencyIcon } from '@/components/ui/CurrencyIcon'
import type { EngineeringFormData, SumInsuredItem } from '../../../Shared/types'
import type { ProductKeyword } from '@/services/productConfig'

interface CoveragesStepProps {
    formData?: EngineeringFormData
    updateFormData?: (
        updates: Partial<EngineeringFormData>,
        options?: { source?: 'user' | 'sync' | 'formula' }
    ) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

// Parse number from formatted string or number
const parseNumber = (value: string | number | null | undefined): number => {
    if (value === null || value === undefined) return 0
    if (typeof value === 'number') return value
    return parseInt(String(value).replace(/[^\d]/g, ''), 10) || 0
}

// Section names for keyword lookup
const COVERAGE_SECTIONS = ['COVERSECTION', 'COVERAGE_VALUES']

// Risk item section configuration - fully dynamic from API
interface RiskItemSection {
    code: string
    title: string
    icon: React.ReactNode
    color: string
    bgColor: string
    borderColor: string
    order: number
}

// Color palette for sections (cycled based on order) - with dark mode support
// Using solid colors in dark mode for better visibility (no opacity modifiers)
const SECTION_COLORS = [
    {
        color: 'text-primary-700 dark:text-primary-300',
        bgColor: 'bg-primary-50 dark:bg-slate-800',
        borderColor: 'border-primary-300 dark:border-primary-700',
    },
    {
        color: 'text-blue-700 dark:text-blue-300',
        bgColor: 'bg-blue-50 dark:bg-slate-800',
        borderColor: 'border-blue-300 dark:border-blue-700',
    },
    {
        color: 'text-emerald-700 dark:text-emerald-300',
        bgColor: 'bg-emerald-50 dark:bg-slate-800',
        borderColor: 'border-emerald-300 dark:border-emerald-700',
    },
    {
        color: 'text-primary-700 dark:text-primary-300',
        bgColor: 'bg-primary-50 dark:bg-slate-800',
        borderColor: 'border-primary-300 dark:border-primary-700',
    },
]

// Icon components for sections (cycled based on order)
const SECTION_ICONS = [HardHat, Users, Shield, AlertCircle]

export const CoveragesStep: React.FC<CoveragesStepProps> = ({
    formData: formDataProp,
    updateFormData: updateFormDataProp,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getKeywordOptions,
        checkFieldVisibility,
        getChildFields,
    } = useProductConfig()

    // Dual-mode: resolve from FormProvider context when props not provided
    const formContext = useFormContext<EngineeringFormData>()
    const formData: EngineeringFormData =
        formDataProp ?? (formContext.getValues() as EngineeringFormData)
    const updateFormData = useCallback(
        (
            updates: Partial<EngineeringFormData>,
            options?: { source?: 'user' | 'sync' | 'formula' }
        ) => {
            if (updateFormDataProp) {
                updateFormDataProp(updates, options)
            } else {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormDataProp, formContext]
    )

    // Build risk item sections from API data (riskItemMap)
    const riskItemSections = React.useMemo((): Record<
        string,
        RiskItemSection
    > => {
        const sections: Record<string, RiskItemSection> = {}

        // Use riskItemMap for section headers
        if (config?.riskItemMap && config.riskItemMap.length > 0) {
            config.riskItemMap.forEach((riskItem, index) => {
                const colorIndex = index % SECTION_COLORS.length
                const IconComponent =
                    SECTION_ICONS[index % SECTION_ICONS.length]
                const colors = SECTION_COLORS[colorIndex]

                sections[riskItem.riskitemcode] = {
                    code: riskItem.riskitemcode,
                    title: riskItem.riskitemname, // Use API name
                    icon: <IconComponent className="w-5 h-5" />,
                    color: colors.color,
                    bgColor: colors.bgColor,
                    borderColor: colors.borderColor,
                    order: index + 1,
                }
            })
        }

        return sections
    }, [config?.riskItemMap])

    // Get all fields from coverage sections
    const allCoverageFields = getSectionFields(COVERAGE_SECTIONS)

    // Categorize fields by their properties (not by keyword names)
    // Flag fields: keywordtype = 'List' and no parentkeyword (root level toggles)
    const rootFlags = allCoverageFields.filter(
        (f) => f.keywordtype === 'List' && !f.parentkeyword
    )

    // Value fields: Decimal/Integer types (for sum insured, amounts)
    const valueFields = allCoverageFields.filter(
        (f) => f.keywordtype === 'Decimal' || f.keywordtype === 'Integer'
    )

    // Root value fields (no parent) - main sum insured items
    const rootValueFields = valueFields.filter((f) => !f.parentkeyword)

    // Group coverage flags by riskitemcode
    const groupedByRiskItem = React.useMemo(() => {
        const grouped: Record<string, ProductKeyword[]> = {}

        rootFlags.forEach((flag) => {
            const riskItem = flag.riskitemcode || 'OTHER'
            if (!grouped[riskItem]) {
                grouped[riskItem] = []
            }
            grouped[riskItem].push(flag)
        })

        // Sort groups by section order from API
        const sortedGroups = Object.entries(grouped).sort(([a], [b]) => {
            const orderA = riskItemSections[a]?.order || 999
            const orderB = riskItemSections[b]?.order || 999
            return orderA - orderB
        })

        return sortedGroups
    }, [rootFlags, riskItemSections])

    // Get values helper
    const getValue = (keyword: string): string =>
        (formData as unknown as Record<string, string>)[keyword] || ''

    // Handle field change
    const handleFieldChange = (keyword: string, value: string) => {
        updateFormData({ [keyword]: value } as Partial<EngineeringFormData>)
    }

    // Note: Using getChildFields from context - handles both _FLAG parents (by keywordsection)
    // and regular parents (by parentkeyword) based on new DB structure

    // Check if flag is enabled (Y/YES/true)
    const isFlagEnabled = (keyword: string): boolean => {
        const value = getValue(keyword)
        return value === 'Y' || value === 'YES' || value === 'true'
    }

    // Calculate total sum insured from all visible value fields
    const calculateTotal = (): number => {
        let total = 0

        // Add values from ALL visible decimal/integer fields (including those under enabled flags)
        valueFields.forEach((field) => {
            // Check if field is visible (keydependency check)
            if (
                checkFieldVisibility(
                    field.keyword,
                    formData as unknown as Record<string, string>
                )
            ) {
                total += parseNumber(getValue(field.keyword))
            }
        })

        // Add sum insured items (manual entries)
        ;(formData.sumInsuredItems || []).forEach((item) => {
            total += parseNumber(item.amount || '0')
        })

        return total
    }

    // Add new sum insured item
    const addSumInsuredItem = () => {
        const newItem: SumInsuredItem = {
            id: Date.now().toString(),
            description: '',
            amount: '',
        }
        updateFormData({
            sumInsuredItems: [...(formData.sumInsuredItems || []), newItem],
        })
    }

    // Update sum insured item
    const updateSumInsuredItem = (
        id: string,
        field: keyof SumInsuredItem,
        value: string
    ) => {
        const items = (formData.sumInsuredItems || []).map((item) =>
            item.id === id ? { ...item, [field]: value } : item
        )
        updateFormData({ sumInsuredItems: items })
    }

    // Remove sum insured item
    const removeSumInsuredItem = (id: string) => {
        const items = (formData.sumInsuredItems || []).filter(
            (item) => item.id !== id
        )
        updateFormData({ sumInsuredItems: items })
    }

    if (!config) {
        return <ConfigLoadingSpinner message={t('steps.coverages.loading')} />
    }

    const total = calculateTotal()

    // Save total sum insured to formData for use in Review step
    // Use source: 'formula' since this is a derived value, not a user interaction
    // This prevents clearing premium data when Review step renders this component
    useEffect(() => {
        const currentValue = (formData as Record<string, unknown>)
            .TOTALSUMINSURED
        if (total > 0 && currentValue !== total) {
            updateFormData(
                { TOTALSUMINSURED: total } as Partial<EngineeringFormData>,
                { source: 'formula' }
            )
        }
    }, [total, updateFormData, formData])

    // Render a flag toggle with its child fields
    const renderFlagWithChildren = (field: ProductKeyword, index: number) => {
        const isEnabled = isFlagEnabled(field.keyword)
        const childFields = getChildFields(field.keyword)
        const options = getKeywordOptions(field.keyword)

        // Get Yes/No values from options or use defaults
        const yesOption = options.find(
            (o) => o.keywordvalue === 'Y' || o.keywordvalue === 'YES'
        )
        const noOption = options.find(
            (o) => o.keywordvalue === 'N' || o.keywordvalue === 'NO'
        )
        const yesValue = yesOption?.keywordvalue || 'Y'
        const noValue = noOption?.keywordvalue || 'N'

        // Alternate colors for visual distinction - with dark mode support
        const colors = [
            {
                text: 'text-primary-700 dark:text-primary-300',
                bg: 'bg-primary-50 dark:bg-slate-800',
                border: 'border-primary-300 dark:border-primary-700',
                activeBg: 'bg-primary-600 dark:bg-primary-500',
            },
            {
                text: 'text-blue-700 dark:text-blue-300',
                bg: 'bg-blue-50 dark:bg-slate-800',
                border: 'border-blue-300 dark:border-blue-700',
                activeBg: 'bg-blue-600 dark:bg-blue-500',
            },
            {
                text: 'text-emerald-700 dark:text-emerald-300',
                bg: 'bg-emerald-50 dark:bg-slate-800',
                border: 'border-emerald-300 dark:border-emerald-700',
                activeBg: 'bg-emerald-600 dark:bg-emerald-500',
            },
            {
                text: 'text-primary-700 dark:text-primary-300',
                bg: 'bg-primary-50 dark:bg-slate-800',
                border: 'border-primary-300 dark:border-primary-700',
                activeBg: 'bg-primary-600 dark:bg-primary-500',
            },
        ]
        const colorScheme = colors[index % colors.length]

        // Read-only mode
        if (readOnly) {
            return (
                <div
                    key={field.keyword}
                    className={`p-4 rounded-lg ${isEnabled ? colorScheme.bg : 'bg-gray-50 dark:bg-slate-800/50'} border ${isEnabled ? colorScheme.border : 'border-gray-200 dark:border-slate-700'}`}
                >
                    <div className="flex justify-between items-center">
                        <span
                            className={`font-medium ${isEnabled ? colorScheme.text : 'text-gray-600 dark:text-gray-400'}`}
                        >
                            {field.keywordcaption}
                        </span>
                        <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${isEnabled ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400' : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400'}`}
                        >
                            {isEnabled ? t('common.yes') : t('common.no')}
                        </span>
                    </div>
                    {(() => {
                        const visibleChildren = childFields.filter((child) =>
                            checkFieldVisibility(
                                child.keyword,
                                formData as unknown as Record<string, string>
                            )
                        )
                        if (visibleChildren.length === 0) return null
                        return (
                            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                {visibleChildren.map((child) => (
                                    <DynamicField
                                        key={child.keyword}
                                        field={child}
                                        value={getValue(child.keyword)}
                                        onChange={() => {}}
                                        options={getKeywordOptions(
                                            child.keyword
                                        )}
                                        readOnly={true}
                                    />
                                ))}
                            </div>
                        )
                    })()}
                </div>
            )
        }

        return (
            <div
                key={field.keyword}
                className={`p-4 rounded-lg border-2 transition-all ${
                    isEnabled
                        ? `${colorScheme.bg} ${colorScheme.border}`
                        : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700'
                }`}
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                                isEnabled
                                    ? `${colorScheme.activeBg} text-white`
                                    : 'bg-gray-200 dark:bg-slate-700 text-gray-400 dark:text-slate-500'
                            }`}
                        >
                            {isEnabled ? (
                                <CheckCircle className="w-5 h-5" />
                            ) : (
                                <Shield className="w-4 h-4" />
                            )}
                        </div>
                        <span
                            className={`font-medium ${isEnabled ? colorScheme.text : 'text-gray-700 dark:text-gray-300'}`}
                        >
                            {field.keywordcaption}
                        </span>
                    </div>

                    {/* Toggle buttons - only show options that exist */}
                    {yesOption && noOption ? (
                        <div className="flex rounded-lg overflow-hidden border border-gray-300 dark:border-slate-600">
                            <button
                                type="button"
                                onClick={() =>
                                    handleFieldChange(field.keyword, yesValue)
                                }
                                className={`px-4 py-1.5 text-sm font-medium transition-colors ${
                                    isEnabled
                                        ? `${colorScheme.activeBg} text-white`
                                        : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700'
                                }`}
                            >
                                {t('common.yes')}
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    handleFieldChange(field.keyword, noValue)
                                }
                                className={`px-4 py-1.5 text-sm font-medium transition-colors border-l border-gray-300 dark:border-slate-600 ${
                                    !isEnabled && getValue(field.keyword)
                                        ? 'bg-gray-600 dark:bg-slate-600 text-white'
                                        : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700'
                                }`}
                            >
                                {t('common.no')}
                            </button>
                        </div>
                    ) : yesOption ? (
                        <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${colorScheme.activeBg} text-white`}
                        >
                            {t('common.required')}
                        </span>
                    ) : null}
                </div>

                {/* Child fields - visibility controlled by keydependency */}
                {(() => {
                    const visibleChildren = childFields.filter((child) =>
                        checkFieldVisibility(
                            child.keyword,
                            formData as unknown as Record<string, string>
                        )
                    )
                    if (visibleChildren.length === 0) return null

                    // Check if children have coverageriskcategory for subgrouping
                    const hasSubgroups = visibleChildren.some(
                        (child) => child.coverageriskcategory
                    )
                    if (hasSubgroups) {
                        // Group by coverageriskcategory
                        const groupedChildren = visibleChildren.reduce(
                            (acc, child) => {
                                const category =
                                    child.coverageriskcategory || 'OTHER'
                                if (!acc[category]) acc[category] = []
                                acc[category].push(child)
                                return acc
                            },
                            {} as Record<string, ProductKeyword[]>
                        )

                        // Sort groups alphabetically (categories come from API)
                        const sortedCategories =
                            Object.keys(groupedChildren).sort()

                        return (
                            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700 space-y-4">
                                {sortedCategories.map((category) => {
                                    const categoryFields =
                                        groupedChildren[category]
                                    // Format category code as title (e.g., CONTRACT -> Contract, IMPORT -> Import)
                                    const title =
                                        category.charAt(0).toUpperCase() +
                                        category
                                            .slice(1)
                                            .toLowerCase()
                                            .replace(/_/g, ' ')
                                    return (
                                        <div key={category}>
                                            <h5 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                                                {title}
                                            </h5>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-3 border-l-2 border-primary-200 dark:border-primary-700">
                                                {categoryFields.map((child) => (
                                                    <DynamicField
                                                        key={child.keyword}
                                                        field={child}
                                                        value={getValue(
                                                            child.keyword
                                                        )}
                                                        onChange={(val) =>
                                                            handleFieldChange(
                                                                child.keyword,
                                                                val
                                                            )
                                                        }
                                                        options={getKeywordOptions(
                                                            child.keyword
                                                        )}
                                                        error={
                                                            errorFields?.has(
                                                                child.keyword
                                                            )
                                                                ? 'Required'
                                                                : undefined
                                                        }
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )
                    }

                    // Default: flat grid for other flags
                    return (
                        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {visibleChildren.map((child) => (
                                    <DynamicField
                                        key={child.keyword}
                                        field={child}
                                        value={getValue(child.keyword)}
                                        onChange={(val) =>
                                            handleFieldChange(
                                                child.keyword,
                                                val
                                            )
                                        }
                                        options={getKeywordOptions(
                                            child.keyword
                                        )}
                                        error={
                                            errorFields?.has(child.keyword)
                                                ? 'Required'
                                                : undefined
                                        }
                                    />
                                ))}
                            </div>
                        </div>
                    )
                })()}
            </div>
        )
    }

    // Render addon toggle
    const renderAddonToggle = (field: ProductKeyword, index: number) => {
        const isEnabled = isFlagEnabled(field.keyword)
        const childFields = getChildFields(field.keyword)
        const options = getKeywordOptions(field.keyword)

        // Get Yes/No values from options or use defaults
        const yesOption = options.find(
            (o) => o.keywordvalue === 'Y' || o.keywordvalue === 'YES'
        )
        const noOption = options.find(
            (o) => o.keywordvalue === 'N' || o.keywordvalue === 'NO'
        )
        const yesValue = yesOption?.keywordvalue || 'Y'
        const noValue = noOption?.keywordvalue || 'N'

        if (readOnly && !isEnabled) return null

        // Icons for different addon types
        const addonIcons = [Shield, AlertCircle, CheckCircle, Plus]
        const AddonIcon = addonIcons[index % addonIcons.length]

        return (
            <div
                key={field.keyword}
                className={`group relative rounded-xl border-2 transition-all duration-200 ${
                    isEnabled
                        ? 'bg-linear-to-br from-emerald-50 to-emerald-50 dark:from-slate-700 dark:to-slate-800 border-emerald-400 dark:border-emerald-600 shadow-md'
                        : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-xs'
                }`}
            >
                <div className="p-4">
                    <div className="flex items-start gap-3">
                        {/* Icon */}
                        <div
                            className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                                isEnabled
                                    ? 'bg-emerald-500 dark:bg-emerald-600 text-white shadow-xs'
                                    : 'bg-gray-100 dark:bg-slate-700 text-gray-400 dark:text-slate-500 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/50 group-hover:text-emerald-500 dark:group-hover:text-emerald-400'
                            }`}
                        >
                            <AddonIcon className="w-5 h-5" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                                <span
                                    className={`font-medium text-sm leading-tight ${isEnabled ? 'text-emerald-800 dark:text-emerald-300' : 'text-gray-700 dark:text-gray-300'}`}
                                >
                                    {field.keywordcaption}
                                </span>

                                {/* Toggle switch - only if both Y and N options exist */}
                                {!readOnly && yesOption && noOption && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleFieldChange(
                                                field.keyword,
                                                isEnabled ? noValue : yesValue
                                            )
                                        }
                                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 ${
                                            isEnabled
                                                ? 'bg-emerald-500 dark:bg-emerald-600'
                                                : 'bg-gray-200 dark:bg-slate-600'
                                        }`}
                                    >
                                        <span
                                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                                                isEnabled
                                                    ? 'translate-x-5'
                                                    : 'translate-x-0'
                                            }`}
                                        />
                                    </button>
                                )}

                                {/* Required badge - only Y option exists */}
                                {!readOnly && yesOption && !noOption && (
                                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500 dark:bg-emerald-600 text-white">
                                        {t('common.required')}
                                    </span>
                                )}

                                {/* Read-only badge */}
                                {readOnly && (
                                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400">
                                        {t('steps.coverages.included')}
                                    </span>
                                )}
                            </div>

                            {/* Child value fields - visibility controlled by keydependency */}
                            {(() => {
                                const visibleChildren = childFields.filter(
                                    (child) =>
                                        checkFieldVisibility(
                                            child.keyword,
                                            formData as unknown as Record<
                                                string,
                                                string
                                            >
                                        )
                                )
                                if (visibleChildren.length === 0) return null
                                return (
                                    <div className="mt-3 pt-3 border-t border-emerald-200 dark:border-emerald-800 space-y-2">
                                        {visibleChildren.map((child) => (
                                            <DynamicField
                                                key={child.keyword}
                                                field={child}
                                                value={getValue(child.keyword)}
                                                onChange={(val) =>
                                                    handleFieldChange(
                                                        child.keyword,
                                                        val
                                                    )
                                                }
                                                options={getKeywordOptions(
                                                    child.keyword
                                                )}
                                                readOnly={readOnly}
                                                error={
                                                    errorFields?.has(
                                                        child.keyword
                                                    )
                                                        ? 'Required'
                                                        : undefined
                                                }
                                            />
                                        ))}
                                    </div>
                                )
                            })()}
                        </div>
                    </div>
                </div>

                {/* Selected indicator bar */}
                {isEnabled && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-linear-to-r from-emerald-400 to-emerald-500 dark:from-emerald-500 dark:to-emerald-400 rounded-b-xl" />
                )}
            </div>
        )
    }

    // Render value field (for sum insured amounts)
    const renderValueField = (field: ProductKeyword) => {
        if (readOnly) {
            const value = getValue(field.keyword)
            return (
                <div
                    key={field.keyword}
                    className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-slate-700"
                >
                    <span className="text-sm text-gray-600 dark:text-gray-300">
                        {field.keywordcaption}
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                        {value ? formatCurrency(parseNumber(value)) : '-'}
                    </span>
                </div>
            )
        }

        return (
            <DynamicField
                key={field.keyword}
                field={field}
                value={getValue(field.keyword)}
                onChange={(val) => handleFieldChange(field.keyword, val)}
                options={getKeywordOptions(field.keyword)}
                error={errorFields?.has(field.keyword) ? 'Required' : undefined}
                readOnly={readOnly}
            />
        )
    }

    return (
        <div className="space-y-4">
            <StepHeader
                title={t('steps.coverages.title')}
                subtitle={t('steps.coverages.subtitle')}
            />

            {/* Coverage Sections grouped by Risk Item */}
            {groupedByRiskItem.map(([riskItemCode, flags]) => {
                const sectionConfig = riskItemSections[riskItemCode]
                const title = sectionConfig?.title || riskItemCode
                const icon = sectionConfig?.icon || (
                    <Shield className="w-5 h-5" />
                )
                const iconColor = sectionConfig?.color || 'text-gray-600'

                // Separate main coverage (first one, typically the primary flag) from add-ons
                const mainCoverage = flags[0]
                const additionalCoverages = flags.slice(1)

                return (
                    <Section
                        key={riskItemCode}
                        title={title}
                        icon={icon}
                        iconColor={iconColor}
                    >
                        <div className="space-y-4">
                            {/* Main Coverage Toggle */}
                            {mainCoverage && (
                                <div
                                    className={`rounded-xl border-2 ${sectionConfig?.borderColor || 'border-gray-200'} ${sectionConfig?.bgColor || 'bg-gray-50'} overflow-hidden`}
                                >
                                    {renderFlagWithChildren(mainCoverage, 0)}
                                </div>
                            )}

                            {/* Additional Coverages in this section */}
                            {additionalCoverages.length > 0 &&
                                isFlagEnabled(mainCoverage.keyword) && (
                                    <div className="ml-4 space-y-3">
                                        <h4
                                            className={`text-sm font-medium ${sectionConfig?.color || 'text-gray-700'} flex items-center gap-2`}
                                        >
                                            <Plus className="w-4 h-4" />
                                            {t(
                                                'steps.coverages.additionalCoverages'
                                            )}
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {additionalCoverages.map(
                                                (flag, index) =>
                                                    renderAddonToggle(
                                                        flag,
                                                        index
                                                    )
                                            )}
                                        </div>
                                    </div>
                                )}
                        </div>
                    </Section>
                )
            })}

            {/* Sum Insured Values (Root level Decimal fields) */}
            {rootValueFields.length > 0 && (
                <Section
                    title={t('steps.coverages.sumInsuredValues')}
                    icon={<CurrencyIcon size="md" />}
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {rootValueFields.map((field) =>
                            renderValueField(field)
                        )}
                    </div>

                    {/* Additional Items */}
                    {!readOnly && (
                        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-slate-700">
                            <div className="flex justify-between items-center mb-3">
                                <h4 className="font-medium text-gray-700 dark:text-gray-300">
                                    {t('steps.coverages.otherItems')}
                                </h4>
                                <button
                                    type="button"
                                    onClick={addSumInsuredItem}
                                    className="flex items-center gap-1 text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm"
                                >
                                    <Plus className="w-4 h-4" />
                                    {t('steps.coverages.addItem')}
                                </button>
                            </div>

                            {(formData.sumInsuredItems || []).length > 0 && (
                                <div className="space-y-3">
                                    {(formData.sumInsuredItems || []).map(
                                        (item) => (
                                            <div
                                                key={item.id}
                                                className="flex gap-3 items-start"
                                            >
                                                <div className="flex-1">
                                                    <Input
                                                        label={t(
                                                            'steps.coverages.description'
                                                        )}
                                                        placeholder={t(
                                                            'steps.coverages.itemDescription'
                                                        )}
                                                        value={item.description}
                                                        onChange={(e) =>
                                                            updateSumInsuredItem(
                                                                item.id,
                                                                'description',
                                                                e.target.value
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <div className="w-48">
                                                    <Input
                                                        label={t(
                                                            'steps.coverages.amount'
                                                        )}
                                                        type="text"
                                                        placeholder={t(
                                                            'steps.coverages.enterAmount'
                                                        )}
                                                        leftIcon={
                                                            <span className="text-gray-500 font-medium">
                                                                {
                                                                    CURRENCY_CONFIG.symbol
                                                                }
                                                            </span>
                                                        }
                                                        value={
                                                            item.amount
                                                                ? formatCurrency(
                                                                      parseNumber(
                                                                          item.amount
                                                                      ),
                                                                      false
                                                                  )
                                                                : ''
                                                        }
                                                        onChange={(e) =>
                                                            updateSumInsuredItem(
                                                                item.id,
                                                                'amount',
                                                                e.target.value.replace(
                                                                    /[^\d]/g,
                                                                    ''
                                                                )
                                                            )
                                                        }
                                                    />
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeSumInsuredItem(
                                                            item.id
                                                        )
                                                    }
                                                    className="mt-7 p-2 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Read-only additional items */}
                    {readOnly &&
                        (formData.sumInsuredItems || []).length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-700">
                                <h4 className="font-medium text-gray-700 dark:text-gray-200 mb-2">
                                    {t('steps.coverages.otherItems')}
                                </h4>
                                <div className="space-y-2">
                                    {(formData.sumInsuredItems || []).map(
                                        (item) => (
                                            <div
                                                key={item.id}
                                                className="flex justify-between text-sm"
                                            >
                                                <span className="text-gray-600 dark:text-gray-300">
                                                    {item.description}
                                                </span>
                                                <span className="font-medium text-gray-900 dark:text-white">
                                                    {formatCurrency(
                                                        parseNumber(item.amount)
                                                    )}
                                                </span>
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                        )}

                    {/* Total */}
                    <div className="mt-4 p-4 bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-primary-800 rounded-lg">
                        <div className="flex justify-between items-center">
                            <span className="font-medium text-primary-800 dark:text-primary-300">
                                {t('steps.coverages.totalSumInsured')}
                            </span>
                            <span className="text-xl font-bold text-primary-900 dark:text-primary-200">
                                {formatCurrency(total)}
                            </span>
                        </div>
                    </div>
                </Section>
            )}

            {/* Coverage Summary */}
            {(() => {
                // Base contract value from Project Details
                const baseContractValue = parseNumber(getValue('SUMINSURED'))

                // Get base coverage codes from productcoveragemap (addontype = 'BASE')
                const baseCoverageCodes = new Set(
                    (config?.coverageMap || [])
                        .filter((c) => c.addontype?.toUpperCase() === 'BASE')
                        .map((c) => c.coveragecode)
                )

                // Find base coverage flag keywords (their coveragecode matches base coverages)
                const baseFlagKeywords = new Set(
                    allCoverageFields
                        .filter(
                            (f) =>
                                f.coveragecode &&
                                baseCoverageCodes.has(f.coveragecode)
                        )
                        .map((f) => f.keyword)
                )

                // Base coverage child values (fields under base coverage flags)
                const baseChildFields = valueFields.filter(
                    (f) =>
                        f.parentkeyword && baseFlagKeywords.has(f.parentkeyword)
                )
                const baseTotal = baseChildFields.reduce((sum, field) => {
                    if (
                        checkFieldVisibility(
                            field.keyword,
                            formData as unknown as Record<string, string>
                        )
                    ) {
                        return sum + parseNumber(getValue(field.keyword))
                    }
                    return sum
                }, 0)

                // Contract Value = Base + Base coverage additions
                const contractValue = baseContractValue + baseTotal

                // Additional Covers = All other visible value fields (not under base coverage flags)
                const additionalCovers = valueFields
                    .filter(
                        (f) =>
                            f.parentkeyword &&
                            !baseFlagKeywords.has(f.parentkeyword)
                    )
                    .reduce((sum, field) => {
                        if (
                            checkFieldVisibility(
                                field.keyword,
                                formData as unknown as Record<string, string>
                            )
                        ) {
                            return sum + parseNumber(getValue(field.keyword))
                        }
                        return sum
                    }, 0)

                const grandTotal = contractValue + additionalCovers

                return (
                    <div className="bg-linear-to-r from-primary-50 to-primary-100 dark:from-slate-800 dark:to-slate-700 border border-primary-200 dark:border-slate-600 rounded-xl p-4 overflow-hidden">
                        <h4 className="font-medium text-primary-800 dark:text-primary-200 mb-3 flex items-center gap-2">
                            <CurrencyIcon size="sm" />
                            {t('steps.coverages.coverageSummary')}
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4 text-sm">
                            <div className="min-w-0">
                                <span className="text-primary-700 dark:text-gray-300 text-xs block truncate">
                                    {t('steps.coverages.contractValue')}
                                </span>
                                <p className="font-medium text-base md:text-lg text-primary-900 dark:text-white truncate">
                                    {formatCurrency(contractValue)}
                                </p>
                            </div>
                            <div className="min-w-0">
                                <span className="text-primary-700 dark:text-gray-300 text-xs block truncate">
                                    {t('steps.coverages.additionalCovers')}
                                </span>
                                <p className="font-medium text-base md:text-lg text-primary-900 dark:text-white truncate">
                                    {formatCurrency(additionalCovers)}
                                </p>
                            </div>
                            <div className="min-w-0">
                                <span className="text-primary-700 dark:text-gray-300 text-xs block truncate">
                                    {t('steps.coverages.totalSumInsured')}
                                </span>
                                <p className="font-bold text-base md:text-lg text-primary-800 dark:text-primary-300 truncate">
                                    {formatCurrency(grandTotal)}
                                </p>
                            </div>
                            {groupedByRiskItem.map(([riskItemCode, flags]) => {
                                const sectionConfig =
                                    riskItemSections[riskItemCode]
                                const enabledCount = flags.filter((f) =>
                                    isFlagEnabled(f.keyword)
                                ).length
                                if (enabledCount === 0) return null
                                return (
                                    <div key={riskItemCode} className="min-w-0">
                                        <span className="text-primary-700 dark:text-gray-300 text-xs block truncate">
                                            {sectionConfig?.title?.replace(
                                                'Section ',
                                                'Sec. '
                                            ) || riskItemCode}
                                        </span>
                                        <p
                                            className={`font-medium text-base md:text-lg truncate ${sectionConfig?.color || 'text-primary-900 dark:text-white'}`}
                                        >
                                            {enabledCount}{' '}
                                            {enabledCount > 1
                                                ? t(
                                                      'common.coverages',
                                                      'coverages'
                                                  )
                                                : t(
                                                      'common.coverage',
                                                      'coverage'
                                                  )}
                                        </p>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )
            })()}

            {/* Show message if no fields configured */}
            {allCoverageFields.length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>{t('steps.coverages.noFieldsConfigured')}</p>
                    <p className="text-sm mt-2">
                        {t('steps.configureKeywords')} keywordsection:
                        COVERSECTION or COVERAGE_VALUES
                    </p>
                </div>
            )}
        </div>
    )
}

export default CoveragesStep
