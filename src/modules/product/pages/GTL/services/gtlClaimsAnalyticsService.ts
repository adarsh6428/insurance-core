/**
 * GTL Claims Analytics Service
 *
 * Pure functions for computing death-claim analytics from ITransformedClaimsRecord data.
 * Used by the GTL Claims Analytics dashboard, HR Analytics, and UW Review panels.
 *
 * Key differences from GHI:
 *  - Mortality analysis: deaths per 1,000 lives, age-band mortality, occupation class mortality
 *  - Cause of death breakdown: NATURAL, ACCIDENTAL, SUICIDE, OTHER
 *  - Claim types: DEATH, ADB, CI, ATPD, TI (not hospitalization)
 *  - No hospitalization metrics (LOS, room type, network/non-network)
 *  - No maternity metrics
 *  - Claims rate per 1,000 lives (not per-capita)
 *  - Average claim amount = SA-based
 *  - Experience Modification Rating (EMR)
 *  - Investigation rate tracking
 *  - Early claim rate (claims within first 2 years of policy)
 */

import i18next from 'i18next'

// ============================================================================
// Types -- Core
// ============================================================================

export interface ITransformedClaimsRecord {
    claimId: string
    claimType: 'DEATH' | 'ADB' | 'CI' | 'ATPD' | 'TI'
    status:
        | 'PAID'
        | 'OUTSTANDING'
        | 'REJECTED'
        | 'DENIED'
        | 'UNDER_REVIEW'
        | 'SUBMITTED'
        | 'APPROVED'
        | 'SETTLED'
        | 'INVESTIGATION'
    employeeId: string
    memberName: string
    age: number
    gender: string
    designation?: string
    department?: string
    location?: string
    occupationClass?: string
    causeOfDeath?: 'NATURAL' | 'ACCIDENTAL' | 'SUICIDE' | 'OTHER'
    dateOfDeath?: string
    claimedAmount: number
    approvedAmount: number
    settledAmount: number
    sumAssured: number
    salary?: number
    submittedDate: string
    settlementDate?: string
    turnaroundDays?: number
    // Extended fields
    paidAmount?: number
    outstandingAmount?: number
    investigationFlag?: string
    earlyClaimFlag?: string
    firFlag?: string
    postMortemFlag?: string
    aboveFCLFlag?: string
    accidentIndicator?: string
    dateOfJoining?: string
    nomineeName?: string
    nomineeRelationship?: string
    claimYear?: number
    remarks?: string
}

export interface IGTLClaimsAnalytics {
    totalLives: number
    totalClaims: number
    totalClaimedAmount: number
    totalApprovedAmount: number
    totalSettledAmount: number
    totalSumAssured: number
    icr: number
    avgClaimSize: number
    claimFrequency: number // per 1,000 lives
    mortalityRatePM: number // deaths per 1,000 lives
    avgTurnaroundDays: number
    claimsByType: IChartDataItem[]
    claimsByStatus: IChartDataItem[]
    claimsByCauseOfDeath: IChartDataItem[]
    claimsByAgeBand: IChartDataItem[]
    claimsByDepartment: IChartDataItem[]
    claimsByLocation: IChartDataItem[]
    claimsByOccupationClass: IChartDataItem[]
    claimsByGender: IChartDataItem[]
    uniqueClaimants: number
    totalOutstandingAmount: number
}

export interface IChartDataItem {
    name: string
    value: number
    count?: number
    color?: string
}

export interface IClaimsFilterState {
    department: string
    location: string
    ageBand: string
    causeOfDeath: string
    claimType: string
    dateFrom: string
    dateTo: string
}

export interface IClaimsFilterOptions {
    departments: string[]
    locations: string[]
    ageBands: string[]
    causesOfDeath: string[]
    claimTypes: string[]
}

// ============================================================================
// Types -- Actuarial / Extended
// ============================================================================

export interface IGTLClaimsAnalyticsInput {
    claims: ITransformedClaimsRecord[]
    premiumAtInception?: number
    livesAtInception?: number
    totalSA?: number
    ibnrFactor?: number // Default 0.10 (10%)
    lagFactor?: number // Default 0.05 (5%)
    largeClaimThreshold?: number
}

export interface IGTLActuarialMetrics {
    // ICR / Loss Ratio
    icr: number | null
    lrRatio: number | null
    lrRatioLag: number | null

    // Mortality
    mortalityRate: number | null // deaths per 1,000 lives
    ageBandMortality: Record<string, number> // per-age-band deaths per 1,000
    occupationClassMortality: Record<string, number>

    // EMR
    emr: number | null

    // Claim frequency / severity
    claimFrequency: number // per 1,000 lives
    avgClaimSize: number
    investigationRate: number
    earlyClaimRate: number

    // Annualized
    annualizedClaimsAmount: number
    annualizedClaimsCount: number

    // Premium (passed through, not computed)
    premiumAtInception: number | null

    // IBNR
    ibnr: number | null
    claimsWithIBNRAmount: number | null
    claimsWithIBNRCount: number | null

    // Overall Paid / OS
    totalPaidAmount: number
    totalPaidCount: number
    totalOSAmount: number
    totalOSCount: number

    // Paid-to-Claim ratio
    paidToClaimRatio: number

    // Dates
    lastClaimUpdatedDate: string | null

    // Flag-based counts
    deathClaimCount: number
    accidentalDeathCount: number
    investigationCount: number
    earlyClaimCount: number
    aboveFCLCount: number

    // Cannot auto-compute
    avgInflationThreeYears: number | null
}

export interface ISeverityBracket {
    bracket: string
    count: number
    totalAmount: number
    percentOfTotal: number
}

export interface IMonthlyTrendItem {
    month: string
    claimsCount: number
    claimedAmount: number
    paidAmount: number
}

export interface IRiskIndicatorItem {
    count: number
    amount: number
    percentage: number
}

export interface IGTLRiskIndicators {
    accidentalDeath: IRiskIndicatorItem
    earlyDeath: IRiskIndicatorItem
    highSeverity: IRiskIndicatorItem
    investigation: IRiskIndicatorItem
    aboveFCL: IRiskIndicatorItem
    denials: IRiskIndicatorItem & {
        topReasons: { name: string; count: number; totalAmount: number }[]
    }
}

export interface ICauseOfDeathBreakdown {
    natural: IRiskIndicatorItem
    accidental: IRiskIndicatorItem
    suicide: IRiskIndicatorItem
    other: IRiskIndicatorItem
}

export interface IGTLClaimsAnalyticsResult {
    base: IGTLClaimsAnalytics
    actuarial: IGTLActuarialMetrics
    mortality: {
        byAgeBand: IChartDataItem[]
        byOccupationClass: IChartDataItem[]
        overallPM: number
    }
    causeOfDeath: ICauseOfDeathBreakdown
    severity: ISeverityBracket[]
    monthlyTrend: IMonthlyTrendItem[]
    riskIndicators: IGTLRiskIndicators
    largeClaims: ITransformedClaimsRecord[]
}

// ============================================================================
// UPPERCASE -> camelCase normalizer
// ============================================================================

const UPPERCASE_TO_CAMEL: Record<string, string> = {
    CLAIMNO: 'claimId',
    CLAIMTYPE: 'claimType',
    CLAIMSTATUS: 'status',
    EMPLOYEEID: 'employeeId',
    INSUREDNAME: 'memberName',
    AGE: 'age',
    GENDER: 'gender',
    DESIGNATION: 'designation',
    DEPARTMENT: 'department',
    LOCATION: 'location',
    OCCUPATIONCLASS: 'occupationClass',
    DATEOFDEATH: 'dateOfDeath',
    CAUSEOFDEATH: 'causeOfDeath',
    PLACEOFDEATH: 'placeOfDeath',
    SUMASSURED: 'sumAssured',
    CLAIMAMOUNT: 'claimedAmount',
    SETTLEDAMOUNT: 'settledAmount',
    SALARY: 'salary',
    CLAIMINTIMATIONDATE: 'submittedDate',
    CLAIMSETTLEMENTDATE: 'settlementDate',
    DATEOFJOINING: 'dateOfJoining',
    INVESTIGATIONFLAG: 'investigationFlag',
    EARLYCLAIMFLAG: 'earlyClaimFlag',
    FIRFLAG: 'firFlag',
    POSTMORTEMFLAG: 'postMortemFlag',
    ABOVEFCLFLAG: 'aboveFCLFlag',
    DEATHINDICATOR: 'deathIndicator',
    ACCIDENTINDICATOR: 'accidentIndicator',
    CLAIMYEAR: 'claimYear',
    NOMINEENAME: 'nomineeName',
    NOMINEERELATIONSHIP: 'nomineeRelationship',
    REMARKS: 'remarks',
    FIRNO: 'firNo',
    PAIDAMOUNT: 'paidAmount',
    OUTSTANDINGAMOUNT: 'outstandingAmount',
    APPROVEDAMOUNT: 'approvedAmount',
}

const NUMERIC_CAMEL_KEYS = new Set([
    'age',
    'claimedAmount',
    'approvedAmount',
    'paidAmount',
    'outstandingAmount',
    'sumAssured',
    'settledAmount',
    'salary',
    'claimYear',
])

function normalizeClaimRecords(
    records: Record<string, unknown>[]
): ITransformedClaimsRecord[] {
    if (records.length === 0) return []

    const sample = records[0]
    const isUpperCase =
        'CLAIMSTATUS' in sample || 'CLAIMNO' in sample || 'CLAIMTYPE' in sample

    if (!isUpperCase) {
        return records as unknown as ITransformedClaimsRecord[]
    }

    return records.map((rec) => {
        const normalized: Record<string, unknown> = {}
        for (const [key, val] of Object.entries(rec)) {
            const camelKey = UPPERCASE_TO_CAMEL[key] || key
            if (NUMERIC_CAMEL_KEYS.has(camelKey)) {
                normalized[camelKey] = val != null ? Number(val) || 0 : 0
            } else {
                normalized[camelKey] = val
            }
        }
        // Fallbacks for required fields
        if (!normalized.employeeId) normalized.employeeId = ''
        if (!normalized.memberName) normalized.memberName = ''
        if (!normalized.settledAmount)
            normalized.settledAmount = normalized.paidAmount || 0
        if (!normalized.claimId) normalized.claimId = ''
        if (!normalized.claimType) normalized.claimType = 'DEATH'
        if (!normalized.status) normalized.status = 'SUBMITTED'
        return normalized as unknown as ITransformedClaimsRecord
    })
}

// ============================================================================
// Age band helper
// ============================================================================

function getAgeBand(age: number): string {
    if (age < 26) return '18-25'
    if (age < 36) return '26-35'
    if (age < 46) return '36-45'
    if (age < 56) return '46-55'
    if (age < 61) return '56-60'
    return '60+'
}

// ============================================================================
// Status helpers
// ============================================================================

const PAID_STATUSES = new Set(['PAID', 'SETTLED', 'APPROVED'])
const OS_STATUSES = new Set([
    'OUTSTANDING',
    'SUBMITTED',
    'UNDER_REVIEW',
    'INVESTIGATION',
])
const DENIED_STATUSES = new Set(['DENIED', 'REJECTED'])

function isPaid(status: string): boolean {
    return PAID_STATUSES.has(status)
}

function isOutstanding(status: string): boolean {
    return OS_STATUSES.has(status)
}

function isYes(val: string | undefined): boolean {
    if (!val) return false
    const v = val.toUpperCase().trim()
    return v === 'Y' || v === 'YES' || v === 'TRUE' || v === '1'
}

// ============================================================================
// Date helpers
// ============================================================================

function parseDate(dateStr: string | undefined): Date | null {
    if (!dateStr) return null
    const d = new Date(dateStr)
    return isNaN(d.getTime()) ? null : d
}

function monthDiff(d1: Date, d2: Date): number {
    return (
        Math.abs(
            (d2.getFullYear() - d1.getFullYear()) * 12 +
                (d2.getMonth() - d1.getMonth())
        ) + 1
    )
}

function formatMonthKey(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// ============================================================================
// Severity bracket helper (SA-based)
// ============================================================================

function getSeverityBracket(amount: number): string {
    if (amount < 500000) return '<5L'
    if (amount < 1000000) return '5L-10L'
    if (amount < 2500000) return '10L-25L'
    if (amount < 5000000) return '25L-50L'
    if (amount < 10000000) return '50L-1Cr'
    return '1Cr+'
}

const SEVERITY_ORDER = [
    '<5L',
    '5L-10L',
    '10L-25L',
    '25L-50L',
    '50L-1Cr',
    '1Cr+',
]

// ============================================================================
// Core analytics computation (overloaded)
// ============================================================================

export function computeClaimsAnalytics(
    claims: ITransformedClaimsRecord[]
): IGTLClaimsAnalytics
export function computeClaimsAnalytics(
    input: IGTLClaimsAnalyticsInput
): IGTLClaimsAnalyticsResult
export function computeClaimsAnalytics(
    arg: ITransformedClaimsRecord[] | IGTLClaimsAnalyticsInput
): IGTLClaimsAnalytics | IGTLClaimsAnalyticsResult {
    // Backward-compatible: if passed an array directly, return base analytics
    if (Array.isArray(arg)) {
        return computeBaseAnalytics(
            normalizeClaimRecords(arg as unknown as Record<string, unknown>[])
        )
    }

    // Extended mode: return full IGTLClaimsAnalyticsResult
    const {
        claims: rawClaims,
        premiumAtInception,
        livesAtInception,
        totalSA,
        ibnrFactor = 0.1,
        lagFactor = 0.05,
    } = arg
    const claims = normalizeClaimRecords(
        rawClaims as unknown as Record<string, unknown>[]
    )

    if (claims.length === 0) {
        return {
            base: getEmptyAnalytics(),
            actuarial: getEmptyActuarialMetrics(),
            mortality: { byAgeBand: [], byOccupationClass: [], overallPM: 0 },
            causeOfDeath: getEmptyCauseOfDeath(),
            severity: [],
            monthlyTrend: [],
            riskIndicators: getEmptyRiskIndicators(),
            largeClaims: [],
        }
    }

    const base = computeBaseAnalytics(claims, livesAtInception)

    // --- Single-pass accumulators ---
    let totalPaidAmt = 0
    let totalPaidCnt = 0
    let totalOSAmt = 0
    let totalOSCnt = 0
    let totalApproved = 0

    let deathCnt = 0
    let accidentalDeathCnt = 0
    let investigationCnt = 0
    let earlyClaimCnt = 0
    let aboveFCLCnt = 0

    // Cause of death accumulators
    let codNaturalCnt = 0,
        codNaturalAmt = 0
    let codAccidentalCnt = 0,
        codAccidentalAmt = 0
    let codSuicideCnt = 0,
        codSuicideAmt = 0
    let codOtherCnt = 0,
        codOtherAmt = 0

    let minDate: Date | null = null
    let maxDate: Date | null = null
    let lastDate: Date | null = null

    const monthlyMap = new Map<
        string,
        { count: number; claimed: number; paid: number }
    >()
    const severityMap = new Map<string, { count: number; amount: number }>()
    // Mortality by age band: track deaths + lives to compute rate
    const ageBandDeathMap = new Map<string, number>()
    const ageBandLivesMap = new Map<string, number>()
    const occClassDeathMap = new Map<string, number>()
    const occClassLivesMap = new Map<string, number>()

    for (const c of claims) {
        const paid = c.paidAmount ?? c.settledAmount ?? 0
        const os = c.outstandingAmount ?? 0
        const claimed = c.claimedAmount ?? 0
        const approved = c.approvedAmount ?? 0
        const claimPaid = isPaid(c.status)
        const claimOS = isOutstanding(c.status)

        totalApproved += approved

        // Paid / Outstanding
        if (claimPaid) {
            totalPaidCnt++
            totalPaidAmt += paid || claimed
        }
        if (claimOS) {
            totalOSCnt++
            totalOSAmt += os || claimed
        }

        // Claim type counts
        if (c.claimType === 'DEATH' || c.claimType === 'ADB') {
            deathCnt++
        }

        // Accidental deaths
        if (c.causeOfDeath === 'ACCIDENTAL' || isYes(c.accidentIndicator)) {
            accidentalDeathCnt++
        }

        // Investigation
        if (isYes(c.investigationFlag) || c.status === 'INVESTIGATION') {
            investigationCnt++
        }

        // Early claims
        if (isYes(c.earlyClaimFlag)) {
            earlyClaimCnt++
        }

        // Above FCL
        if (isYes(c.aboveFCLFlag)) {
            aboveFCLCnt++
        }

        // Cause of death breakdown
        const cod = c.causeOfDeath || 'OTHER'
        switch (cod) {
            case 'NATURAL':
                codNaturalCnt++
                codNaturalAmt += claimed
                break
            case 'ACCIDENTAL':
                codAccidentalCnt++
                codAccidentalAmt += claimed
                break
            case 'SUICIDE':
                codSuicideCnt++
                codSuicideAmt += claimed
                break
            default:
                codOtherCnt++
                codOtherAmt += claimed
                break
        }

        // Age-band mortality tracking
        const band = getAgeBand(c.age)
        ageBandDeathMap.set(band, (ageBandDeathMap.get(band) || 0) + 1)
        ageBandLivesMap.set(band, (ageBandLivesMap.get(band) || 0) + 1)

        // Occupation class mortality tracking
        const occ =
            c.occupationClass || i18next.t('gtl.claims.unknown', 'Unknown')
        occClassDeathMap.set(occ, (occClassDeathMap.get(occ) || 0) + 1)
        occClassLivesMap.set(occ, (occClassLivesMap.get(occ) || 0) + 1)

        // Date tracking
        const deathDate = parseDate(c.dateOfDeath) || parseDate(c.submittedDate)
        const settlDate = parseDate(c.settlementDate)

        if (deathDate) {
            if (!minDate || deathDate < minDate) minDate = deathDate
            if (!maxDate || deathDate > maxDate) maxDate = deathDate

            // Monthly trend
            const mk = formatMonthKey(deathDate)
            const existing = monthlyMap.get(mk) || {
                count: 0,
                claimed: 0,
                paid: 0,
            }
            existing.count++
            existing.claimed += claimed
            existing.paid += paid
            monthlyMap.set(mk, existing)
        }

        // Last claim date
        const candidateDate = settlDate || deathDate
        if (candidateDate && (!lastDate || candidateDate > lastDate)) {
            lastDate = candidateDate
        }

        // Severity bracket (SA-based)
        const bracket = getSeverityBracket(c.sumAssured || claimed)
        const sev = severityMap.get(bracket) || { count: 0, amount: 0 }
        sev.count++
        sev.amount += c.sumAssured || claimed
        severityMap.set(bracket, sev)
    }

    // --- Post-loop computations ---
    const totalClaims = claims.length
    const monthsCovered = minDate && maxDate ? monthDiff(minDate, maxDate) : 1
    const annualizedClaimsAmount =
        base.totalClaimedAmount * (12 / monthsCovered)
    const annualizedClaimsCount = totalClaims * (12 / monthsCovered)

    const incurredTotal = totalPaidAmt + totalOSAmt

    // ICR (Incurred Claims Ratio)
    const icrValue =
        premiumAtInception && premiumAtInception > 0
            ? (incurredTotal / premiumAtInception) * 100
            : null

    // Loss Ratio
    const lrRatio = icrValue
    const lrRatioLag = lrRatio !== null ? lrRatio * (1 + lagFactor) : null

    // IBNR
    const ibnr = incurredTotal * ibnrFactor
    const claimsWithIBNRAmount = incurredTotal + ibnr
    const claimsWithIBNRCount = Math.ceil(totalClaims * (1 + ibnrFactor))

    // Mortality rate (deaths per 1,000 lives)
    const effectiveLives = livesAtInception || base.totalLives
    const mortalityRate =
        effectiveLives > 0 ? (deathCnt / effectiveLives) * 1000 : null

    // EMR = actual incurred / expected incurred
    // Expected = standard mortality (2.0 per mille) * totalSA / 1000
    const STANDARD_MORTALITY_PM = 2.0
    const expectedIncurred =
        totalSA && totalSA > 0 ? (STANDARD_MORTALITY_PM / 1000) * totalSA : null
    const emr =
        expectedIncurred && expectedIncurred > 0
            ? incurredTotal / expectedIncurred
            : null

    // Claim frequency per 1,000 lives
    const claimFrequency =
        effectiveLives > 0 ? (totalClaims / effectiveLives) * 1000 : 0

    // Average claim size (SA-based)
    const avgClaimSize =
        totalClaims > 0 ? base.totalClaimedAmount / totalClaims : 0

    // Investigation rate
    const investigationRate =
        totalClaims > 0 ? (investigationCnt / totalClaims) * 100 : 0

    // Early claim rate
    const earlyClaimRate =
        totalClaims > 0 ? (earlyClaimCnt / totalClaims) * 100 : 0

    // Paid-to-claim ratio
    const paidToClaimRatio =
        base.totalClaimedAmount > 0
            ? (totalPaidAmt / base.totalClaimedAmount) * 100
            : 0

    const lastClaimUpdatedDate = lastDate
        ? `${String(lastDate.getDate()).padStart(2, '0')}-${String(lastDate.getMonth() + 1).padStart(2, '0')}-${lastDate.getFullYear()}`
        : null

    // --- Age-band mortality rates (per 1,000) ---
    const ageBandMortality: Record<string, number> = {}
    for (const [band, deaths] of ageBandDeathMap) {
        const lives = ageBandLivesMap.get(band) || 1
        ageBandMortality[band] =
            effectiveLives > 0
                ? (deaths / effectiveLives) * 1000
                : (deaths / lives) * 1000
    }

    // --- Occupation class mortality rates (per 1,000) ---
    const occupationClassMortality: Record<string, number> = {}
    for (const [occ, deaths] of occClassDeathMap) {
        const lives = occClassLivesMap.get(occ) || 1
        occupationClassMortality[occ] =
            effectiveLives > 0
                ? (deaths / effectiveLives) * 1000
                : (deaths / lives) * 1000
    }

    // --- Build actuarial metrics ---
    const actuarial: IGTLActuarialMetrics = {
        icr: icrValue,
        lrRatio,
        lrRatioLag,
        mortalityRate,
        ageBandMortality,
        occupationClassMortality,
        emr,
        claimFrequency,
        avgClaimSize,
        investigationRate,
        earlyClaimRate,
        annualizedClaimsAmount,
        annualizedClaimsCount,
        premiumAtInception: premiumAtInception ?? null,
        ibnr,
        claimsWithIBNRAmount,
        claimsWithIBNRCount,
        totalPaidAmount: totalPaidAmt,
        totalPaidCount: totalPaidCnt,
        totalOSAmount: totalOSAmt,
        totalOSCount: totalOSCnt,
        paidToClaimRatio,
        lastClaimUpdatedDate,
        deathClaimCount: deathCnt,
        accidentalDeathCount: accidentalDeathCnt,
        investigationCount: investigationCnt,
        earlyClaimCount: earlyClaimCnt,
        aboveFCLCount: aboveFCLCnt,
        avgInflationThreeYears: null, // Manual input only
    }

    // --- Severity distribution (SA-based brackets) ---
    const severity: ISeverityBracket[] = SEVERITY_ORDER.map((bracket) => {
        const data = severityMap.get(bracket) || { count: 0, amount: 0 }
        return {
            bracket,
            count: data.count,
            totalAmount: data.amount,
            percentOfTotal:
                totalClaims > 0 ? (data.count / totalClaims) * 100 : 0,
        }
    })

    // --- Monthly trend ---
    const monthlyTrend: IMonthlyTrendItem[] = Array.from(monthlyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, data]) => ({
            month,
            claimsCount: data.count,
            claimedAmount: data.claimed,
            paidAmount: data.paid,
        }))

    // --- Mortality breakdown by age band and occupation class ---
    const mortalityByAgeBand: IChartDataItem[] = Array.from(
        ageBandDeathMap.entries()
    )
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([band, deaths]) => ({
            name: band,
            value: ageBandMortality[band] || 0,
            count: deaths,
        }))

    const mortalityByOccClass: IChartDataItem[] = Array.from(
        occClassDeathMap.entries()
    )
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([occ, deaths]) => ({
            name: occ,
            value: occupationClassMortality[occ] || 0,
            count: deaths,
        }))

    // --- Cause of death breakdown ---
    const causeOfDeath: ICauseOfDeathBreakdown = {
        natural: {
            count: codNaturalCnt,
            amount: codNaturalAmt,
            percentage:
                totalClaims > 0 ? (codNaturalCnt / totalClaims) * 100 : 0,
        },
        accidental: {
            count: codAccidentalCnt,
            amount: codAccidentalAmt,
            percentage:
                totalClaims > 0 ? (codAccidentalCnt / totalClaims) * 100 : 0,
        },
        suicide: {
            count: codSuicideCnt,
            amount: codSuicideAmt,
            percentage:
                totalClaims > 0 ? (codSuicideCnt / totalClaims) * 100 : 0,
        },
        other: {
            count: codOtherCnt,
            amount: codOtherAmt,
            percentage: totalClaims > 0 ? (codOtherCnt / totalClaims) * 100 : 0,
        },
    }

    // --- Risk indicators ---
    const HIGH_SEVERITY_THRESHOLD = 5000000 // 50L (SA-based, higher than GHI)

    let highSevCnt = 0,
        highSevAmt = 0
    let denialCnt = 0,
        denialAmt = 0
    const denialReasonMap = new Map<
        string,
        { count: number; totalAmount: number }
    >()

    for (const c of claims) {
        const claimed = c.claimedAmount ?? 0
        const sa = c.sumAssured ?? 0

        if (
            sa >= HIGH_SEVERITY_THRESHOLD ||
            claimed >= HIGH_SEVERITY_THRESHOLD
        ) {
            highSevCnt++
            highSevAmt += claimed
        }
        if (DENIED_STATUSES.has(c.status)) {
            denialCnt++
            denialAmt += claimed
            const reason =
                c.causeOfDeath ||
                c.remarks ||
                i18next.t('gtl.claims.unknown', 'Unknown')
            const existing = denialReasonMap.get(reason) || {
                count: 0,
                totalAmount: 0,
            }
            existing.count++
            existing.totalAmount += claimed
            denialReasonMap.set(reason, existing)
        }
    }

    const topDenialReasons = Array.from(denialReasonMap.entries())
        .map(([name, data]) => ({
            name,
            count: data.count,
            totalAmount: data.totalAmount,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)

    // Early death = claims flagged as early (within first 2 years)
    const earlyDeathAmt = claims
        .filter((c) => isYes(c.earlyClaimFlag))
        .reduce((sum, c) => sum + (c.claimedAmount ?? 0), 0)

    // Accidental death amount
    const accidentalDeathAmt = claims
        .filter(
            (c) => c.causeOfDeath === 'ACCIDENTAL' || isYes(c.accidentIndicator)
        )
        .reduce((sum, c) => sum + (c.claimedAmount ?? 0), 0)

    // Investigation amount
    const investigationAmt = claims
        .filter(
            (c) => isYes(c.investigationFlag) || c.status === 'INVESTIGATION'
        )
        .reduce((sum, c) => sum + (c.claimedAmount ?? 0), 0)

    // Above FCL amount
    const aboveFCLAmt = claims
        .filter((c) => isYes(c.aboveFCLFlag))
        .reduce((sum, c) => sum + (c.claimedAmount ?? 0), 0)

    const riskIndicators: IGTLRiskIndicators = {
        accidentalDeath: {
            count: accidentalDeathCnt,
            amount: accidentalDeathAmt,
            percentage:
                totalClaims > 0 ? (accidentalDeathCnt / totalClaims) * 100 : 0,
        },
        earlyDeath: {
            count: earlyClaimCnt,
            amount: earlyDeathAmt,
            percentage:
                totalClaims > 0 ? (earlyClaimCnt / totalClaims) * 100 : 0,
        },
        highSeverity: {
            count: highSevCnt,
            amount: highSevAmt,
            percentage: totalClaims > 0 ? (highSevCnt / totalClaims) * 100 : 0,
        },
        investigation: {
            count: investigationCnt,
            amount: investigationAmt,
            percentage:
                totalClaims > 0 ? (investigationCnt / totalClaims) * 100 : 0,
        },
        aboveFCL: {
            count: aboveFCLCnt,
            amount: aboveFCLAmt,
            percentage: totalClaims > 0 ? (aboveFCLCnt / totalClaims) * 100 : 0,
        },
        denials: {
            count: denialCnt,
            amount: denialAmt,
            percentage: totalClaims > 0 ? (denialCnt / totalClaims) * 100 : 0,
            topReasons: topDenialReasons,
        },
    }

    // --- Large claims (top 10 by SA) ---
    const largeClaims = [...claims]
        .sort((a, b) => (b.sumAssured ?? 0) - (a.sumAssured ?? 0))
        .slice(0, 10)

    return {
        base,
        actuarial,
        mortality: {
            byAgeBand: mortalityByAgeBand,
            byOccupationClass: mortalityByOccClass,
            overallPM: mortalityRate ?? 0,
        },
        causeOfDeath,
        severity,
        monthlyTrend,
        riskIndicators,
        largeClaims,
    }
}

// ============================================================================
// Base analytics
// ============================================================================

function computeBaseAnalytics(
    claims: ITransformedClaimsRecord[],
    livesAtInception?: number
): IGTLClaimsAnalytics {
    if (claims.length === 0) {
        return getEmptyAnalytics()
    }

    const uniqueEmployees = new Set(claims.map((c) => c.employeeId))
    const totalLives = livesAtInception || uniqueEmployees.size
    const totalClaims = claims.length
    const totalClaimedAmount = claims.reduce(
        (sum, c) => sum + (c.claimedAmount ?? 0),
        0
    )
    const totalApprovedAmount = claims.reduce(
        (sum, c) => sum + (c.approvedAmount ?? 0),
        0
    )
    const totalSettledAmount = claims.reduce(
        (sum, c) => sum + (c.settledAmount ?? 0),
        0
    )
    const totalSumAssured = claims.reduce(
        (sum, c) => sum + (c.sumAssured ?? 0),
        0
    )
    const totalOutstandingAmount = claims.reduce(
        (sum, c) => sum + (c.outstandingAmount ?? 0),
        0
    )

    const claimsWithTAT = claims.filter((c) => c.turnaroundDays != null)
    const avgTAT =
        claimsWithTAT.length > 0
            ? claimsWithTAT.reduce(
                  (sum, c) => sum + (c.turnaroundDays || 0),
                  0
              ) / claimsWithTAT.length
            : 0

    // Deaths per 1,000 lives
    const deathClaims = claims.filter(
        (c) => c.claimType === 'DEATH' || c.claimType === 'ADB'
    )
    const mortalityRatePM =
        totalLives > 0 ? (deathClaims.length / totalLives) * 1000 : 0

    const claimsByType = groupAndCount(claims, 'claimType')
    const claimsByStatus = groupAndCount(claims, 'status')
    const claimsByCauseOfDeath = groupAndCount(claims, 'causeOfDeath')
    const claimsByAgeBand = groupByAmount(claims, (c) => getAgeBand(c.age))
    const claimsByDepartment = groupByAmount(
        claims,
        (c) => c.department || i18next.t('gtl.claims.unknown', 'Unknown')
    )
    const claimsByLocation = groupByAmount(
        claims,
        (c) => c.location || i18next.t('gtl.claims.unknown', 'Unknown')
    )
    const claimsByOccupationClass = groupAndCount(claims, 'occupationClass')
    const claimsByGender = groupAndCount(claims, 'gender')

    return {
        totalLives,
        totalClaims,
        totalClaimedAmount,
        totalApprovedAmount,
        totalSettledAmount,
        totalSumAssured,
        icr:
            totalSumAssured > 0
                ? (totalSettledAmount / totalSumAssured) * 100
                : 0,
        avgClaimSize: totalClaims > 0 ? totalClaimedAmount / totalClaims : 0,
        claimFrequency: totalLives > 0 ? (totalClaims / totalLives) * 1000 : 0,
        mortalityRatePM,
        avgTurnaroundDays: Math.round(avgTAT * 10) / 10,
        claimsByType,
        claimsByStatus,
        claimsByCauseOfDeath,
        claimsByAgeBand,
        claimsByDepartment,
        claimsByLocation,
        claimsByOccupationClass,
        claimsByGender,
        uniqueClaimants: uniqueEmployees.size,
        totalOutstandingAmount,
    }
}

// ============================================================================
// mapActuarialToFormFields -- bridges computed metrics -> PREVIOUSPOLICYSECTION
// ============================================================================

export function mapActuarialToFormFields(
    metrics: IGTLActuarialMetrics
): Record<string, string> {
    const fields: Record<string, string> = {}

    const setIfDefined = (
        key: string,
        val: number | string | null | undefined
    ) => {
        if (val !== null && val !== undefined && val !== '') {
            fields[key] = String(val)
        }
    }

    // Loss Ratio / ICR
    setIfDefined(
        'LRRATIO',
        metrics.lrRatio !== null ? metrics.lrRatio.toFixed(2) : null
    )
    setIfDefined('ICR', metrics.icr !== null ? metrics.icr.toFixed(2) : null)

    // Mortality
    setIfDefined(
        'MORTALITYRATE',
        metrics.mortalityRate !== null ? metrics.mortalityRate.toFixed(4) : null
    )
    setIfDefined('EMR', metrics.emr !== null ? metrics.emr.toFixed(4) : null)

    // Paid / Outstanding
    setIfDefined('TOTALPAIDCOUNT', metrics.totalPaidCount)
    setIfDefined('TOTALPAIDAMOUNT', metrics.totalPaidAmount)
    setIfDefined('TOTALOSCOUNT', metrics.totalOSCount)
    setIfDefined('TOTALOSAMOUNT', metrics.totalOSAmount)

    // Frequencies and rates
    setIfDefined('CLAIMFREQUENCY', metrics.claimFrequency.toFixed(4))
    setIfDefined('AVGCLAIMSIZE', metrics.avgClaimSize.toFixed(2))
    setIfDefined('INVESTIGATIONRATE', metrics.investigationRate.toFixed(2))
    setIfDefined('EARLYCLAIMRATE', metrics.earlyClaimRate.toFixed(2))

    // IBNR
    setIfDefined('CLAIMSWITHIBNRCOUNT', metrics.claimsWithIBNRCount)
    setIfDefined(
        'CLAIMSWITHIBNRAMOUNT',
        metrics.claimsWithIBNRAmount !== null
            ? metrics.claimsWithIBNRAmount.toFixed(2)
            : null
    )

    // Annualized
    setIfDefined(
        'ANNUALIZEDCLAIMSAMOUNT',
        metrics.annualizedClaimsAmount.toFixed(2)
    )
    setIfDefined(
        'ANNUALIZEDCLAIMSCOUNT',
        metrics.annualizedClaimsCount.toFixed(0)
    )

    // Dates
    setIfDefined('LASTCLAIMUPDATEDDATE', metrics.lastClaimUpdatedDate)

    // Flag counts
    setIfDefined('DEATHCLAIMCOUNT', metrics.deathClaimCount)
    setIfDefined('ACCIDENTALDEATHCOUNT', metrics.accidentalDeathCount)
    setIfDefined('INVESTIGATIONCOUNT', metrics.investigationCount)
    setIfDefined('EARLYCLAIMCOUNT', metrics.earlyClaimCount)
    setIfDefined('ABOVEFCLCOUNT', metrics.aboveFCLCount)

    // Boolean flags
    fields['DEATHCLAIM'] = metrics.deathClaimCount > 0 ? 'Y' : 'N'
    fields['INVESTIGATIONFLAG'] = metrics.investigationCount > 0 ? 'Y' : 'N'
    fields['EARLYCLAIMFLAG'] = metrics.earlyClaimCount > 0 ? 'Y' : 'N'
    fields['ABOVEFCLFLAG'] = metrics.aboveFCLCount > 0 ? 'Y' : 'N'

    // PREMIUMATINCEPTION -- NOT overridden (user input)
    // AVGINFLATIONTHREEYEARS -- NOT overridden (manual)

    return fields
}

// ============================================================================
// Filter functions
// ============================================================================

export function applyClaimsFilters(
    claims: ITransformedClaimsRecord[],
    filters: IClaimsFilterState
): ITransformedClaimsRecord[] {
    let filtered = [...claims]

    if (filters.department) {
        filtered = filtered.filter((c) => c.department === filters.department)
    }
    if (filters.location) {
        filtered = filtered.filter((c) => c.location === filters.location)
    }
    if (filters.ageBand) {
        filtered = filtered.filter((c) => getAgeBand(c.age) === filters.ageBand)
    }
    if (filters.causeOfDeath) {
        filtered = filtered.filter(
            (c) => c.causeOfDeath === filters.causeOfDeath
        )
    }
    if (filters.claimType) {
        filtered = filtered.filter((c) => c.claimType === filters.claimType)
    }
    if (filters.dateFrom) {
        filtered = filtered.filter((c) => c.submittedDate >= filters.dateFrom)
    }
    if (filters.dateTo) {
        filtered = filtered.filter((c) => c.submittedDate <= filters.dateTo)
    }

    return filtered
}

export function deriveFilterOptions(
    claims: ITransformedClaimsRecord[]
): IClaimsFilterOptions {
    const departments = [
        ...new Set(claims.map((c) => c.department).filter(Boolean)),
    ] as string[]
    const locations = [
        ...new Set(claims.map((c) => c.location).filter(Boolean)),
    ] as string[]
    const ageBands = [...new Set(claims.map((c) => getAgeBand(c.age)))].sort()
    const causesOfDeath = [
        ...new Set(claims.map((c) => c.causeOfDeath).filter(Boolean)),
    ] as string[]
    const claimTypes = [
        ...new Set(claims.map((c) => c.claimType).filter(Boolean)),
    ] as string[]

    return { departments, locations, ageBands, causesOfDeath, claimTypes }
}

// ============================================================================
// Helpers
// ============================================================================

function groupAndCount(
    claims: ITransformedClaimsRecord[],
    key: keyof ITransformedClaimsRecord
): IChartDataItem[] {
    const map = new Map<string, number>()
    for (const claim of claims) {
        const val = String(
            claim[key] || i18next.t('gtl.claims.unknown', 'Unknown')
        )
        map.set(val, (map.get(val) || 0) + 1)
    }
    return Array.from(map.entries()).map(([name, count]) => ({
        name,
        value: count,
        count,
    }))
}

function groupByAmount(
    claims: ITransformedClaimsRecord[],
    keyFn: (c: ITransformedClaimsRecord) => string
): IChartDataItem[] {
    const map = new Map<string, { amount: number; count: number }>()
    for (const claim of claims) {
        const key = keyFn(claim)
        const existing = map.get(key) || { amount: 0, count: 0 }
        existing.amount += claim.claimedAmount
        existing.count += 1
        map.set(key, existing)
    }
    return Array.from(map.entries())
        .map(([name, data]) => ({
            name,
            value: data.amount,
            count: data.count,
        }))
        .sort((a, b) => b.value - a.value)
}

// ============================================================================
// Empty-state factories
// ============================================================================

function getEmptyAnalytics(): IGTLClaimsAnalytics {
    return {
        totalLives: 0,
        totalClaims: 0,
        totalClaimedAmount: 0,
        totalApprovedAmount: 0,
        totalSettledAmount: 0,
        totalSumAssured: 0,
        icr: 0,
        avgClaimSize: 0,
        claimFrequency: 0,
        mortalityRatePM: 0,
        avgTurnaroundDays: 0,
        claimsByType: [],
        claimsByStatus: [],
        claimsByCauseOfDeath: [],
        claimsByAgeBand: [],
        claimsByDepartment: [],
        claimsByLocation: [],
        claimsByOccupationClass: [],
        claimsByGender: [],
        uniqueClaimants: 0,
        totalOutstandingAmount: 0,
    }
}

function getEmptyActuarialMetrics(): IGTLActuarialMetrics {
    return {
        icr: null,
        lrRatio: null,
        lrRatioLag: null,
        mortalityRate: null,
        ageBandMortality: {},
        occupationClassMortality: {},
        emr: null,
        claimFrequency: 0,
        avgClaimSize: 0,
        investigationRate: 0,
        earlyClaimRate: 0,
        annualizedClaimsAmount: 0,
        annualizedClaimsCount: 0,
        premiumAtInception: null,
        ibnr: null,
        claimsWithIBNRAmount: null,
        claimsWithIBNRCount: null,
        totalPaidAmount: 0,
        totalPaidCount: 0,
        totalOSAmount: 0,
        totalOSCount: 0,
        paidToClaimRatio: 0,
        lastClaimUpdatedDate: null,
        deathClaimCount: 0,
        accidentalDeathCount: 0,
        investigationCount: 0,
        earlyClaimCount: 0,
        aboveFCLCount: 0,
        avgInflationThreeYears: null,
    }
}

function getEmptyCauseOfDeath(): ICauseOfDeathBreakdown {
    const empty: IRiskIndicatorItem = { count: 0, amount: 0, percentage: 0 }
    return {
        natural: { ...empty },
        accidental: { ...empty },
        suicide: { ...empty },
        other: { ...empty },
    }
}

function getEmptyRiskIndicators(): IGTLRiskIndicators {
    const empty: IRiskIndicatorItem = { count: 0, amount: 0, percentage: 0 }
    return {
        accidentalDeath: { ...empty },
        earlyDeath: { ...empty },
        highSeverity: { ...empty },
        investigation: { ...empty },
        aboveFCL: { ...empty },
        denials: { ...empty, topReasons: [] },
    }
}
