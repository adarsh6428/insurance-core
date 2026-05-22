/**
 * LimitListEditor Types
 * TypeScript definitions for the coverage limit editor component
 */

// ============================================================================
// Schema Types (from API-driven discovery)
// ============================================================================

/** Parsed schema for a single coverage's limit configuration */
export interface LimitListSchema {
    /** Coverage code (e.g., 'ROOMRENT') */
    coverageCode: string
    /** Top-level API key for form data storage (e.g., 'LIM_ROOMRENT_LIST') */
    apiKey: string
    /** Common prefix for limit keywords (e.g., 'LIM_ROOMRENT') */
    prefix: string
    /** Keyword for limit type selection (e.g., 'LIM_ROOMRENT_LIMITTYPE') */
    limitTypeKeyword: string
    /** Available limit types from keyword values */
    availableLimitTypes: Array<{
        value: string
        label: string
        defaultSelected?: boolean
    }>
    /** Whether limit type allows multi-select (from ISMULTISELECT metadata flag) */
    isLimitTypeMultiSelect: boolean
    /** Parent keyword for rule list entries (e.g., 'LIM_ROOMRENT_RULE_LIST') */
    ruleListKeyword: string
    /** Value fields (one per limit type) */
    valueFields: Array<{
        /** Keyword name (e.g., 'LIM_ROOMRENT_FLATAMT') */
        keyword: string
        /** Display label from keywordcaption */
        label: string
        /** Data type for input formatting */
        dataType: 'currency' | 'percent' | 'integer' | 'days' | 'select'
        /** Which limit type this field belongs to (e.g., 'FLATAMT') */
        forLimitType: string
        /** Options for 'select' dataType fields (keyword values as dropdown choices) */
        options?: Array<{
            value: string
            label: string
            defaultSelected?: boolean
        }>
        /** Evaluated default value (via evaluateDefaultValue at schema parse time) */
        defaultValue?: string
        /** Whether this field is mandatory */
        isMandatory?: boolean
        /** UI behavior: SHOW (normal), HIDE (exclude from grid), DISABLE (read-only) */
        defaultUIBehavior?: string
    }>
    /** Variation dimensions (e.g., ROOMTYPE, DELIVERYTYPE) */
    variationDimensions: Array<{
        /** Keyword name (e.g., 'ROOMTYPE') */
        keyword: string
        /** Display label from keywordcaption */
        label: string
        /** Available options from keyword values */
        options: Array<{ value: string; label: string }>
    }>
    /** Whether RULE_APPL_LIST structure exists */
    hasRuleApplList: boolean
    /** All keywords managed by the limit editor (for DSR exclusion) */
    allKeywords: string[]
    /** Keyword for variability dropdown (e.g., 'LIM_ROOMRENT_VARIAB') — rendered by LimitListEditor */
    variabilityKeyword: string | null
    /** Display label for the variability field */
    variabilityLabel: string
    /** Keyword for applicability dropdown (e.g., 'LIM_ROOMRENT_APPL') — rendered by LimitListEditor */
    applicabilityKeyword: string | null
    /** Display label for the applicability field */
    applicabilityLabel: string
    /** Available applicability options from keyword values */
    applicabilityOptions: Array<{ value: string; label: string }>
    /** Relationship options for BY_RELATIONSHIP grouping (from INSUREDRELATIONSHIP keyword) */
    relationshipOptions: Array<{ value: string; label: string }>
    /** All keyword values for dynamic axis resolution (keyed by keyword name) */
    allKeywordValues: Record<string, Array<{ value: string; label: string }>>
    /** Default rule rows parsed from _RULE_LIST keyword's defaultvalue (JSON array string) */
    defaultRuleRows: Record<string, unknown>[] | null
}

// ============================================================================
// Grouping Axis Registry
// ============================================================================

/** Static configuration for one grouping axis */
export interface GroupingAxisConfig {
    /** Unique key (e.g., 'SI', 'RELATIONSHIP') */
    key: string
    /** APPL dropdown values (uppercased) that activate this axis */
    applMatchValues: string[]
    /** Criteria field name in RuleApplicationCriteria (e.g., 'PR_SI') */
    criteriaField: string
    /** Value type — for converting string selections to criteria values */
    criteriaValueType: 'number' | 'string'
    /** Optional display field in criteria (e.g., 'DISPLAY_INSUREDRELATIONSHIP') */
    displayCriteriaField?: string
    /** i18n key for the chip section label */
    labelKey: string
    /** Default label (English fallback) */
    defaultLabel: string
}

/**
 * Central axis registry for axes with special handling.
 * Uses exact database keywordvalue as the key (no guessing).
 *
 * For axes NOT in this registry, deriveGroupingState treats them as
 * dynamic axes where the APPL value itself becomes the axis key.
 */
export const GROUPING_AXIS_CONFIGS: GroupingAxisConfig[] = [
    {
        key: 'PR_SI',
        applMatchValues: ['PR_SI'],
        criteriaField: 'PR_SI',
        criteriaValueType: 'number',
        labelKey: 'ghi.limits.siLevels',
        defaultLabel: 'Applicable Sum Insured',
    },
    {
        key: 'INSUREDRELATIONSHIP',
        applMatchValues: ['INSUREDRELATIONSHIP'],
        criteriaField: 'INSUREDRELATIONSHIP',
        criteriaValueType: 'string',
        displayCriteriaField: 'DISPLAY_INSUREDRELATIONSHIP',
        labelKey: 'ghi.limits.relationships',
        defaultLabel: 'Applicable Relationships',
    },
]

/** Fully resolved axis ready for UI rendering */
export interface ResolvedGroupingAxis {
    key: string
    label: string
    options: Array<{ value: string; label: string }>
    config: GroupingAxisConfig
    /** Compute derived criteria fields for a selected value */
    getDerivedCriteria?: (
        value: string
    ) => Record<string, string | number | undefined>
}

// ============================================================================
// UI State Types
// ============================================================================

/** Grouping mode derived from selected APPL values */
export type GroupingMode = 'ALL' | 'GROUPED' | 'CUSTOM'

/** @deprecated Use GroupingMode instead — kept as alias for backward compat */
export type ApplicabilityStrategy = GroupingMode

/**
 * Derive grouping state from multi-select APPL keyword values.
 * The APPL dropdown is multi-select; selected axes determine how groups are split.
 *
 * Key insight: The APPL keywordvalue from the database IS the axis identifier.
 * - Static registry is checked first for axes with special handling (PR_SI, INSUREDRELATIONSHIP)
 * - Any unknown APPL value becomes a dynamic axis where the value itself is the axis key
 */
export function deriveGroupingState(selectedApplValues: string[]): {
    mode: GroupingMode
    activeAxisKeys: string[]
} {
    const upper = selectedApplValues
        .map((a) => a.toUpperCase().trim())
        .filter(Boolean)
    if (upper.length === 0) return { mode: 'ALL', activeAxisKeys: [] }
    if (upper.some((a) => a === 'CUSTOM'))
        return { mode: 'CUSTOM', activeAxisKeys: [] }
    if (upper.some((a) => a === 'ALL'))
        return { mode: 'ALL', activeAxisKeys: [] }

    const matchedKeys: string[] = []
    for (const applValue of upper) {
        // Check static registry first (for axes with special handling config)
        const staticConfig = GROUPING_AXIS_CONFIGS.find((c) =>
            c.applMatchValues.map((v) => v.toUpperCase()).includes(applValue)
        )
        if (staticConfig) {
            if (!matchedKeys.includes(staticConfig.key)) {
                matchedKeys.push(staticConfig.key)
            }
        } else {
            // Any unknown APPL value becomes a dynamic axis
            // Use the original value (preserving case from selectedApplValues)
            const originalValue = selectedApplValues.find(
                (v) => v.toUpperCase().trim() === applValue
            )
            const axisKey = originalValue ?? applValue
            if (!matchedKeys.includes(axisKey)) {
                matchedKeys.push(axisKey)
            }
        }
    }

    return matchedKeys.length > 0
        ? { mode: 'GROUPED', activeAxisKeys: matchedKeys }
        : { mode: 'ALL', activeAxisKeys: [] }
}

/** Criteria for a single rule application entry */
export interface RuleApplicationCriteria {
    PR_SI?: number
    INSUREDRELATIONSHIP?: string
    DISPLAY_INSUREDRELATIONSHIP?: string
    NOLIVES?: number
    MEMBERTYPE?: string
    [key: string]: string | number | undefined
}

/** A single row in the limit values grid */
export interface LimitRuleRow {
    /** Unique identifier for this row */
    id: string
    /** Variation dimension values (e.g., { ROOMTYPE: 'NORMAL' }) */
    dimensionValues: Record<string, string>
    /** Display-friendly dimension values (e.g., { DISPLAY_ROOMTYPE: 'Normal' }) */
    displayValues: Record<string, string>
    /** Limit values keyed by value field keyword (e.g., { LIM_ROOMRENT_FLATAMT: 10000 }) */
    limitValues: Record<string, number | string | null>
}

/** UI state for one applicability group */
export interface LimitGroupState {
    /** Unique group identifier */
    id: string
    /** Selected limit types for this group (e.g., ['FLATAMT', 'PCTOFSI']) */
    selectedLimitTypes: string[]
    /** Applicability criteria entries */
    criteria: RuleApplicationCriteria[]
    /** Limit rule rows (cross-product of variation dimensions) */
    ruleRows: LimitRuleRow[]
    /** Whether this group card is expanded in the UI */
    isExpanded: boolean
    /** Number of lives for this group — only used with CUSTOM applicability */
    numberOfLives?: number
    /** Selected values per grouping axis — keys are axis registry keys */
    selectedAxisValues: Record<string, string[]>
    /** Per-group variability dimensions (keyword names like 'ROOMTYPE') */
    selectedVariabilityDimensions: string[]
}

/** Complete editor state for one coverage's limits */
export interface LimitListEditorState {
    /** Selected applicability strategy */
    strategy: ApplicabilityStrategy
    /** Groups of limit rules */
    groups: LimitGroupState[]
    /** Custom parameters added by UW (only for CUSTOM strategy) */
    customParameters: CustomParameterDef[]
}

/** Custom parameter definition (UW-only) */
export interface CustomParameterDef {
    /** Keyword name for the custom parameter */
    keyword: string
    /** Display label */
    label: string
    /** Available options */
    options: Array<{ value: string; label: string }>
}

// ============================================================================
// Component Props Types
// ============================================================================

/** Props for the top-level LimitListEditor component */
export interface LimitListEditorProps {
    /** Schema discovered from API keywords */
    schema: LimitListSchema
    /** Current value from formData (API format) */
    value: Record<string, unknown>[] | undefined
    /** Change handler - passes API-format entries back to parent */
    onChange: (entries: Record<string, unknown>[]) => void
    /** Callback when APPL or VARIAB values change (writes back to formData) */
    onFormDataChange?: (keyword: string, value: string) => void
    /** Demography data for generating applicability groups */
    demography: Array<{
        fromAge: number
        toAge: number
        sumInsured: number
        countOfMembers: number
    }>
    /** Full formData for reading VARIAB/APPL dropdown values set by DSR */
    formData: Record<string, unknown>
    /** Read-only mode */
    readOnly?: boolean
}
