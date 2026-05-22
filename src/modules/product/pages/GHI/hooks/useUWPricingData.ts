import type {
    IUWFormulaMetadata,
    IUWDimensionalRateEntry,
    IUWCoverRateGroup,
    IUWLoadingItem,
    IMatrixAxis,
    CoverRateShape,
    IUWRelationshipPremium,
    IUWRelationshipAgeBand,
    IUWPremiumPipelineStep,
} from '../types/ghiUW.types'

// =============================================================================
// PR Data Accessors
// =============================================================================

/** Read all key-value pairs from a PR entry (e.g. { "PR_SI_300000,ROOMTYPE_ICU": 0.13, ... }) */
function getAllValues(
    prData: Record<string, Record<string, unknown>>,
    key: string
): Record<string, number> {
    const entry = prData[key]
    if (!entry) return {}
    const result: Record<string, number> = {}
    for (const [k, v] of Object.entries(entry)) {
        const num = parseFloat(String(v ?? '0'))
        if (!isNaN(num)) result[k] = num
    }
    return result
}

/** Read the scalar '0' key from a PR entry */
function getScalarValue(
    prData: Record<string, Record<string, unknown>>,
    key: string
): number {
    const val = prData[key]
    if (!val) return 0
    return parseFloat(String(val['0'] ?? '0')) || 0
}

// =============================================================================
// Composite Key Parsing
// =============================================================================

const DIMENSION_LABEL_MAP: Record<string, string> = {
    PR_SI: 'Sum Insured',
    ROOMTYPE: 'Room Type',
    DELIVERYTYPE: 'Delivery Type',
    LOCATIONTYPE: 'Location Type',
}

/**
 * Parse a compound key like "PR_SI_300000,ROOMTYPE_ICU" into
 * { PR_SI: "300000", ROOMTYPE: "ICU" }.
 *
 * Pattern: each segment is DIMNAME_VALUE, split on ',' first,
 * then for each segment find the dimension prefix from known prefixes
 * or split at the last underscore.
 */
function parseCompositeKey(compoundKey: string): Record<string, string> {
    if (compoundKey === '0') return {}

    const segments = compoundKey.split(',')
    const result: Record<string, string> = {}

    for (const segment of segments) {
        const trimmed = segment.trim()
        // Skip DEMOGRAPHYDETAILS — it contains JSON-encoded data
        if (trimmed.startsWith('DEMOGRAPHYDETAILS')) continue

        // Try known dimension prefixes first
        let matched = false
        for (const prefix of Object.keys(DIMENSION_LABEL_MAP)) {
            if (trimmed.startsWith(`${prefix}_`)) {
                result[prefix] = trimmed.slice(prefix.length + 1)
                matched = true
                break
            }
        }

        // Fallback: split at last underscore
        if (!matched) {
            const lastUnderscore = trimmed.lastIndexOf('_')
            if (lastUnderscore > 0) {
                const dimName = trimmed.slice(0, lastUnderscore)
                const dimValue = trimmed.slice(lastUnderscore + 1)
                result[dimName] = dimValue
            }
        }
    }

    return result
}

// =============================================================================
// Axis Detection
// =============================================================================

/**
 * Examine all compound keys in a PR entry to detect dimensions.
 * Returns IMatrixAxis[] — empty for scalar entries.
 */
function detectAxes(
    prData: Record<string, Record<string, unknown>>,
    rateKeyword: string
): IMatrixAxis[] {
    const entry = prData[rateKeyword]
    if (!entry) return []

    const keys = Object.keys(entry)
    // Scalar: only has '0' key
    if (keys.length === 0 || (keys.length === 1 && keys[0] === '0')) return []

    // Collect all dimension names and their distinct values
    const dimensionValues = new Map<string, Set<string>>()

    for (const key of keys) {
        if (key === '0') continue
        const dims = parseCompositeKey(key)
        for (const [dimName, dimValue] of Object.entries(dims)) {
            if (!dimensionValues.has(dimName)) {
                dimensionValues.set(dimName, new Set())
            }
            dimensionValues.get(dimName)!.add(dimValue)
        }
    }

    if (dimensionValues.size === 0) return []

    // Convert to axes, sorted: PR_SI first (the natural row axis), then alphabetical
    const axes: IMatrixAxis[] = []
    const sortedDims = [...dimensionValues.entries()].sort(([a], [b]) => {
        if (a === 'PR_SI') return -1
        if (b === 'PR_SI') return 1
        return a.localeCompare(b)
    })

    for (const [dimKey, values] of sortedDims) {
        const sortedValues = [...values].sort((a, b) => {
            const numA = parseFloat(a)
            const numB = parseFloat(b)
            if (!isNaN(numA) && !isNaN(numB)) return numA - numB
            return a.localeCompare(b)
        })

        axes.push({
            dimensionKey: dimKey,
            label: DIMENSION_LABEL_MAP[dimKey] || dimKey.replace(/_/g, ' '),
            values: sortedValues,
        })
    }

    return axes
}

// =============================================================================
// Enhanced Cover Rate Groups Builder
// =============================================================================

export function buildEnhancedCoverRateGroups(
    uwMeta: Map<string, IUWFormulaMetadata>,
    prData: Record<string, Record<string, unknown>>,
    inputData: Record<string, unknown>
): IUWCoverRateGroup[] {
    const groups: IUWCoverRateGroup[] = []

    for (const [premKeyword, meta] of uwMeta.entries()) {
        if (meta.uwCategory !== 'cover') continue

        const coverCode = meta.coveragecode || premKeyword.replace('_PREM', '')
        const flagKey = `${coverCode}_FLAG`
        const isEnabled = inputData[flagKey] === 'Y'

        // Try standard keyword first, then _RULE_LIST_PREM fallback for rule-list covers
        let premium = getScalarValue(prData, premKeyword)
        let actualPremKeyword = premKeyword
        if (premium === 0) {
            const ruleListKey = `${coverCode}_RULE_LIST_PREM`
            const ruleListPremium = getScalarValue(prData, ruleListKey)
            if (ruleListPremium !== 0) {
                premium = ruleListPremium
                actualPremKeyword = ruleListKey
            }
        }

        // Skip disabled covers with zero premium
        if (!isEnabled && premium === 0) continue

        const isEditable = meta.isoverwrite === 'UW'
        const rateKeywords = meta.uwRateKeywords
        const allEntries: IUWDimensionalRateEntry[] = []
        let combinedAxes: IMatrixAxis[] = []
        let shape: CoverRateShape = 'scalar'

        for (const rateKw of rateKeywords) {
            const axes = detectAxes(prData, rateKw)
            const values = getAllValues(prData, rateKw)

            if (axes.length > 0) {
                shape = 'dimensional'
                // Use axes from the first dimensional keyword (they should be consistent)
                if (combinedAxes.length === 0) combinedAxes = axes

                for (const [compoundKey, val] of Object.entries(values)) {
                    if (compoundKey === '0') continue
                    const dims = parseCompositeKey(compoundKey)
                    allEntries.push({
                        compositeKey: `${rateKw}::${compoundKey}`,
                        rateKeyword: rateKw,
                        dimensions: dims,
                        value: val,
                        modifiedValue: val,
                        isEditable,
                    })
                }
            } else {
                // Scalar — read the '0' key
                const scalarVal = parseFloat(String(values['0'] ?? '0')) || 0
                const inputVal =
                    parseFloat(String(inputData[rateKw] || '0')) || scalarVal
                allEntries.push({
                    compositeKey: `${rateKw}::0`,
                    rateKeyword: rateKw,
                    dimensions: {},
                    value: inputVal,
                    modifiedValue: inputVal,
                    isEditable,
                })
            }
        }

        // Populate dimensional premiums for per-row display (metadata-driven only)
        let dimensionalPremiums: Record<string, number> | undefined
        let originalDimensionalPremiums: Record<string, number> | undefined
        const dimPremKeyword =
            shape === 'dimensional' ? meta.uwDimPremKeyword : undefined
        if (shape === 'dimensional' && meta.uwDimPremKeyword) {
            const allPremiums = getAllValues(prData, meta.uwDimPremKeyword)
            const filtered = Object.fromEntries(
                Object.entries(allPremiums).filter(([k]) => k !== '0')
            )
            if (Object.keys(filtered).length > 0) {
                dimensionalPremiums = filtered
                originalDimensionalPremiums = { ...filtered }
            }
        }

        groups.push({
            coverCode,
            label: meta.uwLabel,
            isEnabled,
            rateShape: shape,
            rateEntries: allEntries,
            axes: combinedAxes,
            rateKeywords,
            originalPremium: premium,
            premium,
            premiumKeyword: actualPremKeyword,
            isEditable,
            dimensionalPremiums,
            originalDimensionalPremiums,
            dimPremKeyword,
        })
    }

    // Sort: enabled first, then alphabetical
    return groups.sort((a, b) => {
        if (a.isEnabled !== b.isEnabled) return a.isEnabled ? -1 : 1
        return a.label.localeCompare(b.label)
    })
}

// =============================================================================
// Relationship Premium Breakdown
// =============================================================================

const RELATIONSHIP_KEYS: Array<{ key: string; label: string }> = [
    { key: 'SELF_PREM', label: 'Self' },
    { key: 'SPOUSE_PREM', label: 'Spouse' },
    { key: 'CHILD_PREM', label: 'Children' },
    { key: 'PARENTS_PREM', label: 'Parents' },
]

export function parseRelationshipPremiums(
    prData: Record<string, Record<string, unknown>>
): IUWRelationshipPremium[] {
    const items: IUWRelationshipPremium[] = []
    let totalPrem = 0

    for (const { key, label } of RELATIONSHIP_KEYS) {
        const prem = getScalarValue(prData, key)
        totalPrem += prem
        items.push({ relationship: label, premium: prem, percentage: 0 })
    }

    // Calculate percentages
    if (totalPrem > 0) {
        for (const item of items) {
            item.percentage = (item.premium / totalPrem) * 100
        }
    }

    return items
}

export function parseRelationshipAgeBands(
    prData: Record<string, Record<string, unknown>>
): IUWRelationshipAgeBand[] {
    const rawEntry = prData['BASEPREMAPPLWISE']
    if (!rawEntry) return []

    const rawArray = rawEntry['0']
    if (!Array.isArray(rawArray)) return []

    return (rawArray as Array<Record<string, unknown>>).map((row) => ({
        si: String(row.SI || ''),
        relationship: String(row.INSUREDRELATIONSHIP || ''),
        fromAge: parseFloat(String(row.FROMAGE || '0')) || 0,
        toAge: parseFloat(String(row.TOAGE || '0')) || 0,
        count: parseFloat(String(row.COUNT || '0')) || 0,
        premium: parseFloat(String(row.PREMIUM || '0')) || 0,
    }))
}

// =============================================================================
// Premium Pipeline (dynamic from metadata)
// =============================================================================

export function parsePremiumPipeline(
    prData: Record<string, Record<string, unknown>>,
    coverRateGroups: IUWCoverRateGroup[],
    commercialLoadings: IUWLoadingItem[]
): IUWPremiumPipelineStep[] {
    const steps: IUWPremiumPipelineStep[] = []

    // 1. BASIC_PREM
    const basicPrem = getScalarValue(prData, 'BASIC_PREM')
    if (basicPrem !== 0) {
        steps.push({
            keyword: 'BASIC_PREM',
            label: 'Base Premium',
            amount: basicPrem,
            isSubtotal: false,
            indent: 0,
        })
    }

    // 2. Dynamic cover premiums from enabled covers
    for (const cover of coverRateGroups) {
        if (!cover.isEnabled) continue
        const coverPrem = getScalarValue(prData, cover.premiumKeyword)
        if (coverPrem !== 0) {
            steps.push({
                keyword: cover.premiumKeyword,
                label: `+ ${cover.label}`,
                amount: coverPrem,
                isSubtotal: false,
                indent: 1,
            })
        }
    }

    // 3. TOTAL_PREM_EXCL_MATERNITY (structural subtotal, if exists)
    const totalExclMat = getScalarValue(prData, 'TOTAL_PREM_EXCL_MATERNITY')
    if (totalExclMat !== 0) {
        steps.push({
            keyword: 'TOTAL_PREM_EXCL_MATERNITY',
            label: 'Sub-Total (excl. Maternity)',
            amount: totalExclMat,
            isSubtotal: true,
            indent: 0,
        })
    }

    // 4. RISK_PREM (structural subtotal)
    const riskPrem = getScalarValue(prData, 'RISK_PREM')
    steps.push({
        keyword: 'RISK_PREM',
        label: 'Risk Premium',
        amount: riskPrem,
        isSubtotal: true,
        indent: 0,
    })

    // 5. Risk Rationalization (structural, if non-zero)
    const riskRat = getScalarValue(prData, 'RISK_RATIONALIZATION_PREM')
    if (riskRat !== 0) {
        steps.push({
            keyword: 'RISK_RATIONALIZATION_PREM',
            label: '+ Risk Rationalization',
            amount: riskRat,
            isSubtotal: false,
            indent: 1,
        })
    }

    // 6. PREM_RISK_ADJUSTMENT (structural subtotal)
    const premRiskAdj = getScalarValue(prData, 'PREM_RISK_ADJUSTMENT')
    if (premRiskAdj !== 0) {
        steps.push({
            keyword: 'PREM_RISK_ADJUSTMENT',
            label: 'Premium after Risk Adjustment',
            amount: premRiskAdj,
            isSubtotal: true,
            indent: 0,
        })
    }

    // 7. Dynamic commercial loadings
    for (const loading of commercialLoadings) {
        if (loading.originalPremium !== 0) {
            steps.push({
                keyword: loading.premiumKeyword,
                label: `+ ${loading.label}`,
                amount: loading.originalPremium,
                isSubtotal: false,
                indent: 1,
            })
        }
    }

    // 8. GROSS_PREM (structural subtotal)
    const grossPrem = getScalarValue(prData, 'GROSS_PREM')
    steps.push({
        keyword: 'GROSS_PREM',
        label: 'Gross Premium',
        amount: grossPrem,
        isSubtotal: true,
        indent: 0,
    })

    // 9. FINAL_PREM (structural subtotal)
    const finalPrem = getScalarValue(prData, 'FINAL_PREM')
    steps.push({
        keyword: 'FINAL_PREM',
        label: 'Final Premium (excl. GST)',
        amount: finalPrem,
        isSubtotal: true,
        indent: 0,
    })

    return steps
}
