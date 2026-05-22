/**
 * InsuredDetailsStep - Product inputs and insured repeater for Health LOB
 *
 * ARCHITECTURE:
 * - Renders PRODUCTINPUTSECTION (sum assured, tenure) via DynamicSectionRenderer
 * - Fetches INSUREDCATEGORY options from API (masterkeywordvalue) to build counters dynamically
 * - Coverage type behavior is derived from DB (COVERAGETYPE keyword value metadata):
 *   - { "FAMILYCOMBO": false } → single member, no counters (e.g., Individual)
 *   - { "FAMILYCOMBO": true } → multiple members, show counters per category (e.g., Family)
 * - Records grouped by INSUREDCATEGORY value, rendered as separate DynamicRepeater sections
 */
import React, { useCallback, useEffect, useMemo } from 'react'
import {
    FileText,
    Users,
    Minus,
    Plus,
    User,
    Baby,
    Heart,
    Lightbulb,
    Info,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    DynamicRepeater,
    REPEATER_COLOR_SCHEMES,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import type {
    RepeaterColorScheme,
    RepeaterRecord,
} from '../../../Shared/components'
import { InlineSelectionField } from '@/components/ui/form-inputs/InlineSelectionField'
import { Tooltip } from '@/components/ui/Tooltip'
import { Badge } from '@/components/ui/Badge'

import { useStepFieldHandler } from '../../../Shared/hooks'
import {
    evaluateDefaultValue,
    type ProductKeywordValue,
} from '@/services/productConfig'
import { formatCurrencyShort } from '@/constants/currency'
import type { HealthFormData } from '@/types'

const PRODUCT_INPUT_SECTION = 'PRODUCTINPUTSECTION'
const INSURED_SECTION = 'INSUREDSECTION'
const INSURED_REPEATER_KW = 'INSUREDDETAILS'
const INSURED_CATEGORY_KEYWORD = 'INSUREDCATEGORY'
const INSURED_RELATIONSHIP_KEYWORD = 'INSUREDRELATIONSHIP'
const INSURED_GENDER_KEYWORD = 'INSUREDGENDER'
const COVERAGE_TYPE_KEYWORD = 'COVERAGETYPE'

/** Patterns to detect Sum Insured fields for PillSelector rendering */
const SUM_INSURED_PATTERN = /sum.?insured|sum.?assured/i
const SUM_INSURED_SUFFIX = /(?:^|_)SI$/i

/** Patterns to detect Plan Variant fields for card rendering */
const PLAN_VARIANT_PATTERN = /plan.?variant|product.?variant/i
const PLAN_VARIANT_SUFFIX = /(?:^|_)VARIANT$/i

/** Patterns to detect Tenure/Policy Term fields for PillSelector rendering */
const TENURE_PATTERN = /tenure|policy.?term/i
const TENURE_SUFFIX = /(?:^|_)PT$/i

/** Patterns to detect Premium Payment Mode fields for PillSelector rendering */
const PAYMENT_MODE_PATTERN = /payment.?mode|premium.?mode|prem.?freq/i
const PAYMENT_MODE_SUFFIX = /(?:^|_)PPM$/i

/** Icon mapping for known category display names (case-insensitive match) */
const CATEGORY_ICONS: Record<
    string,
    React.ComponentType<{ className?: string }>
> = {
    ADULT: User,
    CHILD: Baby,
    PARENT: Heart,
}

/** Color scheme per category for themed member cards */
const CATEGORY_COLOR_SCHEMES: Record<string, RepeaterColorScheme> = {
    ADULT: REPEATER_COLOR_SCHEMES[0], // primary (blue)
    CHILD: REPEATER_COLOR_SCHEMES[2] || REPEATER_COLOR_SCHEMES[0], // secondary (purple)
    PARENT: {
        bg: 'bg-emerald-50 dark:bg-slate-800',
        border: 'border-emerald-200 dark:border-emerald-700',
        text: 'text-emerald-700 dark:text-emerald-300',
        badgeBg: 'bg-emerald-100 dark:bg-emerald-800',
    },
}

// ─── Variant Comparison Table (Item 12) ─────────────────────────────────────

interface VariantComparisonProps {
    variants: Array<{
        value: string
        label: string
        description?: string
        features?: string[]
    }>
    selectedValue: string
    t: (key: string, fallback: string) => string
}

const VariantComparisonTable: React.FC<VariantComparisonProps> = ({
    variants,
    selectedValue,
    t,
}) => {
    // Collect all unique features across variants
    const allFeatures = useMemo(() => {
        const featureSet = new Set<string>()
        variants.forEach((v) => v.features?.forEach((f) => featureSet.add(f)))
        return Array.from(featureSet)
    }, [variants])

    if (allFeatures.length === 0) return null

    return (
        <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-xs">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800">
                            <th className="text-left px-3 py-2 font-semibold text-slate-600 dark:text-slate-400 min-w-[120px]">
                                {t('quote.health.features', 'Features')}
                            </th>
                            {variants.map((v) => (
                                <th
                                    key={v.value}
                                    className={`text-center px-3 py-2 font-semibold min-w-[80px] transition-colors duration-200 ${
                                        v.value === selectedValue
                                            ? 'text-primary-700 dark:text-primary-300 bg-primary-50/50 dark:bg-primary-900/20'
                                            : 'text-slate-600 dark:text-slate-400'
                                    }`}
                                >
                                    {v.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {allFeatures.map((feature, idx) => (
                            <tr
                                key={feature}
                                className={
                                    idx % 2 === 0
                                        ? 'bg-white dark:bg-slate-900/30'
                                        : 'bg-slate-50/50 dark:bg-slate-800/50'
                                }
                            >
                                <td className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
                                    {feature}
                                </td>
                                {variants.map((v) => {
                                    const has =
                                        v.features?.includes(feature) ?? false
                                    const isSelected = v.value === selectedValue
                                    return (
                                        <td
                                            key={v.value}
                                            className={`text-center px-3 py-1.5 transition-colors duration-200 ${
                                                isSelected
                                                    ? 'bg-primary-50/30 dark:bg-primary-900/10'
                                                    : ''
                                            }`}
                                        >
                                            {has ? (
                                                <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-900/40">
                                                    <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">
                                                        ✓
                                                    </span>
                                                </span>
                                            ) : (
                                                <span className="text-slate-300 dark:text-slate-600">
                                                    –
                                                </span>
                                            )}
                                        </td>
                                    )
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

/** Resolved category from insuredcategory config + masterkeywordvalue display */
interface InsuredCategory {
    value: string // category code: 'A', 'C', 'P'
    label: string // display: 'ADULT', 'CHILD', 'PARENT'
    icon: React.ComponentType<{ className?: string }>
    minCount: number
    maxCount: number
}

interface InsuredDetailsStepProps {
    formData: HealthFormData
    updateFormData: (updates: Partial<HealthFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const InsuredDetailsStep: React.FC<InsuredDetailsStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const {
        config,
        getSectionFields,
        getRepeaterChildFields,
        getFilteredKeywordOptions,
        getDynamicKeywordOptions,
        getKeywordOptions,
        usesDatasource,
        getInsuredCategories,
        checkFieldVisibility,
    } = useProductConfig()

    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    // Stable callback for repeater child field visibility — evaluates keydependency against parent form values
    const isFieldVisible = useCallback(
        (keyword: string) =>
            checkFieldVisibility(
                keyword,
                formData as unknown as Record<string, string>
            ),
        [checkFieldVisibility, formData]
    )

    // Coverage type from step 1
    const coverageType = (
        ((formData as Record<string, unknown>)[
            COVERAGE_TYPE_KEYWORD
        ] as string) || ''
    ).toUpperCase()

    // Derive "is family" from COVERAGETYPE keyword value metadata: { "FAMILYCOMBO": true }
    const isMultiMember = useMemo(() => {
        if (!coverageType) return false
        const coverageTypeOptions = getKeywordOptions(COVERAGE_TYPE_KEYWORD)
        const selected = coverageTypeOptions.find(
            (opt) => opt.keywordvalue.toUpperCase() === coverageType
        )
        if (!selected?.metadata) return false
        try {
            const meta =
                typeof selected.metadata === 'string'
                    ? JSON.parse(selected.metadata)
                    : selected.metadata
            return meta.FAMILYCOMBO === true
        } catch {
            return false
        }
    }, [coverageType, getKeywordOptions])

    // Build categories from productkeywordvalue (order + labels) enriched with insuredcategory (min/max)
    const categories: InsuredCategory[] = useMemo(() => {
        if (!coverageType) return []

        // Primary source: productkeywordvalue for INSUREDCATEGORY (order + display labels)
        const opts = usesDatasource(INSURED_CATEGORY_KEYWORD)
            ? getDynamicKeywordOptions(INSURED_CATEGORY_KEYWORD, values)
            : getKeywordOptions(INSURED_CATEGORY_KEYWORD)
        if (opts.length === 0) return []

        // Secondary source: insuredcategory config for min/max per coverage type
        const categoryConfigs = getInsuredCategories(coverageType)
        const configMap = new Map(
            categoryConfigs.map((ic) => [ic.category, ic])
        )

        return opts.map((opt) => {
            const ic = configMap.get(opt.keywordvalue)
            const label = opt.keyworddisplay || opt.keywordvalue
            return {
                value: opt.keywordvalue,
                label,
                icon: CATEGORY_ICONS[label.toUpperCase()] || User,
                minCount: ic?.mincount ?? 0,
                maxCount: ic?.maxcount ?? 10,
            }
        })
    }, [
        coverageType,
        getInsuredCategories,
        usesDatasource,
        getDynamicKeywordOptions,
        getKeywordOptions,
        values,
    ])

    // Get repeater field definition and child fields
    const repeaterField = useMemo(() => {
        const fields = getSectionFields(INSURED_SECTION, {
            excludeRepeaters: false,
        })
        return fields.find(
            (f) =>
                f.keyword === INSURED_REPEATER_KW &&
                f.keywordtype === 'Repeater'
        )
    }, [getSectionFields])

    // Exclude INSUREDCATEGORY — category is implicit from the section grouping
    const childFields = useMemo(
        () =>
            repeaterField
                ? getRepeaterChildFields(repeaterField.keyword).filter(
                      (f) => f.keyword !== INSURED_CATEGORY_KEYWORD
                  )
                : [],
        [repeaterField, getRepeaterChildFields]
    )

    // Current repeater records
    const records: RepeaterRecord[] =
        formData.repeaters?.[INSURED_REPEATER_KW] || []

    // Base options getter (dependency-filtered)
    const getBaseOptions = useCallback(
        (keyword: string) => {
            if (usesDatasource(keyword)) {
                return getDynamicKeywordOptions(keyword, values)
            }
            return getFilteredKeywordOptions(keyword, values)
        },
        [
            usesDatasource,
            getDynamicKeywordOptions,
            getFilteredKeywordOptions,
            values,
        ]
    )

    /**
     * Filter keyword value options by parsed metadata fields.
     * Metadata JSON on productkeywordvalue can contain filter criteria like:
     *   { "category": "Adult", "coveragetype": "INFI", ... }
     * A null value in metadata means "no constraint" (matches all).
     */
    const filterOptionsByMetadata = useCallback(
        (
            options: ProductKeywordValue[],
            context: { category?: string; coveragetype?: string }
        ) => {
            return options.filter((opt) => {
                if (!opt.metadata) return true
                try {
                    const meta = JSON.parse(opt.metadata as string)
                    if (
                        meta.category != null &&
                        context.category &&
                        meta.category.toLowerCase() !==
                            context.category.toLowerCase()
                    )
                        return false
                    if (meta.coveragetype != null && context.coveragetype) {
                        const allowed = (meta.coveragetype as string)
                            .split(',')
                            .map((s: string) => s.trim().toLowerCase())
                        if (
                            !allowed.includes(
                                context.coveragetype.toLowerCase()
                            )
                        )
                            return false
                    }
                    return true
                } catch {
                    return true
                }
            })
        },
        []
    )

    // Pre-compute cross-relationship exclusion map per category:
    // For each category, maps recordId → Set of excluded relationship codes
    const crossExclusionMap = useMemo(() => {
        const map = new Map<string, Map<string, Set<string>>>()
        for (const cat of categories) {
            const catRecords = records.filter(
                (r) => r[INSURED_CATEGORY_KEYWORD] === cat.value
            )
            // Get all relationship options for this category (for metadata lookup)
            const context = { category: cat.value, coveragetype: coverageType }
            const baseOpts = getBaseOptions(INSURED_RELATIONSHIP_KEYWORD)
            const allRelOpts = filterOptionsByMetadata(baseOpts, context)

            const perRecord = new Map<string, Set<string>>()
            for (const current of catRecords) {
                const excluded = new Set<string>()
                for (const sibling of catRecords) {
                    if (sibling.id === current.id) continue
                    const rel = sibling[INSURED_RELATIONSHIP_KEYWORD] as
                        | string
                        | undefined
                    if (!rel) continue
                    const relOpt = allRelOpts.find(
                        (o) => o.keywordvalue === rel
                    )
                    if (!relOpt?.metadata) continue
                    try {
                        const meta =
                            typeof relOpt.metadata === 'string'
                                ? JSON.parse(relOpt.metadata)
                                : relOpt.metadata
                        if (meta.crossrelationship) {
                            const crossCodes = (
                                meta.crossrelationship as string
                            )
                                .split(',')
                                .map((s: string) => s.trim())
                            crossCodes.forEach((c) => excluded.add(c))
                        }
                    } catch {
                        /* ignore */
                    }
                }
                perRecord.set(current.id, excluded)
            }
            map.set(cat.value, perRecord)
        }
        return map
    }, [
        categories,
        records,
        getBaseOptions,
        filterOptionsByMetadata,
        coverageType,
    ])

    // Pre-build options getter per category — each DynamicRepeater gets its own filtered getter
    // Uses pre-computed crossExclusionMap for per-record relationship filtering
    const categoryOptionsGetters = useMemo(() => {
        const map = new Map<
            string,
            (keyword: string, record?: RepeaterRecord) => ProductKeywordValue[]
        >()
        for (const cat of categories) {
            const context = { category: cat.value, coveragetype: coverageType }
            const catExclusions = crossExclusionMap.get(cat.value)
            map.set(cat.value, (keyword: string, record?: RepeaterRecord) => {
                const opts = getBaseOptions(keyword)
                const filtered = filterOptionsByMetadata(opts, context)

                // Format Sum Insured display values (e.g., "1000000" → "₹10L")
                const isSumInsured =
                    SUM_INSURED_PATTERN.test(keyword) ||
                    SUM_INSURED_SUFFIX.test(keyword)
                const formatted = isSumInsured
                    ? filtered.map((o) => {
                          const numVal = Number(o.keywordvalue)
                          if (
                              !isNaN(numVal) &&
                              numVal > 0 &&
                              /^\d+$/.test(o.keyworddisplay || '')
                          ) {
                              return {
                                  ...o,
                                  keyworddisplay: formatCurrencyShort(
                                      o.keywordvalue
                                  ),
                              }
                          }
                          return o
                      })
                    : filtered

                if (
                    keyword === INSURED_RELATIONSHIP_KEYWORD &&
                    record?.id &&
                    catExclusions
                ) {
                    const excluded = catExclusions.get(record.id)
                    if (excluded && excluded.size > 0) {
                        return formatted.filter(
                            (o) => !excluded.has(o.keywordvalue)
                        )
                    }
                }
                return formatted
            })
        }
        return map
    }, [
        categories,
        getBaseOptions,
        filterOptionsByMetadata,
        coverageType,
        crossExclusionMap,
    ])

    // Create a new record with category pre-filled
    const createRecord = useCallback(
        (categoryValue: string): RepeaterRecord => {
            const record: RepeaterRecord = {
                id: `${categoryValue}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                [INSURED_CATEGORY_KEYWORD]: categoryValue,
            }
            // Evaluate default values from child field configs
            const workingValues: Record<string, string> = {}
            for (const field of childFields) {
                const rawOpts = getBaseOptions(field.keyword)
                const mappedOpts = rawOpts.map((opt) => ({
                    value: opt.keywordvalue,
                    label: opt.keyworddisplay,
                    defaultSelected: (opt as ProductKeywordValue)
                        .defaultselected,
                }))
                const defaultVal = evaluateDefaultValue(
                    field,
                    mappedOpts,
                    workingValues
                )
                if (defaultVal !== '') {
                    record[field.keyword] = defaultVal
                    workingValues[field.keyword] = defaultVal
                }
            }
            return record
        },
        [childFields, getBaseOptions]
    )

    // Update repeater records in formData
    const setRecords = useCallback(
        (newRecords: RepeaterRecord[]) => {
            updateFormData({
                repeaters: {
                    ...formData.repeaters,
                    [INSURED_REPEATER_KW]: newRecords,
                },
            } as Partial<HealthFormData>)
        },
        [formData.repeaters, updateFormData]
    )

    // Auto-initialize: create minCount records per category (driven by DB insuredcategory)
    useEffect(() => {
        if (!coverageType || !repeaterField || categories.length === 0) return
        if (records.length === 0) {
            const initial: RepeaterRecord[] = []
            for (const cat of categories) {
                for (let i = 0; i < cat.minCount; i++) {
                    initial.push(createRecord(cat.value))
                }
            }
            // Ensure at least 1 record exists (fallback if all minCounts are 0)
            if (initial.length === 0 && categories.length > 0) {
                initial.push(createRecord(categories[0].value))
            }
            setRecords(initial)
        }
    }, [coverageType, repeaterField, categories.length]) // eslint-disable-line react-hooks/exhaustive-deps

    // When switching to single-member coverage type, trim records to match DB limits
    useEffect(() => {
        if (!coverageType || categories.length === 0) return
        if (!isMultiMember && records.length > 1) {
            // Keep only 1 record of the first category (DB-enforced via minCount/maxCount)
            const firstCategoryValue = categories[0].value
            const firstMatch = records.find(
                (r) => r[INSURED_CATEGORY_KEYWORD] === firstCategoryValue
            )
            setRecords(
                firstMatch ? [firstMatch] : [createRecord(firstCategoryValue)]
            )
        }
    }, [isMultiMember, coverageType]) // eslint-disable-line react-hooks/exhaustive-deps

    // Handle counter change for a category
    const handleCountChange = useCallback(
        (categoryValue: string, delta: number) => {
            if (readOnly) return
            const category = categories.find((c) => c.value === categoryValue)
            if (!category) return

            const categoryRecords = records.filter(
                (r) => r[INSURED_CATEGORY_KEYWORD] === categoryValue
            )
            const newCount = categoryRecords.length + delta
            if (newCount < category.minCount || newCount > category.maxCount)
                return

            let updatedCategory: RepeaterRecord[]
            if (delta > 0) {
                updatedCategory = [
                    ...categoryRecords,
                    createRecord(categoryValue),
                ]
            } else {
                updatedCategory = categoryRecords.slice(0, -1)
            }

            // Rebuild records in category order
            const newRecords: RepeaterRecord[] = []
            for (const cat of categories) {
                if (cat.value === categoryValue) {
                    newRecords.push(...updatedCategory)
                } else {
                    newRecords.push(
                        ...records.filter(
                            (r) => r[INSURED_CATEGORY_KEYWORD] === cat.value
                        )
                    )
                }
            }
            setRecords(newRecords)
        },
        [readOnly, records, categories, createRecord, setRecords]
    )

    // Get records for a specific category
    const getRecordsForCategory = useCallback(
        (categoryValue: string) =>
            records.filter(
                (r) => r[INSURED_CATEGORY_KEYWORD] === categoryValue
            ),
        [records]
    )

    // Auto-fill INSUREDGENDER from INSUREDRELATIONSHIP metadata when relationship changes
    const applyRelationshipGender = useCallback(
        (
            categoryValue: string,
            newCategoryRecords: RepeaterRecord[]
        ): RepeaterRecord[] => {
            const getOpts =
                categoryOptionsGetters.get(categoryValue) || getBaseOptions
            const relationshipOpts = getOpts(INSURED_RELATIONSHIP_KEYWORD) // no record → no cross-exclusion filter
            if (relationshipOpts.length === 0) return newCategoryRecords

            const oldCategoryRecords = records.filter(
                (r) => r[INSURED_CATEGORY_KEYWORD] === categoryValue
            )
            const oldMap = new Map(oldCategoryRecords.map((r) => [r.id, r]))

            return newCategoryRecords.map((rec) => {
                const oldRec = oldMap.get(rec.id)
                const relationshipChanged =
                    rec[INSURED_RELATIONSHIP_KEYWORD] !==
                    oldRec?.[INSURED_RELATIONSHIP_KEYWORD]
                if (!relationshipChanged) return rec

                const selected = relationshipOpts.find(
                    (o) => o.keywordvalue === rec[INSURED_RELATIONSHIP_KEYWORD]
                )
                if (!selected?.metadata) return rec
                try {
                    const meta =
                        typeof selected.metadata === 'string'
                            ? JSON.parse(selected.metadata)
                            : selected.metadata
                    if (meta.gender) {
                        return { ...rec, [INSURED_GENDER_KEYWORD]: meta.gender }
                    }
                } catch {
                    /* ignore */
                }
                return rec
            })
        },
        [categoryOptionsGetters, getBaseOptions, records]
    )

    // Handle grouped repeater changes — merge back preserving category order
    const handleCategoryRecordsChange = useCallback(
        (categoryValue: string, newCategoryRecords: RepeaterRecord[]) => {
            const enriched = applyRelationshipGender(
                categoryValue,
                newCategoryRecords
            )
            const newRecords: RepeaterRecord[] = []
            for (const cat of categories) {
                if (cat.value === categoryValue) {
                    newRecords.push(...enriched)
                } else {
                    newRecords.push(
                        ...records.filter(
                            (r) => r[INSURED_CATEGORY_KEYWORD] === cat.value
                        )
                    )
                }
            }
            setRecords(newRecords)
        },
        [categories, records, setRecords, applyRelationshipGender]
    )

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    const productInputFields = getSectionFields(PRODUCT_INPUT_SECTION)

    // Detect Sum Insured field for PillSelector rendering
    // Matches keywords like SUMINSURED, PR_SI, SI, etc.
    // Respects keydependency: hidden when dependency rules dictate (e.g., PR_SI hidden for INFI coverage type)
    const sumInsuredField = useMemo(
        () =>
            productInputFields.find(
                (f) =>
                    (SUM_INSURED_PATTERN.test(f.keyword) ||
                        SUM_INSURED_SUFFIX.test(f.keyword)) &&
                    isFieldVisible(f.keyword)
            ),
        [productInputFields, isFieldVisible]
    )

    // Detect Plan Variant field for card rendering
    // Matches keywords like PLANVARIANT, PR_VARIANT, etc.
    const planVariantField = useMemo(
        () =>
            productInputFields.find(
                (f) =>
                    (PLAN_VARIANT_PATTERN.test(f.keyword) ||
                        PLAN_VARIANT_SUFFIX.test(f.keyword)) &&
                    isFieldVisible(f.keyword)
            ),
        [productInputFields, isFieldVisible]
    )

    // Detect Tenure/Policy Term field for PillSelector rendering
    // Matches keywords like PR_PT, TENURE, POLICYTERM, etc.
    const tenureField = useMemo(
        () =>
            productInputFields.find(
                (f) =>
                    (TENURE_PATTERN.test(f.keyword) ||
                        TENURE_SUFFIX.test(f.keyword)) &&
                    isFieldVisible(f.keyword)
            ),
        [productInputFields, isFieldVisible]
    )

    // Detect Premium Payment Mode field for PillSelector rendering
    // Matches keywords like PREMIUMPAYMENTMODE, PR_PPM, PAYMENTMODE, etc.
    const paymentModeField = useMemo(
        () =>
            productInputFields.find(
                (f) =>
                    (PAYMENT_MODE_PATTERN.test(f.keyword) ||
                        PAYMENT_MODE_SUFFIX.test(f.keyword)) &&
                    isFieldVisible(f.keyword)
            ),
        [productInputFields, isFieldVisible]
    )

    // Keywords to exclude from the standard grid (rendered via custom components above)
    const excludeFromGrid = useMemo(() => {
        const excluded: string[] = []
        if (sumInsuredField) excluded.push(sumInsuredField.keyword)
        if (planVariantField) excluded.push(planVariantField.keyword)
        if (tenureField) excluded.push(tenureField.keyword)
        if (paymentModeField) excluded.push(paymentModeField.keyword)
        return excluded
    }, [sumInsuredField, planVariantField, tenureField, paymentModeField])

    // Clear values of extracted fields when they become hidden via keydependency.
    // DynamicSectionRenderer.stableOnChange normally handles this, but extracted fields
    // bypass that — and the controlling field (COVERAGETYPE) changes on a different step.
    // Depends on coverageType (the actual trigger) rather than isFieldVisible (unstable ref).
    // Batches all clears into a single updateFormData call to avoid N sequential re-renders.
    // Intentionally omitting: productInputFields (static), values (would loop), updateFormData (stable)
    useEffect(() => {
        const clears: Partial<HealthFormData> = {}
        productInputFields
            .filter(
                (f) =>
                    (SUM_INSURED_PATTERN.test(f.keyword) ||
                        SUM_INSURED_SUFFIX.test(f.keyword) ||
                        PLAN_VARIANT_PATTERN.test(f.keyword) ||
                        PLAN_VARIANT_SUFFIX.test(f.keyword) ||
                        TENURE_PATTERN.test(f.keyword) ||
                        TENURE_SUFFIX.test(f.keyword) ||
                        PAYMENT_MODE_PATTERN.test(f.keyword) ||
                        PAYMENT_MODE_SUFFIX.test(f.keyword)) &&
                    !isFieldVisible(f.keyword)
            )
            .forEach((f) => {
                if (values[f.keyword]) {
                    ;(clears as Record<string, unknown>)[f.keyword] = ''
                }
            })
        if (Object.keys(clears).length > 0) {
            updateFormData(clears)
        }
    }, [coverageType]) // eslint-disable-line react-hooks/exhaustive-deps

    // Sum Insured options formatted for pills
    const sumInsuredOptions = useMemo(() => {
        if (!sumInsuredField) return []
        const opts = usesDatasource(sumInsuredField.keyword)
            ? getDynamicKeywordOptions(sumInsuredField.keyword, values)
            : getKeywordOptions(sumInsuredField.keyword)
        return opts.map((kv) => ({
            value: kv.keywordvalue,
            label: formatCurrencyShort(kv.keywordvalue),
        }))
    }, [
        sumInsuredField,
        usesDatasource,
        getDynamicKeywordOptions,
        getKeywordOptions,
        values,
    ])

    // Plan Variant options for cards
    const planVariantOptions = useMemo(() => {
        if (!planVariantField) return []
        const opts = usesDatasource(planVariantField.keyword)
            ? getDynamicKeywordOptions(planVariantField.keyword, values)
            : getKeywordOptions(planVariantField.keyword)
        return opts.map((kv) => {
            let features: string[] = []
            if (kv.metadata) {
                try {
                    const meta =
                        typeof kv.metadata === 'string'
                            ? JSON.parse(kv.metadata)
                            : kv.metadata
                    features = meta.features || []
                } catch {
                    /* ignore */
                }
            }
            return {
                value: kv.keywordvalue,
                label: kv.keyworddisplay || kv.keywordvalue,
                description:
                    ((kv as Record<string, unknown>)
                        .keywordvaluecaption as string) || '',
                features,
            }
        })
    }, [
        planVariantField,
        usesDatasource,
        getDynamicKeywordOptions,
        getKeywordOptions,
        values,
    ])

    // Tenure options for pills
    const tenureOptions = useMemo(() => {
        if (!tenureField) return []
        const opts = usesDatasource(tenureField.keyword)
            ? getDynamicKeywordOptions(tenureField.keyword, values)
            : getKeywordOptions(tenureField.keyword)
        return opts.map((kv) => ({
            value: kv.keywordvalue,
            label: kv.keyworddisplay || kv.keywordvalue,
        }))
    }, [
        tenureField,
        usesDatasource,
        getDynamicKeywordOptions,
        getKeywordOptions,
        values,
    ])

    // Payment Mode options for pills
    const paymentModeOptions = useMemo(() => {
        if (!paymentModeField) return []
        const opts = usesDatasource(paymentModeField.keyword)
            ? getDynamicKeywordOptions(paymentModeField.keyword, values)
            : getKeywordOptions(paymentModeField.keyword)
        return opts.map((kv) => ({
            value: kv.keywordvalue,
            label: kv.keyworddisplay || kv.keywordvalue,
        }))
    }, [
        paymentModeField,
        usesDatasource,
        getDynamicKeywordOptions,
        getKeywordOptions,
        values,
    ])

    // Check if there are remaining fields after excluding custom-rendered ones
    const hasRemainingFields =
        productInputFields.length > excludeFromGrid.length

    return (
        <div className="space-y-4">
            <StepHeader
                title={t(
                    'quote.health.insuredDetails.title',
                    'Policy & Insured Details'
                )}
                subtitle={t(
                    'quote.health.insuredDetails.subtitle',
                    'Enter sum assured, tenure, and insured member details'
                )}
            />

            {/* Product Inputs - Sum Assured, Tenure, Plan Variant */}
            <Section
                title={t(
                    'quote.health.insuredDetails.productInputs',
                    'Policy Details'
                )}
                icon={<FileText className="w-5 h-5" />}
                iconColor="text-blue-600 dark:text-blue-400"
            >
                <div className="space-y-4">
                    {/* Sum Insured as horizontal pills + smart suggestion */}
                    {sumInsuredField && sumInsuredOptions.length > 0 && (
                        <div>
                            <InlineSelectionField
                                variant="pills"
                                label={
                                    <span className="inline-flex items-center gap-1.5">
                                        {sumInsuredField.keywordcaption}
                                        {sumInsuredField.metadata && (
                                            <Tooltip
                                                content={
                                                    sumInsuredField.metadata
                                                }
                                                position="right"
                                                maxWidth={300}
                                            >
                                                <Info className="w-3 h-3 text-slate-400 dark:text-slate-500 hover:text-primary-500 dark:hover:text-primary-400 cursor-help transition-colors" />
                                            </Tooltip>
                                        )}
                                    </span>
                                }
                                options={sumInsuredOptions.map((opt, idx) => ({
                                    ...opt,
                                    // Mark default value as "Popular" (Item 11)
                                    badge:
                                        sumInsuredField.defaultvalue &&
                                        opt.value ===
                                            sumInsuredField.defaultvalue
                                            ? t('common.popular', 'Popular')
                                            : undefined,
                                }))}
                                value={values[sumInsuredField.keyword] || ''}
                                onChange={(val) =>
                                    handleFieldChange(
                                        sumInsuredField.keyword,
                                        val
                                    )
                                }
                                error={errorFields?.has(
                                    sumInsuredField.keyword
                                )}
                                readOnly={readOnly}
                                required={sumInsuredField.ismandatory}
                            />
                            {/* Smart suggestion (Item 15) */}
                            {!values[sumInsuredField.keyword] && !readOnly && (
                                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                                    <Lightbulb className="w-3 h-3 shrink-0" />
                                    {t(
                                        'quote.health.sumInsured.suggestion',
                                        'For a family, we recommend at least ₹10 Lakhs coverage'
                                    )}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Plan Variant + Tenure + Payment Mode row */}
                    {(planVariantField || tenureField || paymentModeField) && (
                        <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
                            {/* Plan Variant as segmented toggle */}
                            {planVariantField &&
                                planVariantOptions.length > 0 && (
                                    <InlineSelectionField
                                        variant="segmented"
                                        label={planVariantField.keywordcaption}
                                        options={planVariantOptions}
                                        value={
                                            values[planVariantField.keyword] ||
                                            ''
                                        }
                                        onChange={(val) =>
                                            handleFieldChange(
                                                planVariantField.keyword,
                                                val
                                            )
                                        }
                                        error={errorFields?.has(
                                            planVariantField.keyword
                                        )}
                                        readOnly={readOnly}
                                    />
                                )}

                            {/* Tenure as pills */}
                            {tenureField && tenureOptions.length > 0 && (
                                <InlineSelectionField
                                    variant="pills"
                                    label={tenureField.keywordcaption}
                                    options={tenureOptions}
                                    value={values[tenureField.keyword] || ''}
                                    onChange={(val) =>
                                        handleFieldChange(
                                            tenureField.keyword,
                                            val
                                        )
                                    }
                                    error={errorFields?.has(
                                        tenureField.keyword
                                    )}
                                    readOnly={readOnly}
                                    required={tenureField.ismandatory}
                                />
                            )}

                            {/* Premium Payment Mode as pills */}
                            {paymentModeField &&
                                paymentModeOptions.length > 0 && (
                                    <InlineSelectionField
                                        variant="pills"
                                        label={paymentModeField.keywordcaption}
                                        options={paymentModeOptions}
                                        value={
                                            values[paymentModeField.keyword] ||
                                            ''
                                        }
                                        onChange={(val) =>
                                            handleFieldChange(
                                                paymentModeField.keyword,
                                                val
                                            )
                                        }
                                        error={errorFields?.has(
                                            paymentModeField.keyword
                                        )}
                                        readOnly={readOnly}
                                        required={paymentModeField.ismandatory}
                                    />
                                )}
                        </div>
                    )}

                    {/* Variant Comparison Mini-Table (Item 12) — shows feature differences */}
                    {planVariantField &&
                        planVariantOptions.length > 1 &&
                        planVariantOptions.some(
                            (pv) => pv.features && pv.features.length > 0
                        ) && (
                            <VariantComparisonTable
                                variants={planVariantOptions}
                                selectedValue={
                                    values[planVariantField.keyword] || ''
                                }
                                t={t}
                            />
                        )}

                    {/* Remaining fields in standard grid */}
                    {hasRemainingFields ? (
                        <DynamicSectionRenderer
                            sections={PRODUCT_INPUT_SECTION}
                            values={values}
                            onChange={handleFieldChange}
                            columns={4}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            excludeKeywords={excludeFromGrid}
                        />
                    ) : productInputFields.length === 0 ? (
                        <div className="text-center py-6 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg">
                            <p>
                                {t(
                                    'quote.health.insuredDetails.noProductFields',
                                    'No product input fields configured.'
                                )}
                            </p>
                        </div>
                    ) : null}
                </div>
            </Section>

            {/* Members To Be Insured — counter section (family only) */}
            {isMultiMember && categories.length > 0 && (
                <Section
                    title={t(
                        'quote.health.insuredDetails.membersToInsure',
                        'Members To Be Insured'
                    )}
                    icon={<Users className="w-5 h-5" />}
                    iconColor="text-emerald-600 dark:text-emerald-400"
                >
                    <div
                        className={`grid grid-cols-1 ${categories.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}
                    >
                        {categories.map((cat) => {
                            const Icon = cat.icon
                            return (
                                <CounterControl
                                    key={cat.value}
                                    icon={<Icon className="w-5 h-5" />}
                                    label={t(
                                        `quote.health.insuredDetails.${cat.label.toLowerCase()}Count`,
                                        `No. of ${cat.label} to be insured`
                                    )}
                                    count={
                                        getRecordsForCategory(cat.value).length
                                    }
                                    minCount={cat.minCount}
                                    maxCount={cat.maxCount}
                                    onDecrement={() =>
                                        handleCountChange(cat.value, -1)
                                    }
                                    onIncrement={() =>
                                        handleCountChange(cat.value, 1)
                                    }
                                    readOnly={readOnly}
                                />
                            )
                        })}
                    </div>
                </Section>
            )}

            {/* Insured Details — grouped by category */}
            {repeaterField && childFields.length > 0 && (
                <Section
                    title={t(
                        'quote.health.insuredDetails.insuredMembers',
                        'Insured Details'
                    )}
                    icon={<Users className="w-5 h-5" />}
                    iconColor="text-primary-600 dark:text-primary-400"
                >
                    <div className="space-y-6">
                        {categories.map((cat) => {
                            const catRecords = getRecordsForCategory(cat.value)
                            if (catRecords.length === 0) return null
                            const Icon = cat.icon

                            const scheme =
                                CATEGORY_COLOR_SCHEMES[
                                    cat.label.toUpperCase()
                                ] || REPEATER_COLOR_SCHEMES[0]

                            return (
                                <div key={cat.value}>
                                    {/* Category header (only for family with multiple categories visible) */}
                                    {isMultiMember && (
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                                                <Icon className="w-4 h-4 text-primary-500 dark:text-primary-400" />
                                                {t(
                                                    `quote.health.insuredDetails.${cat.label.toLowerCase()}Section`,
                                                    cat.label
                                                )}
                                            </h4>
                                            <Badge variant="info" size="xs">
                                                {catRecords.length}{' '}
                                                {catRecords.length === 1
                                                    ? t(
                                                          'common.member',
                                                          'member'
                                                      )
                                                    : t(
                                                          'common.members',
                                                          'members'
                                                      )}
                                            </Badge>
                                        </div>
                                    )}
                                    <DynamicRepeater
                                        repeaterField={repeaterField}
                                        childFields={childFields}
                                        records={catRecords}
                                        onRecordsChange={(newRecords) =>
                                            handleCategoryRecordsChange(
                                                cat.value,
                                                newRecords
                                            )
                                        }
                                        getOptions={
                                            categoryOptionsGetters.get(
                                                cat.value
                                            ) || getBaseOptions
                                        }
                                        isFieldVisible={isFieldVisible}
                                        recordLabel={
                                            isMultiMember
                                                ? t(
                                                      `quote.health.insuredDetails.${cat.label.toLowerCase()}`,
                                                      cat.label
                                                  )
                                                : t(
                                                      'quote.health.insuredDetails.insured',
                                                      'Insured'
                                                  )
                                        }
                                        colorScheme={scheme}
                                        readOnly={readOnly}
                                        errorFields={errorFields}
                                        hideControls={true}
                                        allowEmpty={true}
                                        collapsibleRecords={
                                            catRecords.length > 1
                                        }
                                    />
                                </div>
                            )
                        })}
                    </div>
                </Section>
            )}

            {/* Policy Summary — appears when key fields are filled (like ENGR's Period Summary) */}
            {(values[sumInsuredField?.keyword || ''] || records.length > 0) && (
                <div className="bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-slate-600 rounded-xl p-4 overflow-hidden">
                    <h4 className="font-medium text-primary-800 dark:text-primary-200 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        {t(
                            'quote.health.insuredDetails.policySummary',
                            'Policy Summary'
                        )}
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 text-sm">
                        {/* Coverage Type */}
                        {coverageType && (
                            <div className="min-w-0">
                                <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                    {t(
                                        'quote.health.coverageType',
                                        'Coverage Type'
                                    )}
                                </span>
                                <p className="font-medium dark:text-slate-200 truncate">
                                    {(() => {
                                        const opts = getKeywordOptions(
                                            COVERAGE_TYPE_KEYWORD
                                        )
                                        return (
                                            opts.find(
                                                (o) =>
                                                    o.keywordvalue.toUpperCase() ===
                                                    coverageType
                                            )?.keyworddisplay || coverageType
                                        )
                                    })()}
                                </p>
                            </div>
                        )}
                        {/* Sum Insured */}
                        {sumInsuredField && values[sumInsuredField.keyword] && (
                            <div className="min-w-0">
                                <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                    {sumInsuredField.keywordcaption ||
                                        t(
                                            'quote.health.sumInsured',
                                            'Sum Insured'
                                        )}
                                </span>
                                <p className="font-medium text-primary-700 dark:text-primary-300 truncate">
                                    {formatCurrencyShort(
                                        values[sumInsuredField.keyword]
                                    )}
                                </p>
                            </div>
                        )}
                        {/* Plan Variant */}
                        {planVariantField &&
                            values[planVariantField.keyword] && (
                                <div className="min-w-0">
                                    <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                        {planVariantField.keywordcaption ||
                                            t(
                                                'quote.health.planVariant',
                                                'Plan Variant'
                                            )}
                                    </span>
                                    <p className="font-medium dark:text-slate-200 truncate">
                                        {(() => {
                                            const opts = planVariantField
                                                ? usesDatasource(
                                                      planVariantField.keyword
                                                  )
                                                    ? getDynamicKeywordOptions(
                                                          planVariantField.keyword,
                                                          values
                                                      )
                                                    : getKeywordOptions(
                                                          planVariantField.keyword
                                                      )
                                                : []
                                            return (
                                                opts.find(
                                                    (o) =>
                                                        o.keywordvalue ===
                                                        values[
                                                            planVariantField!
                                                                .keyword
                                                        ]
                                                )?.keyworddisplay ||
                                                values[
                                                    planVariantField!.keyword
                                                ]
                                            )
                                        })()}
                                    </p>
                                </div>
                            )}
                        {/* Total Members */}
                        {records.length > 0 && (
                            <div className="min-w-0">
                                <span className="text-slate-500 dark:text-slate-400 text-xs block truncate">
                                    {t(
                                        'quote.health.insuredDetails.totalMembers',
                                        'Total Members'
                                    )}
                                </span>
                                <p className="font-medium dark:text-slate-200 truncate">
                                    {records.length}{' '}
                                    {records.length === 1
                                        ? t('common.member', 'member')
                                        : t('common.members', 'members')}
                                </p>
                            </div>
                        )}
                    </div>
                    {/* Per-category breakdown — colored to match category sections */}
                    {isMultiMember &&
                        categories.length > 0 &&
                        records.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-primary-200 dark:border-slate-600 flex flex-wrap gap-2">
                                {categories.map((cat) => {
                                    const count = records.filter(
                                        (r) =>
                                            r[INSURED_CATEGORY_KEYWORD] ===
                                            cat.value
                                    ).length
                                    if (count === 0) return null
                                    const scheme =
                                        CATEGORY_COLOR_SCHEMES[
                                            cat.label.toUpperCase()
                                        ] || REPEATER_COLOR_SCHEMES[0]
                                    return (
                                        <span
                                            key={cat.value}
                                            className={`px-3 py-1 ${scheme.badgeBg} ${scheme.text} rounded-full text-xs font-medium`}
                                        >
                                            {cat.label}: {count}
                                        </span>
                                    )
                                })}
                            </div>
                        )}
                </div>
            )}
        </div>
    )
}

// ─── Counter Control ────────────────────────────────────────────────────────

interface CounterControlProps {
    icon: React.ReactNode
    label: string
    count: number
    minCount: number
    maxCount: number
    onDecrement: () => void
    onIncrement: () => void
    readOnly?: boolean
}

const CounterControl: React.FC<CounterControlProps> = ({
    icon,
    label,
    count,
    minCount,
    maxCount,
    onDecrement,
    onIncrement,
    readOnly = false,
}) => {
    const isAtMin = count <= minCount
    const isAtMax = count >= maxCount

    // Build range hint text — show min/max constraints to guide user
    const showRange = maxCount > 0 && (minCount > 0 || maxCount < 99)
    const rangeHint = showRange
        ? minCount === maxCount
            ? `Exactly ${minCount}`
            : minCount > 0
              ? `${minCount}–${maxCount}`
              : `Up to ${maxCount}`
        : null

    return (
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-400 min-w-0">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 shrink-0">
                    {icon}
                </div>
                <div className="min-w-0">
                    <span className="text-sm font-medium block">{label}</span>
                    {rangeHint && (
                        <span
                            className={`text-[11px] leading-tight transition-colors ${
                                isAtMax
                                    ? 'text-amber-500 dark:text-amber-400'
                                    : isAtMin && count > 0
                                      ? 'text-blue-400 dark:text-blue-500'
                                      : 'text-slate-400 dark:text-slate-500'
                            }`}
                        >
                            {isAtMax
                                ? `Max ${maxCount} reached`
                                : isAtMin && count > 0 && minCount > 0
                                  ? `Min ${minCount} required`
                                  : rangeHint}
                        </span>
                    )}
                </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
                <button
                    type="button"
                    disabled={readOnly || isAtMin}
                    onClick={onDecrement}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all border-2 ${
                        isAtMin || readOnly
                            ? 'border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 cursor-not-allowed'
                            : 'border-primary-300 dark:border-primary-600 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 active:scale-95'
                    }`}
                >
                    <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-base font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {count}
                </span>
                <button
                    type="button"
                    disabled={readOnly || isAtMax}
                    onClick={onIncrement}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all border-2 ${
                        isAtMax || readOnly
                            ? 'border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 cursor-not-allowed'
                            : 'border-primary-300 dark:border-primary-600 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 active:scale-95'
                    }`}
                >
                    <Plus className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    )
}
