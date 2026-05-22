import type {
    IGTLUWFormulaMetadata,
    IGTLUWDimensionalRateEntry,
    IGTLUWCoverRateGroup,
    IGTLUWLoadingItem,
    IGTLUWPremiumPipelineStep,
    GTLCoverRateShape,
} from '../types/gtlUW.types'

// =============================================================================
// PR Data Accessors
// =============================================================================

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

function getScalarValue(
    prData: Record<string, Record<string, unknown>>,
    key: string
): number {
    const val = prData[key]
    if (!val) return 0
    return parseFloat(String(val['0'] ?? '0')) || 0
}

// =============================================================================
// Composite Key Parsing (GTL uses occupation class + age band dimensions)
// =============================================================================

const DIMENSION_LABEL_MAP: Record<string, string> = {
    PR_SA: 'Sum Assured',
    OCCUPATION_CLASS: 'Occupation Class',
    AGE_BAND: 'Age Band',
    FROM_AGE: 'From Age',
    TO_AGE: 'To Age',
}

interface IMatrixAxis {
    dimensionKey: string
    label: string
    values: string[]
}

function parseCompositeKey(compoundKey: string): Record<string, string> {
    if (compoundKey === '0') return {}

    const segments = compoundKey.split(',')
    const result: Record<string, string> = {}

    for (const segment of segments) {
        const trimmed = segment.trim()
        if (trimmed.startsWith('DEMOGRAPHYDETAILS')) continue

        let matched = false
        for (const prefix of Object.keys(DIMENSION_LABEL_MAP)) {
            if (trimmed.startsWith(`${prefix}_`)) {
                result[prefix] = trimmed.slice(prefix.length + 1)
                matched = true
                break
            }
        }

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

function detectAxes(
    prData: Record<string, Record<string, unknown>>,
    rateKeyword: string
): IMatrixAxis[] {
    const entry = prData[rateKeyword]
    if (!entry) return []

    const keys = Object.keys(entry)
    if (keys.length === 0 || (keys.length === 1 && keys[0] === '0')) return []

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

    const axes: IMatrixAxis[] = []
    const sortedDims = [...dimensionValues.entries()].sort(([a], [b]) => {
        if (a === 'PR_SA') return -1
        if (b === 'PR_SA') return 1
        if (a === 'OCCUPATION_CLASS') return -1
        if (b === 'OCCUPATION_CLASS') return 1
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
    uwMeta: Map<string, IGTLUWFormulaMetadata>,
    prData: Record<string, Record<string, unknown>>,
    inputData: Record<string, unknown>
): IGTLUWCoverRateGroup[] {
    const groups: IGTLUWCoverRateGroup[] = []

    for (const [premKeyword, meta] of uwMeta.entries()) {
        if (meta.uwCategory !== 'cover') continue

        const coverCode = meta.coveragecode || premKeyword.replace('_PREM', '')
        const flagKey = `${coverCode}_FLAG`
        const isEnabled = inputData[flagKey] === 'Y'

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

        if (!isEnabled && premium === 0) continue

        const isEditable = meta.isoverwrite === 'UW'
        const rateKeywords = meta.uwRateKeywords
        const allEntries: IGTLUWDimensionalRateEntry[] = []
        let combinedAxes: IMatrixAxis[] = []
        let shape: GTLCoverRateShape = 'scalar'

        for (const rateKw of rateKeywords) {
            const axes = detectAxes(prData, rateKw)
            const values = getAllValues(prData, rateKw)

            if (axes.length > 0) {
                shape = 'dimensional'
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

        groups.push({
            coverCode,
            label: meta.uwLabel,
            isEnabled,
            rateShape: shape,
            rateEntries: allEntries,
            rateKeywords,
            originalPremium: premium,
            premium,
            premiumKeyword: actualPremKeyword,
            isEditable,
        })
    }

    return groups.sort((a, b) => {
        if (a.isEnabled !== b.isEnabled) return a.isEnabled ? -1 : 1
        return a.label.localeCompare(b.label)
    })
}

// =============================================================================
// Premium Pipeline (GTL-specific: mortality → occupation → experience → commercial)
// =============================================================================

export function parsePremiumPipeline(
    prData: Record<string, Record<string, unknown>>,
    coverRateGroups: IGTLUWCoverRateGroup[],
    commercialLoadings: IGTLUWLoadingItem[]
): IGTLUWPremiumPipelineStep[] {
    const steps: IGTLUWPremiumPipelineStep[] = []

    // 1. BASE_PREM (Rate per Mille base)
    const basePrem = getScalarValue(prData, 'BASE_PREM')
    if (basePrem !== 0) {
        steps.push({
            keyword: 'BASE_PREM',
            label: 'Base Premium (Rate per Mille)',
            amount: basePrem,
            isSubtotal: false,
            indent: 0,
        })
    }

    // 2. Dynamic cover/rider premiums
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

    // 3. MORTALITY_PREM (structural subtotal)
    const mortalityPrem = getScalarValue(prData, 'MORTALITY_PREM')
    if (mortalityPrem !== 0) {
        steps.push({
            keyword: 'MORTALITY_PREM',
            label: 'Mortality Premium',
            amount: mortalityPrem,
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

    // 5. Occupation loading
    const occLoading = getScalarValue(prData, 'OCCUPATION_LOADING_PREM')
    if (occLoading !== 0) {
        steps.push({
            keyword: 'OCCUPATION_LOADING_PREM',
            label: '+ Occupation Class Loading',
            amount: occLoading,
            isSubtotal: false,
            indent: 1,
        })
    }

    // 6. Experience rating adjustment
    const expRating = getScalarValue(prData, 'EXPERIENCE_RATING_PREM')
    if (expRating !== 0) {
        steps.push({
            keyword: 'EXPERIENCE_RATING_PREM',
            label: '+ Experience Rating Adjustment',
            amount: expRating,
            isSubtotal: false,
            indent: 1,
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
