/**
 * GTL Rate Sheet Excel Service
 * Download/upload UW rate sheet data as Excel for bulk rate editing.
 *
 * Excel structure: 3 sheets
 *   1. "Cover Rates"          — per-cover rate per mille + rider rates
 *   2. "Age-Band Rates"       — age-band-specific rates per mille (18-25, 26-35, 36-45, 46-55, 56-60, 61-65)
 *   3. "Occupation Loadings"  — occupation class loading factors (Class I-IV)
 *
 * Key columns use prefixed machine keys that determine how changes
 * are routed back on upload (cover rates, age-band rates, occupation loadings, etc.).
 */
import { logger } from '@/utils/logger'

import {
    GTL_RIDER_CODES,
    GTL_RIDER_LABELS,
    GTL_RATE_CATEGORIES,
    GTL_RATE_UNITS,
    GTL_AGE_BANDS,
    GTL_OCCUPATION_CLASS_LABELS,
} from '../constants/gtl'
import type { IGTLPlanRateTableEntry } from '../types/gtl.types'

import { createStyledWorksheet, workbookToBlob } from './gtlExcelUtils'

// =============================================================================
// Constants
// =============================================================================

const SHEET_COVER_RATES = 'Cover Rates'
const SHEET_AGE_BAND = 'Age-Band Rates'
const SHEET_OCCUPATION = 'Occupation Loadings'

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024 // 5 MB
const READONLY_KEY = 'readonly'

/** Column definitions for Cover Rates sheet */
const COVER_COLUMNS = [
    { key: 'section', header: 'Section', width: 20 },
    { key: 'coverCode', header: 'Cover Code', width: 18 },
    { key: 'coverName', header: 'Cover Name', width: 40 },
    { key: 'rateKey', header: 'Rate Key', width: 45 },
    { key: 'rateCategory', header: 'Rate Category', width: 18 },
    { key: 'rateUnit', header: 'Rate Unit', width: 14 },
    { key: 'rateValue', header: 'Rate per Mille', width: 18 },
]

/** Column definitions for Age-Band Rates sheet */
const AGE_BAND_COLUMNS = [
    { key: 'section', header: 'Section', width: 20 },
    { key: 'coverCode', header: 'Cover Code', width: 18 },
    { key: 'coverName', header: 'Cover Name', width: 36 },
    { key: 'rateKey', header: 'Rate Key', width: 50 },
    { key: 'ageBand', header: 'Age Band', width: 16 },
    { key: 'rateUnit', header: 'Rate Unit', width: 14 },
    { key: 'rateValue', header: 'Rate per Mille', width: 18 },
]

/** Column definitions for Occupation Loadings sheet */
const OCCUPATION_COLUMNS = [
    { key: 'section', header: 'Section', width: 20 },
    { key: 'coverCode', header: 'Cover Code', width: 18 },
    { key: 'coverName', header: 'Cover Name', width: 36 },
    { key: 'rateKey', header: 'Rate Key', width: 50 },
    { key: 'occupationClass', header: 'Occupation Class', width: 34 },
    { key: 'rateUnit', header: 'Rate Unit', width: 14 },
    { key: 'rateValue', header: 'Loading Factor', width: 18 },
]

// Fill colors (ARGB)
const FILL_SECTION_BLUE = 'FFD6E4F0'
const FILL_SECTION_GREEN = 'FFD5F5E3'
const FILL_SECTION_AMBER = 'FFFFF3CD'
const FILL_EDITABLE = 'FFFFF9E6'
const FILL_READONLY = 'FFF5F5F5'

/** All known rider codes in display order */
const RIDER_CODE_ORDER = [
    GTL_RIDER_CODES.BASE,
    GTL_RIDER_CODES.ADB,
    GTL_RIDER_CODES.ATPD,
    GTL_RIDER_CODES.CI,
    GTL_RIDER_CODES.TI,
    GTL_RIDER_CODES.WOP,
    GTL_RIDER_CODES.SPOUSE_COVER,
    GTL_RIDER_CODES.CHILD_EDU,
] as string[]

/** Default age band labels for display */
const AGE_BAND_LABELS = GTL_AGE_BANDS.map((b) => `${b.fromAge}-${b.toAge}`)

/** Occupation class codes in order */
const OCCUPATION_CLASS_ORDER = ['CLASS1', 'CLASS2', 'CLASS3', 'CLASS4']

// =============================================================================
// Types
// =============================================================================

export interface IRateSheetChanges {
    coverRateChanges: Array<{
        coverCode: string
        rateCategory: string
        rateUnit: string
        originalValue: number
        newValue: number
        metadata?: string | null
    }>
    ageBandRateChanges: Array<{
        coverCode: string
        ageBandKey: string
        rateUnit: string
        originalValue: number
        newValue: number
        metadata?: string | null
    }>
    occupationLoadingChanges: Array<{
        coverCode: string
        occupationClass: string
        rateUnit: string
        originalValue: number
        newValue: number
        metadata?: string | null
    }>
}

// =============================================================================
// Internal helpers
// =============================================================================

type ExcelSheet = ReturnType<
    InstanceType<typeof import('exceljs').Workbook>['addWorksheet']
>

function getCoverLabel(coverCode: string): string {
    return GTL_RIDER_LABELS[coverCode] ?? coverCode
}

function addSectionHeader(
    sheet: ExcelSheet,
    title: string,
    fillColor: string,
    columnCount: number
): void {
    const rowData: Record<string, string> = {}
    sheet.columns?.forEach((col) => {
        if (col.key) rowData[col.key] = ''
    })
    rowData['section'] = title
    const row = sheet.addRow(rowData)
    row.font = { bold: true }
    row.eachCell((cell, colNumber) => {
        if (colNumber <= columnCount) {
            cell.fill = {
                type: 'pattern' as const,
                pattern: 'solid' as const,
                fgColor: { argb: fillColor },
            }
        }
    })
}

function addDataRow(
    sheet: ExcelSheet,
    data: Record<string, string | number | null>,
    isReadonly: boolean,
    rateValueColIndex: number
): void {
    const row = sheet.addRow(data)
    if (isReadonly) {
        row.eachCell((cell) => {
            cell.fill = {
                type: 'pattern' as const,
                pattern: 'solid' as const,
                fgColor: { argb: FILL_READONLY },
            }
        })
    } else {
        // Highlight editable rate value cell
        const rateCell = row.getCell(rateValueColIndex)
        if (data['rateValue'] !== null && data['rateValue'] !== '') {
            rateCell.fill = {
                type: 'pattern' as const,
                pattern: 'solid' as const,
                fgColor: { argb: FILL_EDITABLE },
            }
        }
    }
}

/**
 * Build a unique rate key string for identifying rate entries.
 * Format: `<category>::<covercode>::<basisofrating>::<metadata>`
 */
function buildRateKey(entry: IGTLPlanRateTableEntry): string {
    const meta = entry.metadata ?? ''
    return `${entry.ratecategory}::${entry.covercode}::${entry.basisofrating}::${meta}`
}

/**
 * Parse a rate key string back to its components.
 */
function parseRateKey(rateKey: string): {
    ratecategory: string
    covercode: string
    basisofrating: string
    metadata: string
} {
    const parts = rateKey.split('::')
    return {
        ratecategory: parts[0] ?? '',
        covercode: parts[1] ?? '',
        basisofrating: parts[2] ?? '',
        metadata: parts[3] ?? '',
    }
}

/**
 * Categorize rate entries by rate category.
 */
function categorizeRateEntries(rateData: IGTLPlanRateTableEntry[]) {
    const coverSpecific: IGTLPlanRateTableEntry[] = []
    const ageBand: IGTLPlanRateTableEntry[] = []
    const occupation: IGTLPlanRateTableEntry[] = []
    const other: IGTLPlanRateTableEntry[] = []

    for (const entry of rateData) {
        switch (entry.ratecategory) {
            case GTL_RATE_CATEGORIES.COVER_SPECIFIC:
                coverSpecific.push(entry)
                break
            case GTL_RATE_CATEGORIES.AGE_BAND:
                ageBand.push(entry)
                break
            case GTL_RATE_CATEGORIES.OCCUPATION:
                occupation.push(entry)
                break
            default:
                other.push(entry)
                break
        }
    }

    return { coverSpecific, ageBand, occupation, other }
}

/**
 * Sort rate entries by the standard rider code order.
 */
function sortByCoverCode(
    entries: IGTLPlanRateTableEntry[]
): IGTLPlanRateTableEntry[] {
    return [...entries].sort((a, b) => {
        const idxA = RIDER_CODE_ORDER.indexOf(a.covercode)
        const idxB = RIDER_CODE_ORDER.indexOf(b.covercode)
        const sortA = idxA >= 0 ? idxA : RIDER_CODE_ORDER.length
        const sortB = idxB >= 0 ? idxB : RIDER_CODE_ORDER.length
        return sortA - sortB
    })
}

/**
 * Extract age band label from metadata string.
 * Metadata is expected to contain an age band key like "18-25", "26-35", etc.
 */
function extractAgeBandLabel(metadata: string | null | undefined): string {
    if (!metadata) return 'Unknown'
    // Try parsing as JSON first
    try {
        const parsed = JSON.parse(metadata)
        if (parsed.ageBand) return String(parsed.ageBand)
        if (parsed.fromAge !== undefined && parsed.toAge !== undefined) {
            return `${parsed.fromAge}-${parsed.toAge}`
        }
    } catch {
        // Not JSON — treat as plain string
    }
    // Check if metadata itself is an age band string
    const trimmed = metadata.trim()
    if (/^\d+\s*[-\u2013\u2014]\s*\d+$/.test(trimmed)) {
        return trimmed
    }
    return trimmed || 'Unknown'
}

/**
 * Extract occupation class from metadata string.
 */
function extractOccupationClass(metadata: string | null | undefined): string {
    if (!metadata) return 'Unknown'
    // Try parsing as JSON first
    try {
        const parsed = JSON.parse(metadata)
        if (parsed.occupationClass) return String(parsed.occupationClass)
        if (parsed.class) return String(parsed.class)
    } catch {
        // Not JSON — treat as plain string
    }
    const trimmed = metadata.trim()
    // Check if it matches a known class
    if (OCCUPATION_CLASS_ORDER.includes(trimmed)) return trimmed
    return trimmed || 'Unknown'
}

/**
 * Add a styled sheet to an existing workbook (for sheets 2+).
 * Mirrors the style applied by createStyledWorksheet.
 */
function addStyledSheet(
    workbook: InstanceType<typeof import('exceljs').Workbook>,
    sheetName: string,
    columns: Array<{ key: string; header: string; width: number }>
): ExcelSheet {
    const sheet = workbook.addWorksheet(sheetName)
    sheet.columns = columns.map((col) => ({
        header: col.header,
        key: col.key,
        width: col.width,
    }))

    const headerRow = sheet.getRow(1)
    headerRow.font = { bold: true }
    headerRow.eachCell((cell) => {
        cell.fill = {
            type: 'pattern' as const,
            pattern: 'solid' as const,
            fgColor: { argb: 'FFE0E0E0' },
        }
    })

    return sheet
}

// =============================================================================
// Download — Generate Excel
// =============================================================================

export async function generateRateSheetExcel(
    rateData: IGTLPlanRateTableEntry[],
    planName: string
): Promise<Blob> {
    const { coverSpecific, ageBand, occupation, other } =
        categorizeRateEntries(rateData)

    // ── Sheet 1: Cover Rates (uses createStyledWorksheet to create the workbook) ──
    const { workbook, sheet: coverSheet } = await createStyledWorksheet(
        SHEET_COVER_RATES,
        COVER_COLUMNS
    )
    populateCoverRatesSheet(coverSheet, coverSpecific, other, planName)

    // ── Sheet 2: Age-Band Rates ──
    const ageBandSheet = addStyledSheet(
        workbook,
        SHEET_AGE_BAND,
        AGE_BAND_COLUMNS
    )
    populateAgeBandSheet(ageBandSheet, ageBand, planName)

    // ── Sheet 3: Occupation Loadings ──
    const occSheet = addStyledSheet(
        workbook,
        SHEET_OCCUPATION,
        OCCUPATION_COLUMNS
    )
    populateOccupationSheet(occSheet, occupation, planName)

    return workbookToBlob(workbook)
}

/**
 * Populate the "Cover Rates" sheet with per-cover rate per mille entries.
 * Sheet is already created and styled by createStyledWorksheet.
 */
function populateCoverRatesSheet(
    sheet: ExcelSheet,
    coverSpecific: IGTLPlanRateTableEntry[],
    otherEntries: IGTLPlanRateTableEntry[],
    planName: string
): void {
    const colCount = COVER_COLUMNS.length
    const rateValueCol =
        COVER_COLUMNS.findIndex((c) => c.key === 'rateValue') + 1

    // Base cover rates
    const baseCoverEntries = sortByCoverCode(
        coverSpecific.filter((e) => e.covercode === GTL_RIDER_CODES.BASE)
    )
    if (baseCoverEntries.length > 0) {
        addSectionHeader(
            sheet,
            `Base Cover — ${planName}`,
            FILL_SECTION_BLUE,
            colCount
        )
        for (const entry of baseCoverEntries) {
            const rateKey = buildRateKey(entry)
            addDataRow(
                sheet,
                {
                    section: 'Base Cover',
                    coverCode: entry.covercode,
                    coverName: getCoverLabel(entry.covercode),
                    rateKey,
                    rateCategory: entry.ratecategory,
                    rateUnit: entry.rateunit,
                    rateValue: parseFloat(
                        parseFloat(entry.ratevalue).toFixed(6)
                    ),
                },
                false,
                rateValueCol
            )
        }
    }

    // Rider rates
    const riderEntries = sortByCoverCode(
        coverSpecific.filter((e) => e.covercode !== GTL_RIDER_CODES.BASE)
    )
    if (riderEntries.length > 0) {
        addSectionHeader(
            sheet,
            `Rider Rates — ${planName}`,
            FILL_SECTION_GREEN,
            colCount
        )
        for (const entry of riderEntries) {
            const rateKey = buildRateKey(entry)
            addDataRow(
                sheet,
                {
                    section: 'Rider Rate',
                    coverCode: entry.covercode,
                    coverName: getCoverLabel(entry.covercode),
                    rateKey,
                    rateCategory: entry.ratecategory,
                    rateUnit: entry.rateunit,
                    rateValue: parseFloat(
                        parseFloat(entry.ratevalue).toFixed(6)
                    ),
                },
                false,
                rateValueCol
            )
        }
    }

    // Other/miscellaneous entries (not cover-specific, age-band, or occupation)
    if (otherEntries.length > 0) {
        addSectionHeader(
            sheet,
            `Other Rates — ${planName}`,
            FILL_SECTION_AMBER,
            colCount
        )
        for (const entry of otherEntries) {
            const rateKey = buildRateKey(entry)
            addDataRow(
                sheet,
                {
                    section: 'Other',
                    coverCode: entry.covercode,
                    coverName: getCoverLabel(entry.covercode),
                    rateKey,
                    rateCategory: entry.ratecategory,
                    rateUnit: entry.rateunit,
                    rateValue: parseFloat(
                        parseFloat(entry.ratevalue).toFixed(6)
                    ),
                },
                false,
                rateValueCol
            )
        }
    }
}

/**
 * Populate the "Age-Band Rates" sheet with age-band-specific rates.
 * Sheet is already created and styled by addStyledSheet.
 */
function populateAgeBandSheet(
    sheet: ExcelSheet,
    ageBandEntries: IGTLPlanRateTableEntry[],
    planName: string
): void {
    const colCount = AGE_BAND_COLUMNS.length
    const rateValueCol =
        AGE_BAND_COLUMNS.findIndex((c) => c.key === 'rateValue') + 1

    if (ageBandEntries.length === 0) {
        // Add an informational row if no age-band rates exist
        addSectionHeader(
            sheet,
            'No age-band rates configured',
            FILL_READONLY,
            colCount
        )
        return
    }

    // Group entries by cover code
    const byCoverCode = new Map<string, IGTLPlanRateTableEntry[]>()
    for (const entry of ageBandEntries) {
        const existing = byCoverCode.get(entry.covercode) ?? []
        existing.push(entry)
        byCoverCode.set(entry.covercode, existing)
    }

    // Sort cover codes by rider order
    const sortedCoverCodes = Array.from(byCoverCode.keys()).sort((a, b) => {
        const idxA = RIDER_CODE_ORDER.indexOf(a)
        const idxB = RIDER_CODE_ORDER.indexOf(b)
        return (
            (idxA >= 0 ? idxA : RIDER_CODE_ORDER.length) -
            (idxB >= 0 ? idxB : RIDER_CODE_ORDER.length)
        )
    })

    for (const coverCode of sortedCoverCodes) {
        const entries = byCoverCode.get(coverCode) ?? []
        const coverLabel = getCoverLabel(coverCode)
        addSectionHeader(
            sheet,
            `${coverLabel} — ${planName}`,
            FILL_SECTION_BLUE,
            colCount
        )

        // Sort entries by age band (attempt numeric extraction)
        const sorted = [...entries].sort((a, b) => {
            const aBand = extractAgeBandLabel(a.metadata)
            const bBand = extractAgeBandLabel(b.metadata)
            const aIdx = AGE_BAND_LABELS.indexOf(aBand)
            const bIdx = AGE_BAND_LABELS.indexOf(bBand)
            if (aIdx >= 0 && bIdx >= 0) return aIdx - bIdx
            return aBand.localeCompare(bBand)
        })

        for (const entry of sorted) {
            const rateKey = buildRateKey(entry)
            const ageBandLabel = extractAgeBandLabel(entry.metadata)
            addDataRow(
                sheet,
                {
                    section: 'Age Band',
                    coverCode: entry.covercode,
                    coverName: coverLabel,
                    rateKey,
                    ageBand: ageBandLabel,
                    rateUnit: entry.rateunit,
                    rateValue: parseFloat(
                        parseFloat(entry.ratevalue).toFixed(6)
                    ),
                },
                false,
                rateValueCol
            )
        }
    }
}

/**
 * Populate the "Occupation Loadings" sheet with occupation class loading factors.
 * Sheet is already created and styled by addStyledSheet.
 */
function populateOccupationSheet(
    sheet: ExcelSheet,
    occupationEntries: IGTLPlanRateTableEntry[],
    planName: string
): void {
    const colCount = OCCUPATION_COLUMNS.length
    const rateValueCol =
        OCCUPATION_COLUMNS.findIndex((c) => c.key === 'rateValue') + 1

    if (occupationEntries.length === 0) {
        addSectionHeader(
            sheet,
            'No occupation loadings configured',
            FILL_READONLY,
            colCount
        )
        return
    }

    // Group entries by cover code
    const byCoverCode = new Map<string, IGTLPlanRateTableEntry[]>()
    for (const entry of occupationEntries) {
        const existing = byCoverCode.get(entry.covercode) ?? []
        existing.push(entry)
        byCoverCode.set(entry.covercode, existing)
    }

    // Sort cover codes by rider order
    const sortedCoverCodes = Array.from(byCoverCode.keys()).sort((a, b) => {
        const idxA = RIDER_CODE_ORDER.indexOf(a)
        const idxB = RIDER_CODE_ORDER.indexOf(b)
        return (
            (idxA >= 0 ? idxA : RIDER_CODE_ORDER.length) -
            (idxB >= 0 ? idxB : RIDER_CODE_ORDER.length)
        )
    })

    for (const coverCode of sortedCoverCodes) {
        const entries = byCoverCode.get(coverCode) ?? []
        const coverLabel = getCoverLabel(coverCode)
        addSectionHeader(
            sheet,
            `${coverLabel} — ${planName}`,
            FILL_SECTION_AMBER,
            colCount
        )

        // Sort entries by occupation class order
        const sorted = [...entries].sort((a, b) => {
            const aClass = extractOccupationClass(a.metadata)
            const bClass = extractOccupationClass(b.metadata)
            const aIdx = OCCUPATION_CLASS_ORDER.indexOf(aClass)
            const bIdx = OCCUPATION_CLASS_ORDER.indexOf(bClass)
            if (aIdx >= 0 && bIdx >= 0) return aIdx - bIdx
            return aClass.localeCompare(bClass)
        })

        for (const entry of sorted) {
            const rateKey = buildRateKey(entry)
            const occClass = extractOccupationClass(entry.metadata)
            const occLabel = GTL_OCCUPATION_CLASS_LABELS[occClass] ?? occClass
            addDataRow(
                sheet,
                {
                    section: 'Occupation',
                    coverCode: entry.covercode,
                    coverName: coverLabel,
                    rateKey,
                    occupationClass: occLabel,
                    rateUnit: entry.rateunit,
                    rateValue: parseFloat(
                        parseFloat(entry.ratevalue).toFixed(6)
                    ),
                },
                false,
                rateValueCol
            )
        }
    }
}

// =============================================================================
// Upload — Parse Excel
// =============================================================================

export async function parseRateSheetExcel(
    file: File
): Promise<IRateSheetChanges> {
    // File size guard
    if (file.size > MAX_UPLOAD_SIZE) {
        throw new Error(
            `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed is 5 MB.`
        )
    }

    const ExcelJS = await import('exceljs')
    const arrayBuffer = await file.arrayBuffer()
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(arrayBuffer)

    const changes: IRateSheetChanges = {
        coverRateChanges: [],
        ageBandRateChanges: [],
        occupationLoadingChanges: [],
    }

    // Parse each sheet if present
    const coverSheet =
        workbook.getWorksheet(SHEET_COVER_RATES) ?? workbook.worksheets[0]
    if (coverSheet) {
        parseCoverRatesSheet(coverSheet, changes)
    }

    const ageBandSheet = workbook.getWorksheet(SHEET_AGE_BAND)
    if (ageBandSheet) {
        parseAgeBandSheet(ageBandSheet, changes)
    }

    const occupationSheet = workbook.getWorksheet(SHEET_OCCUPATION)
    if (occupationSheet) {
        parseOccupationSheet(occupationSheet, changes)
    }

    const totalChanges =
        changes.coverRateChanges.length +
        changes.ageBandRateChanges.length +
        changes.occupationLoadingChanges.length

    logger.info(
        'GTLRateSheetExcel',
        `Parsed ${totalChanges} change(s) from uploaded file`
    )

    return changes
}

// =============================================================================
// Sheet Parsers
// =============================================================================

/**
 * Find column indices from header row.
 * Returns a map of header name -> column index (1-based).
 */
function findColumnIndices(
    sheet: ExcelSheet,
    requiredHeaders: string[]
): Map<string, number> {
    const headerRow = sheet.getRow(1)
    const indices = new Map<string, number>()

    headerRow.eachCell((cell, colNumber) => {
        const headerValue = String(cell.value || '').trim()
        indices.set(headerValue, colNumber)
    })

    for (const h of requiredHeaders) {
        if (!indices.has(h)) {
            throw new Error(
                `Missing required column "${h}" in sheet "${sheet.name}". Please use a file downloaded from this page.`
            )
        }
    }

    return indices
}

/**
 * Parse the Cover Rates sheet for cover-specific rate changes.
 */
function parseCoverRatesSheet(
    sheet: ExcelSheet,
    changes: IRateSheetChanges
): void {
    const required = ['Rate Key', 'Rate per Mille']
    let indices: Map<string, number>
    try {
        indices = findColumnIndices(sheet, required)
    } catch {
        // Sheet doesn't have expected headers — skip
        logger.warn(
            'GTLRateSheetExcel',
            `Skipping cover rates sheet: missing headers`
        )
        return
    }

    const rateKeyCol = indices.get('Rate Key')!
    const rateValueCol = indices.get('Rate per Mille')!
    const rateUnitCol = indices.get('Rate Unit')

    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return // skip header

        const rateKeyRaw = String(row.getCell(rateKeyCol).value || '').trim()
        if (!rateKeyRaw || rateKeyRaw === READONLY_KEY) return

        // Skip section header rows (no :: delimiter)
        if (!rateKeyRaw.includes('::')) return

        const rateVal = parseFloat(
            String(row.getCell(rateValueCol).value ?? '')
        )
        if (isNaN(rateVal)) return

        const parsed = parseRateKey(rateKeyRaw)
        if (
            parsed.ratecategory !== GTL_RATE_CATEGORIES.COVER_SPECIFIC &&
            parsed.ratecategory !== ''
        ) {
            // Not a cover-specific entry in this context — might be "other"
            // Still treat it as a cover rate change
        }

        const rateUnit = rateUnitCol
            ? String(row.getCell(rateUnitCol).value || '').trim()
            : parsed.basisofrating

        changes.coverRateChanges.push({
            coverCode: parsed.covercode,
            rateCategory:
                parsed.ratecategory || GTL_RATE_CATEGORIES.COVER_SPECIFIC,
            rateUnit: rateUnit || GTL_RATE_UNITS.PER_MILLE,
            originalValue: 0, // Will be diffed by caller against current state
            newValue: rateVal,
            metadata: parsed.metadata || null,
        })
    })
}

/**
 * Parse the Age-Band Rates sheet for age-band rate changes.
 */
function parseAgeBandSheet(
    sheet: ExcelSheet,
    changes: IRateSheetChanges
): void {
    const required = ['Rate Key', 'Rate per Mille']
    let indices: Map<string, number>
    try {
        indices = findColumnIndices(sheet, required)
    } catch {
        logger.warn(
            'GTLRateSheetExcel',
            `Skipping age-band sheet: missing headers`
        )
        return
    }

    const rateKeyCol = indices.get('Rate Key')!
    const rateValueCol = indices.get('Rate per Mille')!
    const ageBandCol = indices.get('Age Band')
    const rateUnitCol = indices.get('Rate Unit')

    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return

        const rateKeyRaw = String(row.getCell(rateKeyCol).value || '').trim()
        if (!rateKeyRaw || rateKeyRaw === READONLY_KEY) return
        if (!rateKeyRaw.includes('::')) return

        const rateVal = parseFloat(
            String(row.getCell(rateValueCol).value ?? '')
        )
        if (isNaN(rateVal)) return

        const parsed = parseRateKey(rateKeyRaw)
        const ageBandLabel = ageBandCol
            ? String(row.getCell(ageBandCol).value || '').trim()
            : extractAgeBandLabel(parsed.metadata)

        const rateUnit = rateUnitCol
            ? String(row.getCell(rateUnitCol).value || '').trim()
            : GTL_RATE_UNITS.PER_MILLE

        changes.ageBandRateChanges.push({
            coverCode: parsed.covercode,
            ageBandKey: ageBandLabel,
            rateUnit,
            originalValue: 0,
            newValue: rateVal,
            metadata: parsed.metadata || null,
        })
    })
}

/**
 * Parse the Occupation Loadings sheet for occupation loading factor changes.
 */
function parseOccupationSheet(
    sheet: ExcelSheet,
    changes: IRateSheetChanges
): void {
    const required = ['Rate Key', 'Loading Factor']
    let indices: Map<string, number>
    try {
        indices = findColumnIndices(sheet, required)
    } catch {
        logger.warn(
            'GTLRateSheetExcel',
            `Skipping occupation sheet: missing headers`
        )
        return
    }

    const rateKeyCol = indices.get('Rate Key')!
    const rateValueCol = indices.get('Loading Factor')!
    const occClassCol = indices.get('Occupation Class')
    const rateUnitCol = indices.get('Rate Unit')

    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return

        const rateKeyRaw = String(row.getCell(rateKeyCol).value || '').trim()
        if (!rateKeyRaw || rateKeyRaw === READONLY_KEY) return
        if (!rateKeyRaw.includes('::')) return

        const rateVal = parseFloat(
            String(row.getCell(rateValueCol).value ?? '')
        )
        if (isNaN(rateVal)) return

        const parsed = parseRateKey(rateKeyRaw)
        const occClassRaw = occClassCol
            ? String(row.getCell(occClassCol).value || '').trim()
            : extractOccupationClass(parsed.metadata)

        // Resolve display label back to class code if needed
        let occupationClass = occClassRaw
        for (const [code, label] of Object.entries(
            GTL_OCCUPATION_CLASS_LABELS
        )) {
            if (label === occClassRaw) {
                occupationClass = code
                break
            }
        }

        const rateUnit = rateUnitCol
            ? String(row.getCell(rateUnitCol).value || '').trim()
            : GTL_RATE_UNITS.PERCENT

        changes.occupationLoadingChanges.push({
            coverCode: parsed.covercode,
            occupationClass,
            rateUnit,
            originalValue: 0,
            newValue: rateVal,
            metadata: parsed.metadata || null,
        })
    })
}
