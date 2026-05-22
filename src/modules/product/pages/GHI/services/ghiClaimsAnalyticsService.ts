/**
 * GHI Claims Analytics Service
 *
 * Pure functions for computing claims analytics from ITransformedClaimsRecord data.
 * Used by both the Claims Analytics dashboard and the HR Analytics dashboard.
 *
 * Extended with actuarial metrics computation (33 metrics mapping to
 * PREVIOUSPOLICYSECTION/CLAIMSHISTORY form fields) and supporting analytics
 * for severity distribution, repeat claimants, monthly trend, and cost control.
 */

// ============================================================================
// Types — Core
// ============================================================================

export interface ITransformedClaimsRecord {
    claimId: string
    claimType: 'CASHLESS' | 'REIMBURSEMENT'
    status:
        | 'SUBMITTED'
        | 'UNDER_REVIEW'
        | 'APPROVED'
        | 'PARTIALLY_APPROVED'
        | 'REJECTED'
        | 'SETTLED'
        | 'PAID'
        | 'OUTSTANDING'
        | 'DENIED'
        | 'INPROCESS'
    memberId: string
    memberName: string
    employeeId: string
    age: number
    gender: string
    relationship: string
    department?: string
    location?: string
    diagnosis: string
    diagnosisCategory?: string
    hospitalName: string
    admissionDate: string
    dischargeDate?: string
    claimedAmount: number
    approvedAmount: number
    settledAmount: number
    sumInsured: number
    planName?: string
    submittedDate: string
    settlementDate?: string
    turnaroundDays?: number
    // Extended fields for actuarial computation
    paidAmount?: number
    outstandingAmount?: number
    preAuthNo?: string
    deathFlag?: string
    chronicFlag?: string
    surgicalFlag?: string
    rtaFlag?: string
    losDays?: number
}

export interface IClaimsAnalytics {
    totalLives: number
    totalClaims: number
    totalClaimedAmount: number
    totalApprovedAmount: number
    totalSettledAmount: number
    totalSumInsured: number
    icr: number
    avgClaimSize: number
    claimFrequency: number
    cashlessPercent: number
    reimbursementPercent: number
    avgTurnaroundDays: number
    utilizationPercent: number
    claimsByType: IChartDataItem[]
    claimsByStatus: IChartDataItem[]
    claimsByDiagnosis: IChartDataItem[]
    claimsByAgeBand: IChartDataItem[]
    claimsByDepartment: IChartDataItem[]
    claimsByLocation: IChartDataItem[]
    uniqueClaimants: number
    claimantPercent: number
    remainingSI: number
    claimsByRelationship: IChartDataItem[]
    claimsByGender: IChartDataItem[]
    claimsByHospital: IChartDataItem[]
    claimsByRoomType: IChartDataItem[]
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
    dateFrom: string
    dateTo: string
}

export interface IClaimsFilterOptions {
    departments: string[]
    locations: string[]
    ageBands: string[]
}

// ============================================================================
// Types — Actuarial Metrics
// ============================================================================

export interface IClaimsAnalyticsInput {
    claims: ITransformedClaimsRecord[]
    totalPremium?: number
    totalLives?: number
    ibnrFactor?: number // Default 0.10 (10%)
    lagFactor?: number // Default 0.05 (5%)
    largeClaimThreshold?: number
}

export interface IRiskIndicatorItem {
    count: number
    amount: number
    percentage: number
}

export interface IRiskIndicators {
    preExisting: IRiskIndicatorItem
    maternity: IRiskIndicatorItem
    highSeverity: IRiskIndicatorItem
    denials: IRiskIndicatorItem & {
        topReasons: { name: string; count: number; totalAmount: number }[]
    }
}

export interface IFinancialOverview {
    claimedVsPaid: {
        claimed: number
        approved: number
        paid: number
        outstanding: number
    }
    avgLOS: number
    avgLOSByRelationship: Record<string, number>
    siUtilization: number
}

export interface IActuarialMetrics {
    // Loss Ratio
    lrRatio: number | null
    lrRatioLag: number | null

    // Annualized
    annualizedClaimsAmount: number
    annualizedClaimsCount: number

    // Premium (passed through from input — NOT computed)
    premiumAtInception: number | null
    finalPremiumPaid: number | null

    // IBNR
    ibnr: number | null
    claimsWithIBNRAmount: number | null
    claimsWithIBNRCount: number | null

    // Overall Paid/OS
    totalPaidAmount: number
    totalPaidCount: number
    totalOSAmount: number
    totalOSCount: number

    // Cashless Splits
    cashlessPaidCount: number
    cashlessPaidAmount: number
    cashlessOSCount: number
    cashlessOSAmount: number

    // Reimbursement Splits
    reimbursementPaidCount: number
    reimbursementPaidAmount: number
    reimbursementOSCount: number
    reimbursementOSAmount: number
    reimbursementClosedCount: number
    reimbursementClosedAmount: number

    // Pre-auth
    preAuthClaimCount: number
    preAuthClaimAmount: number

    // Ratios
    paidToClaimRatio: number

    // Dates
    lastClaimUpdatedDate: string | null

    // Flag-based counts
    deathClaimCount: number
    chronicClaimCount: number
    rtaClaimCount: number
    percentOfSurgicalClaims: number

    // Cannot auto-compute
    avgInflationThreeYears: number | null
    rrAvailabilityThreeYears: number | null
}

export interface ISeverityBracket {
    bracket: string
    count: number
    totalAmount: number
    percentOfTotal: number
}

export interface IRepeatClaimantSummary {
    repeatClaimants: number
    repeatClaimantPercent: number
    repeatClaimsAmount: number
    repeatClaimsAmountPercent: number
    avgClaimsPerRepeater: number
}

export interface IMonthlyTrendItem {
    month: string
    claimsCount: number
    claimedAmount: number
    paidAmount: number
}

export interface ICostControlMetrics {
    costControlIndex: number
    pmpm: number
    admissionRate: number | null
    avgLOSByClaimType: Record<string, number>
}

export interface IClaimsAnalyticsResult {
    base: IClaimsAnalytics
    actuarial: IActuarialMetrics
    severityDistribution: ISeverityBracket[]
    repeatClaimants: IRepeatClaimantSummary
    costControl: ICostControlMetrics
    monthlyTrend: IMonthlyTrendItem[]
    riskIndicators: IRiskIndicators
    financials: IFinancialOverview
    largeClaims: ITransformedClaimsRecord[]
}

// ============================================================================
// UPPERCASE → camelCase normalizer
// ============================================================================

/**
 * Maps UPPERCASE keywords (from claims upload transform) to camelCase
 * ITransformedClaimsRecord keys. Only applied when records have UPPERCASE keys.
 */
const UPPERCASE_TO_CAMEL: Record<string, string> = {
    CLAIMNO: 'claimId',
    CLAIMTYPE: 'claimType',
    CLAIMSTATUS: 'status',
    EMPLOYEEID: 'employeeId',
    INSUREDNAME: 'memberName',
    AGE: 'age',
    GENDER: 'gender',
    RELATIONSHIP: 'relationship',
    DEPARTMENT: 'department',
    LOCATION: 'location',
    DIAGNOSIS: 'diagnosis',
    DIAGNOSISCATEGORY: 'diagnosisCategory',
    HOSPITALNAME: 'hospitalName',
    DATEOFADMISSION: 'admissionDate',
    DATEOFDISCHARGE: 'dischargeDate',
    CLAIMEDAMOUNT: 'claimedAmount',
    APPROVEDAMOUNT: 'approvedAmount',
    PAIDAMOUNT: 'paidAmount',
    OUTSTANDINGAMOUNT: 'outstandingAmount',
    SUMINSURED: 'sumInsured',
    PLANNAME: 'planName',
    CLAIMINTIMATIONDATE: 'submittedDate',
    CLAIMSETTLEMENTDATE: 'settlementDate',
    LOSDAYS: 'losDays',
    PREAUTHNO: 'preAuthNo',
    DEATHFLAG: 'deathFlag',
    CHRONICFLAG: 'chronicFlag',
    SURGICALFLAG: 'surgicalFlag',
    RTAFLAG: 'rtaFlag',
    POLICYNO: 'policyNo',
    HOSPITALCITY: 'hospitalCity',
    ICD_CODE: 'icdCode',
    REMARKS: 'remarks',
}

/** Numeric fields that should be parsed as numbers during normalization */
const NUMERIC_CAMEL_KEYS = new Set([
    'age',
    'claimedAmount',
    'approvedAmount',
    'paidAmount',
    'outstandingAmount',
    'sumInsured',
    'losDays',
])

/**
 * Auto-detects UPPERCASE-keyed records and converts to camelCase.
 * Returns records unchanged if already in camelCase format.
 */
function normalizeClaimRecords(
    records: Record<string, unknown>[]
): ITransformedClaimsRecord[] {
    if (records.length === 0) return []

    // Detect format from first record: if it has CLAIMSTATUS or CLAIMNO, it's UPPERCASE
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
        // Ensure required fields have fallbacks
        if (!normalized.memberId)
            normalized.memberId = normalized.employeeId || ''
        if (!normalized.settledAmount)
            normalized.settledAmount = normalized.paidAmount || 0
        if (!normalized.claimId) normalized.claimId = ''
        if (!normalized.claimType) normalized.claimType = 'CASHLESS'
        if (!normalized.status) normalized.status = 'SUBMITTED'
        return normalized as unknown as ITransformedClaimsRecord
    })
}

// ============================================================================
// Age band helper
// ============================================================================

function getAgeBand(age: number): string {
    if (age < 18) return '0-17'
    if (age < 26) return '18-25'
    if (age < 36) return '26-35'
    if (age < 46) return '36-45'
    if (age < 56) return '46-55'
    if (age < 66) return '56-65'
    return '65+'
}

// ============================================================================
// Status helpers for actuarial classification
// ============================================================================

const PAID_STATUSES = new Set(['PAID', 'SETTLED', 'APPROVED'])
const OS_STATUSES = new Set([
    'OUTSTANDING',
    'SUBMITTED',
    'UNDER_REVIEW',
    'INPROCESS',
    'PARTIALLY_APPROVED',
])
const CLOSED_STATUSES = new Set([
    'PAID',
    'SETTLED',
    'APPROVED',
    'DENIED',
    'REJECTED',
])

function isPaid(status: string): boolean {
    return PAID_STATUSES.has(status)
}

function isOutstanding(status: string): boolean {
    return OS_STATUSES.has(status)
}

function isClosed(status: string): boolean {
    return CLOSED_STATUSES.has(status)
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
// Severity bracket helper
// ============================================================================

function getSeverityBracket(amount: number): string {
    if (amount < 25000) return '<25K'
    if (amount < 50000) return '25K-50K'
    if (amount < 100000) return '50K-1L'
    if (amount < 250000) return '1L-2.5L'
    if (amount < 500000) return '2.5L-5L'
    return '5L+'
}

const SEVERITY_ORDER = [
    '<25K',
    '25K-50K',
    '50K-1L',
    '1L-2.5L',
    '2.5L-5L',
    '5L+',
]

// ============================================================================
// Core analytics computation (backward-compatible overload)
// ============================================================================

export function computeClaimsAnalytics(
    claims: ITransformedClaimsRecord[]
): IClaimsAnalytics
export function computeClaimsAnalytics(
    input: IClaimsAnalyticsInput
): IClaimsAnalyticsResult
export function computeClaimsAnalytics(
    arg: ITransformedClaimsRecord[] | IClaimsAnalyticsInput
): IClaimsAnalytics | IClaimsAnalyticsResult {
    // Backward-compatible: if passed an array directly, return legacy IClaimsAnalytics
    if (Array.isArray(arg)) {
        return computeBaseAnalytics(
            normalizeClaimRecords(arg as Record<string, unknown>[])
        )
    }

    // Extended mode: return full IClaimsAnalyticsResult with actuarial metrics
    const {
        claims: rawClaims,
        totalPremium,
        totalLives,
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
            severityDistribution: [],
            repeatClaimants: getEmptyRepeatClaimants(),
            costControl: getEmptyCostControl(),
            monthlyTrend: [],
            riskIndicators: getEmptyRiskIndicators(),
            financials: getEmptyFinancials(),
            largeClaims: [],
        }
    }

    const base = computeBaseAnalytics(claims)

    // --- Single-pass accumulators ---
    let totalPaidAmt = 0
    let totalPaidCnt = 0
    let totalOSAmt = 0
    let totalOSCnt = 0
    let cashlessPaidCnt = 0
    let cashlessPaidAmt = 0
    let cashlessOSCnt = 0
    let cashlessOSAmt = 0
    let reimbPaidCnt = 0
    let reimbPaidAmt = 0
    let reimbOSCnt = 0
    let reimbOSAmt = 0
    let reimbClosedCnt = 0
    let reimbClosedAmt = 0
    let preAuthCnt = 0
    let preAuthAmt = 0
    let deathCnt = 0
    let chronicCnt = 0
    let surgicalCnt = 0
    let rtaCnt = 0
    let totalApproved = 0

    let minDate: Date | null = null
    let maxDate: Date | null = null
    let lastDate: Date | null = null

    const monthlyMap = new Map<
        string,
        { count: number; claimed: number; paid: number }
    >()
    const severityMap = new Map<string, { count: number; amount: number }>()
    const claimantMap = new Map<string, { count: number; amount: number }>()
    const losMap = new Map<string, { totalDays: number; count: number }>()

    for (const c of claims) {
        const paid = c.paidAmount ?? c.settledAmount ?? 0
        const os = c.outstandingAmount ?? 0
        const claimed = c.claimedAmount ?? 0
        const approved = c.approvedAmount ?? 0
        const isCashless = c.claimType === 'CASHLESS'
        const isReimb = c.claimType === 'REIMBURSEMENT'
        const claimPaid = isPaid(c.status)
        const claimOS = isOutstanding(c.status)
        const claimClosed = isClosed(c.status)

        totalApproved += approved

        // Paid / Outstanding splits
        if (claimPaid) {
            totalPaidCnt++
            totalPaidAmt += paid || claimed // fallback to claimed if paid is 0
            if (isCashless) {
                cashlessPaidCnt++
                cashlessPaidAmt += paid || claimed
            }
            if (isReimb) {
                reimbPaidCnt++
                reimbPaidAmt += paid || claimed
            }
        }
        if (claimOS) {
            totalOSCnt++
            totalOSAmt += os || claimed // fallback to claimed if os is 0
            if (isCashless) {
                cashlessOSCnt++
                cashlessOSAmt += os || claimed
            }
            if (isReimb) {
                reimbOSCnt++
                reimbOSAmt += os || claimed
            }
        }
        // Reimbursement closed
        if (isReimb && claimClosed) {
            reimbClosedCnt++
            reimbClosedAmt += paid || claimed
        }

        // Pre-auth
        if (c.preAuthNo && c.preAuthNo.trim()) {
            preAuthCnt++
            preAuthAmt += claimed
        }

        // Flag counts
        if (isYes(c.deathFlag)) deathCnt++
        if (isYes(c.chronicFlag)) chronicCnt++
        if (isYes(c.surgicalFlag)) surgicalCnt++
        if (isYes(c.rtaFlag)) rtaCnt++

        // Date tracking
        const admDate = parseDate(c.admissionDate)
        const settlDate = parseDate(c.settlementDate)

        if (admDate) {
            if (!minDate || admDate < minDate) minDate = admDate
            if (!maxDate || admDate > maxDate) maxDate = admDate

            // Monthly trend
            const mk = formatMonthKey(admDate)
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

        // Last claim date (max of settlement date, admission date)
        const candidateDate = settlDate || admDate
        if (candidateDate && (!lastDate || candidateDate > lastDate)) {
            lastDate = candidateDate
        }

        // Severity bracket
        const bracket = getSeverityBracket(claimed)
        const sev = severityMap.get(bracket) || { count: 0, amount: 0 }
        sev.count++
        sev.amount += claimed
        severityMap.set(bracket, sev)

        // Repeat claimants (group by employeeId, fallback to memberName)
        const claimantKey = c.employeeId || c.memberName || c.memberId
        const claimant = claimantMap.get(claimantKey) || { count: 0, amount: 0 }
        claimant.count++
        claimant.amount += claimed
        claimantMap.set(claimantKey, claimant)

        // LOS by claim type
        if (c.losDays != null && c.losDays > 0) {
            const losKey = c.claimType || 'UNKNOWN'
            const losEntry = losMap.get(losKey) || { totalDays: 0, count: 0 }
            losEntry.totalDays += c.losDays
            losEntry.count++
            losMap.set(losKey, losEntry)
        }
    }

    // --- Post-loop computations ---
    const totalClaims = claims.length
    const monthsCovered = minDate && maxDate ? monthDiff(minDate, maxDate) : 1
    const annualizedClaimsAmount =
        base.totalClaimedAmount * (12 / monthsCovered)
    const annualizedClaimsCount = totalClaims * (12 / monthsCovered)

    const incurredTotal = totalPaidAmt + totalOSAmt

    const lrRatio =
        totalPremium && totalPremium > 0
            ? (incurredTotal / totalPremium) * 100
            : null
    const lrRatioLag = lrRatio !== null ? lrRatio * (1 + lagFactor) : null

    const ibnr = incurredTotal * ibnrFactor
    const claimsWithIBNRAmount = incurredTotal + ibnr
    const claimsWithIBNRCount = Math.ceil(totalClaims * (1 + ibnrFactor))

    const uniqueMembers = new Set(claims.map((c) => c.employeeId || c.memberId))
        .size
    const pmpm =
        uniqueMembers > 0 && monthsCovered > 0
            ? totalPaidAmt / uniqueMembers / monthsCovered
            : 0
    const admissionRate =
        totalLives && totalLives > 0 ? (totalClaims / totalLives) * 1000 : null
    const paidToClaimRatio =
        base.totalClaimedAmount > 0
            ? (totalPaidAmt / base.totalClaimedAmount) * 100
            : 0
    const costControlIndex =
        base.totalClaimedAmount > 0
            ? (totalApproved / base.totalClaimedAmount) * 100
            : 0
    const percentOfSurgicalClaims =
        totalClaims > 0 ? (surgicalCnt / totalClaims) * 100 : 0

    const lastClaimUpdatedDate = lastDate
        ? `${String(lastDate.getDate()).padStart(2, '0')}-${String(lastDate.getMonth() + 1).padStart(2, '0')}-${lastDate.getFullYear()}`
        : null

    // --- Build actuarial metrics ---
    const actuarial: IActuarialMetrics = {
        lrRatio,
        lrRatioLag,
        annualizedClaimsAmount,
        annualizedClaimsCount,
        premiumAtInception: totalPremium ?? null,
        finalPremiumPaid: totalPremium ?? null,
        ibnr,
        claimsWithIBNRAmount,
        claimsWithIBNRCount,
        totalPaidAmount: totalPaidAmt,
        totalPaidCount: totalPaidCnt,
        totalOSAmount: totalOSAmt,
        totalOSCount: totalOSCnt,
        cashlessPaidCount: cashlessPaidCnt,
        cashlessPaidAmount: cashlessPaidAmt,
        cashlessOSCount: cashlessOSCnt,
        cashlessOSAmount: cashlessOSAmt,
        reimbursementPaidCount: reimbPaidCnt,
        reimbursementPaidAmount: reimbPaidAmt,
        reimbursementOSCount: reimbOSCnt,
        reimbursementOSAmount: reimbOSAmt,
        reimbursementClosedCount: reimbClosedCnt,
        reimbursementClosedAmount: reimbClosedAmt,
        preAuthClaimCount: preAuthCnt,
        preAuthClaimAmount: preAuthAmt,
        paidToClaimRatio,
        lastClaimUpdatedDate,
        deathClaimCount: deathCnt,
        chronicClaimCount: chronicCnt,
        rtaClaimCount: rtaCnt,
        percentOfSurgicalClaims,
        avgInflationThreeYears: null, // Manual input only
        rrAvailabilityThreeYears: null, // Manual input only
    }

    // --- Severity distribution ---
    const severityDistribution: ISeverityBracket[] = SEVERITY_ORDER.map(
        (bracket) => {
            const data = severityMap.get(bracket) || { count: 0, amount: 0 }
            return {
                bracket,
                count: data.count,
                totalAmount: data.amount,
                percentOfTotal:
                    totalClaims > 0 ? (data.count / totalClaims) * 100 : 0,
            }
        }
    )

    // --- Repeat claimants ---
    const repeaters = Array.from(claimantMap.values()).filter(
        (c) => c.count > 1
    )
    const totalClaimants = claimantMap.size
    const repeatClaimsAmount = repeaters.reduce((sum, c) => sum + c.amount, 0)
    const repeatClaimants: IRepeatClaimantSummary = {
        repeatClaimants: repeaters.length,
        repeatClaimantPercent:
            totalClaimants > 0 ? (repeaters.length / totalClaimants) * 100 : 0,
        repeatClaimsAmount,
        repeatClaimsAmountPercent:
            base.totalClaimedAmount > 0
                ? (repeatClaimsAmount / base.totalClaimedAmount) * 100
                : 0,
        avgClaimsPerRepeater:
            repeaters.length > 0
                ? repeaters.reduce((sum, c) => sum + c.count, 0) /
                  repeaters.length
                : 0,
    }

    // --- Cost control ---
    const avgLOSByClaimType: Record<string, number> = {}
    for (const [type, data] of losMap) {
        avgLOSByClaimType[type] =
            data.count > 0
                ? Math.round((data.totalDays / data.count) * 10) / 10
                : 0
    }

    const costControl: ICostControlMetrics = {
        costControlIndex,
        pmpm,
        admissionRate,
        avgLOSByClaimType,
    }

    // --- Monthly trend ---
    const monthlyTrend: IMonthlyTrendItem[] = Array.from(monthlyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, data]) => ({
            month,
            claimsCount: data.count,
            claimedAmount: data.claimed,
            paidAmount: data.paid,
        }))

    // --- Risk indicators ---
    const HIGH_SEVERITY_THRESHOLD = 500000 // 5L
    const PRE_EXISTING_KEYWORDS =
        /pre.?exist|chronic|diabetes|hypertension|asthma|thyroid/i
    const MATERNITY_KEYWORDS =
        /matern|pregnan|deliver|c.?section|caesarean|antenatal|postnatal/i
    const DENIED_STATUSES = new Set(['DENIED', 'REJECTED'])

    let preExCnt = 0,
        preExAmt = 0
    let matCnt = 0,
        matAmt = 0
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
        const diag = c.diagnosis || ''
        const diagCat = c.diagnosisCategory || ''
        const combined = `${diag} ${diagCat}`

        if (PRE_EXISTING_KEYWORDS.test(combined) || isYes(c.chronicFlag)) {
            preExCnt++
            preExAmt += claimed
        }
        if (MATERNITY_KEYWORDS.test(combined)) {
            matCnt++
            matAmt += claimed
        }
        if (claimed >= HIGH_SEVERITY_THRESHOLD) {
            highSevCnt++
            highSevAmt += claimed
        }
        if (DENIED_STATUSES.has(c.status)) {
            denialCnt++
            denialAmt += claimed
            const reason = diag || 'Unknown'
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

    const riskIndicators: IRiskIndicators = {
        preExisting: {
            count: preExCnt,
            amount: preExAmt,
            percentage: totalClaims > 0 ? (preExCnt / totalClaims) * 100 : 0,
        },
        maternity: {
            count: matCnt,
            amount: matAmt,
            percentage: totalClaims > 0 ? (matCnt / totalClaims) * 100 : 0,
        },
        highSeverity: {
            count: highSevCnt,
            amount: highSevAmt,
            percentage: totalClaims > 0 ? (highSevCnt / totalClaims) * 100 : 0,
        },
        denials: {
            count: denialCnt,
            amount: denialAmt,
            percentage: totalClaims > 0 ? (denialCnt / totalClaims) * 100 : 0,
            topReasons: topDenialReasons,
        },
    }

    // --- Financial overview ---
    const totalLOSDays = claims.reduce((sum, c) => sum + (c.losDays ?? 0), 0)
    const claimsWithLOS = claims.filter(
        (c) => c.losDays != null && c.losDays > 0
    )
    const avgLOS =
        claimsWithLOS.length > 0 ? totalLOSDays / claimsWithLOS.length : 0

    const losRelMap = new Map<string, { totalDays: number; count: number }>()
    for (const c of claimsWithLOS) {
        const rel = c.relationship || 'Unknown'
        const entry = losRelMap.get(rel) || { totalDays: 0, count: 0 }
        entry.totalDays += c.losDays!
        entry.count++
        losRelMap.set(rel, entry)
    }
    const avgLOSByRelationship: Record<string, number> = {}
    for (const [rel, data] of losRelMap) {
        avgLOSByRelationship[rel] =
            data.count > 0
                ? Math.round((data.totalDays / data.count) * 10) / 10
                : 0
    }

    const financials: IFinancialOverview = {
        claimedVsPaid: {
            claimed: base.totalClaimedAmount,
            approved: totalApproved,
            paid: totalPaidAmt,
            outstanding: totalOSAmt,
        },
        avgLOS: Math.round(avgLOS * 10) / 10,
        avgLOSByRelationship,
        siUtilization:
            base.totalSumInsured > 0
                ? (base.totalSettledAmount / base.totalSumInsured) * 100
                : 0,
    }

    // --- Large claims (top 10 by claimed amount) ---
    const largeClaims = [...claims]
        .sort((a, b) => (b.claimedAmount ?? 0) - (a.claimedAmount ?? 0))
        .slice(0, 10)

    return {
        base,
        actuarial,
        severityDistribution,
        repeatClaimants,
        costControl,
        monthlyTrend,
        riskIndicators,
        financials,
        largeClaims,
    }
}

// ============================================================================
// Base analytics (legacy-compatible)
// ============================================================================

function computeBaseAnalytics(
    claims: ITransformedClaimsRecord[]
): IClaimsAnalytics {
    if (claims.length === 0) {
        return getEmptyAnalytics()
    }

    const uniqueMembers = new Set(claims.map((c) => c.memberId))
    const uniqueEmployees = new Set(claims.map((c) => c.employeeId))
    const totalLives = uniqueMembers.size
    const totalClaims = claims.length
    const totalClaimedAmount = claims.reduce(
        (sum, c) => sum + c.claimedAmount,
        0
    )
    const totalApprovedAmount = claims.reduce(
        (sum, c) => sum + c.approvedAmount,
        0
    )
    const totalSettledAmount = claims.reduce(
        (sum, c) => sum + c.settledAmount,
        0
    )
    const totalSumInsured = claims.reduce((sum, c) => sum + c.sumInsured, 0)
    const uniqueSI = (totalSumInsured / Math.max(totalClaims, 1)) * totalLives

    const cashlessClaims = claims.filter((c) => c.claimType === 'CASHLESS')
    const claimsWithTAT = claims.filter((c) => c.turnaroundDays != null)
    const avgTAT =
        claimsWithTAT.length > 0
            ? claimsWithTAT.reduce(
                  (sum, c) => sum + (c.turnaroundDays || 0),
                  0
              ) / claimsWithTAT.length
            : 0

    const claimsByType = groupAndCount(claims, 'claimType')
    const claimsByStatus = groupAndCount(claims, 'status')
    const claimsByDiagnosis = groupByAmount(
        claims,
        (c) => c.diagnosisCategory || c.diagnosis
    )
    const claimsByAgeBand = groupByAmount(claims, (c) => getAgeBand(c.age))
    const claimsByDepartment = groupByAmount(
        claims,
        (c) => c.department || 'Unknown'
    )
    const claimsByLocation = groupByAmount(
        claims,
        (c) => c.location || 'Unknown'
    )
    const claimsByRelationship = groupAndCount(claims, 'relationship')
    const claimsByGender = groupAndCount(claims, 'gender')
    const claimsByHospital = groupByAmount(
        claims,
        (c) => c.hospitalName || 'Unknown'
    ).slice(0, 10)
    const claimsByRoomType: IChartDataItem[] = []
    const totalOutstandingAmount = claims.reduce(
        (sum, c) => sum + (c.outstandingAmount ?? 0),
        0
    )

    const uniqueClaimants = uniqueEmployees.size
    const remainingSI = uniqueSI - totalSettledAmount

    return {
        totalLives,
        totalClaims,
        totalClaimedAmount,
        totalApprovedAmount,
        totalSettledAmount,
        totalSumInsured: uniqueSI,
        icr: uniqueSI > 0 ? (totalSettledAmount / uniqueSI) * 100 : 0,
        avgClaimSize: totalClaims > 0 ? totalClaimedAmount / totalClaims : 0,
        claimFrequency: totalLives > 0 ? (totalClaims / totalLives) * 100 : 0,
        cashlessPercent:
            totalClaims > 0 ? (cashlessClaims.length / totalClaims) * 100 : 0,
        reimbursementPercent:
            totalClaims > 0
                ? ((totalClaims - cashlessClaims.length) / totalClaims) * 100
                : 0,
        avgTurnaroundDays: Math.round(avgTAT * 10) / 10,
        utilizationPercent:
            uniqueSI > 0 ? (totalSettledAmount / uniqueSI) * 100 : 0,
        claimsByType,
        claimsByStatus,
        claimsByDiagnosis: claimsByDiagnosis.slice(0, 10),
        claimsByAgeBand,
        claimsByDepartment,
        claimsByLocation,
        uniqueClaimants,
        claimantPercent:
            totalLives > 0 ? (uniqueClaimants / totalLives) * 100 : 0,
        remainingSI: Math.max(remainingSI, 0),
        claimsByRelationship,
        claimsByGender,
        claimsByHospital,
        claimsByRoomType,
        totalOutstandingAmount,
    }
}

// ============================================================================
// mapActuarialToFormFields — bridges computed metrics → PREVIOUSPOLICYSECTION
// ============================================================================

export function mapActuarialToFormFields(
    metrics: IActuarialMetrics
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

    setIfDefined(
        'LRRATIO',
        metrics.lrRatio !== null ? metrics.lrRatio.toFixed(2) : null
    )
    setIfDefined('TOTALPAIDCOUNT', metrics.totalPaidCount)
    setIfDefined('TOTALPAIDAMOUNT', metrics.totalPaidAmount)
    setIfDefined('TOTALOSCOUNT', metrics.totalOSCount)
    setIfDefined('TOTALOSAMOUNT', metrics.totalOSAmount)
    setIfDefined('CASHLESSPAIDCOUNT', metrics.cashlessPaidCount)
    setIfDefined('CASHLESSPAIDAMOUNT', metrics.cashlessPaidAmount)
    setIfDefined('CASHLESSOSCOUNT', metrics.cashlessOSCount)
    setIfDefined('CASHLESSOSAMOUNT', metrics.cashlessOSAmount)
    setIfDefined('REIMBURSEMENTPAIDCOUNT', metrics.reimbursementPaidCount)
    setIfDefined('REIMBURSEMENTPAIDAMOUNT', metrics.reimbursementPaidAmount)
    setIfDefined('REIMBURSEMENTOSCOUNT', metrics.reimbursementOSCount)
    setIfDefined('REIMBURSEMENTOSAMOUNT', metrics.reimbursementOSAmount)
    setIfDefined('REIMBURSEMENTCLOSEDCOUNT', metrics.reimbursementClosedCount)
    setIfDefined('REIMBURSEMENTCLOSEDAMOUNT', metrics.reimbursementClosedAmount)
    setIfDefined('PREAUTHCLAIMCOUNT', metrics.preAuthClaimCount)
    setIfDefined('PREAUTHCLAIMAMOUNT', metrics.preAuthClaimAmount)
    setIfDefined('CLAIMSWITHIBNRCOUNT', metrics.claimsWithIBNRCount)
    setIfDefined('LASTCLAIMUPDATEDDATE', metrics.lastClaimUpdatedDate)
    fields['DEATHCLAIM'] = metrics.deathClaimCount > 0 ? 'Y' : 'N'
    fields['CHRONICCLAIM'] = metrics.chronicClaimCount > 0 ? 'Y' : 'N'
    fields['RTACLAIM'] = metrics.rtaClaimCount > 0 ? 'Y' : 'N'
    setIfDefined(
        'PERCENTOFSURGICALCLAIMINTOTALCLAIMS',
        metrics.percentOfSurgicalClaims.toFixed(2)
    )
    // PREMIUMATINCEPTION, FINALPREMIUMPAID — NOT overridden (user input)
    // AVGINFLATIONTHREEYEARS, RRAVAILABILITYTHREEYEARS — NOT overridden (manual)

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

    return { departments, locations, ageBands }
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
        const val = String(claim[key] || 'Unknown')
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

function getEmptyAnalytics(): IClaimsAnalytics {
    return {
        totalLives: 0,
        totalClaims: 0,
        totalClaimedAmount: 0,
        totalApprovedAmount: 0,
        totalSettledAmount: 0,
        totalSumInsured: 0,
        icr: 0,
        avgClaimSize: 0,
        claimFrequency: 0,
        cashlessPercent: 0,
        reimbursementPercent: 0,
        avgTurnaroundDays: 0,
        utilizationPercent: 0,
        claimsByType: [],
        claimsByStatus: [],
        claimsByDiagnosis: [],
        claimsByAgeBand: [],
        claimsByDepartment: [],
        claimsByLocation: [],
        uniqueClaimants: 0,
        claimantPercent: 0,
        remainingSI: 0,
        claimsByRelationship: [],
        claimsByGender: [],
        claimsByHospital: [],
        claimsByRoomType: [],
        totalOutstandingAmount: 0,
    }
}

function getEmptyActuarialMetrics(): IActuarialMetrics {
    return {
        lrRatio: null,
        lrRatioLag: null,
        annualizedClaimsAmount: 0,
        annualizedClaimsCount: 0,
        premiumAtInception: null,
        finalPremiumPaid: null,
        ibnr: null,
        claimsWithIBNRAmount: null,
        claimsWithIBNRCount: null,
        totalPaidAmount: 0,
        totalPaidCount: 0,
        totalOSAmount: 0,
        totalOSCount: 0,
        cashlessPaidCount: 0,
        cashlessPaidAmount: 0,
        cashlessOSCount: 0,
        cashlessOSAmount: 0,
        reimbursementPaidCount: 0,
        reimbursementPaidAmount: 0,
        reimbursementOSCount: 0,
        reimbursementOSAmount: 0,
        reimbursementClosedCount: 0,
        reimbursementClosedAmount: 0,
        preAuthClaimCount: 0,
        preAuthClaimAmount: 0,
        paidToClaimRatio: 0,
        lastClaimUpdatedDate: null,
        deathClaimCount: 0,
        chronicClaimCount: 0,
        rtaClaimCount: 0,
        percentOfSurgicalClaims: 0,
        avgInflationThreeYears: null,
        rrAvailabilityThreeYears: null,
    }
}

function getEmptyRepeatClaimants(): IRepeatClaimantSummary {
    return {
        repeatClaimants: 0,
        repeatClaimantPercent: 0,
        repeatClaimsAmount: 0,
        repeatClaimsAmountPercent: 0,
        avgClaimsPerRepeater: 0,
    }
}

function getEmptyCostControl(): ICostControlMetrics {
    return {
        costControlIndex: 0,
        pmpm: 0,
        admissionRate: null,
        avgLOSByClaimType: {},
    }
}

function getEmptyRiskIndicators(): IRiskIndicators {
    const emptyItem: IRiskIndicatorItem = { count: 0, amount: 0, percentage: 0 }
    return {
        preExisting: { ...emptyItem },
        maternity: { ...emptyItem },
        highSeverity: { ...emptyItem },
        denials: { ...emptyItem, topReasons: [] },
    }
}

function getEmptyFinancials(): IFinancialOverview {
    return {
        claimedVsPaid: { claimed: 0, approved: 0, paid: 0, outstanding: 0 },
        avgLOS: 0,
        avgLOSByRelationship: {},
        siUtilization: 0,
    }
}
