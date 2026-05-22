/**
 * GTL Claims Experience Service
 * Excel template generation, parsing, Buhlmann credibility calculation,
 * and experience analytics computation for GTL claims data.
 */
import { logger } from '@/utils/logger'

import type {
    IGTLClaimsExperienceYear,
    IGTLClaimsExperienceDetail,
    IGTLClaimsExperienceData,
    IGTLClaimsExperienceAnalytics,
    IGTLBuhlmannResult,
    GTLOccupationClass,
} from '../types/gtl.types'

import { createStyledWorksheet, workbookToBlob } from './gtlExcelUtils'

// =============================================================================
// Constants
// =============================================================================

const VALID_GENDERS = ['M', 'F'] as const
const VALID_STATUSES = ['PAID', 'OUTSTANDING', 'REJECTED'] as const
const VALID_OCC_CLASSES: GTLOccupationClass[] = [
    'CLASS0',
    'CLASS1',
    'CLASS2',
    'CLASS3',
    'CLASS4',
    'CLASS5',
]

const MIN_MEMBER_AGE = 18
const MAX_MEMBER_AGE = 80

/** SA Exposure credibility constant for Method B */
const CREDIBILITY_CONSTANT_SA = 50_000_000

/** Premium threshold for Method C */
const PREMIUM_THRESHOLD = 10_000_000

/** Age band definitions for analytics grouping */
const AGE_BANDS: Array<{ label: string; min: number; max: number }> = [
    { label: '18-25', min: 18, max: 25 },
    { label: '26-35', min: 26, max: 35 },
    { label: '36-45', min: 36, max: 45 },
    { label: '46-55', min: 46, max: 55 },
    { label: '56-60', min: 56, max: 60 },
    { label: '61-65', min: 61, max: 65 },
]

// =============================================================================
// Summary Sheet Columns
// =============================================================================

const SUMMARY_COLUMNS = [
    { key: 'policyYear', header: 'Policy Year', width: 14 },
    { key: 'totalLives', header: 'Total Lives', width: 14 },
    { key: 'totalSA', header: 'Total SA', width: 20 },
    { key: 'premiumPaid', header: 'Premium Paid', width: 18 },
    { key: 'claimsPaid', header: 'Claims Paid', width: 18 },
    { key: 'outstandingClaims', header: 'Outstanding Claims', width: 20 },
]

// =============================================================================
// Detail Sheet Columns
// =============================================================================

const DETAIL_COLUMNS = [
    { key: 'claimId', header: 'Claim ID', width: 16 },
    { key: 'policyYear', header: 'Policy Year', width: 14 },
    { key: 'memberAge', header: 'Member Age', width: 13 },
    { key: 'gender', header: 'Gender', width: 10 },
    { key: 'occupationClass', header: 'Occupation Class', width: 18 },
    { key: 'causeOfDeath', header: 'Cause of Death', width: 22 },
    { key: 'dateOfDeath', header: 'Date of Death', width: 16 },
    { key: 'dateOfIntimation', header: 'Date of Intimation', width: 18 },
    { key: 'dateOfSettlement', header: 'Date of Settlement', width: 18 },
    { key: 'claimAmount', header: 'Claim Amount', width: 18 },
    { key: 'status', header: 'Status', width: 14 },
]

// =============================================================================
// Parse Result Interface
// =============================================================================

export interface IGTLClaimsExperienceParseResult {
    summary: IGTLClaimsExperienceYear[]
    details: IGTLClaimsExperienceDetail[]
    errors: string[]
    warnings: string[]
}

// =============================================================================
// Template Generation
// =============================================================================

/**
 * Generate a claims experience Excel template with two sheets:
 * - Summary: per-year claims experience (pre-filled with year numbers)
 * - Detail: individual claim records
 */
export async function generateClaimsExperienceTemplate(
    years: number
): Promise<Blob> {
    logger.info(
        'GTLClaimsExperience',
        'Generating claims experience template',
        { years }
    )

    const { workbook, sheet: summarySheet } = await createStyledWorksheet(
        'Summary',
        SUMMARY_COLUMNS
    )

    // Pre-fill summary rows with year numbers
    const currentYear = new Date().getFullYear()
    for (let i = years; i >= 1; i--) {
        summarySheet.addRow({
            policyYear: currentYear - i,
            totalLives: 0,
            totalSA: 0,
            premiumPaid: 0,
            claimsPaid: 0,
            outstandingClaims: 0,
        })
    }

    // Add detail sheet to the same workbook
    const detailSheet = workbook.addWorksheet('Detail')
    detailSheet.columns = DETAIL_COLUMNS.map((col) => ({
        header: col.header,
        key: col.key,
        width: col.width,
    }))

    const detailHeaderRow = detailSheet.getRow(1)
    detailHeaderRow.font = { bold: true }
    detailHeaderRow.eachCell((cell) => {
        cell.fill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: 'FFE0E0E0' },
        }
    })

    return workbookToBlob(workbook)
}

// =============================================================================
// Excel Parsing
// =============================================================================

/**
 * Parse a claims experience Excel file (two sheets: Summary + Detail).
 * Returns parsed data along with validation errors and warnings.
 */
export async function parseClaimsExperienceExcel(
    file: File
): Promise<IGTLClaimsExperienceParseResult> {
    logger.info('GTLClaimsExperience', 'Parsing claims experience Excel', {
        fileName: file.name,
    })

    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const buffer = await file.arrayBuffer()
    await workbook.xlsx.load(buffer)

    const errors: string[] = []
    const warnings: string[] = []

    // Parse Summary sheet
    const summary = parseSummarySheet(workbook, errors, warnings)

    // Parse Detail sheet
    const details = parseDetailSheet(workbook, errors, warnings)

    logger.info('GTLClaimsExperience', 'Claims experience parse complete', {
        summaryRows: summary.length,
        detailRows: details.length,
        errors: errors.length,
        warnings: warnings.length,
    })

    return { summary, details, errors, warnings }
}

// =============================================================================
// Summary Sheet Parser
// =============================================================================

function parseSummarySheet(
    workbook: InstanceType<typeof import('exceljs').Workbook>,
    errors: string[],
    warnings: string[]
): IGTLClaimsExperienceYear[] {
    const sheet = workbook.getWorksheet('Summary')
    if (!sheet) {
        errors.push('Missing "Summary" sheet in the uploaded file')
        return []
    }

    // Validate required columns exist by checking header row
    const headerRow = sheet.getRow(1)
    const requiredHeaders = [
        'Policy Year',
        'Total Lives',
        'Total SA',
        'Premium Paid',
        'Claims Paid',
        'Outstanding Claims',
    ]
    const foundHeaders: string[] = []
    headerRow.eachCell((cell) => {
        foundHeaders.push(String(cell.value || '').trim())
    })

    for (const required of requiredHeaders) {
        if (
            !foundHeaders.some(
                (h) => h.toLowerCase() === required.toLowerCase()
            )
        ) {
            errors.push(`Summary sheet: missing required column "${required}"`)
        }
    }

    if (errors.length > 0) {
        return []
    }

    const rows: IGTLClaimsExperienceYear[] = []

    sheet.eachRow((row, rowIndex) => {
        if (rowIndex === 1) return // Skip header

        const policyYear = Number(row.getCell(1).value) || 0
        const totalLives = Number(row.getCell(2).value) || 0
        const totalSA = Number(row.getCell(3).value) || 0
        const premiumPaid = Number(row.getCell(4).value) || 0
        const claimsPaid = Number(row.getCell(5).value) || 0
        const outstandingClaims = Number(row.getCell(6).value) || 0

        if (policyYear === 0) {
            warnings.push(
                `Summary row ${rowIndex}: Skipping row with no policy year`
            )
            return
        }

        if (totalLives <= 0) {
            warnings.push(
                `Summary row ${rowIndex}: Total lives is 0 or negative`
            )
        }

        const incurredClaims = claimsPaid + outstandingClaims
        const icr = premiumPaid > 0 ? (incurredClaims / premiumPaid) * 100 : 0

        rows.push({
            policyYear,
            totalLives,
            totalSA,
            premiumPaid,
            claimsPaid,
            outstandingClaims,
            incurredClaims,
            icr: Math.round(icr * 100) / 100,
        })
    })

    if (rows.length === 0) {
        errors.push('Summary sheet contains no data rows')
    }

    return rows
}

// =============================================================================
// Detail Sheet Parser
// =============================================================================

function parseDetailSheet(
    workbook: InstanceType<typeof import('exceljs').Workbook>,
    errors: string[],
    warnings: string[]
): IGTLClaimsExperienceDetail[] {
    const sheet = workbook.getWorksheet('Detail')
    if (!sheet) {
        warnings.push(
            'No "Detail" sheet found — only summary data will be available'
        )
        return []
    }

    const rows: IGTLClaimsExperienceDetail[] = []

    sheet.eachRow((row, rowIndex) => {
        if (rowIndex === 1) return // Skip header

        const claimId = String(row.getCell(1).value || '').trim()
        const policyYear = Number(row.getCell(2).value) || 0
        const memberAge = Number(row.getCell(3).value) || 0
        const genderRaw = String(row.getCell(4).value || '')
            .trim()
            .toUpperCase()
        const occClassRaw = String(row.getCell(5).value || '')
            .trim()
            .toUpperCase()
        const causeOfDeath = String(row.getCell(6).value || '').trim()
        const dateOfDeath = parseDateCell(row.getCell(7).value)
        const dateOfIntimation = parseDateCell(row.getCell(8).value)
        const dateOfSettlement = parseDateCell(row.getCell(9).value)
        const claimAmount = Number(row.getCell(10).value) || 0
        const statusRaw = String(row.getCell(11).value || '')
            .trim()
            .toUpperCase()

        const rowErrors: string[] = []

        // Validate required fields
        if (!claimId) {
            rowErrors.push('Claim ID is required')
        }
        if (policyYear === 0) {
            rowErrors.push('Policy Year is required')
        }
        if (memberAge < MIN_MEMBER_AGE || memberAge > MAX_MEMBER_AGE) {
            rowErrors.push(
                `Member Age must be between ${MIN_MEMBER_AGE} and ${MAX_MEMBER_AGE} (found ${memberAge})`
            )
        }
        if (
            !VALID_GENDERS.includes(genderRaw as (typeof VALID_GENDERS)[number])
        ) {
            rowErrors.push(`Gender must be M or F (found "${genderRaw}")`)
        }
        if (claimAmount <= 0) {
            rowErrors.push('Claim Amount must be greater than 0')
        }
        if (
            !VALID_STATUSES.includes(
                statusRaw as (typeof VALID_STATUSES)[number]
            )
        ) {
            rowErrors.push(
                `Status must be PAID, OUTSTANDING, or REJECTED (found "${statusRaw}")`
            )
        }

        if (rowErrors.length > 0) {
            errors.push(`Detail row ${rowIndex}: ${rowErrors.join('; ')}`)
            return
        }

        // Warnings (non-critical)
        if (statusRaw === 'PAID' && !dateOfSettlement) {
            warnings.push(
                `Detail row ${rowIndex}: Missing settlement date for PAID claim "${claimId}"`
            )
        }

        if (!VALID_OCC_CLASSES.includes(occClassRaw as GTLOccupationClass)) {
            warnings.push(
                `Detail row ${rowIndex}: Unknown occupation class "${occClassRaw}", defaulting to CLASS1`
            )
        }

        const occupationClass: GTLOccupationClass = VALID_OCC_CLASSES.includes(
            occClassRaw as GTLOccupationClass
        )
            ? (occClassRaw as GTLOccupationClass)
            : 'CLASS1'

        const detail: IGTLClaimsExperienceDetail = {
            claimId,
            policyYear,
            memberAge,
            gender: genderRaw as 'M' | 'F',
            occupationClass,
            causeOfDeath,
            dateOfDeath,
            dateOfIntimation,
            claimAmount,
            status: statusRaw as 'PAID' | 'OUTSTANDING' | 'REJECTED',
        }

        if (dateOfSettlement) {
            detail.dateOfSettlement = dateOfSettlement
        }

        rows.push(detail)
    })

    return rows
}

// =============================================================================
// Date Cell Helper
// =============================================================================

function parseDateCell(value: unknown): string {
    if (!value) return ''
    if (value instanceof Date) {
        return value.toISOString().split('T')[0]
    }
    const strValue = String(value).trim()
    // Try ISO date parsing
    const parsed = new Date(strValue)
    if (!isNaN(parsed.getTime())) {
        return parsed.toISOString().split('T')[0]
    }
    return strValue
}

// =============================================================================
// Buhlmann Credibility Calculation
// =============================================================================

/**
 * Calculate Buhlmann credibility using three methods:
 * - Method A: Claims Count Variance
 * - Method B: SA Exposure Variance
 * - Method C: Premium Volume
 *
 * Returns the final blended rate and Experience Modification Ratio (EMR).
 */
export function calculateBuhlmannCredibility(
    data: IGTLClaimsExperienceData,
    tabularRate: number,
    _totalLives: number,
    _totalSA: number
): IGTLBuhlmannResult {
    logger.info('GTLClaimsExperience', 'Computing Buhlmann credibility', {
        yearsOfData: data.summaryByYear.length,
        tabularRate,
    })

    const years = data.summaryByYear
    const k = years.length

    if (k === 0) {
        logger.warn(
            'GTLClaimsExperience',
            'No claims experience years provided for Buhlmann calculation'
        )
        return buildEmptyBuhlmannResult(tabularRate)
    }

    // Compute experience rate: average (total incurred / total SA * 1000) over all years
    const totalIncurred = years.reduce((sum, y) => sum + y.incurredClaims, 0)
    const totalSAOverYears = years.reduce((sum, y) => sum + y.totalSA, 0)
    const experienceRate =
        totalSAOverYears > 0 ? (totalIncurred / totalSAOverYears) * 1000 : 0

    // --- Method A: Claims Count Variance ---
    const nonRejectedDetails = data.details.filter(
        (d) => d.status !== 'REJECTED'
    )
    const n = nonRejectedDetails.length
    const variance = k > 0 ? n / k : 0
    const zA = variance > 0 ? clamp01(n / (n + (k * k) / variance)) : 0

    // --- Method B: SA Exposure Variance ---
    const exposure = years.reduce((sum, y) => {
        const yearlyAverageSA = y.totalLives > 0 ? y.totalSA / y.totalLives : 0
        return sum + y.totalLives * yearlyAverageSA
    }, 0)
    const zB = clamp01(exposure / (exposure + CREDIBILITY_CONSTANT_SA))

    // --- Method C: Premium Volume ---
    const totalPremium = years.reduce((sum, y) => sum + y.premiumPaid, 0)
    const zC = clamp01(
        Math.sqrt(totalPremium / (totalPremium + PREMIUM_THRESHOLD))
    )

    // Final Z = max of all three methods
    const finalZ = clamp01(Math.max(zA, zB, zC))

    // Blended rate
    const blendedRate = finalZ * experienceRate + (1 - finalZ) * tabularRate

    // Experience Modification Ratio
    const emr = tabularRate > 0 ? blendedRate / tabularRate : 1.0

    const result: IGTLBuhlmannResult = {
        methodA: {
            z: round4(zA),
            label: 'Claims Count Variance',
        },
        methodB: {
            z: round4(zB),
            label: 'SA Exposure Variance',
        },
        methodC: {
            z: round4(zC),
            label: 'Premium Volume',
        },
        finalZ: round4(finalZ),
        experienceRate: round4(experienceRate),
        tabularRate: round4(tabularRate),
        blendedRate: round4(blendedRate),
        emr: round4(emr),
    }

    logger.info('GTLClaimsExperience', 'Buhlmann credibility computed', {
        zA: result.methodA.z,
        zB: result.methodB.z,
        zC: result.methodC.z,
        finalZ: result.finalZ,
        blendedRate: result.blendedRate,
        emr: result.emr,
    })

    return result
}

// =============================================================================
// Experience Analytics Computation
// =============================================================================

/**
 * Compute comprehensive analytics from claims experience data.
 * REJECTED claims are excluded from analytics computations.
 */
export function computeExperienceAnalytics(
    data: IGTLClaimsExperienceData
): IGTLClaimsExperienceAnalytics {
    logger.info('GTLClaimsExperience', 'Computing experience analytics', {
        summaryYears: data.summaryByYear.length,
        detailRows: data.details.length,
    })

    const years = data.summaryByYear
    const nonRejected = data.details.filter((d) => d.status !== 'REJECTED')

    // Basic metrics
    const totalClaims = nonRejected.length
    const avgICR =
        years.length > 0
            ? years.reduce((sum, y) => sum + y.icr, 0) / years.length
            : 0

    const totalIncurredAllYears = years.reduce(
        (sum, y) => sum + y.incurredClaims,
        0
    )
    const totalSAAllYears = years.reduce((sum, y) => sum + y.totalSA, 0)
    const mortalityRate =
        totalSAAllYears > 0
            ? (totalIncurredAllYears / totalSAAllYears) * 1000
            : 0

    const totalClaimAmount = nonRejected.reduce(
        (sum, d) => sum + d.claimAmount,
        0
    )
    const avgClaimSize = totalClaims > 0 ? totalClaimAmount / totalClaims : 0

    const totalLivesAllYears = years.reduce((sum, y) => sum + y.totalLives, 0)
    const frequencyRate =
        totalLivesAllYears > 0 ? (totalClaims / totalLivesAllYears) * 1000 : 0

    // Settlement TAT (average days between death and settlement for PAID claims)
    const paidClaims = nonRejected.filter(
        (d) => d.status === 'PAID' && d.dateOfSettlement
    )
    const settlementTAT = computeAverageSettlementTAT(paidClaims)

    // Group-by analytics
    const claimsByYear = computeClaimsByYear(nonRejected, years)
    const claimsByCause = groupByCause(nonRejected)
    const claimsByAgeBand = computeClaimsByAgeBand(nonRejected)
    const claimsByGender = groupByGender(nonRejected)
    const claimsByOccClass = groupByOccClass(nonRejected)

    return {
        totalClaims,
        avgICR: round2(avgICR),
        mortalityRate: round2(mortalityRate),
        avgClaimSize: Math.round(avgClaimSize),
        frequencyRate: round2(frequencyRate),
        settlementTAT: round2(settlementTAT),
        claimsByYear,
        claimsByCause,
        claimsByAgeBand,
        claimsByGender,
        claimsByOccClass,
    }
}

// =============================================================================
// Analytics Helpers
// =============================================================================

function computeAverageSettlementTAT(
    paidClaims: IGTLClaimsExperienceDetail[]
): number {
    if (paidClaims.length === 0) return 0

    let totalDays = 0
    let validCount = 0

    for (const claim of paidClaims) {
        if (!claim.dateOfSettlement || !claim.dateOfDeath) continue

        const deathDate = new Date(claim.dateOfDeath)
        const settlementDate = new Date(claim.dateOfSettlement)

        if (isNaN(deathDate.getTime()) || isNaN(settlementDate.getTime()))
            continue

        const diffMs = settlementDate.getTime() - deathDate.getTime()
        const diffDays = diffMs / (1000 * 60 * 60 * 24)

        if (diffDays >= 0) {
            totalDays += diffDays
            validCount++
        }
    }

    return validCount > 0 ? totalDays / validCount : 0
}

function computeClaimsByYear(
    nonRejected: IGTLClaimsExperienceDetail[],
    years: IGTLClaimsExperienceYear[]
): Array<{ year: number; count: number; amount: number; icr: number }> {
    const yearMap = new Map<number, { count: number; amount: number }>()

    for (const claim of nonRejected) {
        const entry = yearMap.get(claim.policyYear) || { count: 0, amount: 0 }
        entry.count++
        entry.amount += claim.claimAmount
        yearMap.set(claim.policyYear, entry)
    }

    // Build result array using summary years for ICR values
    const icrMap = new Map(years.map((y) => [y.policyYear, y.icr]))
    const allYears = new Set([
        ...years.map((y) => y.policyYear),
        ...Array.from(yearMap.keys()),
    ])

    return Array.from(allYears)
        .sort((a, b) => a - b)
        .map((year) => ({
            year,
            count: yearMap.get(year)?.count ?? 0,
            amount: Math.round(yearMap.get(year)?.amount ?? 0),
            icr: round2(icrMap.get(year) ?? 0),
        }))
}

function computeClaimsByAgeBand(
    nonRejected: IGTLClaimsExperienceDetail[]
): Array<{ band: string; count: number; amount: number }> {
    const bandMap = new Map<string, { count: number; amount: number }>()

    // Initialize all bands
    for (const band of AGE_BANDS) {
        bandMap.set(band.label, { count: 0, amount: 0 })
    }

    for (const claim of nonRejected) {
        const matchedBand = AGE_BANDS.find(
            (b) => claim.memberAge >= b.min && claim.memberAge <= b.max
        )
        const label = matchedBand ? matchedBand.label : '65+'

        const entry = bandMap.get(label) || { count: 0, amount: 0 }
        entry.count++
        entry.amount += claim.claimAmount
        bandMap.set(label, entry)
    }

    return Array.from(bandMap.entries()).map(([band, data]) => ({
        band,
        count: data.count,
        amount: Math.round(data.amount),
    }))
}

function aggregateByKey(
    nonRejected: IGTLClaimsExperienceDetail[],
    keyExtractor: (claim: IGTLClaimsExperienceDetail) => string
): Map<string, { count: number; amount: number }> {
    const map = new Map<string, { count: number; amount: number }>()
    for (const claim of nonRejected) {
        const key = keyExtractor(claim) || 'Unknown'
        const entry = map.get(key) || { count: 0, amount: 0 }
        entry.count++
        entry.amount += claim.claimAmount
        map.set(key, entry)
    }
    return map
}

function groupByCause(
    nonRejected: IGTLClaimsExperienceDetail[]
): Array<{ cause: string; count: number; amount: number }> {
    const map = aggregateByKey(nonRejected, (c) => c.causeOfDeath)
    return Array.from(map.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .map(([cause, data]) => ({
            cause,
            count: data.count,
            amount: Math.round(data.amount),
        }))
}

function groupByGender(
    nonRejected: IGTLClaimsExperienceDetail[]
): Array<{ gender: string; count: number; amount: number }> {
    const map = aggregateByKey(nonRejected, (c) => c.gender)
    return Array.from(map.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .map(([gender, data]) => ({
            gender,
            count: data.count,
            amount: Math.round(data.amount),
        }))
}

function groupByOccClass(
    nonRejected: IGTLClaimsExperienceDetail[]
): Array<{ occClass: string; count: number; amount: number }> {
    const map = aggregateByKey(nonRejected, (c) => c.occupationClass)
    return Array.from(map.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .map(([occClass, data]) => ({
            occClass,
            count: data.count,
            amount: Math.round(data.amount),
        }))
}

// =============================================================================
// Utility Helpers
// =============================================================================

function clamp01(value: number): number {
    return Math.max(0, Math.min(1, value))
}

function round2(value: number): number {
    return Math.round(value * 100) / 100
}

function round4(value: number): number {
    return Math.round(value * 10000) / 10000
}

function buildEmptyBuhlmannResult(tabularRate: number): IGTLBuhlmannResult {
    return {
        methodA: { z: 0, label: 'Claims Count Variance' },
        methodB: { z: 0, label: 'SA Exposure Variance' },
        methodC: { z: 0, label: 'Premium Volume' },
        finalZ: 0,
        experienceRate: 0,
        tabularRate,
        blendedRate: tabularRate,
        emr: 1.0,
    }
}
