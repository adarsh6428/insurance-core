/**
 * GTL Data Quality Service — Pure computation functions
 *
 * Computes per-field statistics and overall DQ scores for member and claims data.
 * No API calls, no React — just data in, stats out.
 */

// ============================================================================
// Types
// ============================================================================

export interface ITopValue {
    value: string
    count: number
    percentage: number
}

export interface IUnfitValue {
    value: string
    count: number
}

export interface IFieldStats {
    keyword: string
    caption: string
    type: string
    totalRows: number
    filledCount: number
    emptyCount: number
    fillRate: number
    uniqueCount: number
    topValues: ITopValue[]
    inferredType: string
    acceptabilityRate: number
    unfitValues: IUnfitValue[]
    score: number
    scoreLabel: 'excellent' | 'good' | 'fair' | 'poor'
}

export interface IDataQualitySummary {
    totalFields: number
    totalRows: number
    overallScore: number
    overallLabel: 'excellent' | 'good' | 'fair' | 'poor'
    fieldStats: IFieldStats[]
    issueCount: number
}

export interface IDQKeywordInfo {
    keyword: string
    caption: string
    type: string
    isMandatory: boolean
    options?: { value: string; display: string }[]
}

// ============================================================================
// Helpers
// ============================================================================

function getScoreLabel(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 90) return 'excellent'
    if (score >= 75) return 'good'
    if (score >= 50) return 'fair'
    return 'poor'
}

function inferType(values: string[]): string {
    if (values.length === 0) return 'Unknown'

    // Sample up to 100 values for type inference
    const sample = values.slice(0, 100)
    let numCount = 0
    let dateCount = 0

    for (const v of sample) {
        if (v === '') continue
        // Check if numeric
        if (!isNaN(Number(v)) && v.trim() !== '') {
            numCount++
            continue
        }
        // Check if date-like (ISO format or common patterns)
        if (
            /^\d{4}-\d{2}-\d{2}/.test(v) ||
            /^\d{2}[/-]\d{2}[/-]\d{4}/.test(v)
        ) {
            dateCount++
            continue
        }
    }

    const nonEmpty = sample.filter((v) => v !== '').length
    if (nonEmpty === 0) return 'Unknown'

    if (numCount / nonEmpty > 0.8) return 'Number'
    if (dateCount / nonEmpty > 0.8) return 'Date'
    return 'Text'
}

// ============================================================================
// Core Computation
// ============================================================================

/**
 * Compute per-field statistics for a dataset.
 *
 * @param data - Array of records (member or claims)
 * @param keywords - Keyword metadata describing expected fields
 * @param topN - Number of top values to return per field (default 5)
 */
export function computeFieldStats(
    data: Record<string, string | number>[],
    keywords: IDQKeywordInfo[],
    topN = 5
): IFieldStats[] {
    if (data.length === 0) return []

    const totalRows = data.length
    const stats: IFieldStats[] = []

    for (const kw of keywords) {
        const values: string[] = []
        let filledCount = 0
        const valueCounts = new Map<string, number>()
        const validOptions = kw.options
            ? new Set(kw.options.map((o) => o.value.toUpperCase()))
            : null
        let acceptableCount = 0
        const unfitMap = new Map<string, number>()

        for (const row of data) {
            const rawVal = row[kw.keyword]
            const strVal =
                rawVal !== undefined && rawVal !== null
                    ? String(rawVal).trim()
                    : ''
            values.push(strVal)

            if (strVal !== '') {
                filledCount++
                valueCounts.set(strVal, (valueCounts.get(strVal) || 0) + 1)

                // Check acceptability for List-type fields
                if (validOptions) {
                    if (validOptions.has(strVal.toUpperCase())) {
                        acceptableCount++
                    } else {
                        unfitMap.set(strVal, (unfitMap.get(strVal) || 0) + 1)
                    }
                } else {
                    acceptableCount++
                }
            }
        }

        const emptyCount = totalRows - filledCount
        const fillRate = totalRows > 0 ? filledCount / totalRows : 0
        const uniqueCount = valueCounts.size

        // Top values
        const topValues: ITopValue[] = [...valueCounts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, topN)
            .map(([value, count]) => ({
                value,
                count,
                percentage: filledCount > 0 ? (count / filledCount) * 100 : 0,
            }))

        // Unfit values
        const unfitValues: IUnfitValue[] = [...unfitMap.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, topN)

        // Acceptability rate
        const acceptabilityRate =
            filledCount > 0 ? acceptableCount / filledCount : 1

        // Type inference (sample first 100 values)
        const inferredType = inferType(values.slice(0, 100))

        // Score calculation
        const fillRateComponent = fillRate >= 0.95 ? 100 : fillRate * 100
        const acceptabilityComponent = acceptabilityRate * 100
        let score = fillRateComponent * 0.6 + acceptabilityComponent * 0.4

        // Mandatory penalty: cap at 60 if fill < 95%
        if (kw.isMandatory && fillRate < 0.95) {
            score = Math.min(score, 60)
        }

        score = Math.round(score * 10) / 10

        stats.push({
            keyword: kw.keyword,
            caption: kw.caption,
            type: kw.type,
            totalRows,
            filledCount,
            emptyCount,
            fillRate: Math.round(fillRate * 1000) / 10,
            uniqueCount,
            topValues,
            inferredType,
            acceptabilityRate: Math.round(acceptabilityRate * 1000) / 10,
            unfitValues,
            score,
            scoreLabel: getScoreLabel(score),
        })
    }

    return stats
}

/**
 * Compute overall data quality summary.
 *
 * @param data - Array of records
 * @param keywords - Keyword metadata
 */
export function computeDataQualitySummary(
    data: Record<string, string | number>[],
    keywords: IDQKeywordInfo[]
): IDataQualitySummary {
    if (data.length === 0 || keywords.length === 0) {
        return {
            totalFields: keywords.length,
            totalRows: data.length,
            overallScore: 0,
            overallLabel: 'poor',
            fieldStats: [],
            issueCount: 0,
        }
    }

    const fieldStats = computeFieldStats(data, keywords)

    // Weighted average: mandatory fields get 2x weight
    let totalWeight = 0
    let weightedSum = 0

    for (const fs of fieldStats) {
        const kw = keywords.find((k) => k.keyword === fs.keyword)
        const weight = kw?.isMandatory ? 2 : 1
        totalWeight += weight
        weightedSum += fs.score * weight
    }

    const overallScore =
        totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 10) / 10 : 0

    // Count issues: fields with score < 75 or fill rate < 95% for mandatory
    let issueCount = 0
    for (const fs of fieldStats) {
        const kw = keywords.find((k) => k.keyword === fs.keyword)
        if (fs.score < 75) issueCount++
        else if (kw?.isMandatory && fs.fillRate < 95) issueCount++
    }

    return {
        totalFields: fieldStats.length,
        totalRows: data.length,
        overallScore,
        overallLabel: getScoreLabel(overallScore),
        fieldStats,
        issueCount,
    }
}
