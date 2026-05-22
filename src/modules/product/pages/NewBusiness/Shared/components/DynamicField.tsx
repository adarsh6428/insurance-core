/**
 * DynamicField - Renders form fields dynamically based on ProductKeyword definition
 * Shared across all LOB wizards
 * Optimized with React.memo and useMemo to prevent unnecessary re-renders
 */
import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Input, Select, GenderSelector } from '@/components/ui'
import { DatePicker } from '@/components/ui/form-inputs/DatePicker'

import { CURRENCY_CONFIG } from '@/constants/currency'
import type {
    ProductKeyword,
    ProductKeywordValue,
} from '@/services/productConfig'

import { DOBAgeDisplay } from './DOBAgeDisplay'

// Minimal option type - only requires fields used for rendering
type FieldOption = Pick<ProductKeywordValue, 'keywordvalue' | 'keyworddisplay'>

interface DynamicFieldProps {
    field: ProductKeyword
    value: string
    onChange: (value: string) => void
    /** Options for Select fields - only keywordvalue and keyworddisplay are required */
    options?: FieldOption[]
    disabled?: boolean
    className?: string
    showLabel?: boolean
    /** If false, field is not rendered. Defaults to true. */
    isVisible?: boolean
    /** Minimum date for date fields (yyyy-MM-dd format) */
    minDate?: string
    /** Maximum date for date fields (yyyy-MM-dd format) */
    maxDate?: string
    /** Error message to display - highlights field in red */
    error?: string
    /** Read-only mode - displays value as text instead of input */
    readOnly?: boolean
    /** Blur handler for inline validation tracking */
    onBlur?: () => void
    /** Custom className for field labels (passed to Input/Select labelClassName) */
    labelClassName?: string
    /** Compact size for Input/Select fields */
    size?: 'sm' | 'md'
}

const DynamicFieldComponent: React.FC<DynamicFieldProps> = ({
    field,
    value,
    onChange,
    options = [],
    disabled = false,
    className = '',
    showLabel = true,
    isVisible = true,
    minDate,
    maxDate,
    error,
    readOnly = false,
    onBlur,
    labelClassName,
    size,
}) => {
    const { t } = useTranslation()

    // ========== ALL HOOKS MUST BE CALLED FIRST - before any conditional returns ==========

    // Memoize keyword computation
    const keyword = useMemo(
        () => field.keyword?.toUpperCase() ?? '',
        [field.keyword]
    )

    // Memoize field type detection
    const fieldTypeFlags = useMemo(() => {
        const kw = field.keyword?.toUpperCase() ?? ''
        const isDateRangeField = field.keywordtype === 'DateRange'

        return {
            isDateField:
                field.keywordtype === 'Date' ||
                field.keywordtype === 'DOB' ||
                field.keyworddatatype === 'DATE' ||
                kw.includes('_DATE') ||
                kw.includes('DATE_') ||
                kw.includes('STARTDATE') ||
                kw.includes('ENDDATE'),

            isDateRangeField,

            isNumberField:
                !isDateRangeField &&
                (field.keywordtype === 'Integer' ||
                    field.keywordtype === 'Decimal' ||
                    field.keyworddatatype === 'Integer' ||
                    field.keyworddatatype === 'Decimal' ||
                    kw.includes('AMOUNT') ||
                    kw.includes('_AMT') ||
                    kw.includes('PRICE') ||
                    kw.includes('VALUE') ||
                    kw.includes('_SI') ||
                    kw.includes('PERIOD') ||
                    kw.includes('MONTHS')),

            isInteger:
                field.keywordtype === 'Integer' ||
                field.keyworddatatype === 'Integer',

            hasRupeePrefix:
                kw.includes('AMOUNT') ||
                kw.includes('_AMT') ||
                kw.includes('PRICE') ||
                kw.includes('VALUE') ||
                kw.includes('_SI') ||
                kw.includes('CHARGES'),

            isYesNoField:
                kw.startsWith('HAS') ||
                kw.startsWith('IS') ||
                kw.startsWith('WAS') ||
                (kw.includes('_FLAG') && !kw.includes('COVER')),

            isGenderField:
                kw.includes('GENDER') || kw === 'SEX' || kw.endsWith('_SEX'),
        }
    }, [field.keywordtype, field.keyworddatatype, field.keyword])

    // Memoize options mapping for Select
    const selectOptions = useMemo(() => {
        if (options.length === 0) return []
        return options.map((opt) => ({
            value: opt.keywordvalue,
            label: opt.keyworddisplay,
        }))
    }, [options])

    // ========== CONDITIONAL RETURNS - AFTER all hooks ==========

    // Return null if not visible (based on keydependency)
    if (!isVisible) return null

    // Read-only mode - display value as text
    if (readOnly) {
        // Check if this is a Y/N field (by value or by options)
        const isYesValue = value === 'Y' || value === 'YES'
        const isNoValue = value === 'N' || value === 'NO'
        const isYNOptions =
            options.length > 0 &&
            options.some(
                (o) => o.keywordvalue === 'Y' || o.keywordvalue === 'N'
            )
        const isYNField = isYesValue || isNoValue || isYNOptions

        // Y/N fields - use badge styling
        if (isYNField) {
            return (
                <div className={className} data-keyword={field.keyword}>
                    <div className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-gray-200 dark:bg-slate-800/80 dark:border-slate-700">
                        {showLabel && (
                            <span
                                className={
                                    labelClassName ||
                                    'text-sm font-medium text-slate-700 dark:text-slate-300'
                                }
                            >
                                {field.keywordcaption}
                            </span>
                        )}
                        <span
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                                isYesValue
                                    ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                                    : isNoValue
                                      ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-400'
                                      : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            {isYesValue
                                ? t('common.yes')
                                : isNoValue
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
            const option = options.find((o) => o.keywordvalue === value)
            if (option) displayValue = option.keyworddisplay
        }

        // Format currency for amount fields
        if (
            value &&
            (keyword.includes('AMOUNT') ||
                keyword.includes('_AMT') ||
                keyword.includes('_SI') ||
                keyword.includes('VALUE'))
        ) {
            const num = parseInt(value.replace(/[^\d]/g, ''), 10)
            if (!isNaN(num)) {
                displayValue = new Intl.NumberFormat('en-IN', {
                    style: 'currency',
                    currency: 'INR',
                    maximumFractionDigits: 0,
                }).format(num)
            }
        }

        // Period fields
        if (value && keyword.includes('PERIOD') && !keyword.includes('DATE')) {
            displayValue =
                value === 'NA'
                    ? t('dynamicField.notApplicable')
                    : t('dynamicField.months', {
                          count: parseInt(value, 10) || 0,
                      })
        }

        return (
            <div className={className} data-keyword={field.keyword}>
                {showLabel && (
                    <span
                        className={
                            labelClassName ||
                            'text-sm text-gray-600 dark:text-gray-300'
                        }
                    >
                        {field.keywordcaption}
                    </span>
                )}
                <p className="font-medium text-gray-900 dark:text-white">
                    {displayValue}
                </p>
            </div>
        )
    }

    // Gender fields - render as interactive button selector
    if (fieldTypeFlags.isGenderField && options.length > 0) {
        return (
            <div className={className} data-keyword={field.keyword}>
                <GenderSelector
                    label={showLabel ? field.keywordcaption : undefined}
                    required={field.ismandatory}
                    options={selectOptions}
                    value={value}
                    onChange={onChange}
                    disabled={disabled}
                    error={!!error}
                    readOnly={readOnly}
                    showTooltip={false}
                />
            </div>
        )
    }

    // If has options from API, render as Select
    if (options.length > 0) {
        return (
            <div className={className} data-keyword={field.keyword}>
                <Select
                    label={showLabel ? field.keywordcaption : undefined}
                    required={field.ismandatory}
                    options={selectOptions}
                    value={value}
                    onChange={(value) => onChange(value as string)}
                    disabled={disabled}
                    error={error}
                    labelClassName={labelClassName}
                    size={size}
                />
            </div>
        )
    }

    // Yes/No fields without API options
    if (fieldTypeFlags.isYesNoField) {
        return (
            <div className={className} data-keyword={field.keyword}>
                <Select
                    label={showLabel ? field.keywordcaption : undefined}
                    required={field.ismandatory}
                    options={[
                        { value: 'Y', label: t('common.yes') },
                        { value: 'N', label: t('common.no') },
                    ]}
                    value={value}
                    onChange={(value) => onChange(value as string)}
                    disabled={disabled}
                    error={error}
                    labelClassName={labelClassName}
                    size={size}
                />
            </div>
        )
    }

    // Date fields
    if (fieldTypeFlags.isDateField) {
        const minDateObj = minDate ? new Date(minDate + 'T00:00:00') : undefined
        const maxDateObj = maxDate ? new Date(maxDate + 'T00:00:00') : undefined
        return (
            <div className={className} data-keyword={field.keyword}>
                {showLabel && field.keywordcaption && (
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        {field.keywordcaption}
                        {field.ismandatory && (
                            <span
                                className="text-rose-500 ml-0.5"
                                aria-hidden="true"
                            >
                                *
                            </span>
                        )}
                    </label>
                )}
                <DatePicker
                    value={null}
                    onChange={() => {}}
                    stringValue={value}
                    onStringChange={onChange}
                    disabled={disabled}
                    minDate={minDateObj}
                    maxDate={maxDateObj}
                    size={size}
                    displayFormat="short"
                    typeable
                />
                {error && (
                    <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                        {error}
                    </p>
                )}
                <DOBAgeDisplay field={field} value={value} />
            </div>
        )
    }

    // Number/Amount fields
    if (fieldTypeFlags.isNumberField) {
        return (
            <div className={className} data-keyword={field.keyword}>
                <Input
                    label={showLabel ? field.keywordcaption : undefined}
                    type="number"
                    step={fieldTypeFlags.isInteger ? '1' : '0.01'}
                    required={field.ismandatory}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={(e) => {
                        // Block 'e', 'E', '+', '-' for integers, allow '-' for negative decimals
                        const blockedKeys = fieldTypeFlags.isInteger
                            ? ['e', 'E', '+', '-', '.']
                            : ['e', 'E', '+']
                        if (blockedKeys.includes(e.key)) {
                            e.preventDefault()
                        }
                    }}
                    placeholder={field.keywordcaption}
                    min={field.keyminvalue}
                    max={field.keymaxvalue}
                    disabled={disabled}
                    onBlur={onBlur}
                    leftIcon={
                        fieldTypeFlags.hasRupeePrefix ? (
                            <span className="text-gray-500 dark:text-gray-400">
                                {CURRENCY_CONFIG.symbol}
                            </span>
                        ) : undefined
                    }
                    error={error}
                    labelClassName={labelClassName}
                    size={size}
                />
            </div>
        )
    }

    // Default: Text input
    return (
        <div className={className} data-keyword={field.keyword}>
            <Input
                label={showLabel ? field.keywordcaption : undefined}
                type="text"
                required={field.ismandatory}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onBlur={onBlur}
                placeholder={field.keywordcaption}
                minLength={field.minlength}
                maxLength={field.maxlength}
                disabled={disabled}
                error={error}
                labelClassName={labelClassName}
            />
        </div>
    )
}

// Memoize to prevent re-renders when props haven't changed
// IMPORTANT: Include onChange to prevent stale closure issues in repeaters
export const DynamicField = React.memo(
    DynamicFieldComponent,
    (prevProps, nextProps) => {
        return (
            prevProps.value === nextProps.value &&
            prevProps.onChange === nextProps.onChange &&
            prevProps.error === nextProps.error &&
            prevProps.disabled === nextProps.disabled &&
            prevProps.isVisible === nextProps.isVisible &&
            prevProps.readOnly === nextProps.readOnly &&
            prevProps.field.keyword === nextProps.field.keyword &&
            prevProps.options?.length === nextProps.options?.length &&
            prevProps.onBlur === nextProps.onBlur
        )
    }
)

DynamicField.displayName = 'DynamicField'

/**
 * DynamicFieldGroup - Renders a group of fields in a grid
 * Automatically applies visibility check from keydependency
 */
interface DynamicFieldGroupProps {
    fields: ProductKeyword[]
    values: Record<string, string>
    onChange: (keyword: string, value: string) => void
    getOptions: (keyword: string) => FieldOption[]
    /** Function to check field visibility based on keydependency */
    checkVisibility?: (
        keyword: string,
        formValues: Record<string, string>
    ) => boolean
    /** Function to check if field should be disabled */
    getDisabled?: (keyword: string) => boolean
    /** Function to get minimum date for date fields */
    getMinDate?: (keyword: string) => string | undefined
    /** Function to get maximum date for date fields */
    getMaxDate?: (keyword: string) => string | undefined
    /** Set of field keywords that have validation errors */
    errorFields?: Set<string>
    /** Read-only mode - displays values as text */
    readOnly?: boolean
    columns?: 2 | 3 | 4
    className?: string
    /** Custom className for field labels */
    labelClassName?: string
    /** Compact size for Input/Select fields */
    size?: 'sm' | 'md'
}

export const DynamicFieldGroup: React.FC<DynamicFieldGroupProps> = ({
    fields,
    values,
    onChange,
    getOptions,
    checkVisibility,
    getDisabled,
    getMinDate,
    getMaxDate,
    errorFields,
    readOnly = false,
    columns = 4,
    className = '',
    labelClassName,
    size,
}) => {
    const { t } = useTranslation()
    const gridClass = {
        2: 'grid-cols-1 md:grid-cols-2',
        3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
        4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
    }[columns]

    return (
        <div className={`grid ${gridClass} gap-3 ${className}`}>
            {fields.map((field) => (
                <DynamicField
                    key={field.keyword}
                    field={field}
                    value={values[field.keyword] || ''}
                    onChange={(value) => onChange(field.keyword, value)}
                    options={getOptions(field.keyword)}
                    isVisible={
                        checkVisibility
                            ? checkVisibility(field.keyword, values)
                            : true
                    }
                    disabled={getDisabled ? getDisabled(field.keyword) : false}
                    minDate={getMinDate ? getMinDate(field.keyword) : undefined}
                    maxDate={getMaxDate ? getMaxDate(field.keyword) : undefined}
                    error={
                        errorFields?.has(field.keyword)
                            ? t('common.required')
                            : undefined
                    }
                    readOnly={readOnly}
                    labelClassName={labelClassName}
                    size={size}
                />
            ))}
        </div>
    )
}

export default DynamicField
