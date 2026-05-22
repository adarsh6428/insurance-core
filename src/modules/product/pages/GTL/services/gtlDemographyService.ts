/**
 * GTL Demography Service
 * Demography Excel template generation & parsing
 */
import { GTL_AGE_BANDS } from '../constants/gtl'
import type { IGTLDemographyRow } from '../types/gtl.types'

export interface GTLDemographyParseResult {
    rows: IGTLDemographyRow[]
    errors: string[]
    warnings: string[]
}

/** Generate a demography Excel template for GTL */
export async function generateDemographyTemplate(): Promise<Blob> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet('Demography')

    sheet.columns = [
        { header: 'From Age', key: 'fromAge', width: 12 },
        { header: 'To Age', key: 'toAge', width: 12 },
        { header: 'Sum Assured', key: 'sumAssured', width: 18 },
        { header: 'Count of Members', key: 'countOfMembers', width: 18 },
        { header: 'Occupation Class', key: 'occupationClass', width: 18 },
    ]

    // Pre-fill default age bands
    for (const band of GTL_AGE_BANDS) {
        sheet.addRow({
            fromAge: band.fromAge,
            toAge: band.toAge,
            sumAssured: 0,
            countOfMembers: 0,
            occupationClass: 'CLASS1',
        })
    }

    // Style header row
    const headerRow = sheet.getRow(1)
    headerRow.font = { bold: true }
    headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF7C3AED' },
    }
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }

    const buffer = await workbook.xlsx.writeBuffer()
    return new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
}

/** Parse a demography Excel file */
export async function parseDemographyExcel(
    file: File
): Promise<GTLDemographyParseResult> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
    const buffer = await file.arrayBuffer()
    await workbook.xlsx.load(buffer)

    const sheet = workbook.getWorksheet(1)
    const rows: IGTLDemographyRow[] = []
    const errors: string[] = []
    const warnings: string[] = []

    if (!sheet) {
        errors.push('No worksheet found in the uploaded file')
        return { rows, errors, warnings }
    }

    sheet.eachRow((row, rowIndex) => {
        if (rowIndex === 1) return // Skip header

        const fromAge = Number(row.getCell(1).value) || 0
        const toAge = Number(row.getCell(2).value) || 0
        const sumAssured = Number(row.getCell(3).value) || 0
        const countOfMembers = Number(row.getCell(4).value) || 0
        const occupationClass = String(
            row.getCell(5).value || 'CLASS1'
        ).toUpperCase()

        if (fromAge <= 0 || toAge <= 0) {
            warnings.push(
                `Row ${rowIndex}: Invalid age band (${fromAge}-${toAge})`
            )
            return
        }

        if (fromAge < 18) {
            errors.push(
                `Row ${rowIndex}: Minimum age for GTL is 18 (found ${fromAge})`
            )
            return
        }

        if (toAge > 65) {
            errors.push(
                `Row ${rowIndex}: Maximum age for GTL is 65 (found ${toAge})`
            )
            return
        }

        rows.push({
            fromAge,
            toAge,
            sumAssured,
            countOfMembers,
            occupationClass,
        })
    })

    return { rows, errors, warnings }
}
