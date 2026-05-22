/**
 * GHI Demography Service
 * Excel template generation and parsing for demography data upload/download
 *
 * Template structure:
 * - Row 1 (header): "Age Band" | SI_1 | SI_2 | ...
 * - Rows 2-10: Age band labels with member counts per SI level
 *
 * Uses ExcelJS via dynamic import to avoid bundling when not needed.
 */
import {
    GHI_AGE_BANDS,
    GHI_FILE_LIMITS,
    GHI_AGE_BAND_REGEX,
} from '../constants/ghi'
import type { IDemographyRow } from '../types/ghi.types'

import { createStyledWorksheet, workbookToBlob } from './ghiExcelUtils'

/** Result from parsing demography Excel — includes parsed rows and detected SI levels */
export interface DemographyParseResult {
    rows: IDemographyRow[]
    /** SI levels detected from the file header */
    detectedSiLevels: number[]
}

// ============================================================================
// Template Generation
// ============================================================================

/**
 * Generate downloadable Excel for demography data.
 * Pre-fills counts from existingRows if provided; otherwise cells are empty.
 */
export async function generateDemographyTemplate(
    siLevels: number[],
    existingRows: IDemographyRow[] = []
): Promise<Blob> {
    const columns = [
        { header: 'Age Band', key: 'ageBand', width: 15 },
        ...siLevels.map((si) => ({
            header: String(si),
            key: `si_${si}`,
            width: 15,
        })),
    ]

    const { workbook, sheet } = await createStyledWorksheet(
        'Demography',
        columns
    )

    // Data rows: one row per age band
    GHI_AGE_BANDS.forEach((band) => {
        const rowData: Record<string, unknown> = {
            ageBand: `${band.fromAge} - ${band.toAge}`,
        }

        siLevels.forEach((si) => {
            const match = existingRows.find(
                (r) =>
                    r.fromAge === band.fromAge &&
                    r.toAge === band.toAge &&
                    r.sumInsured === si
            )
            rowData[`si_${si}`] = match ? match.countOfMembers : null
        })

        sheet.addRow(rowData)
    })

    return workbookToBlob(workbook)
}

// ============================================================================
// Excel Parsing
// ============================================================================

/**
 * Parse uploaded Excel file into IDemographyRow array.
 * Reads SI levels from header row and age bands from first column.
 * Only creates rows where count > 0 (sparse storage).
 * Skips non-age-band rows (e.g., TOTAL row, empty rows).
 *
 * Returns both parsed rows AND detected SI levels so the caller can
 * validate against the currently configured SI levels.
 */
export async function parseDemographyExcel(
    file: File
): Promise<DemographyParseResult> {
    // File size guard
    if (file.size > GHI_FILE_LIMITS.MAX_UPLOAD_SIZE_BYTES) {
        throw new Error(
            `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum allowed is 5 MB.`
        )
    }

    const ExcelJS = await import('exceljs')

    const data = await file.arrayBuffer()
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(data)

    const sheet = workbook.worksheets[0]
    if (!sheet) {
        throw new Error('No worksheet found in uploaded file')
    }

    // Parse SI levels from header row (skip column 1 which is "Age Band")
    const headerRow = sheet.getRow(1)
    const detectedSiLevels: number[] = []
    headerRow.eachCell((cell, colNumber) => {
        if (colNumber === 1) return // Skip "Age Band" column
        // Strip non-numeric chars (handles formatted values like "₹ 1,00,000" or "100000")
        const val = parseFloat(String(cell.value || '').replace(/[^0-9.]/g, ''))
        if (!isNaN(val) && val > 0) {
            detectedSiLevels.push(val)
        }
    })

    if (detectedSiLevels.length === 0) {
        throw new Error('No valid Sum Insured columns found in header row')
    }

    // Parse data rows (skip header, skip TOTAL/empty rows)
    const rows: IDemographyRow[] = []

    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return // Skip header

        const cellStr = String(row.getCell(1).value || '').trim()
        if (!cellStr) return

        // Match age band pattern: "0 - 18", "0-18", "0 – 18"
        // Skips "TOTAL" and any other non-age-band labels
        const ageMatch = cellStr.match(GHI_AGE_BAND_REGEX)
        if (!ageMatch) return

        const fromAge = parseInt(ageMatch[1])
        const toAge = parseInt(ageMatch[2])

        // Parse count for each SI column
        for (let c = 0; c < detectedSiLevels.length; c++) {
            const count = parseInt(String(row.getCell(c + 2).value || '0')) || 0
            if (count > 0) {
                rows.push({
                    fromAge,
                    toAge,
                    sumInsured: detectedSiLevels[c],
                    countOfMembers: count,
                })
            }
        }
    })

    return { rows, detectedSiLevels }
}
