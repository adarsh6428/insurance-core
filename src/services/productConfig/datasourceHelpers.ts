/**
 * Datasource Helper Functions
 * Handles dynamic dropdown binding from productkeyworddatasource
 *
 * ARCHITECTURE:
 * - Keywords with chkfieldsource=true use fieldvaluedata for dropdown options
 * - MAPPING: Options from datasource filtered by lookup
 * - FILTERMAPPING: Existing keywordvalues filtered by datasource lookup
 * - Lookup syntax: "col_pr_pt=@PR_PT" where @KEYWORD references form value
 *
 * PERFORMANCE OPTIMIZATIONS (for lakhs of data):
 * - Pre-indexed datasource for O(1) lookups instead of O(n) filtering
 * - LRU cache for computed options to avoid recomputation
 * - Compound lookup uses index intersection
 */
import type {
    ProductConfig,
    ProductKeyword,
    ProductKeywordValue,
    FieldValueData,
    DatasourceRow,
    DatasourceMap,
    IndexedDatasource,
    IndexedDatasourceMap,
} from './types'

// Re-export types for convenience
export type { IndexedDatasource, IndexedDatasourceMap }

/** LRU Cache for computed options */
const optionsCache = new Map<
    string,
    { options: ProductKeywordValue[]; timestamp: number }
>()
const CACHE_MAX_SIZE = 500
const CACHE_TTL_MS = 60000 // 1 minute

/** Maximum options to return from datasource (prevents UI freeze with lakhs of data) */
const MAX_DROPDOWN_OPTIONS = 200

/**
 * Build indexed datasource for O(1) lookups
 * Call this once when config loads
 */
export function buildDatasourceIndex(
    datasource: DatasourceMap
): IndexedDatasourceMap {
    const indexed: IndexedDatasourceMap = new Map()

    for (const [name, rows] of Object.entries(datasource)) {
        if (!rows || rows.length === 0) continue

        const indexes = new Map<string, Map<string, Set<number>>>()

        // Index each column
        rows.forEach((row, rowIdx) => {
            for (const [col, val] of Object.entries(row)) {
                if (val === undefined || val === null) continue

                if (!indexes.has(col)) {
                    indexes.set(col, new Map())
                }
                const colIndex = indexes.get(col)!

                const strVal = String(val)
                if (!colIndex.has(strVal)) {
                    colIndex.set(strVal, new Set())
                }
                colIndex.get(strVal)!.add(rowIdx)
            }
        })

        indexed.set(name, { rows, indexes })
    }

    return indexed
}

/**
 * Get row indices matching AND conditions using indexed lookup
 * Returns null when conditions are empty (meaning "all rows")
 */
function getIndicesByAndConditions(
    indexed: IndexedDatasource,
    conditions: Array<{ column: string; value: string }>
): Set<number> | null {
    if (conditions.length === 0) return null // null = all rows

    let resultIndices: Set<number> | null = null

    for (const { column, value } of conditions) {
        const colIndex = indexed.indexes.get(column)
        if (!colIndex) return new Set() // Column not indexed → no matches

        const matchingIndices = colIndex.get(value)
        if (!matchingIndices || matchingIndices.size === 0) return new Set() // No matches

        if (resultIndices === null) {
            resultIndices = new Set(matchingIndices)
        } else {
            const newResult = new Set<number>()
            for (const idx of matchingIndices) {
                if (resultIndices.has(idx)) newResult.add(idx)
            }
            resultIndices = newResult
        }

        if (resultIndices.size === 0) return new Set() // Early exit
    }

    return resultIndices ?? new Set()
}

function getRowsByLookupIndexed(
    indexed: IndexedDatasource,
    lookupConditions: Array<{ column: string; value: string }>
): DatasourceRow[] {
    const indices = getIndicesByAndConditions(indexed, lookupConditions)
    if (indices === null) return indexed.rows
    return Array.from(indices).map((i) => indexed.rows[i])
}

/**
 * Get rows matching any of the OR condition groups (union)
 */
function getRowsByLookupGroups(
    indexed: IndexedDatasource,
    groups: Array<Array<{ column: string; value: string }>>
): DatasourceRow[] {
    if (groups.length === 0) return [] // no resolved branches → no results
    if (groups.length === 1) return getRowsByLookupIndexed(indexed, groups[0])

    // OR: union of indices from each group
    const unionIndices = new Set<number>()
    let hasEmptyGroup = false

    for (const group of groups) {
        const indices = getIndicesByAndConditions(indexed, group)
        if (indices === null) {
            hasEmptyGroup = true
            break // One group matches all rows → return all
        }
        for (const idx of indices) unionIndices.add(idx)
    }

    if (hasEmptyGroup) return indexed.rows
    return Array.from(unionIndices)
        .sort((a, b) => a - b)
        .map((i) => indexed.rows[i])
}

// ============================================
// CACHE HELPERS
// ============================================

function getCacheKey(
    keyword: string,
    lookupValues: Record<string, string>
): string {
    const sortedKeys = Object.keys(lookupValues).sort()
    const parts = sortedKeys.map((k) => `${k}=${lookupValues[k]}`)
    return `${keyword}:${parts.join('|')}`
}

function getCachedOptions(cacheKey: string): ProductKeywordValue[] | null {
    const cached = optionsCache.get(cacheKey)
    if (!cached) return null

    // Check TTL
    if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
        optionsCache.delete(cacheKey)
        return null
    }

    return cached.options
}

function setCachedOptions(
    cacheKey: string,
    options: ProductKeywordValue[]
): void {
    // LRU eviction
    if (optionsCache.size >= CACHE_MAX_SIZE) {
        const oldestKey = optionsCache.keys().next().value
        if (oldestKey) optionsCache.delete(oldestKey)
    }

    optionsCache.set(cacheKey, { options, timestamp: Date.now() })
}

// ============================================
// LOOKUP PARSING
// ============================================

/**
 * Parse lookup condition and extract referenced keywords
 * @param lookup - Lookup string like "col_pr_pt=@PR_PT" or "col_a=@A && col_b=@B"
 * @returns Array of keyword names referenced in lookup
 */
export function parseLookupKeywords(lookup: string): string[] {
    if (!lookup) return []
    const matches = lookup.match(/@(\w+)/g)
    if (!matches) return []
    return matches.map((m) => m.substring(1)) // Remove @ prefix
}

/**
 * Parse a single AND-condition branch.
 * Returns null if any dependency keyword is empty (branch produces no results).
 */
function parseAndBranch(
    branch: string,
    formData: Record<string, string>
): Array<{ column: string; value: string }> | null {
    const andConditions = branch.split('&&').map((c) => c.trim())
    const group: Array<{ column: string; value: string }> = []

    for (const condition of andConditions) {
        const match = condition.match(/^(\w+)\s*=\s*@(\w+)$/)
        if (!match) continue

        const [, columnName, keywordRef] = match
        const value = formData[keywordRef]

        // If dependency is empty, this branch cannot be resolved → no results
        if (value === undefined || value === '') return null

        group.push({ column: columnName, value })
    }

    return group
}

/**
 * Parse lookup string into AND-condition groups.
 * Supports && (AND) and || (OR) separators.
 * - && conditions: ALL must match (intersect); if any dependency empty → no results
 * - || conditions: ANY branch can match (union); branches with empty dependencies are skipped
 *
 * Returns an array of resolved AND-condition groups.
 * Empty array means no rows should be returned.
 */
function parseLookupConditionGroups(
    lookup: string,
    formData: Record<string, string>
): Array<Array<{ column: string; value: string }>> {
    if (!lookup) return [[]]

    if (lookup.includes('||')) {
        // OR lookup: collect only branches whose dependencies are all filled
        const orBranches = lookup.split('||').map((b) => b.trim())
        const groups: Array<Array<{ column: string; value: string }>> = []

        for (const branch of orBranches) {
            const group = parseAndBranch(branch, formData)
            if (group !== null) groups.push(group) // skip branches with empty deps
        }

        return groups // empty = no branch had all deps filled → no results
    }

    // AND-only lookup: all dependencies must be filled
    const group = parseAndBranch(lookup, formData)
    if (group === null) return [] // dependency empty → no results

    return [group]
}

/**
 * Parse and evaluate lookup condition against a datasource row
 * @deprecated Use indexed lookup for better performance
 */
export function evaluateLookup(
    lookup: string,
    row: DatasourceRow,
    formData: Record<string, string>
): boolean {
    if (!lookup) return true

    const conditions = lookup.split('&&').map((c) => c.trim())

    return conditions.every((condition) => {
        const match = condition.match(/^(\w+)\s*=\s*@(\w+)$/)
        if (!match) return true

        const [, columnName, keywordRef] = match
        const expectedValue = formData[keywordRef]

        if (expectedValue === undefined || expectedValue === '') {
            return false
        }

        return row[columnName] === expectedValue
    })
}

/**
 * Get options from datasource with MAPPING type (OPTIMIZED)
 * Uses indexed lookup for O(1) performance
 * Supports both && (AND) and || (OR) lookup separators
 * @param searchQuery - Optional search query to filter options (searches value and display)
 */
export function getMappingOptionsIndexed(
    indexed: IndexedDatasource,
    fieldValueData: FieldValueData,
    formData: Record<string, string>,
    searchQuery?: string
): ProductKeywordValue[] {
    const { fieldvaluemetadata } = fieldValueData
    const { lookup, keywordvalue, keyworddisplay } = fieldvaluemetadata

    // Parse lookup condition groups (supports || OR and && AND)
    const groups = parseLookupConditionGroups(lookup || '', formData)
    const filteredRows = getRowsByLookupGroups(indexed, groups)

    // Extract unique options from filtered rows
    const seenValues = new Set<string>()
    const options: ProductKeywordValue[] = []
    const query = searchQuery?.toLowerCase().trim()

    for (const row of filteredRows) {
        const rawVal = row[keywordvalue]
        if (rawVal === undefined || rawVal === null) continue
        const value = String(rawVal)
        if (seenValues.has(value)) continue

        // Use keywordvalue for display if keyworddisplay is "null" or not found
        const displayCol =
            keyworddisplay === 'null' ? keywordvalue : keyworddisplay
        const display = String(row[displayCol] ?? value)

        // Apply search filter if query provided
        if (
            query &&
            !value.toLowerCase().includes(query) &&
            !display.toLowerCase().includes(query)
        ) {
            continue
        }

        seenValues.add(value)
        options.push({
            keyword: '',
            keywordvalue: value,
            keyworddisplay: display,
            defaultselected: false,
            keyvalsequence: options.length,
        })

        // Limit options to prevent UI freeze with lakhs of data
        if (options.length >= MAX_DROPDOWN_OPTIONS) break
    }

    return options
}

/**
 * Get options with FILTERMAPPING type (OPTIMIZED)
 * Uses indexed lookup for O(1) performance
 * Supports both && (AND) and || (OR) lookup separators
 */
export function getFilterMappingOptionsIndexed(
    indexed: IndexedDatasource,
    fieldValueData: FieldValueData,
    existingOptions: ProductKeywordValue[],
    formData: Record<string, string>
): ProductKeywordValue[] {
    const { fieldvaluemetadata } = fieldValueData
    const { lookup, keywordvalue } = fieldvaluemetadata

    // Parse lookup condition groups (supports || OR and && AND)
    const groups = parseLookupConditionGroups(lookup || '', formData)
    const filteredRows = getRowsByLookupGroups(indexed, groups)

    // Get valid values from filtered rows (stringify to match option keywordvalue strings)
    const validValues = new Set(
        filteredRows
            .map((row) => row[keywordvalue])
            .filter((v) => v !== undefined && v !== null)
            .map((v) => String(v))
    )

    // Filter existing options to only include valid values
    return existingOptions.filter((opt) => validValues.has(opt.keywordvalue))
}

/**
 * Get dynamic keyword options (OPTIMIZED with indexing and caching)
 * Main entry point for datasource-based dropdown options
 *
 * @param config - Product configuration (must have indexedDatasource)
 * @param keyword - Keyword to get options for
 * @param formData - Current form values for lookup evaluation
 * @param searchQuery - Optional search query to filter through ALL datasource rows
 * @returns Array of dropdown options (max 200)
 */
export function getDynamicKeywordOptions(
    config: ProductConfig,
    keyword: string,
    formData: Record<string, string>,
    searchQuery?: string
): ProductKeywordValue[] {
    const field = config.keywords.find((k) => k.keyword === keyword)
    if (!field) return []

    // If not using datasource, return static options
    if (!field.chkfieldsource || !field.fieldvaluedata?.length) {
        return config.keywordValues[keyword] || []
    }

    // Require indexed datasource
    const indexedDatasource = config.indexedDatasource
    if (!indexedDatasource) return []

    // Build lookup values for cache key
    const lookupKeywords = new Set<string>()
    field.fieldvaluedata.forEach((fvd) => {
        parseLookupKeywords(fvd.fieldvaluemetadata?.lookup || '').forEach((k) =>
            lookupKeywords.add(k)
        )
    })

    const lookupValues: Record<string, string> = {}
    lookupKeywords.forEach((k) => {
        lookupValues[k] = formData[k] || ''
    })

    // Check cache (only when no search query - search bypasses cache)
    const cacheKey = getCacheKey(keyword, lookupValues)
    if (!searchQuery) {
        const cached = getCachedOptions(cacheKey)
        if (cached) return cached
    }

    // Get existing static options (needed for FILTERMAPPING)
    const staticOptions = config.keywordValues[keyword] || []

    let resultOptions: ProductKeywordValue[] = []
    let hasMappingResult = false

    for (const fvd of field.fieldvaluedata) {
        const dsName = fvd.fieldvaluecode

        if (
            (fvd.fieldvaluesourcetype === 'MAPPING' ||
                fvd.fieldvaluesourcetype === 'MAPANDVALIDATE') &&
            !hasMappingResult
        ) {
            if (indexedDatasource.has(dsName)) {
                resultOptions = getMappingOptionsIndexed(
                    indexedDatasource.get(dsName)!,
                    fvd,
                    formData,
                    searchQuery
                )
            }
            hasMappingResult = true
        } else if (fvd.fieldvaluesourcetype === 'FILTERMAPPING') {
            const optionsToFilter = hasMappingResult
                ? resultOptions
                : staticOptions
            if (indexedDatasource.has(dsName)) {
                resultOptions = getFilterMappingOptionsIndexed(
                    indexedDatasource.get(dsName)!,
                    fvd,
                    optionsToFilter,
                    formData
                )
            }
        }
    }

    // Set keyword on all options
    const finalOptions = resultOptions.map((opt) => ({ ...opt, keyword }))

    // Cache the result (only when no search query)
    if (!searchQuery) {
        setCachedOptions(cacheKey, finalOptions)
    }

    return finalOptions
}

/**
 * Get keywords that this keyword depends on (from lookup conditions)
 * Used to know when to refresh dropdown options
 */
export function getDatasourceDependencies(field: ProductKeyword): string[] {
    if (!field.chkfieldsource || !field.fieldvaluedata?.length) {
        return []
    }

    const dependencies = new Set<string>()

    for (const fvd of field.fieldvaluedata) {
        const lookup = fvd.fieldvaluemetadata?.lookup || ''
        parseLookupKeywords(lookup).forEach((k) => dependencies.add(k))
    }

    return Array.from(dependencies)
}

/**
 * Check if a keyword uses datasource for its options
 */
export function usesDatasource(field: ProductKeyword): boolean {
    return Boolean(field.chkfieldsource && field.fieldvaluedata?.length)
}
