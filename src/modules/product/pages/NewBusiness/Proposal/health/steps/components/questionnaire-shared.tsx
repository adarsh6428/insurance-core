/**
 * questionnaire-shared — Shared utilities for Health, Family History & Lifestyle sections
 *
 * Extracts common patterns: styles, field parsing, default enrichment, toggle buttons.
 * Each section imports from here instead of duplicating logic.
 */
import React, { useMemo } from 'react'
import { FileText } from 'lucide-react'
import { clsx } from 'clsx'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { ProductKeyword } from '@/services/productConfig'
import { evaluateDefaultValue } from '@/services/productConfig/fieldUtils'
import type { LucideIcon } from 'lucide-react'
import { usePersistDefaults } from './form-field-shared'

// ============ TYPES ============

/** Per-item style: icon badge + active card + sub-question area */
export interface CardStyle {
    icon: LucideIcon
    bg: string // icon badge background
    text: string // icon badge text color
    border: string // active card border
    cardBg: string // row/card background when active
    areaBg: string // sub-questions area background
    areaBorder: string // sub-questions area top border
}

// ============ UTILITIES ============

/** Parse subcaption from field metadata JSONB */
export function getSubcaption(field: ProductKeyword): string | undefined {
    if (!field.metadata) return undefined
    try {
        const meta =
            typeof field.metadata === 'string'
                ? JSON.parse(field.metadata)
                : field.metadata
        return meta?.subcaption || undefined
    } catch {
        return undefined
    }
}

export function isYesValue(val: string | undefined | null): boolean {
    return val === 'Y' || val === 'YES'
}

export function isNoValue(val: string | undefined | null): boolean {
    return val === 'N' || val === 'NO'
}

// ============ HOOK ============

interface QuestionnaireData {
    parentFields: ProductKeyword[]
    allFields: ProductKeyword[]
    childFieldsMap: Map<string, ProductKeyword[]>
    enrichedValues: Record<string, string>
    yesCount: number
}

/**
 * Shared hook: parses section fields, builds parent/child maps,
 * enriches values with config defaults (same as DynamicSectionRenderer).
 */
export function useQuestionnaireData(
    sectionKey: string,
    values: Record<string, string>,
    excludeKeywords?: Set<string>,
    onChange?: (keyword: string, value: string) => void
): QuestionnaireData {
    const { config, getSectionFields, getChildFields } = useProductConfig()

    const { parentFields, allFields, childFieldsMap } = useMemo(() => {
        const all = getSectionFields(sectionKey)
        const parents = all.filter(
            (f) =>
                f.parentkeyword === 'INSUREDDETAILS' &&
                !excludeKeywords?.has(f.keyword)
        )
        const childMap = new Map<string, ProductKeyword[]>()
        parents.forEach((p) => {
            const children = getChildFields(p.keyword)
            if (children.length > 0) childMap.set(p.keyword, children)
        })
        return {
            parentFields: parents,
            allFields: all,
            childFieldsMap: childMap,
        }
    }, [sectionKey, getSectionFields, getChildFields, excludeKeywords])

    const enrichedValues = useMemo(() => {
        if (!config) return values
        const hasMissing = allFields.some(
            (f) => values[f.keyword] === undefined || values[f.keyword] === null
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
    }, [config, allFields, values])

    // Persist enriched defaults so they survive save (reuse shared hook)
    usePersistDefaults(
        enrichedValues,
        values,
        allFields,
        onChange || (() => {}),
        'INSUREDDETAILS'
    )

    const yesCount = useMemo(
        () =>
            parentFields.filter((f) => isYesValue(enrichedValues[f.keyword]))
                .length,
        [parentFields, enrichedValues]
    )

    return { parentFields, allFields, childFieldsMap, enrichedValues, yesCount }
}

// ============ SHARED COMPONENTS ============

interface YesNoButtonsProps {
    keyword: string
    value: string
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
    size?: 'sm' | 'md'
}

/** Reusable Yes/No toggle button pair — reads options from ProductConfig */
export const YesNoButtons: React.FC<YesNoButtonsProps> = ({
    keyword,
    value,
    onChange,
    readOnly = false,
    size = 'sm',
}) => {
    const { getKeywordOptions } = useProductConfig()
    const options = getKeywordOptions(keyword)

    const yesOpt = options.find(
        (o) => o.keywordvalue === 'Y' || o.keywordvalue === 'YES'
    )
    const noOpt = options.find(
        (o) => o.keywordvalue === 'N' || o.keywordvalue === 'NO'
    )

    const isYes = isYesValue(value)
    const isNo = isNoValue(value)
    const btnCls = size === 'md' ? 'px-4 py-1.5 text-sm' : 'px-3 py-1 text-xs'

    return (
        <div
            className="inline-flex gap-1 p-0.5 bg-slate-100/80 dark:bg-slate-900/50 rounded-md"
            role="radiogroup"
        >
            <button
                type="button"
                role="radio"
                aria-checked={isYes}
                disabled={readOnly}
                onClick={() => onChange(keyword, yesOpt?.keywordvalue || 'Y')}
                className={clsx(
                    btnCls,
                    'font-medium rounded transition-all duration-200',
                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-1',
                    isYes
                        ? 'bg-emerald-500 dark:bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                )}
            >
                {yesOpt?.keyworddisplay || 'Yes'}
            </button>
            <button
                type="button"
                role="radio"
                aria-checked={isNo}
                disabled={readOnly}
                onClick={() => onChange(keyword, noOpt?.keywordvalue || 'N')}
                className={clsx(
                    btnCls,
                    'font-medium rounded transition-all duration-200',
                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-1',
                    isNo
                        ? 'bg-rose-500 dark:bg-rose-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                )}
            >
                {noOpt?.keyworddisplay || 'No'}
            </button>
        </div>
    )
}

/** Reusable details textarea with FileText icon */
interface DetailsTextareaProps {
    field: ProductKeyword
    value: string
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
    placeholder?: string
}

export const DetailsTextarea: React.FC<DetailsTextareaProps> = ({
    field,
    value,
    onChange,
    readOnly = false,
    placeholder,
}) => (
    <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            {field.keywordcaption}
        </label>
        <div className="relative">
            <FileText className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <textarea
                value={value}
                onChange={(e) => onChange(field.keyword, e.target.value)}
                placeholder={placeholder}
                disabled={readOnly}
                rows={2}
                className={clsx(
                    'w-full pl-9 pr-3 py-2 text-sm rounded-lg',
                    'border border-slate-200 dark:border-slate-700',
                    'bg-white dark:bg-slate-800/80',
                    'text-slate-800 dark:text-slate-200',
                    'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
                    'disabled:opacity-60 disabled:cursor-not-allowed',
                    'resize-none'
                )}
            />
        </div>
    </div>
)
