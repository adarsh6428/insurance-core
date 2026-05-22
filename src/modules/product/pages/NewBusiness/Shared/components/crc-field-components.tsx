/**
 * CRC Field Component Bridges
 *
 * Maps CRC's FieldComponentProps to InsuranceCore's local UI components (Input, Select, etc.)
 * so that CRC's DynamicField renders with InsuranceCore's visual style.
 *
 * Usage: Pass these as `fieldComponents` to CRC's QuotationWizard or DynamicField.
 */
import type { FieldComponentProps } from '@nvest-solutions/common-react-components'

import { Input, Select, GenderSelector } from '@/components/ui'
import { InlineSelectionField } from '@/components/ui/form-inputs/InlineSelectionField'
import { CURRENCY_CONFIG, formatCurrency } from '@/constants/currency'

import { YesNoToggle } from './Section'

// ============================================
// BRIDGE COMPONENTS
// ============================================

/** Parse number from formatted string */
const parseNumber = (value: string): number =>
    parseFloat(value?.replace(/[^\d.-]/g, '') || '0') || 0

export function ICTextField({
    value,
    onChange,
    disabled,
    error,
    placeholder,
    minLength,
    maxLength,
    field,
}: FieldComponentProps) {
    return (
        <Input
            label={field.keywordcaption}
            type="text"
            required={field.ismandatory}
            placeholder={placeholder}
            minLength={minLength}
            maxLength={maxLength}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            error={error}
            disabled={disabled}
        />
    )
}

export function ICNumberField({
    value,
    onChange,
    disabled,
    error,
    placeholder,
    field,
}: FieldComponentProps) {
    return (
        <Input
            label={field.keywordcaption}
            type="text"
            inputMode="decimal"
            required={field.ismandatory}
            placeholder={placeholder}
            value={value || ''}
            onChange={(e) => {
                const filtered = e.target.value.replace(/[^0-9.]/g, '')
                const parts = filtered.split('.')
                const sanitized =
                    parts.length > 2
                        ? parts[0] + '.' + parts.slice(1).join('')
                        : filtered
                onChange(sanitized)
            }}
            error={error}
            disabled={disabled}
        />
    )
}

export function ICIntegerField({
    value,
    onChange,
    disabled,
    error,
    placeholder,
    minLength,
    maxLength,
    field,
}: FieldComponentProps) {
    return (
        <Input
            label={field.keywordcaption}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            required={field.ismandatory}
            placeholder={placeholder}
            minLength={minLength}
            maxLength={maxLength}
            value={value || ''}
            onChange={(e) => {
                const digits = e.target.value.replace(/[^0-9]/g, '')
                onChange(digits)
            }}
            error={error}
            disabled={disabled}
        />
    )
}

export function ICSelectField({
    value,
    onChange,
    disabled,
    error,
    placeholder,
    options = [],
    field,
}: FieldComponentProps) {
    return (
        <Select
            label={field.keywordcaption}
            required={field.ismandatory}
            options={options}
            value={value || ''}
            onChange={(val) => onChange(val as string)}
            error={error}
            disabled={disabled}
            placeholder={placeholder}
        />
    )
}

export function ICMultiselectField({
    value,
    onChange,
    disabled,
    error,
    placeholder,
    options = [],
    field,
}: FieldComponentProps) {
    return (
        <Select
            label={field.keywordcaption}
            required={field.ismandatory}
            options={options}
            value={value ? String(value).split(',').filter(Boolean) : []}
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
        />
    )
}

export function ICDateField({
    value,
    onChange,
    disabled,
    error,
    field,
}: FieldComponentProps) {
    return (
        <Input
            label={field.keywordcaption}
            type="date"
            required={field.ismandatory}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            error={error}
            disabled={disabled}
        />
    )
}

export function ICToggleField({
    value,
    onChange,
    options = [],
    field,
}: FieldComponentProps) {
    return (
        <YesNoToggle
            label={field.keywordcaption}
            value={value || ''}
            onChange={onChange}
            options={options.map((o) => ({
                keywordvalue: o.value,
                keyworddisplay: o.label,
            }))}
        />
    )
}

export function ICCurrencyField({
    value,
    onChange,
    disabled,
    error,
    placeholder,
    field,
}: FieldComponentProps) {
    return (
        <Input
            label={field.keywordcaption}
            type="text"
            inputMode="numeric"
            required={field.ismandatory}
            placeholder={placeholder}
            leftIcon={
                <span className="text-gray-500 font-medium">
                    {CURRENCY_CONFIG.symbol}
                </span>
            }
            value={value ? formatCurrency(parseNumber(value), false) : ''}
            onChange={(e) => {
                const numericValue = e.target.value.replace(/[^\d]/g, '')
                onChange(numericValue)
            }}
            error={error}
            disabled={disabled}
        />
    )
}

export function ICGenderField({
    value,
    onChange,
    disabled,
    error,
    options = [],
    field,
}: FieldComponentProps) {
    return (
        <GenderSelector
            label={field.keywordcaption}
            required={field.ismandatory}
            options={options}
            value={value || ''}
            onChange={onChange}
            error={!!error}
            disabled={disabled}
            readOnly={false}
            showTooltip={false}
        />
    )
}

export function ICInputModeField({
    value,
    onChange,
    error,
    options = [],
    field,
    disabled,
}: FieldComponentProps) {
    return (
        <InlineSelectionField
            variant="pills"
            label={field.keywordcaption}
            options={options}
            value={value || ''}
            onChange={(val) => onChange(val as string)}
            error={!!error}
            readOnly={disabled}
            required={field.ismandatory}
        />
    )
}

export function ICTextareaField({
    value,
    onChange,
    disabled,
    error,
    placeholder,
    field,
}: FieldComponentProps) {
    return (
        <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                {field.keywordcaption}{' '}
                {field.ismandatory && <span className="text-red-500">*</span>}
            </label>
            <textarea
                rows={3}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent dark:bg-slate-800 dark:text-gray-100 ${
                    error
                        ? 'border-red-500'
                        : 'border-gray-300 dark:border-slate-600'
                } ${disabled ? 'bg-slate-100/80 dark:bg-slate-700 cursor-not-allowed opacity-60' : ''}`}
                placeholder={placeholder}
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                disabled={disabled}
            />
            {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
    )
}

export function ICDateRangeField({ value, field }: FieldComponentProps) {
    const formatDateRangeValue = (val: string): string => {
        if (!val) return '-'
        const parts = val.split(' TO ')
        if (parts.length === 2) {
            const fmt = (d: string) => {
                try {
                    const date = new Date(d.trim() + 'T00:00:00')
                    return date.toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                    })
                } catch {
                    return d.trim()
                }
            }
            return `${fmt(parts[0])} to ${fmt(parts[1])}`
        }
        return val
    }

    return (
        <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                {field.keywordcaption}
            </label>
            <div className="w-full h-[42px] px-3 py-2 bg-gray-100 dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg text-gray-600 dark:text-gray-400 flex items-center">
                {formatDateRangeValue(value)}
            </div>
        </div>
    )
}

export function ICCalculatedAgeField({ value, field }: FieldComponentProps) {
    const displayAge = value && Number(value) > 0 ? `${value} years` : '-'

    return (
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {field.keywordcaption}
            </label>
            <div className="w-full h-[42px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-700 dark:text-slate-300 flex items-center font-medium">
                {displayAge}
            </div>
        </div>
    )
}

// ============================================
// COMPLETE FIELD COMPONENT MAP
// ============================================

/**
 * Map of all CRC field component slots to InsuranceCore UI components.
 * Pass this to CRC's QuotationWizard `fieldComponents` prop.
 */
export const IC_FIELD_COMPONENTS = {
    text: ICTextField,
    select: ICSelectField,
    date: ICDateField,
    toggle: ICToggleField,
    integer: ICIntegerField,
    number: ICNumberField,
    currency: ICCurrencyField,
    gender: ICGenderField,
    inputMode: ICInputModeField,
    multiselect: ICMultiselectField,
    textarea: ICTextareaField,
    daterange: ICDateRangeField,
    calculatedAge: ICCalculatedAgeField,
} as const
