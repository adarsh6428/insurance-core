/**
 * DynamicSectionRenderer
 * Renders all fields for a given section(s) dynamically from API
 * NO HARDCODING - all fields come from GetProductInitialData
 */
import { clsx } from 'clsx'
import { Loader2 } from 'lucide-react'
import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react'

import { Input, Select, GenderSelector } from '@/components/ui'
import { InlineSelectionField } from '@/components/ui/form-inputs/InlineSelectionField'
import { CURRENCY_CONFIG, formatCurrency } from '@/constants/currency'
import { formatDisplayDate } from '@/constants/date'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    evaluateDefaultValue,
    isCalculatedAgeField,
} from '@/services/productConfig'
import type { ProductKeyword } from '@/services/productConfig'
import { useDynamicForm } from '@nvest-solutions/common-react-components'

import { CRCFieldProvider } from './CRCFieldProvider'
import { themeColors } from '../utils/themeColors'
import { validateFieldConstraints, calculateAge } from '../utils/validation'

import { DOBAgeDisplay } from './DOBAgeDisplay'
import { DynamicField } from './DynamicField'
import type { RepeaterRecord } from './DynamicRepeater'
import { DynamicRepeater } from './DynamicRepeater'
import { YesNoToggle } from './Section'

/**
 * Props passed to custom renderField function
 */
export interface RenderFieldProps {
    field: ProductKeyword
    value: string
    onChange: (value: string) => void
    options: Array<{ value: string; label: string; defaultSelected?: boolean }>
    childFields: ProductKeyword[]
    childValues: Record<string, string>
    onChildChange: (keyword: string, value: string) => void
    getChildOptions: (
        keyword: string
    ) => Array<{ value: string; label: string; defaultSelected?: boolean }>
    error?: string
    readOnly: boolean
    checkVisibility: (keyword: string) => boolean
}

interface DynamicSectionRendererProps {
    /** Section name(s) to render */
    sections: string | string[]
    /** Form values */
    values: Record<string, string>
    /** Change handler */
    onChange: (keyword: string, value: string) => void
    /** Number of columns for grid layout */
    columns?: 2 | 3 | 4
    /** Title for the section (optional) */
    title?: string
    /** Show loading indicator */
    showLoading?: boolean
    /** Set of field keywords that have validation errors */
    errorFields?: Set<string>
    /** Read-only mode - displays values as text */
    readOnly?: boolean
    /** Custom field renderer - if provided, replaces default DynamicFieldRenderer */
    renderField?: (props: RenderFieldProps) => React.ReactNode
    /** Custom wrapper class for the grid */
    gridClassName?: string
    /** Render fields without grid wrapper (for fully custom layouts) */
    noGrid?: boolean
    /** Include fields that have parentkeyword set (normally filtered out) */
    includeParentedFields?: boolean
    /** Exclude addon fields (addonstype === 'ADDON') - useful for coverage sections */
    excludeAddons?: boolean
    /**
     * Nested Y/N mode - Y/N toggles render with their children nested inside
     * Children (including repeaters) are shown when toggle is "Y"
     * Useful for history steps with conditional child fields and repeaters
     */
    nestedYesNoMode?: boolean
    /** Repeater data - keyed by repeater keyword */
    repeaters?: Record<string, RepeaterRecord[]>
    /** Handler for repeater changes */
    onRepeaterChange?: (
        repeaterKeyword: string,
        records: RepeaterRecord[]
    ) => void
    /**
     * Filter fields by coveragecode within the section.
     * When provided, only fields matching this coveragecode are rendered.
     * The _FLAG keyword for the coverage is excluded (handled by parent toggle).
     */
    coverageCode?: string
    /**
     * Keywords to exclude from rendering (e.g., LIM_ keywords handled by LimitListEditor).
     * When provided, fields with keywords in this array are filtered out.
     */
    excludeKeywords?: string[]
    /** Custom className for field labels (passed to DynamicField/Input/Select) */
    labelClassName?: string
    /** Compact size for Input/Select fields inside this section */
    fieldSize?: 'sm' | 'md'
    /** Set of field keywords to disable (overrides defaultuibehavior) */
    disabledFields?: Set<string>
}

/**
 * Parse number from formatted string
 */
const parseNumber = (value: string): number => {
    return parseFloat(value?.replace(/[^\d.-]/g, '') || '0') || 0
}

/**
 * Render a single dynamic field based on its type
 */
const DynamicFieldRenderer: React.FC<{
    field: ProductKeyword
    value: string
    onChange: (value: string) => void
    options: Array<{ value: string; label: string; defaultSelected?: boolean }>
    childFields?: ProductKeyword[]
    childValues?: Record<string, string>
    onChildChange?: (keyword: string, value: string) => void
    getChildOptions?: (
        keyword: string
    ) => Array<{ value: string; label: string; defaultSelected?: boolean }>
    error?: string
    readOnly?: boolean
    disabled?: boolean
    /** Search function for large datasource dropdowns - called with debounce by Select */
    searchFn?: (
        query: string
    ) => Array<{ value: string; label: string; defaultSelected?: boolean }>
    /** All form values - needed for calculated fields that depend on other fields */
    allValues?: Record<string, string>
    /** Custom className for field labels */
    labelClassName?: string
    /** Compact size for Input/Select fields */
    fieldSize?: 'sm' | 'md'
}> = ({
    field,
    value,
    onChange,
    options,
    error,
    readOnly = false,
    disabled = false,
    searchFn,
    allValues = {},
    labelClassName,
    fieldSize,
}) => {
    const { t } = useTranslation()
    const { getFieldUIType } = useProductConfig()
    const [touched, setTouched] = useState(false)

    const fieldType = getFieldUIType(field)
    const isRequired = field.ismandatory
    const label = field.keywordcaption
    // Don't show default value as placeholder - just use generic placeholder
    const placeholder = t('dynamicField.enterPlaceholder', {
        field: label.toLowerCase(),
    })

    // Use shared validation function for all constraint checks
    const validation = validateFieldConstraints(value, {
        regex: field.regex,
        keyminvalue: field.keyminvalue,
        keymaxvalue: field.keymaxvalue,
    })

    // Min/Max values for error messages
    const minVal = field.keyminvalue
    const maxVal = field.keymaxvalue

    // Length validation constraints
    const minLen = field.minlength
    const maxLen = field.maxlength

    // Only show errors after field has been touched and has a value
    const regexError = touched && value && validation.regexError
    const minValueError = touched && value && validation.minValueError
    const maxValueError = touched && value && validation.maxValueError
    const hasValidationError = touched && value && !validation.isValid

    // Handle blur event
    const handleBlur = () => setTouched(true)

    // Read-only mode - display value as text
    if (readOnly) {
        // Y/N fields - simple label + badge, same layout as other fields
        if (fieldType === 'yesno') {
            const isYes = value === 'true' || value === 'Y' || value === 'YES'
            const isNo = value === 'false' || value === 'N' || value === 'NO'
            return (
                <div
                    data-keyword={field.keyword}
                    className="min-w-0 overflow-hidden"
                >
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block truncate uppercase tracking-wide">
                        {label}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                        <span
                            className={`px-2 py-0.5 text-xs font-semibold rounded shrink-0 ${
                                isYes
                                    ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                                    : isNo
                                      ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-400'
                                      : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            {isYes
                                ? t('common.yes')
                                : isNo
                                  ? t('common.no')
                                  : '-'}
                        </span>
                    </div>
                </div>
            )
        }

        let displayValue = value || '-'

        // If has options, find display value
        if (options.length > 0 && value) {
            if (fieldType === 'multiselect') {
                const labels = value
                    .split(',')
                    .filter(Boolean)
                    .map((v) => options.find((o) => o.value === v)?.label ?? v)
                if (labels.length > 0) displayValue = labels.join(', ')
            } else {
                const option = options.find((o) => o.value === value)
                if (option) displayValue = option.label
            }
        }

        // Currency fields
        if (fieldType === 'currency' && value) {
            displayValue = formatCurrency(parseNumber(value))
        }

        // Date range fields
        if (fieldType === 'daterange' && value) {
            const parts = value.split(' TO ')
            if (parts.length === 2) {
                displayValue = t('dynamicField.dateRange', {
                    from: formatDisplayDate(parts[0]),
                    to: formatDisplayDate(parts[1]),
                })
            }
        }

        return (
            <div
                data-keyword={field.keyword}
                className="min-w-0 overflow-hidden"
            >
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block truncate uppercase tracking-wide">
                    {label}
                </span>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 break-words mt-0.5">
                    {displayValue}
                </p>
            </div>
        )
    }

    // Render based on field type - wrap with data-keyword for debugging
    const renderField = () => {
        switch (fieldType) {
            case 'gender':
                return (
                    <div data-keyword={field.keyword}>
                        <GenderSelector
                            label={label}
                            required={isRequired}
                            options={options}
                            value={value || ''}
                            onChange={onChange}
                            error={!!error}
                            disabled={disabled}
                            readOnly={readOnly}
                            showTooltip={false}
                        />
                    </div>
                )

            case 'inputMode':
                return (
                    <div data-keyword={field.keyword} className="col-span-full">
                        <InlineSelectionField
                            variant="pills"
                            label={label}
                            options={options}
                            value={value || ''}
                            onChange={(val) => onChange(val as string)}
                            error={!!error}
                            readOnly={readOnly || disabled}
                            required={isRequired}
                        />
                    </div>
                )

            case 'calculatedAge': {
                // Get parent DOB value and calculate age
                const parentDOB = field.parentkeyword
                    ? allValues[field.parentkeyword]
                    : ''
                const calculatedAge = calculateAge(parentDOB)
                const displayAge =
                    calculatedAge > 0 ? `${calculatedAge} years` : '-'

                return (
                    <div data-keyword={field.keyword}>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {label}
                        </label>
                        <div className="w-full h-[42px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-700 dark:text-slate-300 flex items-center font-medium">
                            {displayAge}
                        </div>
                    </div>
                )
            }

            case 'select':
                return (
                    <div data-keyword={field.keyword}>
                        <Select
                            label={label}
                            required={isRequired}
                            options={options}
                            value={value || ''}
                            onChange={(val) => onChange(val as string)}
                            error={error}
                            disabled={disabled}
                            searchable={!!searchFn}
                            labelClassName={labelClassName}
                            size={fieldSize}
                        />
                    </div>
                )

            case 'multiselect':
                return (
                    <div data-keyword={field.keyword}>
                        <Select
                            label={label}
                            required={isRequired}
                            options={options}
                            value={
                                value
                                    ? String(value).split(',').filter(Boolean)
                                    : []
                            }
                            onChange={(val) =>
                                onChange(
                                    Array.isArray(val)
                                        ? (val as string[]).join(',')
                                        : String(val)
                                )
                            }
                            multiSelect
                            searchable
                            placeholder={placeholder}
                            disabled={disabled}
                            error={error}
                            labelClassName={labelClassName}
                            size={fieldSize}
                        />
                    </div>
                )

            case 'yesno':
                // YesNoToggle - render parent only, children will be rendered as grid siblings
                return (
                    <div data-keyword={field.keyword}>
                        <YesNoToggle
                            label={label}
                            value={value || ''}
                            onChange={onChange}
                            options={options.map((o) => ({
                                keywordvalue: o.value,
                                keyworddisplay: o.label,
                            }))}
                            requiredLabel={t('common.required')}
                        />
                    </div>
                )

            case 'currency':
                return (
                    <div data-keyword={field.keyword}>
                        <Input
                            label={label}
                            type="text"
                            inputMode="numeric"
                            required={isRequired}
                            placeholder={placeholder}
                            leftIcon={
                                <span className="text-gray-500 font-medium">
                                    {CURRENCY_CONFIG.symbol}
                                </span>
                            }
                            value={
                                value
                                    ? formatCurrency(parseNumber(value), false)
                                    : ''
                            }
                            onChange={(e) => {
                                // Only allow digits for currency
                                const numericValue = e.target.value.replace(
                                    /[^\d]/g,
                                    ''
                                )
                                onChange(numericValue)
                            }}
                            error={error}
                            disabled={disabled}
                            labelClassName={labelClassName}
                            size={fieldSize}
                        />
                    </div>
                )

            case 'date': {
                return (
                    <div data-keyword={field.keyword}>
                        <Input
                            label={label}
                            type="date"
                            required={isRequired}
                            value={value || ''}
                            onChange={(e) => onChange(e.target.value)}
                            error={error}
                            disabled={disabled}
                            labelClassName={labelClassName}
                            size={fieldSize}
                        />
                        <DOBAgeDisplay field={field} value={value || ''} />
                    </div>
                )
            }

            case 'daterange': {
                // Date range is a calculated/read-only field showing "START TO END"
                // Parse and format the date range (e.g., "2025-12-02 TO 2025-12-09" -> "02-Dec-2025 to 09-Dec-2025")
                const formatDateRangeValue = (val: string): string => {
                    if (!val) return '-'
                    const parts = val.split(' TO ')
                    if (parts.length === 2) {
                        return `${formatDisplayDate(parts[0])} to ${formatDisplayDate(parts[1])}`
                    }
                    return formatDisplayDate(val)
                }
                return (
                    <div data-keyword={field.keyword}>
                        <label
                            className={clsx(
                                'block text-sm mb-1 text-gray-700 dark:text-gray-300',
                                !labelClassName && 'font-medium',
                                labelClassName
                            )}
                        >
                            {label}
                        </label>
                        <div className="w-full h-[42px] px-3 py-2 bg-gray-100 dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg text-gray-600 dark:text-gray-400 flex items-center">
                            {formatDateRangeValue(value)}
                        </div>
                    </div>
                )
            }

            case 'textarea':
                return (
                    <div data-keyword={field.keyword} className="col-span-full">
                        <label
                            className={clsx(
                                'block text-sm mb-1 text-gray-700 dark:text-gray-300',
                                !labelClassName && 'font-medium',
                                labelClassName
                            )}
                        >
                            {label}{' '}
                            {isRequired && (
                                <span className={themeColors.danger.text}>
                                    *
                                </span>
                            )}
                        </label>
                        <textarea
                            rows={3}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent dark:bg-slate-800 dark:text-gray-100 ${
                                error
                                    ? themeColors.danger.border
                                    : 'border-gray-300 dark:border-slate-600'
                            } ${disabled ? 'bg-slate-100/80 dark:bg-slate-700 cursor-not-allowed opacity-60' : ''}`}
                            placeholder={placeholder}
                            value={value || ''}
                            onChange={(e) => onChange(e.target.value)}
                            disabled={disabled}
                            aria-invalid={!!error}
                            aria-describedby={
                                error ? `${field.keyword}-error` : undefined
                            }
                        />
                        {error && (
                            <p
                                id={`${field.keyword}-error`}
                                className={`mt-1 text-sm ${themeColors.danger.text}`}
                            >
                                {error}
                            </p>
                        )}
                    </div>
                )

            case 'integer':
                // Integer only - no decimals allowed (e.g., pincode, mobile, storey count)
                return (
                    <div data-keyword={field.keyword}>
                        <Input
                            label={label}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            required={isRequired}
                            placeholder={placeholder}
                            minLength={minLen != null ? minLen : undefined}
                            maxLength={maxLen != null ? maxLen : undefined}
                            value={value || ''}
                            onChange={(e) => {
                                // Only allow digits
                                const digits = e.target.value.replace(
                                    /[^0-9]/g,
                                    ''
                                )
                                onChange(digits)
                            }}
                            onBlur={handleBlur}
                            className={
                                hasValidationError ? 'border-red-500' : ''
                            }
                            error={error}
                            disabled={disabled}
                            labelClassName={labelClassName}
                            size={fieldSize}
                        />
                        {minValueError && (
                            <p
                                className={`text-sm ${themeColors.danger.text} mt-1`}
                            >
                                {t('validation.minValue', { min: minVal })}
                            </p>
                        )}
                        {maxValueError && (
                            <p
                                className={`text-sm ${themeColors.danger.text} mt-1`}
                            >
                                {t('validation.maxValue', { max: maxVal })}
                            </p>
                        )}
                        {regexError && (
                            <p
                                className={`text-sm ${themeColors.danger.text} mt-1`}
                            >
                                {t('validation.invalidFormat')}
                            </p>
                        )}
                    </div>
                )

            case 'number':
                // Decimal numbers allowed (e.g., amounts, percentages)
                return (
                    <div data-keyword={field.keyword}>
                        <Input
                            label={label}
                            type="text"
                            inputMode="decimal"
                            required={isRequired}
                            placeholder={placeholder}
                            value={value || ''}
                            onChange={(e) => {
                                // Only allow digits and single decimal point
                                const filtered = e.target.value.replace(
                                    /[^0-9.]/g,
                                    ''
                                )
                                // Ensure only one decimal point
                                const parts = filtered.split('.')
                                const sanitized =
                                    parts.length > 2
                                        ? parts[0] +
                                          '.' +
                                          parts.slice(1).join('')
                                        : filtered
                                onChange(sanitized)
                            }}
                            onBlur={handleBlur}
                            className={
                                hasValidationError ? 'border-red-500' : ''
                            }
                            error={error}
                            disabled={disabled}
                            labelClassName={labelClassName}
                            size={fieldSize}
                        />
                        {minValueError && (
                            <p
                                className={`text-sm ${themeColors.danger.text} mt-1`}
                            >
                                {t('validation.minValue', { min: minVal })}
                            </p>
                        )}
                        {maxValueError && (
                            <p
                                className={`text-sm ${themeColors.danger.text} mt-1`}
                            >
                                {t('validation.maxValue', { max: maxVal })}
                            </p>
                        )}
                        {regexError && (
                            <p
                                className={`text-sm ${themeColors.danger.text} mt-1`}
                            >
                                {t('validation.invalidFormat')}
                            </p>
                        )}
                    </div>
                )

            default:
                return (
                    <div data-keyword={field.keyword}>
                        <Input
                            label={label}
                            type="text"
                            required={isRequired}
                            placeholder={placeholder}
                            minLength={minLen != null ? minLen : undefined}
                            maxLength={maxLen != null ? maxLen : undefined}
                            value={value || ''}
                            onChange={(e) => onChange(e.target.value)}
                            onBlur={handleBlur}
                            className={
                                hasValidationError ? 'border-red-500' : ''
                            }
                            error={error}
                            disabled={disabled}
                            labelClassName={labelClassName}
                            size={fieldSize}
                        />
                        {regexError && (
                            <p className="text-sm text-red-500 mt-1">
                                {t('validation.invalidFormat')}
                            </p>
                        )}
                    </div>
                )
        }
    }

    return renderField()
}

/**
 * Main component that renders all fields for given section(s)
 * NOTE: Default values are handled by BaseQuoteWizard.getDefaultValues() on wizard init
 * Optimized with React.memo to prevent unnecessary re-renders
 */
const DynamicSectionRendererComponent: React.FC<
    DynamicSectionRendererProps
> = ({
    sections,
    values,
    onChange,
    columns = 3,
    title,
    showLoading = true,
    errorFields,
    readOnly = false,
    renderField,
    gridClassName,
    noGrid = false,
    includeParentedFields = false,
    excludeAddons = false,
    nestedYesNoMode = false,
    repeaters,
    onRepeaterChange,
    coverageCode,
    excludeKeywords,
    labelClassName,
    fieldSize,
    disabledFields,
}) => {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getFilteredKeywordOptions,
        getDynamicKeywordOptions,
        usesDatasource,
        getChildFields,
        checkFieldVisibility,
        getRepeaterChildFields,
        getFieldUIType,
    } = useProductConfig()

    // Phase 2: CRC useDynamicForm handles all reactive cascading logic
    const { handleChange: crcHandleChange } = useDynamicForm({
        sections,
        values,
        onChange,
        enabled: true,
        excludeAddons,
    })

    // Combined options getter - uses datasource when field has chkfieldsource=true
    // For non-datasource fields, applies value dependencies (productkeyworddependencyvalue)
    // to filter dropdown options based on other field values
    const getOptionsForField = useCallback(
        (keyword: string) => {
            if (usesDatasource(keyword)) {
                return getDynamicKeywordOptions(keyword, values)
            }
            // Use filtered options to apply value dependencies (SHOW/HIDE dropdown values)
            return getFilteredKeywordOptions(keyword, values)
        },
        [
            usesDatasource,
            getDynamicKeywordOptions,
            getFilteredKeywordOptions,
            values,
        ]
    )

    // Create search function for datasource fields - searches ALL datasource rows
    // Returns stable function reference using useCallback
    const createSearchFn = useCallback(
        (keyword: string) => {
            return (query: string) => {
                const results = getDynamicKeywordOptions(keyword, values, query)
                return results.map((opt) => ({
                    value: opt.keywordvalue,
                    label: opt.keyworddisplay,
                    defaultSelected: opt.defaultselected,
                }))
            }
        },
        [getDynamicKeywordOptions, values]
    )

    // Get fields for the section(s) with appropriate filtering
    const allSectionFields = getSectionFields(sections, { excludeAddons })

    // When coverageCode is provided, filter fields to only those matching the coverage code
    // Also exclude the _FLAG keyword itself (the toggle is handled by the parent CoverageCard)
    // When excludeKeywords is provided, filter out keywords managed by LimitListEditor
    const fields = coverageCode
        ? allSectionFields.filter(
              (f) =>
                  f.coveragecode === coverageCode &&
                  !f.keyword.endsWith('_FLAG') &&
                  (!excludeKeywords || !excludeKeywords.includes(f.keyword))
          )
        : excludeKeywords
          ? allSectionFields.filter((f) => !excludeKeywords.includes(f.keyword))
          : allSectionFields

    // Enrich form values with computed defaults for fields missing from formData.
    // Uses accumulator pattern (same as getDefaultValues in ProductConfigContext) so that
    // dependent defaults resolve correctly. Bridges the timing gap between first render
    // and when BaseQuoteWizard persists defaults to formData.
    // Also handles datasource fields: after static defaults are computed, datasource fields
    // can resolve their options using accumulated values and auto-select single options.
    const valuesWithDefaults = useMemo(() => {
        if (!config) return values
        // Quick check: if no section fields have missing or empty values, return same reference
        const hasMissing = fields.some(
            (f) =>
                values[f.keyword] === undefined ||
                values[f.keyword] === null ||
                values[f.keyword] === ''
        )
        if (!hasMissing) return values

        const enriched = { ...values }
        const sorted = [...fields].sort(
            (a, b) => (a.keysequence || 0) - (b.keysequence || 0)
        )
        for (const field of sorted) {
            const existing = enriched[field.keyword]
            // Skip fields that already have a non-empty value
            if (existing !== undefined && existing !== null && existing !== '')
                continue
            // Use UNFILTERED options for default computation (same as getDefaultValues)
            const rawOpts = (config.keywordValues?.[field.keyword] || []).map(
                (opt) => ({
                    value: opt.keywordvalue,
                    label: opt.keyworddisplay,
                    defaultSelected: opt.defaultselected,
                })
            )
            const def = evaluateDefaultValue(field, rawOpts, enriched)
            if (def !== '') {
                enriched[field.keyword] = def
            } else if (usesDatasource(field.keyword)) {
                // Datasource fields: try to resolve options using accumulated values
                // and auto-select if single option (same as useDynamicForm's BFS auto-select)
                const dsOpts = getDynamicKeywordOptions(field.keyword, enriched)
                if (dsOpts.length === 1) {
                    enriched[field.keyword] = dsOpts[0].keywordvalue
                }
            }
        }
        return enriched
    }, [config, fields, values, usesDatasource, getDynamicKeywordOptions])

    // Persist enriched defaults (including datasource auto-selects) to formData.
    // Runs once when valuesWithDefaults adds new keys that weren't in the original values.
    // Uses fingerprint to avoid infinite loops.
    const defaultsFpRef = useRef('')
    useEffect(() => {
        if (valuesWithDefaults === values) return // No enrichment needed
        const newDefaults: Record<string, string> = {}
        for (const key of Object.keys(valuesWithDefaults)) {
            const original = values[key]
            const enriched = valuesWithDefaults[key]
            // Persist when original is missing/empty but enriched has a value
            if (
                (original === undefined ||
                    original === null ||
                    original === '') &&
                enriched !== undefined &&
                enriched !== null &&
                enriched !== ''
            ) {
                newDefaults[key] = enriched
            }
        }
        if (Object.keys(newDefaults).length === 0) return
        const fp = Object.entries(newDefaults)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k}=${v}`)
            .join('|')
        if (fp === defaultsFpRef.current) return
        defaultsFpRef.current = fp
        // Persist via microtask to avoid setState-during-render
        Promise.resolve().then(() => {
            Object.entries(newDefaults).forEach(([kw, val]) => {
                onChange(kw, val)
            })
        })
    }, [valuesWithDefaults, values, onChange])

    // In nestedYesNoMode, build set of keywords that are uisubsection children of Y/N fields
    // These render inside their parent toggle, so exclude from root grid
    const subsectionChildKeywords = useMemo(() => {
        if (!nestedYesNoMode) return new Set<string>()
        const childKws = new Set<string>()
        fields.forEach((f) => {
            const fieldType = getFieldUIType(f)
            if (fieldType === 'yesno') {
                const children = getChildFields(f.keyword)
                children.forEach((c) => childKws.add(c.keyword))
            }
        })
        return childKws
    }, [nestedYesNoMode, fields, getFieldUIType, getChildFields])

    // Get root-level fields only (exclude fields with parentkeyword - they render as grid siblings)
    // Filter by visibility based on keydependency
    // If includeParentedFields is true, include fields with parentkeyword (used for coverage config fields)
    // Exclude calculatedAge fields entirely - age is shown inline with DOB field
    // NOTE: repeater-child exclusion is applied later via rootFieldsFiltered after sectionRepeaters is computed
    const rootFields = fields.filter((f) => {
        if (isCalculatedAgeField(f)) return false // Age shown inline with DOB, not as separate field
        if (!includeParentedFields && f.parentkeyword) return false
        if (subsectionChildKeywords.has(f.keyword)) return false
        if (f.defaultuibehavior?.toUpperCase() === 'HIDE') {
            // HIDE-default fields: only show when a SHOW dependency is satisfied.
            // Check if any field dependency targets this keyword — if so, let dependency logic decide.
            // If no dependencies exist, keep hidden per default UI behavior.
            const fieldDeps =
                (config?.fieldDependencies?.length ?? 0) > 0
                    ? config!.fieldDependencies.filter(
                          (d) => d.actionedkeyword === f.keyword
                      )
                    : (config?.dependencies?.filter(
                          (d) =>
                              d.actionedkeyword === f.keyword &&
                              !d.actionedkeywordvalue
                      ) ?? [])
            if (fieldDeps.length === 0) return false
            return checkFieldVisibility(f.keyword, valuesWithDefaults)
        }
        return checkFieldVisibility(f.keyword, valuesWithDefaults)
    })

    // Phase 2: stableOnChange now delegates to CRC's useDynamicForm
    const stableOnChange = crcHandleChange

    // NOTE: Default values are set by BaseQuoteWizard.getDefaultValues() on wizard init
    // DynamicSectionRenderer only handles user-triggered dependency recalculation via stableOnChange

    const gridCols = {
        2: 'md:grid-cols-2',
        3: 'md:grid-cols-3',
        4: 'md:grid-cols-2 lg:grid-cols-4',
    }

    // Get all fields including repeaters for nested Y/N mode
    // IMPORTANT: All hooks must be called before any conditional returns (Rules of Hooks)
    const allFieldsWithRepeaters = useMemo(() => {
        const all = getSectionFields(sections, {
            excludeRepeaters: false,
            excludeAddons,
        })
        let filtered = coverageCode
            ? all.filter(
                  (f) =>
                      f.coveragecode === coverageCode &&
                      !f.keyword.endsWith('_FLAG')
              )
            : all
        if (excludeKeywords) {
            filtered = filtered.filter(
                (f) => !excludeKeywords.includes(f.keyword)
            )
        }
        return filtered
    }, [
        getSectionFields,
        sections,
        excludeAddons,
        coverageCode,
        excludeKeywords,
    ])

    // Find repeaters in this section
    const sectionRepeaters = useMemo(
        () =>
            allFieldsWithRepeaters.filter((f) => f.keywordtype === 'Repeater'),
        [allFieldsWithRepeaters]
    )

    // Set of repeater keywords — used to exclude their child fields from rootFields
    const repeaterKeywordSet = useMemo(
        () => new Set(sectionRepeaters.map((r) => r.keyword)),
        [sectionRepeaters]
    )

    // When includeParentedFields is true, rootFields may include repeater children
    // (e.g. NOMINEENAME with parentkeyword='NOMINEEDETAILS'). Filter those out —
    // they should only render inside their repeater, not as standalone root fields.
    const rootFieldsFiltered = useMemo(
        () =>
            includeParentedFields
                ? rootFields.filter(
                      (f) =>
                          !f.parentkeyword ||
                          !repeaterKeywordSet.has(f.parentkeyword)
                  )
                : rootFields,
        [includeParentedFields, rootFields, repeaterKeywordSet]
    )

    // Top-level repeaters (not children of Y/N toggles) - rendered after regular fields
    // When includeParentedFields is true, also include repeaters with parentkeyword
    // (e.g. NOMINEEDETAILS inside INSUREDDETAILS context)
    const topLevelRepeaters = useMemo(
        () =>
            sectionRepeaters.filter(
                (r) =>
                    (includeParentedFields || !r.parentkeyword) &&
                    checkFieldVisibility(r.keyword, valuesWithDefaults) &&
                    r.defaultuibehavior?.toUpperCase() !== 'HIDE'
            ),
        [
            sectionRepeaters,
            includeParentedFields,
            checkFieldVisibility,
            valuesWithDefaults,
        ]
    )

    // Stable callback for repeater child field visibility — evaluates keydependency against parent form values
    const repeaterFieldVisible = useCallback(
        (keyword: string) => checkFieldVisibility(keyword, valuesWithDefaults),
        [checkFieldVisibility, valuesWithDefaults]
    )

    // Helper to render a Y/N field with nested children (for nestedYesNoMode)
    const renderNestedYesNoField = useCallback(
        (
            field: ProductKeyword,
            fieldValue: string,
            kwOptions: Array<{
                keywordvalue: string
                keyworddisplay: string
                defaultselected?: boolean
            }>
        ) => {
            const childFieldsList = getChildFields(field.keyword)
            const visibleChildren = childFieldsList.filter(
                (cf) =>
                    checkFieldVisibility(cf.keyword, valuesWithDefaults) &&
                    cf.defaultuibehavior?.toUpperCase() !== 'HIDE'
            )

            // Find any repeaters that are children of this Y/N field
            const childRepeaters = sectionRepeaters.filter(
                (r) => r.parentkeyword === field.keyword
            )

            // Check if any child repeater should be visible
            const visibleRepeaters = childRepeaters.filter((r) =>
                checkFieldVisibility(r.keyword, valuesWithDefaults)
            )

            const isYes =
                fieldValue === 'true' ||
                fieldValue === 'Y' ||
                fieldValue === 'YES'

            return (
                <div
                    key={field.keyword}
                    data-keyword={field.keyword}
                    className="col-span-full"
                >
                    <YesNoToggle
                        label={field.keywordcaption}
                        subtitle={(() => {
                            if (!field.metadata) return undefined
                            try {
                                const meta =
                                    typeof field.metadata === 'string'
                                        ? JSON.parse(field.metadata)
                                        : field.metadata
                                return meta.description || undefined
                            } catch {
                                return undefined
                            }
                        })()}
                        value={fieldValue}
                        onChange={(val: string) =>
                            stableOnChange(field.keyword, val)
                        }
                        options={kwOptions}
                        readOnly={readOnly}
                        requiredLabel={t('common.required')}
                    >
                        {/* Children rendered inside YesNoToggle when value is Yes */}
                        {isYes &&
                            (visibleChildren.length > 0 ||
                                visibleRepeaters.length > 0) && (
                                <div className="space-y-4 mt-3">
                                    {/* Regular child fields in grid */}
                                    {visibleChildren.length > 0 && (
                                        <div
                                            className={`grid grid-cols-1 ${gridCols[columns]} gap-4`}
                                        >
                                            {visibleChildren.map(
                                                (childField) => {
                                                    const childKwOptions =
                                                        getOptionsForField(
                                                            childField.keyword
                                                        )
                                                    let childValue =
                                                        values[
                                                            childField.keyword
                                                        ]
                                                    if (
                                                        childValue ===
                                                            undefined ||
                                                        childValue === null
                                                    ) {
                                                        const childOpts =
                                                            childKwOptions.map(
                                                                (opt) => ({
                                                                    value: opt.keywordvalue,
                                                                    label: opt.keyworddisplay,
                                                                    defaultSelected:
                                                                        opt.defaultselected,
                                                                })
                                                            )
                                                        childValue =
                                                            evaluateDefaultValue(
                                                                childField,
                                                                childOpts,
                                                                values
                                                            )
                                                    }

                                                    // If value exists but not in options, decide: reset stale or leave unselected
                                                    if (
                                                        childValue &&
                                                        !childKwOptions.some(
                                                            (o) =>
                                                                o.keywordvalue ===
                                                                childValue
                                                        )
                                                    ) {
                                                        const allNestedKwValues =
                                                            config
                                                                ?.keywordValues?.[
                                                                childField
                                                                    .keyword
                                                            ] || []
                                                        const nestedExistsInAll =
                                                            allNestedKwValues.some(
                                                                (o) =>
                                                                    o.keywordvalue ===
                                                                    childValue
                                                            )
                                                        if (nestedExistsInAll) {
                                                            const defaultNestedOpt =
                                                                childKwOptions.find(
                                                                    (o) =>
                                                                        o.defaultselected
                                                                )
                                                            if (
                                                                childKwOptions.length ===
                                                                1
                                                            ) {
                                                                childValue =
                                                                    childKwOptions[0]
                                                                        .keywordvalue
                                                            } else if (
                                                                defaultNestedOpt
                                                            ) {
                                                                childValue =
                                                                    defaultNestedOpt.keywordvalue
                                                            } else {
                                                                const mappedOpts =
                                                                    childKwOptions.map(
                                                                        (
                                                                            o
                                                                        ) => ({
                                                                            value: o.keywordvalue,
                                                                            label: o.keyworddisplay,
                                                                            defaultSelected:
                                                                                o.defaultselected,
                                                                        })
                                                                    )
                                                                childValue =
                                                                    evaluateDefaultValue(
                                                                        childField,
                                                                        mappedOpts,
                                                                        valuesWithDefaults
                                                                    )
                                                            }
                                                            Promise.resolve().then(
                                                                () =>
                                                                    onChange(
                                                                        childField.keyword,
                                                                        childValue
                                                                    )
                                                            )
                                                        }
                                                        // else: value not in options (backend sent wrong value) — leave unselected, don't inject
                                                    }

                                                    return (
                                                        <DynamicField
                                                            key={
                                                                childField.keyword
                                                            }
                                                            field={childField}
                                                            value={childValue}
                                                            onChange={(
                                                                val: string
                                                            ) =>
                                                                stableOnChange(
                                                                    childField.keyword,
                                                                    val
                                                                )
                                                            }
                                                            options={
                                                                childKwOptions
                                                            }
                                                            readOnly={readOnly}
                                                            labelClassName={
                                                                labelClassName
                                                            }
                                                            size={fieldSize}
                                                        />
                                                    )
                                                }
                                            )}
                                        </div>
                                    )}

                                    {/* Repeater children */}
                                    {visibleRepeaters.map((repeaterField) => (
                                        <DynamicRepeater
                                            key={repeaterField.keyword}
                                            repeaterField={repeaterField}
                                            childFields={getRepeaterChildFields(
                                                repeaterField.keyword
                                            )}
                                            records={
                                                repeaters?.[
                                                    repeaterField.keyword
                                                ] || []
                                            }
                                            onRecordsChange={(records) =>
                                                onRepeaterChange?.(
                                                    repeaterField.keyword,
                                                    records
                                                )
                                            }
                                            getOptions={getOptionsForField}
                                            isFieldVisible={
                                                repeaterFieldVisible
                                            }
                                            recordLabel={
                                                repeaterField.keywordcaption?.replace(
                                                    /s$/i,
                                                    ''
                                                ) ||
                                                t('common.record', 'Record')
                                            }
                                            readOnly={readOnly}
                                            errorFields={errorFields}
                                        />
                                    ))}
                                </div>
                            )}
                    </YesNoToggle>
                </div>
            )
        },
        [
            getChildFields,
            checkFieldVisibility,
            valuesWithDefaults,
            sectionRepeaters,
            stableOnChange,
            readOnly,
            columns,
            gridCols,
            getOptionsForField,
            getRepeaterChildFields,
            repeaters,
            onRepeaterChange,
            errorFields,
            t,
        ]
    )

    // Early returns - AFTER all hooks (Rules of Hooks)
    if (!config && showLoading) {
        return (
            <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary-600 dark:text-primary-400" />
                <span className="ml-2 text-gray-600 dark:text-gray-400">
                    {t('dynamicField.loadingFields')}
                </span>
            </div>
        )
    }

    // If no fields and no top-level repeaters to render, return nothing silently
    if (rootFieldsFiltered.length === 0 && topLevelRepeaters.length === 0) {
        return null
    }

    // Build field elements - use flatMap to include parent + visible children as grid siblings
    const fieldElements = rootFieldsFiltered.flatMap((field) => {
        const kwOptions = getOptionsForField(field.keyword)
        const options = kwOptions.map((opt) => ({
            value: opt.keywordvalue,
            label: opt.keyworddisplay,
            defaultSelected: opt.defaultselected,
        }))

        const childFieldsList = getChildFields(field.keyword)

        // Get value - prefer enriched values (includes computed defaults), fallback to evaluation
        // NOTE: Only use default for undefined/null, NOT empty string
        // Empty string means user cleared the value intentionally
        let fieldValue = valuesWithDefaults[field.keyword]
        if (fieldValue === undefined || fieldValue === null) {
            fieldValue = evaluateDefaultValue(
                field,
                options,
                valuesWithDefaults
            )
        }

        // If value exists but not in options, decide: reset stale value or leave unselected
        if (fieldValue && !options.some((o) => o.value === fieldValue)) {
            // Check if value exists in ALL (unfiltered) keyword values
            const allKwValues = config?.keywordValues?.[field.keyword] || []
            const existsInAllOptions = allKwValues.some(
                (o) => o.keywordvalue === fieldValue
            )

            if (existsInAllOptions) {
                // Value was filtered out by a dependency change (e.g., PPT change filtered INPUTMODE)
                // Reset: pick default option, or single option, or evaluate default, or clear
                const defaultOpt = options.find((o) => o.defaultSelected)
                if (options.length === 1) {
                    fieldValue = options[0].value
                } else if (defaultOpt) {
                    fieldValue = defaultOpt.value
                } else {
                    fieldValue = evaluateDefaultValue(
                        field,
                        options,
                        valuesWithDefaults
                    )
                }
                // Persist the reset to formData
                Promise.resolve().then(() =>
                    onChange(field.keyword, fieldValue)
                )
            }
            // else: value not in options (backend sent wrong value) — leave unselected, don't inject
        }

        // Filter visible children based on keydependency
        // Exclude calculatedAge fields - they render in main grid, not as children
        const visibleChildren = childFieldsList.filter(
            (cf) =>
                checkFieldVisibility(cf.keyword, valuesWithDefaults) &&
                !isCalculatedAgeField(cf) &&
                cf.defaultuibehavior?.toUpperCase() !== 'HIDE'
        )

        // Check if field should be disabled based on defaultuibehavior or disabledFields set
        const isDisabled =
            field.defaultuibehavior?.toUpperCase() === 'DISABLE' ||
            (disabledFields?.has(field.keyword) ?? false)

        // Common props for both custom and default renderers
        const fieldProps: RenderFieldProps = {
            field,
            value: fieldValue,
            onChange: (val) => stableOnChange(field.keyword, val),
            options,
            childFields: childFieldsList,
            childValues: values,
            onChildChange: stableOnChange,
            getChildOptions: (kw) =>
                getOptionsForField(kw).map((opt) => ({
                    value: opt.keywordvalue,
                    label: opt.keyworddisplay,
                    defaultSelected: opt.defaultselected,
                })),
            error: errorFields?.has(field.keyword)
                ? t('common.required')
                : undefined,
            readOnly,
            checkVisibility: (kw) =>
                checkFieldVisibility(kw, valuesWithDefaults),
        }

        // Use custom renderer if provided
        if (renderField) {
            return (
                <React.Fragment key={field.keyword}>
                    {renderField(fieldProps)}
                </React.Fragment>
            )
        }

        // Nested Y/N mode: render Y/N fields with children inside the toggle
        if (nestedYesNoMode) {
            const fieldType = getFieldUIType(field)
            if (fieldType === 'yesno') {
                return renderNestedYesNoField(field, fieldValue, kwOptions)
            }
        }

        // Build array of elements: parent + visible children as grid siblings
        const elements: React.ReactNode[] = []

        // Parent field - pass searchFn for datasource fields to enable search-through-all
        const isDatasource = usesDatasource(field.keyword)
        elements.push(
            <DynamicFieldRenderer
                key={field.keyword}
                field={field}
                value={fieldValue}
                onChange={(val) => stableOnChange(field.keyword, val)}
                options={options}
                error={
                    errorFields?.has(field.keyword)
                        ? t('common.required')
                        : undefined
                }
                readOnly={readOnly}
                disabled={isDisabled}
                searchFn={
                    isDatasource ? createSearchFn(field.keyword) : undefined
                }
                allValues={values}
                labelClassName={labelClassName}
                fieldSize={fieldSize}
            />
        )

        // Add visible children as separate grid items with left border indicator
        visibleChildren.forEach((childField) => {
            const childOptions = getOptionsForField(childField.keyword).map(
                (opt) => ({
                    value: opt.keywordvalue,
                    label: opt.keyworddisplay,
                    defaultSelected: opt.defaultselected,
                })
            )

            // Get child value - prefer enriched values, fallback to computed default for display
            // NOTE: Only use default for undefined/null, NOT empty string
            let childValue = valuesWithDefaults[childField.keyword]
            if (childValue === undefined || childValue === null) {
                childValue = evaluateDefaultValue(
                    childField,
                    childOptions,
                    valuesWithDefaults
                )
            }

            // If value exists but not in options, decide: reset stale value or leave unselected
            if (
                childValue &&
                !childOptions.some((o) => o.value === childValue)
            ) {
                const allChildKwValues =
                    config?.keywordValues?.[childField.keyword] || []
                const childExistsInAll = allChildKwValues.some(
                    (o) => o.keywordvalue === childValue
                )

                if (childExistsInAll) {
                    // Filtered out by dependency - reset to default
                    const defaultChildOpt = childOptions.find(
                        (o) => o.defaultSelected
                    )
                    if (childOptions.length === 1) {
                        childValue = childOptions[0].value
                    } else if (defaultChildOpt) {
                        childValue = defaultChildOpt.value
                    } else {
                        childValue = evaluateDefaultValue(
                            childField,
                            childOptions,
                            valuesWithDefaults
                        )
                    }
                    Promise.resolve().then(() =>
                        onChange(childField.keyword, childValue)
                    )
                }
                // else: value not in options (backend sent wrong value) — leave unselected, don't inject
            }

            // Check if child field is disabled
            const isChildDisabled =
                childField.defaultuibehavior?.toUpperCase() === 'DISABLE'

            // Check if child field uses datasource for search-through-all
            const isChildDatasource = usesDatasource(childField.keyword)

            elements.push(
                <div
                    key={childField.keyword}
                    className="border-l-2 border-primary-300 dark:border-primary-700 pl-3"
                >
                    <DynamicFieldRenderer
                        field={childField}
                        value={childValue}
                        onChange={(val) =>
                            stableOnChange(childField.keyword, val)
                        }
                        options={childOptions}
                        error={
                            errorFields?.has(childField.keyword)
                                ? t('common.required')
                                : undefined
                        }
                        readOnly={readOnly}
                        disabled={isChildDisabled}
                        searchFn={
                            isChildDatasource
                                ? createSearchFn(childField.keyword)
                                : undefined
                        }
                        allValues={values}
                        labelClassName={labelClassName}
                        fieldSize={fieldSize}
                    />
                </div>
            )
        })

        return elements
    })

    // noGrid mode - return fields without grid wrapper
    if (noGrid) {
        return (
            <div className="space-y-4">
                {title && (
                    <h4 className="font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700 pb-2">
                        {title}
                    </h4>
                )}
                {fieldElements}
                {/* Top-level repeaters (not nested inside Y/N toggles) */}
                {topLevelRepeaters.map((repeaterField) => (
                    <DynamicRepeater
                        key={repeaterField.keyword}
                        repeaterField={repeaterField}
                        childFields={getRepeaterChildFields(
                            repeaterField.keyword
                        )}
                        records={repeaters?.[repeaterField.keyword] || []}
                        onRecordsChange={(records) =>
                            onRepeaterChange?.(repeaterField.keyword, records)
                        }
                        getOptions={getOptionsForField}
                        isFieldVisible={repeaterFieldVisible}
                        recordLabel={
                            repeaterField.keywordcaption?.replace(/s$/i, '') ||
                            t('common.record', 'Record')
                        }
                        readOnly={readOnly}
                        errorFields={errorFields}
                    />
                ))}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {title && (
                <h4 className="font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700 pb-2">
                    {title}
                </h4>
            )}
            <div
                className={
                    gridClassName ||
                    `grid grid-cols-1 ${gridCols[columns]} gap-4`
                }
            >
                {fieldElements}
            </div>
            {/* Top-level repeaters (not nested inside Y/N toggles) */}
            {topLevelRepeaters.map((repeaterField) => (
                <DynamicRepeater
                    key={repeaterField.keyword}
                    repeaterField={repeaterField}
                    childFields={getRepeaterChildFields(repeaterField.keyword)}
                    records={repeaters?.[repeaterField.keyword] || []}
                    onRecordsChange={(records) =>
                        onRepeaterChange?.(repeaterField.keyword, records)
                    }
                    getOptions={getOptionsForField}
                    isFieldVisible={repeaterFieldVisible}
                    recordLabel={
                        repeaterField.keywordcaption?.replace(/s$/i, '') ||
                        t('common.record', 'Record')
                    }
                    readOnly={readOnly}
                    errorFields={errorFields}
                />
            ))}
        </div>
    )
}

// Memoize to prevent re-renders when props haven't changed
const DynamicSectionRendererWithCRC: React.FC<DynamicSectionRendererProps> = (
    props
) => (
    <CRCFieldProvider>
        <DynamicSectionRendererComponent {...props} />
    </CRCFieldProvider>
)

export const DynamicSectionRenderer = React.memo(
    DynamicSectionRendererWithCRC,
    (prevProps, nextProps) => {
        // Custom comparison for better performance
        return (
            prevProps.sections === nextProps.sections &&
            prevProps.values === nextProps.values &&
            prevProps.columns === nextProps.columns &&
            prevProps.readOnly === nextProps.readOnly &&
            prevProps.errorFields === nextProps.errorFields &&
            prevProps.onChange === nextProps.onChange &&
            prevProps.includeParentedFields ===
                nextProps.includeParentedFields &&
            prevProps.excludeAddons === nextProps.excludeAddons &&
            prevProps.nestedYesNoMode === nextProps.nestedYesNoMode &&
            prevProps.repeaters === nextProps.repeaters &&
            prevProps.onRepeaterChange === nextProps.onRepeaterChange &&
            prevProps.coverageCode === nextProps.coverageCode &&
            prevProps.excludeKeywords === nextProps.excludeKeywords &&
            prevProps.labelClassName === nextProps.labelClassName &&
            prevProps.fieldSize === nextProps.fieldSize
        )
    }
)

DynamicSectionRenderer.displayName = 'DynamicSectionRenderer'

export default DynamicSectionRenderer
