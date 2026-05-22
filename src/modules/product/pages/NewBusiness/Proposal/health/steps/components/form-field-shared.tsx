/**
 * form-field-shared — Shared form utilities for grouped detail sections
 *
 * Extracts FieldRenderer, GroupHeader, GRID_COLS used by both
 * InsuredDetailsSection and ProposerDetailsSection/ProposerAddressSection.
 */
import React, { useEffect, useMemo, useRef } from 'react'
import { type LucideIcon } from 'lucide-react'
import { clsx } from 'clsx'
import { Input, Select } from '@/components/ui'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { ProductKeyword } from '@/services/productConfig'
import { evaluateDefaultValue } from '@/services/productConfig/fieldUtils'

// ============ GRID HELPERS ============

/** Static grid classes (Tailwind doesn't support dynamic interpolation) */
export const GRID_COLS: Record<number, string> = {
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
    4: 'sm:grid-cols-2 lg:grid-cols-4',
    5: 'sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5',
}

// ============ GROUP HEADER ============

export const GroupHeader: React.FC<{
    icon: LucideIcon
    title: string
}> = ({ icon: Icon, title }) => (
    <div className="flex items-center gap-2 mb-2.5">
        <div
            className={clsx(
                'w-5 h-5 rounded flex items-center justify-center',
                'bg-primary-50 dark:bg-slate-700',
                'text-primary-500 dark:text-primary-400'
            )}
        >
            <Icon className="w-3 h-3" />
        </div>
        <h5 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {title}
        </h5>
        <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
    </div>
)

// ============ FIELD RENDERER ============

interface FieldRendererProps {
    field: ProductKeyword
    value: string
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
    hasError?: boolean
}

export const FieldRenderer: React.FC<FieldRendererProps> = ({
    field,
    value,
    onChange,
    readOnly = false,
    hasError = false,
}) => {
    const { getKeywordOptions } = useProductConfig()

    const label = field.keywordcaption
    const required = !!field.ismandatory
    const errorMsg = hasError ? ' ' : undefined

    // Read-only: display as text
    if (readOnly) {
        let displayVal = value || '-'
        if (field.keywordtype === 'List' && value) {
            const opts = getKeywordOptions(field.keyword)
            const opt = opts.find((o) => o.keywordvalue === value)
            if (opt) displayVal = opt.keyworddisplay
        }
        return (
            <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {label}
                </label>
                <p className="text-sm text-slate-800 dark:text-slate-200 py-1.5">
                    {displayVal}
                </p>
            </div>
        )
    }

    // List → Select dropdown
    if (field.keywordtype === 'List') {
        const opts = getKeywordOptions(field.keyword)
        const selectOptions = opts.map((o) => ({
            value: o.keywordvalue,
            label: o.keyworddisplay,
        }))
        return (
            <Select
                label={label}
                value={value || ''}
                onChange={(val) => onChange(field.keyword, val as string)}
                options={selectOptions}
                required={required}
                error={errorMsg}
                size="sm"
            />
        )
    }

    // DOB → date input
    if (field.keywordtype === 'DOB') {
        return (
            <Input
                label={label}
                type="date"
                value={value || ''}
                onChange={(e) => onChange(field.keyword, e.target.value)}
                required={required}
                error={errorMsg}
                size="sm"
            />
        )
    }

    // Integer → numeric (digits only)
    if (field.keywordtype === 'Integer') {
        return (
            <Input
                label={label}
                type="text"
                inputMode="numeric"
                value={value || ''}
                onChange={(e) =>
                    onChange(
                        field.keyword,
                        e.target.value.replace(/[^0-9]/g, '')
                    )
                }
                required={required}
                error={errorMsg}
                size="sm"
            />
        )
    }

    // Decimal → numeric (allow decimal point)
    if (field.keywordtype === 'Decimal') {
        return (
            <Input
                label={label}
                type="text"
                inputMode="decimal"
                value={value || ''}
                onChange={(e) =>
                    onChange(
                        field.keyword,
                        e.target.value.replace(/[^0-9.]/g, '')
                    )
                }
                required={required}
                error={errorMsg}
                size="sm"
            />
        )
    }

    // Default → text input
    return (
        <Input
            label={label}
            value={value || ''}
            onChange={(e) => onChange(field.keyword, e.target.value)}
            required={required}
            error={errorMsg}
            size="sm"
            maxLength={field.maxlength || undefined}
        />
    )
}

// ============ ENRICH VALUES HOOK ============

/**
 * Hook to enrich form values with config defaults.
 * Used by ProposerDetailsSection, ProposerAddressSection, InsuredDetailsSection.
 */
export function useEnrichedValues(
    allFields: ProductKeyword[],
    values: Record<string, string>,
    parentKeyword: string | null
) {
    const { config } = useProductConfig()

    return useMemo(() => {
        if (!config) return values
        const matchesParent = (f: ProductKeyword) =>
            parentKeyword ? f.parentkeyword === parentKeyword : !f.parentkeyword
        const hasMissing = allFields.some(
            (f) =>
                matchesParent(f) &&
                (values[f.keyword] === undefined || values[f.keyword] === null)
        )
        if (!hasMissing) return values

        const enriched = { ...values }
        const sorted = [...allFields].sort(
            (a, b) => (a.keysequence || 0) - (b.keysequence || 0)
        )
        for (const field of sorted) {
            if (
                enriched[field.keyword] !== undefined &&
                enriched[field.keyword] !== null
            )
                continue
            const rawOpts = (config.keywordValues[field.keyword] || []).map(
                (opt) => ({
                    value: opt.keywordvalue,
                    label: opt.keyworddisplay,
                    defaultSelected: opt.defaultselected,
                })
            )
            const def = evaluateDefaultValue(field, rawOpts, enriched)
            if (def !== '') enriched[field.keyword] = def
        }
        return enriched
    }, [config, allFields, values, parentKeyword])
}

/**
 * Persist enriched defaults into the actual form record.
 *
 * useEnrichedValues computes config defaults for display only — they are
 * never written to the underlying form state. Without this hook, fields
 * like INSUREDEMAIL (default "rajesh.sharma@demo.com") appear in the UI
 * but vanish when the form is saved because the repeater record never
 * received the value via onChange.
 *
 * Call this right after useEnrichedValues in every dedicated section
 * component that bypasses DynamicSectionRenderer.
 */
export function usePersistDefaults(
    enrichedValues: Record<string, string>,
    values: Record<string, string>,
    allFields: ProductKeyword[],
    onChange: (keyword: string, value: string) => void,
    parentKeyword: string | null
) {
    const persistedRef = useRef('')

    useEffect(() => {
        if (enrichedValues === values) return
        const toPersist: Array<[string, string]> = []
        for (const field of allFields) {
            const kw = field.keyword
            // Match same parent filter as useEnrichedValues
            if (
                parentKeyword
                    ? field.parentkeyword !== parentKeyword
                    : !!field.parentkeyword
            )
                continue
            if (
                (values[kw] === undefined || values[kw] === null) &&
                enrichedValues[kw] !== undefined &&
                enrichedValues[kw] !== null &&
                enrichedValues[kw] !== ''
            ) {
                toPersist.push([kw, enrichedValues[kw]])
            }
        }
        if (toPersist.length === 0) return
        const fp = toPersist.map(([k, v]) => `${k}=${v}`).join('|')
        if (fp === persistedRef.current) return
        persistedRef.current = fp
        Promise.resolve().then(() => {
            toPersist.forEach(([keyword, value]) => onChange(keyword, value))
        })
    }, [enrichedValues, values, allFields, onChange, parentKeyword])
}
