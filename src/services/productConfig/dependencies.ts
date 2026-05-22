/**
 * Product Configuration Dependencies
 * Field visibility and dropdown value filtering based on dependency rules
 */
import type {
    ProductConfig,
    ProductKeywordValue,
    ValueDependency,
} from './types'

/**
 * Safely evaluate a JavaScript expression with form data context
 * Used for complex dependency conditions
 */
export function evaluateExpression(
    expression: string,
    formData: Record<string, string | number | boolean>
): boolean {
    if (!expression || expression.trim() === '') return true

    try {
        // Create a safe evaluation context with form data
        const context: Record<string, unknown> = { ...formData }

        // Add common helper functions
        context['isEmpty'] = (val: unknown) =>
            val === null || val === undefined || val === ''
        context['isNotEmpty'] = (val: unknown) =>
            val !== null && val !== undefined && val !== ''
        context['toNumber'] = (val: unknown) => parseFloat(String(val)) || 0
        context['includes'] = (arr: string, val: string) =>
            arr?.split(',').includes(val)

        // Build function arguments from context keys
        const keys = Object.keys(context)
        const values = keys.map((k) => context[k])

        // Create and execute function
        const fn = new Function(...keys, `return ${expression}`)
        const result = fn(...values)

        return Boolean(result)
    } catch {
        return false
    }
}

/**
 * Check if a dependency condition is satisfied
 * Handles comma-separated values, operator types, and expressions
 */
function checkDependencyCondition(
    changedkeywordvalue: string,
    operatortype: string | undefined,
    expression: string | undefined,
    currentValue: string,
    formData: Record<string, string>
): boolean {
    // Split comma-separated values and check if current value matches any
    const allowedValues = (changedkeywordvalue ?? '')
        .split(',')
        .map((v) => v.trim())
        .filter((v) => v !== '')

    // Normalize boolean values for comparison: true↔Y/YES, false↔N/NO
    const normalizeBool = (v: string): string => {
        const upper = v.toUpperCase()
        if (upper === 'TRUE' || upper === 'Y' || upper === 'YES') return 'TRUE'
        if (upper === 'FALSE' || upper === 'N' || upper === 'NO') return 'FALSE'
        return v.toLowerCase()
    }

    const normalizedCurrent = normalizeBool(String(currentValue ?? ''))
    const valueMatches =
        allowedValues.length === 0 ||
        allowedValues.some((v) => normalizeBool(v) === normalizedCurrent)

    const opType = operatortype?.toUpperCase().trim() ?? ''

    // If no operator type, SET, or no expression - just check value match
    if (
        !opType ||
        opType === 'SET' ||
        !expression ||
        (expression ?? '').trim() === ''
    ) {
        return valueMatches
    }

    // Evaluate expression
    const expressionResult = evaluateExpression(expression, formData)

    // Apply AND/OR logic
    if (opType === 'AND') {
        return valueMatches && expressionResult
    } else if (opType === 'OR') {
        return valueMatches || expressionResult
    }

    return valueMatches
}

/**
 * Check if a field should be visible based on field dependencies (productkeyworddependency)
 *
 * Logic consistent with:
 * - Backend ValidationFlowService.cs:851-868
 * - module-form-components fieldDependencyChecker.ts ConditionsObject
 *
 * Rules (per changedkeyword, all must pass):
 * - SHOW deps exist: At least one SHOW condition must match, otherwise hidden
 * - HIDE deps exist: If any HIDE condition matches, hidden
 * - Default: visible (if no matching rules)
 */
export function checkFieldVisibility(
    config: ProductConfig,
    keyword: string,
    formData: Record<string, string>
): boolean {
    // Use new fieldDependencies if available, fall back to combined dependencies
    const deps =
        config.fieldDependencies?.length > 0
            ? config.fieldDependencies.filter(
                  (d) => d.actionedkeyword === keyword
              )
            : config.dependencies.filter(
                  (d) =>
                      d.actionedkeyword === keyword && !d.actionedkeywordvalue
              )

    // No dependencies = always visible
    if (deps.length === 0) return true

    // Group dependencies by changedkeyword (each group acts as AND - all must pass)
    const groupedByKeyword = deps.reduce(
        (acc, dep) => {
            const key = dep.changedkeyword
            if (!acc[key]) acc[key] = []
            acc[key].push(dep)
            return acc
        },
        {} as Record<string, typeof deps>
    )

    // Process each controlling field
    for (const [changedKeyword, keywordDeps] of Object.entries(
        groupedByKeyword
    )) {
        const currentValue = formData[changedKeyword] || ''

        // Split into SHOW and HIDE deps
        const showDeps = keywordDeps.filter(
            (d) => d.actiontotake?.toUpperCase() === 'SHOW'
        )
        const hideDeps = keywordDeps.filter(
            (d) => d.actiontotake?.toUpperCase() === 'HIDE'
        )

        // If controlling field is empty/unset:
        // - SHOW deps exist: hide (condition not yet triggered)
        // - HIDE deps only: keep visible (nothing has triggered a hide yet)
        if (!currentValue) {
            if (showDeps.length > 0) return false
            continue // HIDE-only deps: controlling field empty means no hide condition met
        }

        // SHOW logic: If SHOW deps exist, at least one must match for field to be visible
        // Backend: "Process SHOW - ANY row satisfied = valid, NO row satisfied = error"
        if (showDeps.length > 0) {
            const anyShowMatches = showDeps.some((dep) =>
                checkDependencyCondition(
                    dep.changedkeywordvalue,
                    dep.operatortype,
                    dep.expression,
                    currentValue,
                    formData
                )
            )
            if (!anyShowMatches) return false
        }

        // HIDE logic: If any HIDE condition matches, field is hidden
        // Backend: "Process HIDE - ANY row satisfied = error"
        if (hideDeps.length > 0) {
            const anyHideMatches = hideDeps.some((dep) =>
                checkDependencyCondition(
                    dep.changedkeywordvalue,
                    dep.operatortype,
                    dep.expression,
                    currentValue,
                    formData
                )
            )
            if (anyHideMatches) return false
        }
    }

    // All changedkeyword groups passed = visible
    return true
}

/**
 * Filter dropdown values based on value dependencies (productkeyworddependencyvalue)
 *
 * Logic from backend ValidationFlowService.cs:783-870:
 * - SHOW: Only show these values when condition matches
 * - HIDE: Hide these values when condition matches
 */
export function filterKeywordValues(
    config: ProductConfig,
    keyword: string,
    formData: Record<string, string>
): ProductKeywordValue[] {
    const allValues = config.keywordValues[keyword] || []

    // Use new valueDependencies if available
    const deps =
        config.valueDependencies?.length > 0
            ? config.valueDependencies.filter(
                  (d) => d.actionedkeyword === keyword
              )
            : config.dependencies.filter(
                  (d) => d.actionedkeyword === keyword && d.actionedkeywordvalue
              )

    if (deps.length === 0) return allValues

    // Group by actionedkeywordvalue to check each dropdown option
    return allValues.filter((option) => {
        const optionDeps = deps.filter(
            (d) => d.actionedkeywordvalue === option.keywordvalue
        )

        if (optionDeps.length === 0) return true // No dependency = always visible

        // Group by changedkeyword
        const groupedByKeyword = optionDeps.reduce(
            (acc, dep) => {
                const key = dep.changedkeyword
                if (!acc[key]) acc[key] = []
                acc[key].push(dep as ValueDependency)
                return acc
            },
            {} as Record<string, ValueDependency[]>
        )

        // Process each group
        for (const [changedKeyword, keywordDeps] of Object.entries(
            groupedByKeyword
        )) {
            const currentValue = formData[changedKeyword] || ''

            const showDeps = keywordDeps.filter(
                (d) => d.actiontotake?.toUpperCase() === 'SHOW'
            )
            const hideDeps = keywordDeps.filter(
                (d) => d.actiontotake?.toUpperCase() === 'HIDE'
            )

            // SHOW: At least one must match
            if (showDeps.length > 0) {
                const anyShowMatches = showDeps.some((dep) =>
                    checkDependencyCondition(
                        dep.changedkeywordvalue,
                        dep.operatortype,
                        dep.expression,
                        currentValue,
                        formData
                    )
                )
                if (!anyShowMatches) return false
            }

            // HIDE: If any matches, hide the option
            if (hideDeps.length > 0) {
                const anyHideMatches = hideDeps.some((dep) =>
                    checkDependencyCondition(
                        dep.changedkeywordvalue,
                        dep.operatortype,
                        dep.expression,
                        currentValue,
                        formData
                    )
                )
                if (anyHideMatches) return false
            }
        }

        return true
    })
}

/**
 * Get filtered keyword options (convenience wrapper)
 */
export function getFilteredKeywordOptions(
    config: ProductConfig,
    keyword: string,
    formData: Record<string, string>
): ProductKeywordValue[] {
    return filterKeywordValues(config, keyword, formData)
}

/**
 * Get dependencies for a specific keyword (what controls its visibility)
 */
export function getFieldDependencies(config: ProductConfig, keyword: string) {
    return config.dependencies.filter((d) => d.actionedkeyword === keyword)
}

/**
 * Get fields that depend on a specific keyword (what this field controls)
 */
export function getDependentFields(config: ProductConfig, keyword: string) {
    return config.dependencies.filter((d) => d.changedkeyword === keyword)
}

/**
 * Build a map of keyword to its visible dependent fields based on current form data
 */
export function getVisibleDependentFields(
    config: ProductConfig,
    parentKeyword: string,
    parentValue: string
): string[] {
    // Use fieldDependencies if available, fall back to combined dependencies
    const allDeps =
        config.fieldDependencies?.length > 0
            ? config.fieldDependencies
            : config.dependencies

    const deps = allDeps.filter(
        (d) =>
            d.changedkeyword === parentKeyword &&
            d.changedkeywordvalue === parentValue &&
            d.actiontotake?.toUpperCase() === 'SHOW'
    )
    return deps.map((d) => d.actionedkeyword)
}
