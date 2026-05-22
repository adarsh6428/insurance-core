/**
 * GTL Rate Table Service
 * Parse actuarial rate Excel files, lookup death/rider rates, generate templates
 */
import { logger } from '@/utils/logger'

import type {
    IGTLRateTableSet,
    IGTLRateTableEntry,
    IGTLRiderRateTableEntry,
    GTLOccupationClass,
    GTLRiderRateLookupType,
} from '../types/gtl.types'

import { createStyledWorksheet, workbookToBlob } from './gtlExcelUtils'

// ============================================================================
// Constants
// ============================================================================

/** Column headers expected in the "Death Rates" sheet */
const DEATH_RATE_COLUMNS = {
    AGE: 'Age',
    GENDER: 'Gender',
    OCCUPATION_CLASS: 'Occupation Class',
    SA_BAND: 'SA Band',
    BENEFIT_OPTION: 'Benefit Option',
    INSURER_RATE: 'Insurer Rate',
    REINSURER_RATE: 'Reinsurer Rate',
} as const

/** Column headers expected in the "Rider Rates" sheet */
const RIDER_RATE_COLUMNS = {
    RIDER_CODE: 'Rider Code',
    LOOKUP_TYPE: 'Lookup Type',
    OCCUPATION_CLASS: 'Occupation Class',
    AGE: 'Age',
    GENDER: 'Gender',
    RATE: 'Rate',
} as const

const VALID_GENDERS = new Set(['M', 'F'])
const VALID_OCC_CLASSES = new Set<string>([
    'CLASS0',
    'CLASS1',
    'CLASS2',
    'CLASS3',
    'CLASS4',
    'CLASS5',
])
const VALID_SA_BANDS = new Set(['LOW', 'HIGH'])
const VALID_BENEFIT_OPTIONS = new Set(['I', 'II'])
const VALID_LOOKUP_TYPES = new Set<string>(['OCC_ONLY', 'AGE_GENDER'])

/** SA band threshold */
const SA_BAND_THRESHOLD = 500000

// ============================================================================
// Excel Parsing
// ============================================================================

/**
 * Find a column index by matching header text (case-insensitive, trimmed)
 */
function findColumnIndex(headerRow: unknown[], target: string): number {
    const normalized = target.toLowerCase().trim()
    for (let i = 0; i < headerRow.length; i++) {
        const cell = headerRow[i]
        if (
            typeof cell === 'string' &&
            cell.toLowerCase().trim() === normalized
        ) {
            return i
        }
        if (cell != null && String(cell).toLowerCase().trim() === normalized) {
            return i
        }
    }
    return -1
}

/**
 * Extract cell value as string, trimmed
 */
function cellToString(cell: unknown): string {
    if (cell == null) return ''
    if (
        typeof cell === 'object' &&
        'text' in (cell as Record<string, unknown>)
    ) {
        return String((cell as Record<string, unknown>).text).trim()
    }
    return String(cell).trim()
}

/**
 * Extract cell value as number
 */
function cellToNumber(cell: unknown): number {
    if (cell == null) return 0
    const num = Number(cell)
    return isNaN(num) ? 0 : num
}

/**
 * Parse an actuarial rate Excel file with multi-sheet support.
 * Sheet 1 "Death Rates": age x gender x occClass x saBand x benefitOption -> insurer/reinsurer rate
 * Sheet 2 "Rider Rates": riderCode x lookupType x optional(occClass, age, gender) -> rate
 */
export async function parseRateTableExcel(
    file: File
): Promise<IGTLRateTableSet> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const arrayBuffer = await file.arrayBuffer()
    await workbook.xlsx.load(arrayBuffer)

    const deathRates: IGTLRateTableEntry[] = []
    const riderRates: IGTLRiderRateTableEntry[] = []

    // --- Parse Death Rates sheet ---
    const deathSheet = workbook.getWorksheet('Death Rates')
    if (deathSheet) {
        const headerRowValues: unknown[] = []
        const headerRow = deathSheet.getRow(1)
        headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            headerRowValues[colNumber - 1] = cell.value
        })

        const colAge = findColumnIndex(headerRowValues, DEATH_RATE_COLUMNS.AGE)
        const colGender = findColumnIndex(
            headerRowValues,
            DEATH_RATE_COLUMNS.GENDER
        )
        const colOccClass = findColumnIndex(
            headerRowValues,
            DEATH_RATE_COLUMNS.OCCUPATION_CLASS
        )
        const colSaBand = findColumnIndex(
            headerRowValues,
            DEATH_RATE_COLUMNS.SA_BAND
        )
        const colBenefitOpt = findColumnIndex(
            headerRowValues,
            DEATH_RATE_COLUMNS.BENEFIT_OPTION
        )
        const colInsurerRate = findColumnIndex(
            headerRowValues,
            DEATH_RATE_COLUMNS.INSURER_RATE
        )
        const colReinsurerRate = findColumnIndex(
            headerRowValues,
            DEATH_RATE_COLUMNS.REINSURER_RATE
        )

        const missingCols: string[] = []
        if (colAge === -1) missingCols.push(DEATH_RATE_COLUMNS.AGE)
        if (colGender === -1) missingCols.push(DEATH_RATE_COLUMNS.GENDER)
        if (colOccClass === -1)
            missingCols.push(DEATH_RATE_COLUMNS.OCCUPATION_CLASS)
        if (colSaBand === -1) missingCols.push(DEATH_RATE_COLUMNS.SA_BAND)
        if (colBenefitOpt === -1)
            missingCols.push(DEATH_RATE_COLUMNS.BENEFIT_OPTION)
        if (colInsurerRate === -1)
            missingCols.push(DEATH_RATE_COLUMNS.INSURER_RATE)
        if (colReinsurerRate === -1)
            missingCols.push(DEATH_RATE_COLUMNS.REINSURER_RATE)

        if (missingCols.length > 0) {
            logger.warn(
                'GTLRateTable',
                `Death Rates sheet missing columns: ${missingCols.join(', ')}`
            )
        } else {
            deathSheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
                if (rowNumber === 1) return // skip header
                const values: unknown[] = []
                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                    values[colNumber - 1] = cell.value
                })

                const age = cellToNumber(values[colAge])
                const gender = cellToString(values[colGender]).toUpperCase()
                const occClass = cellToString(values[colOccClass]).toUpperCase()
                const saBand = cellToString(values[colSaBand]).toUpperCase()
                const benefitOpt = cellToString(
                    values[colBenefitOpt]
                ).toUpperCase()
                const insurerRate = cellToNumber(values[colInsurerRate])
                const reinsurerRate = cellToNumber(values[colReinsurerRate])

                if (
                    age > 0 &&
                    VALID_GENDERS.has(gender) &&
                    VALID_OCC_CLASSES.has(occClass) &&
                    VALID_SA_BANDS.has(saBand) &&
                    VALID_BENEFIT_OPTIONS.has(benefitOpt)
                ) {
                    deathRates.push({
                        age,
                        gender: gender as 'M' | 'F',
                        occupationClass: occClass as GTLOccupationClass,
                        saBand: saBand as 'LOW' | 'HIGH',
                        benefitOption: benefitOpt as 'I' | 'II',
                        insurerRate,
                        reinsurerRate,
                    })
                }
            })
        }
    } else {
        logger.warn(
            'GTLRateTable',
            'No "Death Rates" sheet found in uploaded file'
        )
    }

    // --- Parse Rider Rates sheet ---
    const riderSheet = workbook.getWorksheet('Rider Rates')
    if (riderSheet) {
        const headerRowValues: unknown[] = []
        const headerRow = riderSheet.getRow(1)
        headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            headerRowValues[colNumber - 1] = cell.value
        })

        const colRiderCode = findColumnIndex(
            headerRowValues,
            RIDER_RATE_COLUMNS.RIDER_CODE
        )
        const colLookupType = findColumnIndex(
            headerRowValues,
            RIDER_RATE_COLUMNS.LOOKUP_TYPE
        )
        const colOccClass = findColumnIndex(
            headerRowValues,
            RIDER_RATE_COLUMNS.OCCUPATION_CLASS
        )
        const colAge = findColumnIndex(headerRowValues, RIDER_RATE_COLUMNS.AGE)
        const colGender = findColumnIndex(
            headerRowValues,
            RIDER_RATE_COLUMNS.GENDER
        )
        const colRate = findColumnIndex(
            headerRowValues,
            RIDER_RATE_COLUMNS.RATE
        )

        const missingCols: string[] = []
        if (colRiderCode === -1) missingCols.push(RIDER_RATE_COLUMNS.RIDER_CODE)
        if (colLookupType === -1)
            missingCols.push(RIDER_RATE_COLUMNS.LOOKUP_TYPE)
        if (colRate === -1) missingCols.push(RIDER_RATE_COLUMNS.RATE)

        if (missingCols.length > 0) {
            logger.warn(
                'GTLRateTable',
                `Rider Rates sheet missing columns: ${missingCols.join(', ')}`
            )
        } else {
            riderSheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
                if (rowNumber === 1) return
                const values: unknown[] = []
                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                    values[colNumber - 1] = cell.value
                })

                const riderCode = cellToString(
                    values[colRiderCode]
                ).toUpperCase()
                const lookupType = cellToString(
                    values[colLookupType]
                ).toUpperCase()
                const occClass =
                    colOccClass >= 0
                        ? cellToString(values[colOccClass]).toUpperCase()
                        : ''
                const age =
                    colAge >= 0 ? cellToNumber(values[colAge]) : undefined
                const gender =
                    colGender >= 0
                        ? cellToString(values[colGender]).toUpperCase()
                        : undefined
                const rate = cellToNumber(values[colRate])

                if (riderCode && VALID_LOOKUP_TYPES.has(lookupType)) {
                    const entry: IGTLRiderRateTableEntry = {
                        riderCode,
                        lookupType: lookupType as GTLRiderRateLookupType,
                        rate,
                    }
                    if (occClass && VALID_OCC_CLASSES.has(occClass)) {
                        entry.occupationClass = occClass as GTLOccupationClass
                    }
                    if (age != null && age > 0) {
                        entry.age = age
                    }
                    if (gender && VALID_GENDERS.has(gender)) {
                        entry.gender = gender as 'M' | 'F'
                    }
                    riderRates.push(entry)
                }
            })
        }
    } else {
        logger.warn(
            'GTLRateTable',
            'No "Rider Rates" sheet found in uploaded file'
        )
    }

    logger.info(
        'GTLRateTable',
        `Parsed rate table: ${deathRates.length} death rates, ${riderRates.length} rider rates`
    )

    return {
        deathRates,
        riderRates,
        uploadedAt: new Date().toISOString(),
        source: 'UPLOAD',
    }
}

// ============================================================================
// Rate Lookup Functions
// ============================================================================

/**
 * Determine the SA band for a given sum assured amount.
 * <=500000 = LOW, >500000 = HIGH
 */
function getSABand(sumAssured: number): 'LOW' | 'HIGH' {
    return sumAssured <= SA_BAND_THRESHOLD ? 'LOW' : 'HIGH'
}

/**
 * Find the closest age match in a set of available ages.
 * Returns the entry age that is closest to the target age.
 */
function findClosestAge(targetAge: number, availableAges: number[]): number {
    if (availableAges.length === 0) return targetAge
    let closest = availableAges[0]
    let minDiff = Math.abs(targetAge - closest)
    for (let i = 1; i < availableAges.length; i++) {
        const diff = Math.abs(targetAge - availableAges[i])
        if (diff < minDiff) {
            closest = availableAges[i]
            minDiff = diff
        }
    }
    return closest
}

/**
 * Multi-dimensional death rate lookup.
 * Finds the insurer and reinsurer rate for a given member profile.
 * Returns zero rates if no matching entry is found.
 */
export function lookupDeathRate(
    rateTable: IGTLRateTableSet,
    params: {
        age: number
        gender: 'M' | 'F'
        occClass: GTLOccupationClass
        sumAssured: number
        benefitOption: 'I' | 'II'
    }
): { insurerRate: number; reinsurerRate: number } {
    const { age, gender, occClass, sumAssured, benefitOption } = params
    const saBand = getSABand(sumAssured)

    // Filter candidates matching gender, occClass, saBand, benefitOption
    const candidates = rateTable.deathRates.filter(
        (entry) =>
            entry.gender === gender &&
            entry.occupationClass === occClass &&
            entry.saBand === saBand &&
            entry.benefitOption === benefitOption
    )

    if (candidates.length === 0) {
        return { insurerRate: 0, reinsurerRate: 0 }
    }

    // Find closest age match
    const availableAges = candidates.map((c) => c.age)
    const closestAge = findClosestAge(age, availableAges)

    const match = candidates.find((c) => c.age === closestAge)
    if (!match) {
        return { insurerRate: 0, reinsurerRate: 0 }
    }

    return {
        insurerRate: match.insurerRate,
        reinsurerRate: match.reinsurerRate,
    }
}

/**
 * Rider rate lookup.
 * - For ADB/ATPD/ADD: lookup by OCC_ONLY (occupation class only)
 * - For CI/CI_EXT/TPD/HCB: lookup by AGE_GENDER (age x gender)
 * Returns 0 if no matching entry is found.
 */
export function lookupRiderRate(
    rateTable: IGTLRateTableSet,
    riderCode: string,
    params: {
        age?: number
        gender?: 'M' | 'F'
        occClass?: GTLOccupationClass
    }
): number {
    const normalizedCode = riderCode.toUpperCase()

    // Filter entries for this rider code
    const riderEntries = rateTable.riderRates.filter(
        (entry) => entry.riderCode === normalizedCode
    )

    if (riderEntries.length === 0) {
        return 0
    }

    // Determine lookup type from the first entry
    const lookupType = riderEntries[0].lookupType

    if (lookupType === 'OCC_ONLY') {
        // Lookup by occupation class only
        const { occClass } = params
        if (!occClass) return 0
        const match = riderEntries.find(
            (entry) => entry.occupationClass === occClass
        )
        return match ? match.rate : 0
    }

    if (lookupType === 'AGE_GENDER') {
        // Lookup by age x gender
        const { age, gender } = params
        if (age == null || !gender) return 0

        const genderEntries = riderEntries.filter(
            (entry) => entry.gender === gender
        )
        if (genderEntries.length === 0) return 0

        const availableAges = genderEntries
            .map((e) => e.age)
            .filter((a): a is number => a != null)
        if (availableAges.length === 0) return 0

        const closestAge = findClosestAge(age, availableAges)
        const match = genderEntries.find((e) => e.age === closestAge)
        return match ? match.rate : 0
    }

    return 0
}

// ============================================================================
// Template Generation
// ============================================================================

/**
 * Generate a downloadable 2-sheet Excel template for rate table upload.
 * Sheet 1 "Death Rates": Age | Gender | Occupation Class | SA Band | Benefit Option | Insurer Rate | Reinsurer Rate
 * Sheet 2 "Rider Rates": Rider Code | Lookup Type | Occupation Class | Age | Gender | Rate
 */
export async function generateRateTableTemplate(): Promise<Blob> {
    // Sheet 1: Death Rates
    const { workbook, sheet: deathSheet } = await createStyledWorksheet(
        'Death Rates',
        [
            { key: 'age', header: DEATH_RATE_COLUMNS.AGE, width: 10 },
            { key: 'gender', header: DEATH_RATE_COLUMNS.GENDER, width: 12 },
            {
                key: 'occupationClass',
                header: DEATH_RATE_COLUMNS.OCCUPATION_CLASS,
                width: 20,
            },
            { key: 'saBand', header: DEATH_RATE_COLUMNS.SA_BAND, width: 12 },
            {
                key: 'benefitOption',
                header: DEATH_RATE_COLUMNS.BENEFIT_OPTION,
                width: 16,
            },
            {
                key: 'insurerRate',
                header: DEATH_RATE_COLUMNS.INSURER_RATE,
                width: 16,
            },
            {
                key: 'reinsurerRate',
                header: DEATH_RATE_COLUMNS.REINSURER_RATE,
                width: 18,
            },
        ]
    )

    // Add sample rows for guidance
    const sampleDeathRows = [
        {
            age: 30,
            gender: 'M',
            occupationClass: 'CLASS1',
            saBand: 'LOW',
            benefitOption: 'I',
            insurerRate: 1.2,
            reinsurerRate: 1.02,
        },
        {
            age: 30,
            gender: 'F',
            occupationClass: 'CLASS1',
            saBand: 'LOW',
            benefitOption: 'I',
            insurerRate: 1.02,
            reinsurerRate: 0.867,
        },
        {
            age: 40,
            gender: 'M',
            occupationClass: 'CLASS2',
            saBand: 'HIGH',
            benefitOption: 'II',
            insurerRate: 2.8,
            reinsurerRate: 2.38,
        },
    ]
    for (const row of sampleDeathRows) {
        deathSheet.addRow(row)
    }

    // Sheet 2: Rider Rates
    const riderSheet = workbook.addWorksheet('Rider Rates')
    riderSheet.columns = [
        { header: RIDER_RATE_COLUMNS.RIDER_CODE, key: 'riderCode', width: 16 },
        {
            header: RIDER_RATE_COLUMNS.LOOKUP_TYPE,
            key: 'lookupType',
            width: 16,
        },
        {
            header: RIDER_RATE_COLUMNS.OCCUPATION_CLASS,
            key: 'occupationClass',
            width: 20,
        },
        { header: RIDER_RATE_COLUMNS.AGE, key: 'age', width: 10 },
        { header: RIDER_RATE_COLUMNS.GENDER, key: 'gender', width: 12 },
        { header: RIDER_RATE_COLUMNS.RATE, key: 'rate', width: 12 },
    ]

    // Style rider sheet header
    const riderHeaderRow = riderSheet.getRow(1)
    riderHeaderRow.font = { bold: true }
    riderHeaderRow.eachCell((cell) => {
        cell.fill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: 'FFE0E0E0' },
        }
    })

    // Add sample rider rows
    const sampleRiderRows = [
        {
            riderCode: 'ADB',
            lookupType: 'OCC_ONLY',
            occupationClass: 'CLASS1',
            age: '',
            gender: '',
            rate: 0.3,
        },
        {
            riderCode: 'CI',
            lookupType: 'AGE_GENDER',
            occupationClass: '',
            age: 30,
            gender: 'M',
            rate: 0.45,
        },
        {
            riderCode: 'CI',
            lookupType: 'AGE_GENDER',
            occupationClass: '',
            age: 30,
            gender: 'F',
            rate: 0.405,
        },
    ]
    for (const row of sampleRiderRows) {
        riderSheet.addRow(row)
    }

    return workbookToBlob(workbook)
}
