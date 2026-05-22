/**
 * GTL Excel Utilities
 * Shared ExcelJS helpers for template generation across GTL services
 */

interface IExcelColumn {
    key: string
    header: string
    width: number
}

const EXCEL_HEADER_COLOR = 'FFE0E0E0'
const EXCEL_MIME_TYPE =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/**
 * Create a styled Excel workbook with a single worksheet.
 * Header row is bold with gray background.
 * Returns both workbook and sheet for callers that need to add data rows.
 */
export async function createStyledWorksheet(
    sheetName: string,
    columns: IExcelColumn[]
): Promise<{
    workbook: InstanceType<typeof import('exceljs').Workbook>
    sheet: ReturnType<
        InstanceType<typeof import('exceljs').Workbook>['addWorksheet']
    >
}> {
    const ExcelJS = await import('exceljs')
    const workbook = new ExcelJS.Workbook()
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
            fgColor: { argb: EXCEL_HEADER_COLOR },
        }
    })

    return { workbook, sheet }
}

/** Write a workbook to a downloadable Blob */
export async function workbookToBlob(
    workbook: InstanceType<typeof import('exceljs').Workbook>
): Promise<Blob> {
    const buffer = await workbook.xlsx.writeBuffer()
    return new Blob([buffer], { type: EXCEL_MIME_TYPE })
}
