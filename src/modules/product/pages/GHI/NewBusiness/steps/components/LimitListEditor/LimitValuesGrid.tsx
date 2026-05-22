/**
 * LimitValuesGrid
 * Editable table for limit rule values.
 * Rows = cross-product of variation dimensions.
 * Columns = selected limit type value fields.
 * Cells = numeric inputs (currency / percent / days / integer).
 */
import React, { useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import clsx from 'clsx'
import { CURRENCY_CONFIG, formatCurrency } from '@/constants/currency'
import { Select } from '@/components/ui/form-inputs/Select'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { LimitListSchema, LimitRuleRow } from './types'

interface LimitValuesGridProps {
    schema: LimitListSchema
    rows: LimitRuleRow[]
    selectedLimitTypes: string[]
    onValueChange: (
        rowId: string,
        fieldKeyword: string,
        value: number | string | null
    ) => void
    /** Active dimensions to render — overrides schema.variationDimensions when provided */
    activeDimensions?: LimitListSchema['variationDimensions']
    /** Full formData for field dependency resolution (composite limit types like BOTH) */
    formData?: Record<string, unknown>
    readOnly?: boolean
}

/** Numeric-only data types (excludes 'select' which uses SelectDropdown) */
type NumericDataType = 'currency' | 'percent' | 'integer' | 'days'

/** Parse numeric value from formatted input string */
function parseNumericInput(
    value: string,
    dataType: NumericDataType
): number | null {
    if (!value || value.trim() === '') return null
    const cleaned = value.replace(/[^\d.-]/g, '')
    if (cleaned === '' || cleaned === '-' || cleaned === '.') return null
    const num =
        dataType === 'integer' || dataType === 'days'
            ? parseInt(cleaned, 10)
            : parseFloat(cleaned)
    return isNaN(num) ? null : num
}

/** Format a numeric value for editing — raw number string (no locale formatting to avoid cursor jumping) */
function formatEditValue(
    value: number | null,
    dataType: NumericDataType
): string {
    if (value === null || value === undefined) return ''
    switch (dataType) {
        case 'days':
        case 'integer':
            return Math.round(value).toString()
        default:
            return value.toString()
    }
}

/** Format a numeric value for read-only display (with locale formatting) */
function formatReadOnlyValue(
    value: number | null,
    dataType: NumericDataType
): string {
    if (value === null || value === undefined) return ''
    switch (dataType) {
        case 'currency':
            return formatCurrency(value, false)
        case 'days':
        case 'integer':
            return Math.round(value).toString()
        default:
            return value.toString()
    }
}

/** Get input prefix/suffix based on data type */
function getInputAdornments(dataType: NumericDataType): {
    prefix?: string
    suffix?: string
} {
    switch (dataType) {
        case 'currency':
            return { prefix: CURRENCY_CONFIG.symbol }
        case 'percent':
            return { suffix: '%' }
        case 'days':
            return { suffix: 'days' }
        default:
            return {}
    }
}

export const LimitValuesGrid: React.FC<LimitValuesGridProps> = ({
    schema,
    rows,
    selectedLimitTypes,
    onValueChange,
    activeDimensions: activeDimensionsProp,
    formData,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { checkFieldVisibility } = useProductConfig()

    // Use activeDimensions prop if provided, otherwise fall back to schema
    const dimensions = activeDimensionsProp ?? schema.variationDimensions

    // Filter value fields to show based on selected limit types.
    // Primary: direct match on forLimitType (e.g., FLATAMT → LIM_ROOMRENT_FLATAMT).
    // Fallback: for composite types (e.g., BOTH) that don't directly match any value field,
    // use field dependencies (productkeyworddependency) to determine which fields to show.
    const activeValueFields = useMemo(() => {
        const directMatch = schema.valueFields.filter((vf) =>
            selectedLimitTypes.includes(vf.forLimitType)
        )
        if (directMatch.length > 0) return directMatch

        // No direct match — composite limit type like BOTH
        // Build synthetic formData with current LIMITTYPE for dependency check
        const syntheticValues: Record<string, string> = {}
        if (formData) {
            for (const [k, v] of Object.entries(formData)) {
                if (v !== null && v !== undefined)
                    syntheticValues[k] = String(v)
            }
        }
        syntheticValues[schema.limitTypeKeyword] = selectedLimitTypes[0] || ''

        return schema.valueFields.filter((vf) =>
            checkFieldVisibility(vf.keyword, syntheticValues)
        )
    }, [
        schema.valueFields,
        schema.limitTypeKeyword,
        selectedLimitTypes,
        formData,
        checkFieldVisibility,
    ])

    // Exclude fields with HIDE defaultUIBehavior
    const visibleValueFields = useMemo(
        () => activeValueFields.filter((vf) => vf.defaultUIBehavior !== 'HIDE'),
        [activeValueFields]
    )

    const handleInputChange = useCallback(
        (
            rowId: string,
            fieldKeyword: string,
            dataType: NumericDataType,
            inputValue: string
        ) => {
            const numValue = parseNumericInput(inputValue, dataType)
            onValueChange(rowId, fieldKeyword, numValue)
        },
        [onValueChange]
    )

    /** Shared helper: renders value input/display for a given row + value field */
    const renderValueInput = (
        row: LimitRuleRow,
        vf: LimitListSchema['valueFields'][number]
    ) => {
        const currentValue = row.limitValues[vf.keyword]
        const isFieldDisabled = vf.defaultUIBehavior === 'DISABLE'

        // Select (dropdown) field
        if (vf.dataType === 'select' && vf.options) {
            if (readOnly || isFieldDisabled) {
                const selectedOption = vf.options.find(
                    (o) => o.value === currentValue
                )
                return (
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                        {selectedOption?.label ??
                            (currentValue != null ? String(currentValue) : '-')}
                    </span>
                )
            }
            return (
                <Select
                    value={currentValue != null ? String(currentValue) : ''}
                    onChange={(val) =>
                        onValueChange(
                            row.id,
                            vf.keyword,
                            val ? String(val) : null
                        )
                    }
                    options={vf.options}
                    placeholder={t('common.select', 'Select...')}
                    size="sm"
                    clearable
                />
            )
        }

        // Numeric field (currency / percent / integer / days)
        const numDataType = vf.dataType as NumericDataType
        const numericValue =
            typeof currentValue === 'number' ? currentValue : null
        const adornments = getInputAdornments(numDataType)

        if (readOnly || isFieldDisabled) {
            return (
                <span className="text-sm text-gray-700 dark:text-gray-300">
                    {numericValue !== null && numericValue !== undefined
                        ? `${adornments.prefix ?? ''}${formatReadOnlyValue(numericValue, numDataType)}${adornments.suffix ? ` ${adornments.suffix}` : ''}`
                        : '-'}
                </span>
            )
        }

        return (
            <div className="relative flex items-center">
                {adornments.prefix && (
                    <span className="absolute left-2 text-gray-400 dark:text-slate-500 text-xs pointer-events-none">
                        {adornments.prefix}
                    </span>
                )}
                <input
                    type="text"
                    inputMode={
                        numDataType === 'integer' || numDataType === 'days'
                            ? 'numeric'
                            : 'decimal'
                    }
                    value={formatEditValue(numericValue, numDataType)}
                    onChange={(e) =>
                        handleInputChange(
                            row.id,
                            vf.keyword,
                            numDataType,
                            e.target.value
                        )
                    }
                    placeholder="0"
                    className={clsx(
                        'w-full h-8 text-xs rounded-lg border border-gray-200 dark:border-slate-600',
                        'bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200',
                        'focus:outline-hidden focus:ring-1 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400',
                        'placeholder:text-gray-300 dark:placeholder:text-slate-600',
                        adornments.prefix ? 'pl-7 pr-2' : 'px-2',
                        adornments.suffix ? 'pr-10' : ''
                    )}
                />
                {adornments.suffix && (
                    <span className="absolute right-2 text-gray-400 dark:text-slate-500 text-xs pointer-events-none">
                        {adornments.suffix}
                    </span>
                )}
            </div>
        )
    }

    if (visibleValueFields.length === 0) {
        return (
            <div className="text-xs text-gray-400 dark:text-slate-500 py-2">
                {t(
                    'ghi.limits.selectLimitType',
                    'Select at least one limit type to configure values.'
                )}
            </div>
        )
    }

    const hasDimensions = dimensions.length > 0

    // ── Compact grid: no dimensions, single row ──
    // Renders labeled fields in a form grid instead of a full-width table
    if (!hasDimensions && rows.length === 1) {
        const row = rows[0]
        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {visibleValueFields.map((vf) => (
                    <div key={vf.keyword}>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                            {vf.label}
                            {vf.isMandatory && (
                                <span className="text-red-500 ml-0.5">*</span>
                            )}
                        </label>
                        {renderValueInput(row, vf)}
                    </div>
                ))}
            </div>
        )
    }

    // ── Table mode: dimensions exist or multiple rows ──
    return (
        <div className="w-fit max-w-full border border-gray-200 dark:border-slate-700 rounded-lg overflow-x-auto">
            <table className="text-sm">
                {/* Header */}
                <thead>
                    <tr className="bg-gray-50 dark:bg-slate-700">
                        {/* Dimension columns */}
                        {dimensions.map((dim) => (
                            <th
                                key={dim.keyword}
                                className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 whitespace-nowrap"
                                style={{ minWidth: '120px' }}
                            >
                                {dim.label}
                            </th>
                        ))}
                        {/* Value columns — constrained width so dimension cols absorb remaining space */}
                        {visibleValueFields.map((vf) => (
                            <th
                                key={vf.keyword}
                                className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                                style={{ width: '180px' }}
                            >
                                {vf.label}
                                {vf.isMandatory && (
                                    <span className="text-red-500 ml-0.5 normal-case">
                                        *
                                    </span>
                                )}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                    {rows.map((row, rowIdx) => {
                        // For multi-dimension tables, check if first dimension changed for row grouping visual
                        const showDimSeparator =
                            hasDimensions &&
                            dimensions.length > 1 &&
                            rowIdx > 0 &&
                            row.dimensionValues[dimensions[0].keyword] !==
                                rows[rowIdx - 1].dimensionValues[
                                    dimensions[0].keyword
                                ]

                        return (
                            <tr
                                key={row.id}
                                className={clsx(
                                    'bg-white dark:bg-slate-800',
                                    showDimSeparator &&
                                        'border-t-2 border-gray-200 dark:border-slate-600'
                                )}
                            >
                                {/* Dimension cells */}
                                {dimensions.map((dim, dimIdx) => {
                                    // For 2+ dimensions, span rows for first dimension when grouped
                                    const dimValue =
                                        row.displayValues[
                                            `DISPLAY_${dim.keyword}`
                                        ] ||
                                        row.dimensionValues[dim.keyword] ||
                                        ''

                                    // Check if this cell should be hidden (spanned from above)
                                    if (
                                        dimIdx === 0 &&
                                        dimensions.length > 1 &&
                                        rowIdx > 0
                                    ) {
                                        const prevValue =
                                            rows[rowIdx - 1].dimensionValues[
                                                dim.keyword
                                            ]
                                        if (
                                            row.dimensionValues[dim.keyword] ===
                                            prevValue
                                        ) {
                                            return null // Cell spanned from row above
                                        }
                                    }

                                    // Calculate rowSpan for first dimension grouping
                                    let rowSpan = 1
                                    if (dimIdx === 0 && dimensions.length > 1) {
                                        const currentValue =
                                            row.dimensionValues[dim.keyword]
                                        for (
                                            let i = rowIdx + 1;
                                            i < rows.length;
                                            i++
                                        ) {
                                            if (
                                                rows[i].dimensionValues[
                                                    dim.keyword
                                                ] === currentValue
                                            ) {
                                                rowSpan++
                                            } else break
                                        }
                                    }

                                    return (
                                        <td
                                            key={dim.keyword}
                                            rowSpan={
                                                rowSpan > 1
                                                    ? rowSpan
                                                    : undefined
                                            }
                                            className={clsx(
                                                'px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300',
                                                rowSpan > 1 && 'align-top'
                                            )}
                                        >
                                            {dimValue}
                                        </td>
                                    )
                                })}

                                {/* Value cells */}
                                {visibleValueFields.map((vf) => (
                                    <td
                                        key={vf.keyword}
                                        className={
                                            readOnly
                                                ? 'px-3 py-2'
                                                : 'px-2 py-1.5'
                                        }
                                    >
                                        {renderValueInput(row, vf)}
                                    </td>
                                ))}
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}
