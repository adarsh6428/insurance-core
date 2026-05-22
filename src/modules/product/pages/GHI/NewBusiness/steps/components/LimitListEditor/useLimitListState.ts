/**
 * useLimitListState
 * State management hook for the LimitListEditor.
 * Derives grouping strategy from formData[APPL keyword] and active dimensions
 * from formData[VARIAB keyword] — both set by DSR-rendered dropdown fields.
 */
import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { formatCurrency } from '@/constants/currency'
import type {
    LimitListSchema,
    GroupingMode,
    LimitGroupState,
    LimitListEditorState,
    CustomParameterDef,
    RuleApplicationCriteria,
    ResolvedGroupingAxis,
    GroupingAxisConfig,
} from './types'
import { GROUPING_AXIS_CONFIGS, deriveGroupingState } from './types'
import {
    useLimitListTransform,
    generateCrossProductRows,
} from './useLimitListTransform'

/** Dimension definition — same shape as schema.variationDimensions entries */
type DimensionDef = {
    keyword: string
    label: string
    options: Array<{ value: string; label: string }>
}

interface UseLimitListStateOptions {
    schema: LimitListSchema
    value: Record<string, unknown>[] | undefined
    onChange: (entries: Record<string, unknown>[]) => void
    demography: Array<{
        fromAge: number
        toAge: number
        sumInsured: number
        countOfMembers: number
    }>
    /** Full formData for reading VARIAB/APPL dropdown values */
    formData: Record<string, unknown>
}

/**
 * Extract unique SI levels from demography data.
 */
function getUniqueSILevels(
    demography: UseLimitListStateOptions['demography']
): number[] {
    const siSet = new Set<number>()
    demography.forEach((row) => {
        if (row.sumInsured > 0) siSet.add(row.sumInsured)
    })
    return Array.from(siSet).sort((a, b) => a - b)
}

/**
 * Sum member counts by SI level.
 */
function getMemberCountBySI(
    demography: UseLimitListStateOptions['demography'],
    si: number
): number {
    return demography
        .filter((row) => row.sumInsured === si)
        .reduce((sum, row) => sum + row.countOfMembers, 0)
}

/**
 * Create a dynamic config for axes not in the static registry.
 * Uses the axis key itself as the criteria field name.
 */
function createDynamicConfig(key: string): GroupingAxisConfig {
    return {
        key,
        applMatchValues: [key],
        criteriaField: key,
        criteriaValueType: 'string',
        displayCriteriaField: `DISPLAY_${key}`,
        labelKey: `ghi.limits.${key.toLowerCase()}`,
        defaultLabel: key,
    }
}

/**
 * Resolve active axis keys into fully-populated ResolvedGroupingAxis objects.
 *
 * Handles three cases:
 * 1. PR_SI: Special case — options from demography data (only SI levels with members)
 * 2. INSUREDRELATIONSHIP: Special case — options filtered to relationships selected in formData
 * 3. Dynamic axes: Look up options from schema.allKeywordValues
 */
function resolveGroupingAxes(
    activeAxisKeys: string[],
    schema: LimitListSchema,
    demography: UseLimitListStateOptions['demography'],
    formData: Record<string, unknown>
): ResolvedGroupingAxis[] {
    return activeAxisKeys
        .map((key): ResolvedGroupingAxis | null => {
            // Check static registry for special handling config
            const staticConfig = GROUPING_AXIS_CONFIGS.find(
                (c) => c.key === key
            )

            // PR_SI: Special case — options from formData['PR_SI'] (preferred) or demography fallback
            if (key === 'PR_SI') {
                // Primary: parse comma-separated SI values from formData (e.g. "300000,500000,1000000")
                const prSIRaw = String(formData['PR_SI'] ?? '')
                const prSILevels = prSIRaw
                    .split(',')
                    .map((s) => Number(s.trim()))
                    .filter((n) => n > 0)
                    .sort((a, b) => a - b)
                const siLevels =
                    prSILevels.length > 0
                        ? prSILevels
                        : getUniqueSILevels(demography)
                if (siLevels.length === 0) return null
                return {
                    key,
                    config: staticConfig ?? createDynamicConfig(key),
                    label: staticConfig?.defaultLabel ?? key,
                    options: siLevels.map((si) => ({
                        value: String(si),
                        label: formatCurrency(si),
                    })),
                    getDerivedCriteria: (value: string) => ({
                        NOLIVES: getMemberCountBySI(demography, Number(value)),
                    }),
                }
            }

            // INSUREDRELATIONSHIP: Special case — filter to relationships selected in previous step
            // formData.INSUREDRELATIONSHIP is a comma-separated multi-select value (e.g., "SELF,SPOUSE")
            if (key === 'INSUREDRELATIONSHIP') {
                if (schema.relationshipOptions.length === 0) return null
                const selectedRaw = String(
                    formData['INSUREDRELATIONSHIP'] ?? ''
                )
                const selectedSet = new Set(
                    selectedRaw
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                )
                // Filter to only relationships selected in the FAMILYCONFIG step
                const filtered =
                    selectedSet.size > 0
                        ? schema.relationshipOptions.filter((opt) =>
                              selectedSet.has(opt.value)
                          )
                        : schema.relationshipOptions
                if (filtered.length === 0) return null
                return {
                    key,
                    config: staticConfig ?? createDynamicConfig(key),
                    label: staticConfig?.defaultLabel ?? 'Relationships',
                    options: filtered,
                }
            }

            // DYNAMIC: Any other key — look up from allKeywordValues
            const dynamicOptions = schema.allKeywordValues?.[key]
            if (!dynamicOptions || dynamicOptions.length === 0) {
                // No options found — still return axis but with empty options
                // UI will show "No options configured" message
                return {
                    key,
                    config: createDynamicConfig(key),
                    label: key,
                    options: [],
                }
            }

            return {
                key,
                config: createDynamicConfig(key),
                label: key,
                options: dynamicOptions,
            }
        })
        .filter((a): a is ResolvedGroupingAxis => a !== null)
}

/**
 * Build criteria entries from selected axis values — N-dimensional cross-product.
 * Generically handles any number of active axes.
 */
function buildCriteriaFromAxes(
    selectedAxisValues: Record<string, string[]>,
    resolvedAxes: ResolvedGroupingAxis[]
): RuleApplicationCriteria[] {
    const activeEntries = resolvedAxes
        .filter((axis) => selectedAxisValues[axis.key]?.length > 0)
        .map((axis) => ({ axis, values: selectedAxisValues[axis.key] }))

    if (activeEntries.length === 0) return [{}]

    let combinations: RuleApplicationCriteria[] = [{}]

    for (const { axis, values } of activeEntries) {
        const { config } = axis
        const next: RuleApplicationCriteria[] = []
        for (const existing of combinations) {
            for (const val of values) {
                const c: RuleApplicationCriteria = { ...existing }
                c[config.criteriaField] =
                    config.criteriaValueType === 'number' ? Number(val) : val
                if (config.displayCriteriaField) {
                    const opt = axis.options.find((o) => o.value === val)
                    c[config.displayCriteriaField] = opt?.label ?? val
                }
                if (axis.getDerivedCriteria) {
                    Object.assign(c, axis.getDerivedCriteria(val))
                }
                next.push(c)
            }
        }
        combinations = next
    }
    return combinations
}

/**
 * Get default limit types from schema, preferring the option with defaultSelected flag.
 * Falls back to the first available limit type if none is marked as default.
 */
function getDefaultLimitTypes(schema: LimitListSchema): string[] {
    const defaultSelected = schema.availableLimitTypes.find(
        (lt) => lt.defaultSelected
    )
    if (defaultSelected) return [defaultSelected.value]
    return schema.availableLimitTypes[0]
        ? [schema.availableLimitTypes[0].value]
        : []
}

/**
 * Create a default group with cross-product rows.
 */
function createDefaultGroup(
    schema: LimitListSchema,
    groupId: string,
    criteria: RuleApplicationCriteria[],
    activeDimensions: DimensionDef[],
    defaultLimitTypes?: string[]
): LimitGroupState {
    return {
        id: groupId,
        selectedLimitTypes: defaultLimitTypes ?? getDefaultLimitTypes(schema),
        criteria,
        ruleRows: generateCrossProductRows(schema, activeDimensions),
        isExpanded: false,
        selectedAxisValues: {},
        selectedVariabilityDimensions: activeDimensions.map((d) => d.keyword),
    }
}

/**
 * Generate groups based on the grouping mode and demography data.
 * GROUPED starts with a single merged group containing all values.
 * Users can split into multiple groups via "Add Group" to assign different limits.
 */
function generateGroups(
    schema: LimitListSchema,
    groupingMode: GroupingMode,
    resolvedAxes: ResolvedGroupingAxis[],
    _demography: UseLimitListStateOptions['demography'],
    activeDimensions: DimensionDef[],
    existingLimitTypes?: string[]
): LimitGroupState[] {
    const defaultLT = existingLimitTypes

    switch (groupingMode) {
        case 'ALL': {
            // ALL mode: applies to all SI levels — omit RULE_APPL_LIST entirely
            const group = createDefaultGroup(
                schema,
                'group-all',
                [],
                activeDimensions,
                defaultLT
            )
            group.isExpanded = true
            return [group]
        }

        case 'GROUPED': {
            // ONE merged group with ALL options selected for ALL active axes
            const selectedAxisValues: Record<string, string[]> = {}
            for (const axis of resolvedAxes) {
                selectedAxisValues[axis.key] = axis.options.map((o) => o.value)
            }
            const criteria = buildCriteriaFromAxes(
                selectedAxisValues,
                resolvedAxes
            )
            const group = createDefaultGroup(
                schema,
                'group-0',
                criteria.length > 0 ? criteria : [{}],
                activeDimensions,
                defaultLT
            )
            group.isExpanded = true
            group.selectedAxisValues = selectedAxisValues
            return [group]
        }

        case 'CUSTOM': {
            const group = createDefaultGroup(
                schema,
                'group-custom-0',
                [{}],
                activeDimensions,
                defaultLT
            )
            group.isExpanded = true
            return [group]
        }

        default: {
            const group = createDefaultGroup(
                schema,
                'group-default',
                [{}],
                activeDimensions,
                defaultLT
            )
            group.isExpanded = true
            return [group]
        }
    }
}

export function useLimitListState({
    schema,
    value,
    onChange,
    demography,
    formData,
}: UseLimitListStateOptions) {
    const { toAPIFormat, fromAPIFormat } = useLimitListTransform(schema)
    const isInitialized = useRef(false)

    // Store onChange in a ref to avoid including it in the useEffect dependency array.
    const onChangeRef = useRef(onChange)
    onChangeRef.current = onChange

    // ── Derive selected APPL axes from formData (multi-select, comma-separated) ──
    const selectedApplAxes = useMemo(() => {
        if (!schema.applicabilityKeyword) return []
        const raw = String(formData[schema.applicabilityKeyword] ?? '')
        return raw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    }, [schema.applicabilityKeyword, formData])

    // ── Derive grouping mode + active axis keys from APPL selection ──
    const { mode: groupingMode, activeAxisKeys } = useMemo(
        () => deriveGroupingState(selectedApplAxes),
        [selectedApplAxes]
    )

    // ── Resolve active axes into fully-populated objects with options ──
    // formData is needed for INSUREDRELATIONSHIP filtering (only show relationships selected in previous step)
    const resolvedAxes = useMemo(
        () => resolveGroupingAxes(activeAxisKeys, schema, demography, formData),
        [activeAxisKeys, schema, demography, formData]
    )

    // ── Derive active dimensions from formData (VARIAB is multi-select, comma-separated) ──
    const activeDimensions: DimensionDef[] = useMemo(() => {
        if (!schema.variabilityKeyword) return schema.variationDimensions
        const variabValue = String(formData[schema.variabilityKeyword] ?? '')
        const selectedDimKeywords = variabValue
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        if (selectedDimKeywords.length === 0) return []
        return schema.variationDimensions.filter((d) =>
            selectedDimKeywords.includes(d.keyword)
        )
    }, [schema.variabilityKeyword, schema.variationDimensions, formData])

    // ── Combine variability dimensions with custom parameters for CUSTOM mode ──
    const effectiveDimensions: DimensionDef[] = useMemo(() => {
        // Custom parameters are stored in internal state, merged later
        // For now, activeDimensions is the base
        return activeDimensions
    }, [activeDimensions])

    // Initialize state from saved value or default
    const [state, setState] = useState<LimitListEditorState>(() => {
        const savedGroups = fromAPIFormat(value)
        if (savedGroups.length > 0) {
            return {
                strategy: groupingMode,
                groups: savedGroups,
                customParameters: [],
            }
        }
        return {
            strategy: groupingMode,
            groups: generateGroups(
                schema,
                groupingMode,
                resolvedAxes,
                demography,
                effectiveDimensions
            ),
            customParameters: [],
        }
    })

    // ── Regenerate groups when grouping state changes (mode OR axis set) ──
    const groupingStateKey = `${groupingMode}:${[...activeAxisKeys].sort().join(',')}`
    const prevGroupingStateKeyRef = useRef(groupingStateKey)
    useEffect(() => {
        if (prevGroupingStateKeyRef.current === groupingStateKey) return
        prevGroupingStateKeyRef.current = groupingStateKey

        setState((prev) => {
            const existingLimitTypes = prev.groups[0]?.selectedLimitTypes
            // Merge custom parameters into dimensions for CUSTOM mode
            const dims =
                groupingMode === 'CUSTOM'
                    ? [...activeDimensions, ...prev.customParameters]
                    : activeDimensions
            const newGroups = generateGroups(
                schema,
                groupingMode,
                resolvedAxes,
                demography,
                dims,
                existingLimitTypes
            )
            return {
                ...prev,
                strategy: groupingMode,
                groups: newGroups,
            }
        })
    }, [
        groupingStateKey,
        schema,
        demography,
        activeDimensions,
        resolvedAxes,
        groupingMode,
    ])

    // ── Regenerate rows when activeDimensions change ──
    const prevDimsKeyRef = useRef(
        activeDimensions.map((d) => d.keyword).join(',')
    )
    useEffect(() => {
        const dimsKey = activeDimensions.map((d) => d.keyword).join(',')
        if (prevDimsKeyRef.current === dimsKey) return
        prevDimsKeyRef.current = dimsKey

        setState((prev) => {
            // Merge custom parameters into dimensions for CUSTOM mode
            const dims =
                prev.strategy === 'CUSTOM'
                    ? [...activeDimensions, ...prev.customParameters]
                    : activeDimensions

            return {
                ...prev,
                groups: prev.groups.map((g) => ({
                    ...g,
                    ruleRows: generateCrossProductRows(schema, dims),
                })),
            }
        })
    }, [activeDimensions, schema])

    // Sync state changes to parent via onChange
    // toAPIFormat is stored in a ref to prevent infinite re-renders:
    // schema recreation (from coverageSections filter) → new toAPIFormat ref →
    // effect fires → onChange → updateFormData → formData changes → schema recreated → loop
    const toAPIFormatRef = useRef(toAPIFormat)
    toAPIFormatRef.current = toAPIFormat

    useEffect(() => {
        // Skip the initial render to avoid overwriting saved data
        if (!isInitialized.current) {
            isInitialized.current = true
            return
        }
        const apiData = toAPIFormatRef.current(state.groups)
        onChangeRef.current(apiData)
    }, [state.groups])

    // Update limit types for a specific group
    const updateGroupLimitTypes = useCallback(
        (groupId: string, limitTypes: string[]) => {
            setState((prev) => ({
                ...prev,
                groups: prev.groups.map((g) =>
                    g.id === groupId
                        ? { ...g, selectedLimitTypes: limitTypes }
                        : g
                ),
            }))
        },
        []
    )

    // Update a limit value in a specific group and row
    const updateLimitValue = useCallback(
        (
            groupId: string,
            rowId: string,
            fieldKeyword: string,
            val: number | string | null
        ) => {
            setState((prev) => ({
                ...prev,
                groups: prev.groups.map((g) =>
                    g.id === groupId
                        ? {
                              ...g,
                              ruleRows: g.ruleRows.map((row) =>
                                  row.id === rowId
                                      ? {
                                            ...row,
                                            limitValues: {
                                                ...row.limitValues,
                                                [fieldKeyword]: val,
                                            },
                                        }
                                      : row
                              ),
                          }
                        : g
                ),
            }))
        },
        []
    )

    // Toggle group expansion
    const toggleGroupExpansion = useCallback((groupId: string) => {
        setState((prev) => ({
            ...prev,
            groups: prev.groups.map((g) =>
                g.id === groupId ? { ...g, isExpanded: !g.isExpanded } : g
            ),
        }))
    }, [])

    // Copy values from one group to another (for "Copy from above" feature)
    const copyGroupValues = useCallback(
        (sourceGroupId: string, targetGroupId: string) => {
            setState((prev) => {
                const sourceGroup = prev.groups.find(
                    (g) => g.id === sourceGroupId
                )
                if (!sourceGroup) return prev

                return {
                    ...prev,
                    groups: prev.groups.map((g) =>
                        g.id === targetGroupId
                            ? {
                                  ...g,
                                  selectedLimitTypes: [
                                      ...sourceGroup.selectedLimitTypes,
                                  ],
                                  ruleRows: g.ruleRows.map((row, idx) => ({
                                      ...row,
                                      limitValues: sourceGroup.ruleRows[idx]
                                          ? {
                                                ...sourceGroup.ruleRows[idx]
                                                    .limitValues,
                                            }
                                          : row.limitValues,
                                  })),
                              }
                            : g
                    ),
                }
            })
        },
        []
    )

    // Add custom parameter (UW only)
    const addCustomParameter = useCallback(
        (param: CustomParameterDef) => {
            setState((prev) => {
                const newParams = [...prev.customParameters, param]
                // Regenerate rows with new custom parameter added to dimensions
                const dims = [...activeDimensions, ...newParams]
                return {
                    ...prev,
                    customParameters: newParams,
                    groups: prev.groups.map((g) => ({
                        ...g,
                        ruleRows: generateCrossProductRows(schema, dims),
                    })),
                }
            })
        },
        [schema, activeDimensions]
    )

    // Remove custom parameter (UW only)
    const removeCustomParameter = useCallback(
        (keyword: string) => {
            setState((prev) => {
                const newParams = prev.customParameters.filter(
                    (p) => p.keyword !== keyword
                )
                // Regenerate rows without the removed parameter
                const dims = [...activeDimensions, ...newParams]
                return {
                    ...prev,
                    customParameters: newParams,
                    groups: prev.groups.map((g) => ({
                        ...g,
                        ruleRows: generateCrossProductRows(schema, dims),
                    })),
                }
            })
        },
        [schema, activeDimensions]
    )

    // Add a new group (available for all grouped modes, not just CUSTOM)
    const addGroup = useCallback(() => {
        setState((prev) => {
            const dims =
                prev.strategy === 'CUSTOM'
                    ? [...activeDimensions, ...prev.customParameters]
                    : activeDimensions
            const newGroup = createDefaultGroup(
                schema,
                `group-${Date.now()}`,
                [{}],
                dims,
                prev.groups[0]?.selectedLimitTypes
            )
            newGroup.isExpanded = true
            // Initialize empty selections for all active axes
            if (prev.strategy === 'GROUPED') {
                for (const axis of resolvedAxes) {
                    newGroup.selectedAxisValues[axis.key] = []
                }
            }
            return {
                ...prev,
                groups: [...prev.groups, newGroup],
            }
        })
    }, [schema, activeDimensions, resolvedAxes])

    // Remove a group (UW only, custom strategy)
    const removeGroup = useCallback((groupId: string) => {
        setState((prev) => ({
            ...prev,
            groups: prev.groups.filter((g) => g.id !== groupId),
        }))
    }, [])

    // Generic axis value update — replaces updateGroupRelationships + updateGroupSILevels
    const updateGroupAxisValues = useCallback(
        (groupId: string, axisKey: string, values: string[]) => {
            setState((prev) => ({
                ...prev,
                groups: prev.groups.map((g) => {
                    if (g.id !== groupId) return g
                    const newAxisValues = {
                        ...g.selectedAxisValues,
                        [axisKey]: values,
                    }
                    const newCriteria = buildCriteriaFromAxes(
                        newAxisValues,
                        resolvedAxes
                    )
                    return {
                        ...g,
                        selectedAxisValues: newAxisValues,
                        criteria: newCriteria,
                    }
                }),
            }))
        },
        [resolvedAxes]
    )

    // Update numberOfLives for a specific group (CUSTOM only)
    const updateGroupNumberOfLives = useCallback(
        (groupId: string, numberOfLives: number) => {
            setState((prev) => ({
                ...prev,
                groups: prev.groups.map((g) =>
                    g.id === groupId
                        ? {
                              ...g,
                              numberOfLives,
                              criteria: g.criteria.map((c) => ({
                                  ...c,
                                  NOLIVES: numberOfLives,
                              })),
                          }
                        : g
                ),
            }))
        },
        []
    )

    // Update variability dimensions for a specific group (per-group variability)
    const updateGroupVariabilityDimensions = useCallback(
        (groupId: string, dimensionKeywords: string[]) => {
            setState((prev) => ({
                ...prev,
                groups: prev.groups.map((g) => {
                    if (g.id !== groupId) return g
                    // Get DimensionDef objects for the selected keywords
                    const groupDims = schema.variationDimensions.filter((d) =>
                        dimensionKeywords.includes(d.keyword)
                    )
                    return {
                        ...g,
                        selectedVariabilityDimensions: dimensionKeywords,
                        ruleRows: generateCrossProductRows(schema, groupDims),
                    }
                }),
            }))
        },
        [schema]
    )

    // Helper to get active dimensions for a specific group
    const getGroupActiveDimensions = useCallback(
        (group: LimitGroupState): DimensionDef[] => {
            // If group has per-group variability set, use that
            if (
                group.selectedVariabilityDimensions &&
                group.selectedVariabilityDimensions.length > 0
            ) {
                return schema.variationDimensions.filter((d) =>
                    group.selectedVariabilityDimensions.includes(d.keyword)
                )
            }
            // Fall back to global activeDimensions
            return activeDimensions
        },
        [schema.variationDimensions, activeDimensions]
    )

    return {
        state,
        /** Derived grouping mode (read-only — driven by APPL dropdown) */
        groupingMode,
        /** Resolved grouping axes for chip selectors */
        resolvedAxes,
        /** Derived active dimensions (read-only — driven by VARIAB dropdown + custom params) */
        activeDimensions:
            groupingMode === 'CUSTOM'
                ? [...activeDimensions, ...state.customParameters]
                : activeDimensions,
        /** Schema variation dimensions for per-group selector */
        variationDimensions: schema.variationDimensions,
        updateGroupLimitTypes,
        updateLimitValue,
        toggleGroupExpansion,
        copyGroupValues,
        addCustomParameter,
        removeCustomParameter,
        addGroup,
        removeGroup,
        updateGroupNumberOfLives,
        updateGroupAxisValues,
        updateGroupVariabilityDimensions,
        getGroupActiveDimensions,
    }
}
