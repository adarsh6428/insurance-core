/**
 * useLimitListTransform
 * Converts between UI state (LimitGroupState[]) and API format (Record<string, unknown>[]).
 * Handles bidirectional serialization for form data persistence.
 */
import { useCallback } from 'react'
import type {
    LimitListSchema,
    LimitGroupState,
    LimitRuleRow,
    RuleApplicationCriteria,
} from './types'
import { GROUPING_AXIS_CONFIGS } from './types'

/** Dimension definition — same shape as LimitListSchema['variationDimensions'][number] */
type DimensionDef = {
    keyword: string
    label: string
    options: Array<{ value: string; label: string }>
}

/**
 * Convert API decimal to UI percentage (0.02 → 2).
 * Rounds to avoid floating-point noise (e.g., 0.1 * 100 = 10.000000000000002).
 */
function percentToUI(apiValue: number): number {
    return Math.round(apiValue * 100 * 1e8) / 1e8
}

/**
 * Convert UI percentage to API decimal (2 → 0.02).
 * Rounds to avoid floating-point noise.
 */
function percentToAPI(uiValue: number): number {
    return Math.round((uiValue / 100) * 1e10) / 1e10
}

/**
 * Generate cross-product rows from variation dimensions.
 * For 0 dimensions: returns 1 empty row.
 * For 1 dimension (e.g., ROOMTYPE with [NORMAL, ICU]): returns 2 rows.
 * For 2 dimensions: returns N*M rows.
 *
 * @param schema - The limit list schema (used for valueFields)
 * @param activeDimensions - If provided, overrides schema.variationDimensions (for VARIAB filtering)
 * @param existingLimitValues - Pre-fill limit values from existing data
 */
export function generateCrossProductRows(
    schema: LimitListSchema,
    activeDimensions?: DimensionDef[],
    existingLimitValues?: Record<string, number | string | null>
): LimitRuleRow[] {
    const dimensions = activeDimensions ?? schema.variationDimensions
    const { valueFields } = schema

    // Schema-level defaults from _RULE_LIST keyword's defaultvalue
    const defaultRows = schema.defaultRuleRows

    if (dimensions.length === 0) {
        // Single row, no dimensions
        const limitValues: Record<string, number | string | null> = {}
        // Apply defaults: use existing > schema defaults > null
        const defaultEntry = defaultRows?.[0]
        valueFields.forEach((vf) => {
            if (existingLimitValues?.[vf.keyword] != null) {
                limitValues[vf.keyword] = existingLimitValues[vf.keyword]
            } else if (defaultEntry?.[vf.keyword] != null) {
                const dv = defaultEntry[vf.keyword]
                if (typeof dv === 'string') {
                    limitValues[vf.keyword] = dv
                } else {
                    const numVal = Number(dv)
                    // Default values from DB are in API format — convert percent decimal to UI percentage
                    limitValues[vf.keyword] =
                        vf.dataType === 'percent' ? percentToUI(numVal) : numVal
                }
            } else if (vf.defaultValue != null) {
                // Field-level default from evaluateDefaultValue — DB stores percent as decimal (0.01 = 1%)
                if (vf.dataType === 'select') {
                    limitValues[vf.keyword] = vf.defaultValue
                } else {
                    const numDefault = Number(vf.defaultValue)
                    limitValues[vf.keyword] = !isNaN(numDefault)
                        ? vf.dataType === 'percent'
                            ? percentToUI(numDefault)
                            : numDefault
                        : null
                }
            } else {
                limitValues[vf.keyword] = null
            }
        })
        return [
            {
                id: 'row-0',
                dimensionValues: {},
                displayValues: {},
                limitValues,
            },
        ]
    }

    // Build cross-product
    const combinations: Array<{
        dims: Record<string, string>
        displays: Record<string, string>
    }> = [{ dims: {}, displays: {} }]

    for (const dim of dimensions) {
        const newCombinations: typeof combinations = []
        for (const combo of combinations) {
            for (const option of dim.options) {
                newCombinations.push({
                    dims: { ...combo.dims, [dim.keyword]: option.value },
                    displays: {
                        ...combo.displays,
                        [`DISPLAY_${dim.keyword}`]: option.label,
                    },
                })
            }
        }
        combinations.length = 0
        combinations.push(...newCombinations)
    }

    return combinations.map((combo, idx) => {
        const limitValues: Record<string, number | string | null> = {}

        // Find a matching default row by dimension values
        const matchingDefault = defaultRows?.find((dr) =>
            Object.entries(combo.dims).every(
                ([key, val]) => String(dr[key] ?? '') === val
            )
        )

        valueFields.forEach((vf) => {
            if (matchingDefault?.[vf.keyword] != null) {
                const dv = matchingDefault[vf.keyword]
                if (typeof dv === 'string') {
                    limitValues[vf.keyword] = dv
                } else {
                    const numVal = Number(dv)
                    // Default values from DB are in API format — convert percent decimal to UI percentage
                    limitValues[vf.keyword] =
                        vf.dataType === 'percent' ? percentToUI(numVal) : numVal
                }
            } else if (vf.defaultValue != null) {
                // Field-level default from evaluateDefaultValue — DB stores percent as decimal (0.01 = 1%)
                if (vf.dataType === 'select') {
                    limitValues[vf.keyword] = vf.defaultValue
                } else {
                    const numDefault = Number(vf.defaultValue)
                    limitValues[vf.keyword] = !isNaN(numDefault)
                        ? vf.dataType === 'percent'
                            ? percentToUI(numDefault)
                            : numDefault
                        : null
                }
            } else {
                limitValues[vf.keyword] = null
            }
        })

        return {
            id: `row-${idx}`,
            dimensionValues: combo.dims,
            displayValues: combo.displays,
            limitValues,
        }
    })
}

/**
 * Hook providing transform functions between UI state and API format.
 */
export function useLimitListTransform(schema: LimitListSchema) {
    /**
     * Convert UI groups to API format for formData storage.
     *
     * API format per group entry:
     * {
     *   LIM_ROOMRENT_LIMITTYPE: ['FLATAMT', 'PCTOFSI'],
     *   LIM_ROOMRENT_RULE_APPL_LIST: [ { PR_SI: 300000, INSUREDRELATIONSHIP: 'SELF', NOLIVES: 20 } ],
     *   LIM_ROOMRENT_RULE_LIST: [
     *     { ROOMTYPE: 'NORMAL', DISPLAY_ROOMTYPE: 'Normal', LIM_ROOMRENT_FLATAMT: 10000, LIM_ROOMRENT_PCTOFSI: 0.02 },
     *     { ROOMTYPE: 'ICU', DISPLAY_ROOMTYPE: 'ICU', LIM_ROOMRENT_FLATAMT: 4000, LIM_ROOMRENT_PCTOFSI: 0.05 },
     *   ]
     * }
     */
    const toAPIFormat = useCallback(
        (groups: LimitGroupState[]): Record<string, unknown>[] => {
            return groups.map((group) => {
                const entry: Record<string, unknown> = {}

                // Limit types
                entry[schema.limitTypeKeyword] = group.selectedLimitTypes

                // Rule application list (if schema has it)
                if (schema.hasRuleApplList) {
                    const applListKey = `${schema.prefix}_RULE_APPL_LIST`
                    entry[applListKey] = group.criteria.map((c) => {
                        const applEntry: Record<string, unknown> = {}
                        for (const [key, val] of Object.entries(c)) {
                            if (
                                val !== undefined &&
                                val !== null &&
                                val !== ''
                            ) {
                                applEntry[key] = val
                            }
                        }
                        return applEntry
                    })
                }

                // Rule list
                entry[schema.ruleListKeyword] = group.ruleRows.map((row) => {
                    const ruleEntry: Record<string, unknown> = {}

                    // Dimension values
                    for (const [key, val] of Object.entries(
                        row.dimensionValues
                    )) {
                        ruleEntry[key] = val
                    }
                    // Display values
                    for (const [key, val] of Object.entries(
                        row.displayValues
                    )) {
                        ruleEntry[key] = val
                    }
                    // Limit values - only include non-null AND matching selected limit types
                    for (const [key, val] of Object.entries(row.limitValues)) {
                        if (val === null || val === undefined) continue
                        // Skip value fields for unselected limit types (e.g., FLATAMT when only PCTOFSI selected)
                        const matchedField = schema.valueFields.find(
                            (vf) => vf.keyword === key
                        )
                        if (
                            matchedField &&
                            !group.selectedLimitTypes.includes(
                                matchedField.forLimitType
                            )
                        )
                            continue

                        if (typeof val === 'string') {
                            ruleEntry[key] = val
                        } else {
                            ruleEntry[key] =
                                matchedField?.dataType === 'percent'
                                    ? percentToAPI(Number(val))
                                    : Number(val)
                        }
                    }

                    return ruleEntry
                })

                return entry
            })
        },
        [schema]
    )

    /**
     * Convert API format data back to UI groups.
     */
    const fromAPIFormat = useCallback(
        (apiData: Record<string, unknown>[] | undefined): LimitGroupState[] => {
            if (!apiData || !Array.isArray(apiData) || apiData.length === 0) {
                return []
            }

            return apiData.map((entry, groupIdx) => {
                // Extract limit types
                const limitTypes = entry[schema.limitTypeKeyword]
                const selectedLimitTypes: string[] = Array.isArray(limitTypes)
                    ? limitTypes.map(String)
                    : typeof limitTypes === 'string'
                      ? limitTypes.split(',').filter(Boolean)
                      : []

                // Extract rule application list
                const applListKey = `${schema.prefix}_RULE_APPL_LIST`
                const rawApplList = entry[applListKey] as
                    | Record<string, unknown>[]
                    | undefined
                const criteria: RuleApplicationCriteria[] = Array.isArray(
                    rawApplList
                )
                    ? rawApplList.map((c) => {
                          const crit: RuleApplicationCriteria = {}
                          for (const [key, val] of Object.entries(c)) {
                              if (val !== undefined && val !== null) {
                                  crit[key] =
                                      typeof val === 'number'
                                          ? val
                                          : String(val)
                              }
                          }
                          return crit
                      })
                    : []

                // Extract rule list
                const rawRuleList = entry[schema.ruleListKeyword] as
                    | Record<string, unknown>[]
                    | undefined
                const ruleRows: LimitRuleRow[] = Array.isArray(rawRuleList)
                    ? rawRuleList.map((rule, rowIdx) => {
                          const dimensionValues: Record<string, string> = {}
                          const displayValues: Record<string, string> = {}
                          const limitValues: Record<
                              string,
                              number | string | null
                          > = {}

                          for (const [key, val] of Object.entries(rule)) {
                              // Check if it's a display value
                              if (key.startsWith('DISPLAY_')) {
                                  displayValues[key] = String(val ?? '')
                                  continue
                              }
                              // Check if it's a limit value field
                              const matchedField = schema.valueFields.find(
                                  (vf) => vf.keyword === key
                              )
                              if (matchedField) {
                                  if (matchedField.dataType === 'select') {
                                      limitValues[key] =
                                          val != null ? String(val) : null
                                  } else if (
                                      matchedField.dataType === 'percent'
                                  ) {
                                      // Convert API decimal (0.02) to UI percentage (2)
                                      limitValues[key] =
                                          val != null
                                              ? percentToUI(Number(val))
                                              : null
                                  } else {
                                      limitValues[key] =
                                          val != null ? Number(val) : null
                                  }
                                  continue
                              }
                              // Check if it's a dimension
                              const isDimension =
                                  schema.variationDimensions.some(
                                      (d) => d.keyword === key
                                  )
                              if (isDimension) {
                                  dimensionValues[key] = String(val ?? '')
                              }
                          }

                          // Ensure all value fields exist in limitValues
                          schema.valueFields.forEach((vf) => {
                              if (!(vf.keyword in limitValues)) {
                                  limitValues[vf.keyword] = null
                              }
                          })

                          return {
                              id: `row-${groupIdx}-${rowIdx}`,
                              dimensionValues,
                              displayValues,
                              limitValues,
                          }
                      })
                    : generateCrossProductRows(schema)

                // Derive selectedAxisValues from criteria using the axis registry
                const selectedAxisValues: Record<string, string[]> = {}
                for (const config of GROUPING_AXIS_CONFIGS) {
                    const values = [
                        ...new Set(
                            criteria
                                .map((c) => c[config.criteriaField])
                                .filter(
                                    (v): v is string | number =>
                                        v !== undefined && v !== null
                                )
                                .map(String)
                        ),
                    ]
                    if (values.length > 0) {
                        selectedAxisValues[config.key] =
                            config.criteriaValueType === 'number'
                                ? values.sort((a, b) => Number(a) - Number(b))
                                : values
                    }
                }

                // Infer selectedVariabilityDimensions from dimension keys present in ruleRows
                // Look at which dimension keys exist in the RULE_LIST entries
                const inferredDimensions = new Set<string>()
                for (const row of ruleRows) {
                    for (const dimKey of Object.keys(row.dimensionValues)) {
                        // Verify this is a known dimension from the schema
                        if (
                            schema.variationDimensions.some(
                                (d) => d.keyword === dimKey
                            )
                        ) {
                            inferredDimensions.add(dimKey)
                        }
                    }
                }
                const selectedVariabilityDimensions =
                    Array.from(inferredDimensions)

                return {
                    id: `group-${groupIdx}`,
                    selectedLimitTypes,
                    criteria,
                    ruleRows,
                    isExpanded: groupIdx === 0, // First group expanded by default
                    selectedAxisValues,
                    selectedVariabilityDimensions,
                }
            })
        },
        [schema]
    )

    return { toAPIFormat, fromAPIFormat }
}
