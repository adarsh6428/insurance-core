/**
 * DynamicRepeater - Generic repeater component for dynamic form fields
 * Handles: max count, auto-add first record, add/remove records
 * Supports two patterns:
 * 1. Controlled: parent manages state via onAddItem/onRemoveItem/onUpdateField
 * 2. Uncontrolled: component manages state via onRecordsChange
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Plus,
    Star,
    Trash2,
    Layers,
    Package,
    ChevronDown,
    User,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { DynamicField } from './DynamicField'
import { useFieldValidation } from '../hooks/useFieldValidation'
import { evaluateDefaultValue } from '@/services/productConfig'
import type {
    ProductKeyword,
    ProductKeywordValue,
} from '@/services/productConfig'

// Generic repeater record (flat structure)
export interface RepeaterRecord {
    id: string
    [keyword: string]: string
}

// Nested values structure (used by Fire LOB)
export interface RepeaterItem {
    id: string
    values: Record<string, string>
}

// Color scheme for themed repeaters
export interface RepeaterColorScheme {
    bg: string
    border: string
    text: string
    badgeBg: string
}

// Default color schemes
export const REPEATER_COLOR_SCHEMES: RepeaterColorScheme[] = [
    {
        bg: 'bg-primary-50 dark:bg-slate-800',
        border: 'border-primary-200 dark:border-primary-700',
        text: 'text-primary-700 dark:text-primary-300',
        badgeBg: 'bg-primary-100 dark:bg-primary-800',
    },
    {
        bg: 'bg-blue-50 dark:bg-slate-800',
        border: 'border-blue-200 dark:border-blue-700',
        text: 'text-blue-700 dark:text-blue-300',
        badgeBg: 'bg-blue-100 dark:bg-blue-800',
    },
    {
        bg: 'bg-secondary-50 dark:bg-slate-800',
        border: 'border-secondary-200 dark:border-secondary-700',
        text: 'text-secondary-700 dark:text-secondary-300',
        badgeBg: 'bg-secondary-100 dark:bg-secondary-800',
    },
]

// Minimal option type for dropdown fields
type FieldOption = { keywordvalue: string; keyworddisplay: string }

// Base props shared by both patterns
interface BaseRepeaterProps {
    repeaterField: ProductKeyword
    childFields: ProductKeyword[]
    getOptions: (
        keyword: string,
        record?: RepeaterRecord
    ) => FieldOption[] | ProductKeywordValue[]
    columns?: 2 | 3 | 4 | 5
    recordLabel?: string
    readOnly?: boolean
    errorFields?: Set<string>
    /** Color scheme for themed styling (optional) */
    colorScheme?: RepeaterColorScheme
    /** Allow 0 items (default: false, auto-creates first record) */
    allowEmpty?: boolean
    /** Hide add/remove controls (records managed externally via counters) */
    hideControls?: boolean
    /**
     * Optional field visibility checker — evaluates keydependency rules against parent form values.
     * When provided, child fields are filtered through this in addition to static defaultuibehavior.
     * Signature matches ProductConfigContext.checkFieldVisibility.
     */
    isFieldVisible?: (keyword: string) => boolean
    /** Make individual records collapsible (expand/collapse). First record stays expanded. */
    collapsibleRecords?: boolean
}

// Uncontrolled pattern: component manages state via single callback
interface UncontrolledRepeaterProps extends BaseRepeaterProps {
    records: RepeaterRecord[]
    onRecordsChange: (records: RepeaterRecord[]) => void
    // Controlled props should not be present
    items?: never
    onAddItem?: never
    onRemoveItem?: never
    onUpdateField?: never
}

// Controlled pattern: parent manages state via individual callbacks
interface ControlledRepeaterProps extends BaseRepeaterProps {
    items: RepeaterItem[]
    onAddItem: () => void
    onRemoveItem: (itemId: string) => void
    onUpdateField: (itemId: string, fieldKeyword: string, value: string) => void
    // Uncontrolled props should not be present
    records?: never
    onRecordsChange?: never
}

type DynamicRepeaterProps = UncontrolledRepeaterProps | ControlledRepeaterProps

// Helper to check if using controlled pattern
const isControlled = (
    props: DynamicRepeaterProps
): props is ControlledRepeaterProps => {
    return 'items' in props && props.items !== undefined
}

/**
 * Wrapper component for DynamicField that adds inline validation
 * Uses useFieldValidation hook for consistent validation behavior
 */
interface ValidatedRepeaterFieldProps {
    field: ProductKeyword
    value: string
    onChange: (value: string) => void
    options: FieldOption[]
    readOnly: boolean
    externalError?: string
}

const ValidatedRepeaterField: React.FC<ValidatedRepeaterFieldProps> = ({
    field,
    value,
    onChange,
    options,
    readOnly,
    externalError,
}) => {
    const { error, handleBlur } = useFieldValidation({
        field,
        value,
        externalError,
    })

    return (
        <DynamicField
            field={field}
            value={value}
            onChange={onChange}
            options={options}
            readOnly={readOnly}
            error={error}
            onBlur={handleBlur}
        />
    )
}

const DynamicRepeaterComponent: React.FC<DynamicRepeaterProps> = (props) => {
    const {
        repeaterField,
        childFields,
        getOptions,
        columns,
        recordLabel,
        readOnly = false,
        errorFields,
        colorScheme,
        hideControls = false,
        isFieldVisible,
    } = props

    // If allowEmpty not explicitly set, derive from ismandatory:
    // mandatory repeaters must have at least 1 record
    const allowEmpty = props.allowEmpty ?? !repeaterField.ismandatory

    const collapsibleRecords = props.collapsibleRecords ?? false
    const maxCount = repeaterField.maxrepeatercount || 10
    const controlled = isControlled(props)

    // Track which records are expanded (first record always starts expanded)
    const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

    // Compute default values for all child fields when creating a new record.
    const createRecordWithDefaults = useCallback((): RepeaterRecord => {
        const record: RepeaterRecord = { id: Date.now().toString() }
        const workingValues: Record<string, string> = {}
        childFields.forEach((field) => {
            const rawOptions = getOptions(field.keyword)
            const mappedOptions = rawOptions.map((opt) => ({
                value: opt.keywordvalue,
                label: opt.keyworddisplay,
                defaultSelected: (opt as ProductKeywordValue).defaultselected,
            }))
            const defaultVal = evaluateDefaultValue(
                field,
                mappedOptions,
                workingValues
            )
            if (defaultVal !== '') {
                record[field.keyword] = defaultVal
                workingValues[field.keyword] = defaultVal
            }
        })
        return record
    }, [childFields, getOptions])

    // Normalize data - both patterns use same internal structure for rendering
    const itemsData = useMemo(() => {
        if (controlled) {
            return props.items
        }
        // Convert flat records to nested structure for consistency
        return props.records.map((r) => ({
            id: r.id,
            values: Object.fromEntries(
                Object.entries(r).filter(([k]) => k !== 'id')
            ) as Record<string, string>,
        }))
    }, [controlled, controlled ? props.items : props.records])

    const currentCount = itemsData.length
    const canAddMore = currentCount < maxCount
    const canRemove = allowEmpty ? currentCount > 0 : currentCount > 1

    // Derive label from repeater caption if not provided
    const label =
        recordLabel ||
        repeaterField.keywordcaption.replace(/Details?$/i, '').trim()

    // Auto-expand first record when collapsible
    useEffect(() => {
        if (collapsibleRecords && itemsData.length > 0) {
            setExpandedIds((prev) => {
                if (prev.size === 0) return new Set([itemsData[0].id])
                return prev
            })
        }
    }, [collapsibleRecords, itemsData])

    const toggleExpanded = useCallback((id: string) => {
        setExpandedIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    // Auto-add first record for uncontrolled pattern (unless allowEmpty)
    // Use refs to avoid stale closures — the effect only re-fires on count change
    const onRecordsChangeRef = useRef(
        controlled ? undefined : props.onRecordsChange
    )
    const createDefaultsRef = useRef(createRecordWithDefaults)
    if (!controlled) onRecordsChangeRef.current = props.onRecordsChange
    createDefaultsRef.current = createRecordWithDefaults

    const recordCount = controlled ? props.items.length : props.records.length
    useEffect(() => {
        if (!controlled && !allowEmpty && recordCount === 0) {
            const defaultRecord = createDefaultsRef.current()
            onRecordsChangeRef.current?.([defaultRecord])
        }
    }, [controlled, allowEmpty, recordCount, repeaterField.keyword])

    // Event handlers - delegate to appropriate pattern
    const handleAdd = () => {
        if (!canAddMore) return
        if (controlled) {
            props.onAddItem()
        } else {
            props.onRecordsChange([
                ...props.records,
                createRecordWithDefaults(),
            ])
        }
    }

    const handleRemove = (itemId: string) => {
        if (!canRemove) return
        // Clean up expandedIds to prevent stale references / ID collision issues
        setExpandedIds((prev) => {
            if (!prev.has(itemId)) return prev
            const next = new Set(prev)
            next.delete(itemId)
            return next
        })
        if (controlled) {
            props.onRemoveItem(itemId)
        } else {
            props.onRecordsChange(props.records.filter((r) => r.id !== itemId))
        }
    }

    // Detect "primary" toggle fields — only one record can be Y at a time
    const primaryKeywords = useMemo(
        () =>
            new Set(
                childFields
                    .filter((f) =>
                        f.keyword.toUpperCase().includes('ISPRIMARY')
                    )
                    .map((f) => f.keyword)
            ),
        [childFields]
    )

    const handleUpdate = (itemId: string, keyword: string, value: string) => {
        if (controlled) {
            props.onUpdateField(itemId, keyword, value)
        } else {
            // Exclusive toggle: setting a primary field to Y clears others
            const isPrimaryToggle =
                primaryKeywords.has(keyword) && value === 'Y'
            props.onRecordsChange(
                props.records.map((r) => {
                    if (r.id === itemId) return { ...r, [keyword]: value }
                    if (isPrimaryToggle) return { ...r, [keyword]: 'N' }
                    return r
                })
            )
        }
    }

    // Determine icon based on repeater keyword
    const Icon = useMemo(() => {
        const kw = repeaterField.keyword?.toUpperCase() ?? ''
        if (kw.includes('STOCK') || kw.includes('INVENTORY')) return Package
        return Layers
    }, [repeaterField.keyword])

    // Filter out non-visible fields: HIDE behavior, non-Input fields, and dependency-hidden fields
    const visibleChildFields = useMemo(
        () =>
            childFields.filter(
                (f) =>
                    f.defaultuibehavior?.toUpperCase() !== 'HIDE' &&
                    (!f.inputoroutput ||
                        f.inputoroutput.toLowerCase() === 'input') &&
                    (!isFieldVisible || isFieldVisible(f.keyword))
            ),
        [childFields, isFieldVisible]
    )

    // Auto-derive columns: fit all visible fields in one row (up to 5), or use explicit prop
    const gridClass =
        {
            2: 'grid-cols-1 md:grid-cols-2',
            3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
            4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
            5: 'grid-cols-1 md:grid-cols-3 lg:grid-cols-5',
        }[
            columns ?? (Math.min(visibleChildFields.length, 5) as 2 | 3 | 4 | 5)
        ] ?? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'

    // Hide empty repeaters in read-only mode
    if (readOnly && itemsData.length === 0) return null

    // Themed vs default styling
    if (colorScheme) {
        return (
            <div
                className={`${colorScheme.bg} border ${colorScheme.border} rounded-lg p-4`}
                data-keyword={repeaterField.keyword}
            >
                <div className="flex items-center justify-between mb-3">
                    <h5
                        className={`font-medium ${colorScheme.text} flex items-center gap-2`}
                    >
                        <Icon className="w-4 h-4" />
                        {repeaterField.keywordcaption}
                    </h5>
                    {canAddMore && !readOnly && !hideControls && (
                        <Button
                            size="sm"
                            variant="outline"
                            className={`border-current ${colorScheme.text} hover:opacity-80`}
                            onClick={handleAdd}
                            icon={<Plus className="w-4 h-4" />}
                        >
                            Add
                        </Button>
                    )}
                </div>

                {itemsData.length === 0 ? (
                    <p
                        className={`text-sm ${colorScheme.text} opacity-70 text-center py-4`}
                    >
                        Click &quot;+ Add&quot; to add{' '}
                        {repeaterField.keywordcaption.toLowerCase()}
                    </p>
                ) : (
                    <div className="space-y-3">
                        {itemsData.map((item, idx) => {
                            const isExpanded =
                                !collapsibleRecords || expandedIds.has(item.id)
                            const isPrimary =
                                primaryKeywords.size > 0 &&
                                [...primaryKeywords].some(
                                    (pk) => item.values[pk] === 'Y'
                                )
                            return (
                                <div
                                    key={item.id}
                                    className={`border rounded-lg p-3 ${
                                        isPrimary
                                            ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-200 dark:ring-emerald-800'
                                            : `bg-white dark:bg-slate-800 ${colorScheme.border}`
                                    }`}
                                >
                                    <div
                                        className={`flex items-center justify-between ${isExpanded ? 'mb-2' : ''} ${collapsibleRecords ? 'cursor-pointer select-none' : ''}`}
                                        onClick={
                                            collapsibleRecords
                                                ? () => toggleExpanded(item.id)
                                                : undefined
                                        }
                                        role={
                                            collapsibleRecords
                                                ? 'button'
                                                : undefined
                                        }
                                        aria-expanded={
                                            collapsibleRecords
                                                ? isExpanded
                                                : undefined
                                        }
                                    >
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`text-xs font-medium px-2 py-1 rounded ${
                                                    isPrimary
                                                        ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/40'
                                                        : `${colorScheme.text} ${colorScheme.badgeBg}`
                                                }`}
                                            >
                                                {isPrimary && (
                                                    <Star className="w-3 h-3 inline-block mr-1 fill-current" />
                                                )}
                                                {label} {idx + 1}
                                            </span>
                                            {isPrimary && (
                                                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                                                    Primary
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {canRemove &&
                                                !readOnly &&
                                                !hideControls && (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            handleRemove(
                                                                item.id
                                                            )
                                                        }}
                                                        className="text-red-500 hover:text-red-700"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            {collapsibleRecords && (
                                                <ChevronDown
                                                    className={`w-4 h-4 ${colorScheme.text} transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                                                />
                                            )}
                                        </div>
                                    </div>
                                    <div
                                        className={
                                            collapsibleRecords
                                                ? `overflow-hidden transition-all duration-300 ease-out ${isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`
                                                : ''
                                        }
                                    >
                                        <div
                                            className={`grid ${gridClass} gap-3 items-start`}
                                        >
                                            {visibleChildFields.map((field) => (
                                                <ValidatedRepeaterField
                                                    key={field.keyword}
                                                    field={field}
                                                    value={
                                                        item.values[
                                                            field.keyword
                                                        ] || ''
                                                    }
                                                    onChange={(value) =>
                                                        handleUpdate(
                                                            item.id,
                                                            field.keyword,
                                                            value
                                                        )
                                                    }
                                                    options={
                                                        getOptions(
                                                            field.keyword,
                                                            {
                                                                id: item.id,
                                                                ...item.values,
                                                            }
                                                        ) as FieldOption[]
                                                    }
                                                    readOnly={readOnly}
                                                    externalError={
                                                        errorFields?.has(
                                                            `${repeaterField.keyword}.${idx}.${field.keyword}`
                                                        ) ||
                                                        errorFields?.has(
                                                            field.keyword
                                                        )
                                                            ? 'Required'
                                                            : undefined
                                                    }
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        )
    }

    // Default styling (no colorScheme)
    return (
        <div className="space-y-4" data-keyword={repeaterField.keyword}>
            {!hideControls && (
                <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                        {repeaterField.keywordcaption}{' '}
                        {!readOnly && `(${currentCount}/${maxCount})`}
                    </span>
                    {canAddMore && !readOnly && (
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleAdd}
                            icon={<Icon className="w-4 h-4" />}
                            className="text-primary-700! dark:text-primary-300! bg-primary-50! dark:bg-slate-700! hover:bg-primary-100! dark:hover:bg-slate-600!"
                        >
                            Add {label}
                        </Button>
                    )}
                </div>
            )}

            {itemsData.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                    Click &quot;+ Add&quot; to add{' '}
                    {repeaterField.keywordcaption.toLowerCase()}
                </p>
            ) : (
                <div className="space-y-4">
                    {itemsData.map((item, index) => {
                        const isExpanded =
                            !collapsibleRecords || expandedIds.has(item.id)
                        // Check if this record is marked as primary
                        const isPrimary =
                            primaryKeywords.size > 0 &&
                            [...primaryKeywords].some(
                                (pk) => item.values[pk] === 'Y'
                            )
                        return (
                            <div
                                key={item.id}
                                className={`p-4 rounded-xl border ${
                                    isPrimary
                                        ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-200 dark:ring-emerald-800'
                                        : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700'
                                }`}
                            >
                                <div
                                    className={`flex justify-between items-center ${isExpanded ? 'mb-3' : ''} ${collapsibleRecords ? 'cursor-pointer select-none' : ''}`}
                                    onClick={
                                        collapsibleRecords
                                            ? () => toggleExpanded(item.id)
                                            : undefined
                                    }
                                    role={
                                        collapsibleRecords
                                            ? 'button'
                                            : undefined
                                    }
                                    aria-expanded={
                                        collapsibleRecords
                                            ? isExpanded
                                            : undefined
                                    }
                                >
                                    <div className="flex items-center gap-2">
                                        <div
                                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                                isPrimary
                                                    ? 'bg-emerald-100 dark:bg-emerald-900/50'
                                                    : 'bg-primary-100 dark:bg-slate-700'
                                            }`}
                                        >
                                            {isPrimary ? (
                                                <Star className="w-4 h-4 text-emerald-600 dark:text-emerald-400 fill-current" />
                                            ) : (
                                                <User className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                            )}
                                        </div>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            {label} #{index + 1}
                                        </span>
                                        {isPrimary && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                                                Primary
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {canRemove &&
                                            !readOnly &&
                                            !hideControls && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        handleRemove(item.id)
                                                    }}
                                                    className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        {collapsibleRecords && (
                                            <ChevronDown
                                                className={`w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                                            />
                                        )}
                                    </div>
                                </div>
                                <div
                                    className={
                                        collapsibleRecords
                                            ? `overflow-hidden transition-all duration-300 ease-out ${isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`
                                            : ''
                                    }
                                >
                                    <div
                                        className={`grid ${gridClass} gap-3 items-start`}
                                    >
                                        {visibleChildFields.map((field) => (
                                            <ValidatedRepeaterField
                                                key={field.keyword}
                                                field={field}
                                                value={
                                                    item.values[
                                                        field.keyword
                                                    ] || ''
                                                }
                                                onChange={(val) =>
                                                    handleUpdate(
                                                        item.id,
                                                        field.keyword,
                                                        val
                                                    )
                                                }
                                                options={
                                                    getOptions(field.keyword, {
                                                        id: item.id,
                                                        ...item.values,
                                                    }) as FieldOption[]
                                                }
                                                readOnly={readOnly}
                                                externalError={
                                                    errorFields?.has(
                                                        `${repeaterField.keyword}.${index}.${field.keyword}`
                                                    ) ||
                                                    errorFields?.has(
                                                        field.keyword
                                                    )
                                                        ? 'Required'
                                                        : undefined
                                                }
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

// Memoize to prevent unnecessary re-renders
export const DynamicRepeater = React.memo(DynamicRepeaterComponent)
DynamicRepeater.displayName = 'DynamicRepeater'

export default DynamicRepeater
