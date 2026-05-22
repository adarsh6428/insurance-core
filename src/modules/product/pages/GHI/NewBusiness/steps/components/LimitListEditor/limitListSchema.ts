/**
 * Limit List Schema Discovery
 * Parses product keywords to build a typed schema for the LimitListEditor.
 * Fully API-driven - no hardcoded coverage configurations.
 */
import type {
    ProductKeyword,
    ProductKeywordValue,
} from '@/services/productConfig/types'
import {
    evaluateDefaultValue,
    parseKeywordMetadata,
} from '@/services/productConfig/fieldUtils'
import type { LimitListSchema } from './types'

/** Numeric-only data types — 'select' is determined separately by keyword values, not suffix */
type NumericDataType = Exclude<
    LimitListSchema['valueFields'][number]['dataType'],
    'select'
>

/**
 * Suffix-to-dataType mapping for value fields.
 * Determines how to render the input (currency vs percent vs days vs integer).
 */
const SUFFIX_DATA_TYPE_MAP: Record<string, NumericDataType> = {
    FLATAMT: 'currency',
    PCTOFSI: 'percent',
    PCTOFMAT: 'percent',
    PERCENT: 'percent',
    NODAYS: 'days',
    NOYEARS: 'integer',
    NOLIVES: 'integer',
}

/**
 * Extracts the limit type suffix from a value field keyword.
 * E.g., 'LIM_ROOMRENT_FLATAMT' with prefix 'LIM_ROOMRENT' -> 'FLATAMT'
 */
function extractLimitTypeSuffix(keyword: string, prefix: string): string {
    const suffix = keyword.replace(`${prefix}_`, '')
    return suffix
}

/**
 * Derives the data type for a value field based on its keyword suffix.
 */
function deriveDataType(suffix: string): NumericDataType {
    // Check exact match first
    if (SUFFIX_DATA_TYPE_MAP[suffix]) return SUFFIX_DATA_TYPE_MAP[suffix]

    // Check if suffix contains known patterns
    for (const [pattern, dataType] of Object.entries(SUFFIX_DATA_TYPE_MAP)) {
        if (suffix.includes(pattern)) return dataType
    }

    // Default: if contains PCT or PERCENT -> percent, else currency
    if (suffix.includes('PCT')) return 'percent'
    return 'currency'
}

/**
 * Parse limit list schema from product keywords for a given coverage code.
 *
 * Discovery algorithm:
 * 1. Filter keywords to COVERSECTION with matching coveragecode
 * 2. Find *_LIMITTYPE keyword -> get limit type options from keywordValues
 * 3. Find *_RULE_LIST keyword -> this is the parent for value fields + dimensions
 * 4. Find children of _RULE_LIST (via parentkeyword):
 *    - Children starting with LIM_ -> value fields
 *    - Children NOT starting with LIM_ -> variation dimensions
 * 5. Build allKeywords list for DSR exclusion
 *
 * @returns LimitListSchema if limit keywords found, null otherwise
 */
export function parseLimitListSchema(
    coverageCode: string,
    allKeywords: ProductKeyword[],
    keywordValues: Record<string, ProductKeywordValue[]>
): LimitListSchema | null {
    // 1. Filter to coverage section keywords for this coverage (COVERSECTION or COVERAGE_DATA for GHI)
    const coverageKeywords = allKeywords.filter(
        (k) =>
            (k.keywordsection === 'COVERSECTION' ||
                k.keywordsection === 'COVERAGE_DATA') &&
            k.coveragecode === coverageCode
    )

    if (coverageKeywords.length === 0) return null

    // 2. Find _LIMITTYPE keyword
    const limitTypeKw = coverageKeywords.find((k) =>
        k.keyword.endsWith('_LIMITTYPE')
    )
    if (!limitTypeKw) return null // No limit configuration for this coverage

    // Get limit type options
    const limitTypeValues = keywordValues[limitTypeKw.keyword] || []
    const availableLimitTypes = limitTypeValues
        .sort((a, b) => (a.keyvalsequence ?? 0) - (b.keyvalsequence ?? 0))
        .map((v) => ({
            value: v.keywordvalue,
            label: v.keyworddisplay,
            defaultSelected: v.defaultselected ?? false,
        }))

    if (availableLimitTypes.length === 0) return null

    // Check if limit type supports multi-select (from keyword metadata ISMULTISELECT flag)
    const limitTypeMeta = parseKeywordMetadata(limitTypeKw)
    const isLimitTypeMultiSelect =
        limitTypeMeta.ISMULTISELECT === 'Y' ||
        limitTypeMeta.ismultiselect === 'Y'

    // Derive prefix: LIM_ROOMRENT from LIM_ROOMRENT_LIMITTYPE
    const prefix = limitTypeKw.keyword.replace('_LIMITTYPE', '')

    // 3. Find _RULE_LIST keyword (search coverageKeywords first, fall back to allKeywords)
    const ruleListKw =
        coverageKeywords.find((k) => k.keyword === `${prefix}_RULE_LIST`) ??
        allKeywords.find((k) => k.keyword === `${prefix}_RULE_LIST`)
    const ruleListKeyword = ruleListKw?.keyword ?? `${prefix}_RULE_LIST`

    // Parse default rule rows from _RULE_LIST keyword's defaultvalue (JSON array string)
    // DB value may be double-quoted: '"[{...}]"' — first parse yields a string, second yields the array.
    // Also may have trailing \r\n whitespace.
    let defaultRuleRows: Record<string, unknown>[] | null = null
    if (ruleListKw?.defaultvalue) {
        try {
            let parsed: unknown = JSON.parse(ruleListKw.defaultvalue.trim())
            // Handle double-escaped JSON: first parse unwraps outer quotes → string
            if (typeof parsed === 'string') {
                parsed = JSON.parse(parsed)
            }
            if (Array.isArray(parsed)) {
                defaultRuleRows = parsed
            }
        } catch {
            // Not valid JSON — ignore
        }
    }

    // API key for formData storage
    const apiKey = `${prefix}_LIST`

    // Track all keywords managed by this editor
    const managedKeywords: string[] = [
        limitTypeKw.keyword,
        ruleListKeyword,
        apiKey,
    ]

    // 4. Find children of _RULE_LIST (via parentkeyword)
    const ruleListChildren = allKeywords.filter(
        (k) => k.parentkeyword === ruleListKeyword
    )

    const valueFields: LimitListSchema['valueFields'] = []
    const variationDimensions: LimitListSchema['variationDimensions'] = []

    for (const child of ruleListChildren) {
        managedKeywords.push(child.keyword)

        if (
            child.keyword.startsWith('LIM_') ||
            child.keyword.startsWith(prefix)
        ) {
            // Value field (e.g., LIM_ROOMRENT_FLATAMT, LIM_ROOMRENT_PCTOFSI)
            const suffix = extractLimitTypeSuffix(child.keyword, prefix)
            const childKeywordValues = keywordValues[child.keyword] || []

            if (childKeywordValues.length > 0) {
                // Keyword has values — it's a dropdown (select), not a numeric input
                const mappedOptions = childKeywordValues
                    .sort(
                        (a, b) =>
                            (a.keyvalsequence ?? 0) - (b.keyvalsequence ?? 0)
                    )
                    .map((v) => ({
                        value: v.keywordvalue,
                        label: v.keyworddisplay,
                        defaultSelected: v.defaultselected ?? false,
                    }))
                const defaultVal = evaluateDefaultValue(child, mappedOptions)
                valueFields.push({
                    keyword: child.keyword,
                    label: child.keywordcaption || suffix,
                    dataType: 'select',
                    forLimitType: suffix,
                    options: mappedOptions,
                    defaultValue: defaultVal || undefined,
                    isMandatory: child.ismandatory || undefined,
                    defaultUIBehavior:
                        child.defaultuibehavior?.toUpperCase() || undefined,
                })
            } else {
                const defaultVal = evaluateDefaultValue(child, [])
                valueFields.push({
                    keyword: child.keyword,
                    label: child.keywordcaption || suffix,
                    dataType: deriveDataType(suffix),
                    forLimitType: suffix,
                    defaultValue: defaultVal || undefined,
                    isMandatory: child.ismandatory || undefined,
                    defaultUIBehavior:
                        child.defaultuibehavior?.toUpperCase() || undefined,
                })
            }
        } else {
            // Variation dimension (e.g., ROOMTYPE, DELIVERYTYPE)
            const dimValues = keywordValues[child.keyword] || []
            variationDimensions.push({
                keyword: child.keyword,
                label: child.keywordcaption || child.keyword,
                options: dimValues
                    .sort(
                        (a, b) =>
                            (a.keyvalsequence ?? 0) - (b.keyvalsequence ?? 0)
                    )
                    .map((v) => ({
                        value: v.keywordvalue,
                        label: v.keyworddisplay,
                    })),
            })
        }
    }

    // Check for RULE_APPL_LIST
    const ruleApplListKw = coverageKeywords.find(
        (k) => k.keyword === `${prefix}_RULE_APPL_LIST`
    )
    if (ruleApplListKw) {
        managedKeywords.push(ruleApplListKw.keyword)
        // Also add children of RULE_APPL_LIST
        const applChildren = allKeywords.filter(
            (k) => k.parentkeyword === ruleApplListKw.keyword
        )
        for (const child of applChildren) {
            managedKeywords.push(child.keyword)
        }
    }

    // Also manage the _LIST keyword itself (e.g., LIM_ROOMRENT_LIST)
    const listKw = coverageKeywords.find((k) => k.keyword === apiKey)
    if (listKw) {
        managedKeywords.push(listKw.keyword)
    }

    // Also exclude any _SCOPE keywords (e.g., LIM_COPAY_SCOPE)
    const scopeKw = coverageKeywords.find(
        (k) => k.keyword === `${prefix}_SCOPE`
    )
    if (scopeKw) {
        managedKeywords.push(scopeKw.keyword)
    }

    // 5. Discover variability keyword (LIM_{PREFIX}_VARIAB)
    const variabilityKw = coverageKeywords.find(
        (k) => k.keyword === `${prefix}_VARIAB`
    )

    // 6. Discover applicability keyword (LIM_{PREFIX}_APPL)
    const applicabilityKw = coverageKeywords.find(
        (k) => k.keyword === `${prefix}_APPL`
    )

    // Resolve variation dimensions from VARIAB keyword values.
    // VARIAB values are keyword NAMES (e.g., 'ROOMTYPE', 'LOCATIONTYPE').
    // Look them up in allKeywords to get their keyword values as dimension options.
    if (variabilityKw) {
        const variabValues = keywordValues[variabilityKw.keyword] || []
        for (const variabOption of variabValues) {
            const dimKeywordName = variabOption.keywordvalue
            if (variationDimensions.some((d) => d.keyword === dimKeywordName))
                continue

            const dimKw = allKeywords.find((k) => k.keyword === dimKeywordName)
            const dimValues = keywordValues[dimKeywordName] || []
            if (dimValues.length > 0) {
                variationDimensions.push({
                    keyword: dimKeywordName,
                    label:
                        dimKw?.keywordcaption ||
                        variabOption.keyworddisplay ||
                        dimKeywordName,
                    options: dimValues
                        .sort(
                            (a, b) =>
                                (a.keyvalsequence ?? 0) -
                                (b.keyvalsequence ?? 0)
                        )
                        .map((v) => ({
                            value: v.keywordvalue,
                            label: v.keyworddisplay,
                        })),
                })
            }
        }
    }

    // Get applicability options from keyword values
    const applicabilityOptions = applicabilityKw
        ? (keywordValues[applicabilityKw.keyword] || [])
              .sort((a, b) => (a.keyvalsequence ?? 0) - (b.keyvalsequence ?? 0))
              .map((v) => ({ value: v.keywordvalue, label: v.keyworddisplay }))
        : []

    // Get relationship options (from INSUREDRELATIONSHIP keyword values)
    const relationshipOptions = (
        keywordValues['INSUREDRELATIONSHIP'] || []
    ).map((v) => ({ value: v.keywordvalue, label: v.keyworddisplay }))

    // APPL and VARIAB are now rendered by LimitListEditor, include them in managed keywords
    if (variabilityKw) managedKeywords.push(variabilityKw.keyword)
    if (applicabilityKw) managedKeywords.push(applicabilityKw.keyword)

    const finalManagedKeywords = [...new Set(managedKeywords)]

    // Build allKeywordValues for dynamic axis resolution
    const allKeywordValues: Record<
        string,
        Array<{ value: string; label: string }>
    > = {}
    for (const [kwName, values] of Object.entries(keywordValues)) {
        if (values.length > 0) {
            allKeywordValues[kwName] = values
                .sort(
                    (a, b) => (a.keyvalsequence ?? 0) - (b.keyvalsequence ?? 0)
                )
                .map((v) => ({
                    value: v.keywordvalue,
                    label: v.keyworddisplay,
                }))
        }
    }

    return {
        coverageCode,
        apiKey,
        prefix,
        limitTypeKeyword: limitTypeKw.keyword,
        availableLimitTypes,
        isLimitTypeMultiSelect,
        ruleListKeyword,
        valueFields,
        variationDimensions,
        hasRuleApplList: !!ruleApplListKw,
        allKeywords: finalManagedKeywords,
        variabilityKeyword: variabilityKw?.keyword ?? null,
        variabilityLabel: variabilityKw?.keywordcaption || 'Variability',
        applicabilityKeyword: applicabilityKw?.keyword ?? null,
        applicabilityLabel: applicabilityKw?.keywordcaption || 'Applicability',
        applicabilityOptions,
        relationshipOptions,
        allKeywordValues,
        defaultRuleRows,
    }
}

/**
 * Check if a keyword belongs to a limit list editor configuration.
 * Used by DynamicSectionRenderer to exclude limit keywords from standard rendering.
 *
 * _VARIAB and _APPL keywords ARE managed by the limit editor (rendered as
 * multiselect chip selectors within LimitListEditor).
 */
export function isLimitListKeyword(keyword: string): boolean {
    return (
        keyword.includes('_LIMITTYPE') ||
        keyword.includes('_RULE_LIST') ||
        keyword.includes('_RULE_APPL_LIST') ||
        // Match LIM_*_LIST but not _FLAG keywords
        (/^LIM_[A-Z]+_/.test(keyword) && !keyword.endsWith('_FLAG'))
    )
}
