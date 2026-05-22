/**
 * Export Utilities - CSV and Excel export functionality
 *
 * Features:
 * - CSV export with proper escaping
 * - Excel export (XLSX) using ExcelJS
 * - Column configuration (headers, width, formatting)
 * - Date and number formatting
 * - Large dataset support
 * - Download progress tracking
 */
import ExcelJS from 'exceljs'

export interface ExportColumn<T> {
    /** Column key in data object */
    key: keyof T | string
    /** Display header */
    header: string
    /** Column width (Excel only, in characters) */
    width?: number
    /** Format function */
    format?: (value: unknown, row: T) => string
    /** Include in export (default: true) */
    include?: boolean
}

export interface ExportOptions<T> {
    /** File name without extension */
    filename: string
    /** Column configuration */
    columns: ExportColumn<T>[]
    /** Data to export */
    data: T[]
    /** Include timestamp in filename */
    includeTimestamp?: boolean
    /** Sheet name (Excel only) */
    sheetName?: string
    /** Progress callback */
    onProgress?: (progress: number) => void
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue<T>(obj: T, path: string): unknown {
    return path.split('.').reduce((acc: unknown, part: string) => {
        if (acc && typeof acc === 'object' && part in acc) {
            return (acc as Record<string, unknown>)[part]
        }
        return undefined
    }, obj)
}

/**
 * Escape CSV value (handle quotes, commas, newlines)
 */
function escapeCsvValue(value: unknown): string {
    if (value === null || value === undefined) {
        return ''
    }

    const stringValue = String(value)

    // If contains comma, quote, or newline, wrap in quotes and escape internal quotes
    if (
        stringValue.includes(',') ||
        stringValue.includes('"') ||
        stringValue.includes('\n') ||
        stringValue.includes('\r')
    ) {
        return `"${stringValue.replace(/"/g, '""')}"`
    }

    return stringValue
}

/**
 * Format value for CSV export (always returns string)
 */
function formatValueForCsv<T>(row: T, column: ExportColumn<T>): string {
    const rawValue = getNestedValue(row, column.key as string)

    if (column.format) {
        return column.format(rawValue, row)
    }

    if (rawValue === null || rawValue === undefined) {
        return ''
    }

    // Handle dates
    if (rawValue instanceof Date) {
        return rawValue.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        })
    }

    // Handle booleans
    if (typeof rawValue === 'boolean') {
        return rawValue ? 'Yes' : 'No'
    }

    return String(rawValue)
}

/**
 * Get raw value for Excel export (preserves number/date types)
 */
function getRawValueForExcel<T>(
    row: T,
    column: ExportColumn<T>
): string | number | Date | boolean | null {
    const rawValue = getNestedValue(row, column.key as string)

    if (column.format) {
        return column.format(rawValue, row)
    }

    if (rawValue === null || rawValue === undefined) {
        return null
    }

    // Preserve numbers as-is for Excel
    if (typeof rawValue === 'number') {
        return rawValue
    }

    // Preserve dates as-is for Excel
    if (rawValue instanceof Date) {
        return rawValue
    }

    // Preserve booleans as-is for Excel
    if (typeof rawValue === 'boolean') {
        return rawValue
    }

    return String(rawValue)
}

/**
 * Export data to CSV
 */
export async function exportToCsv<T>(options: ExportOptions<T>): Promise<void> {
    const {
        filename,
        columns,
        data,
        includeTimestamp = true,
        onProgress,
    } = options

    // Filter included columns
    const includedColumns = columns.filter((col) => col.include !== false)

    // Build CSV content
    const rows: string[] = []

    // Header row
    rows.push(
        includedColumns.map((col) => escapeCsvValue(col.header)).join(',')
    )

    // Data rows
    const totalRows = data.length
    for (let i = 0; i < totalRows; i++) {
        const row = data[i]
        const values = includedColumns.map((col) =>
            escapeCsvValue(formatValueForCsv(row, col))
        )
        rows.push(values.join(','))

        // Report progress
        if (onProgress && i % 100 === 0) {
            onProgress(Math.round((i / totalRows) * 100))
        }
    }

    const csvContent = rows.join('\r\n')

    // Generate filename
    const timestamp = includeTimestamp
        ? `_${new Date().toISOString().slice(0, 10)}`
        : ''
    const fullFilename = `${filename}${timestamp}.csv`

    // Download file
    downloadFile(csvContent, fullFilename, 'text/csv;charset=utf-8;')

    onProgress?.(100)
}

/**
 * Export data to Excel (XLSX) using ExcelJS
 */
export async function exportToExcel<T>(
    options: ExportOptions<T>
): Promise<void> {
    const {
        filename,
        columns,
        data,
        includeTimestamp = true,
        sheetName = 'Sheet1',
        onProgress,
    } = options

    // Filter included columns
    const includedColumns = columns.filter((col) => col.include !== false)

    // Create workbook and worksheet
    const workbook = new ExcelJS.Workbook()
    const worksheet = workbook.addWorksheet(sheetName)

    // Set up columns with headers and widths
    worksheet.columns = includedColumns.map((col) => ({
        header: col.header,
        key: col.key as string,
        width: col.width || Math.max(col.header.length + 5, 15),
    }))

    // Style header cells (only the columns used, not entire row)
    const headerRow = worksheet.getRow(1)
    for (let colIndex = 1; colIndex <= includedColumns.length; colIndex++) {
        const cell = headerRow.getCell(colIndex)
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4472C4' },
        }
        cell.alignment = { horizontal: 'center' }
    }

    // Add data rows
    const totalRows = data.length
    for (let i = 0; i < totalRows; i++) {
        const row = data[i]
        const rowData: Record<string, unknown> = {}

        includedColumns.forEach((col) => {
            const value = getRawValueForExcel(row, col)
            rowData[col.key as string] = value
        })

        worksheet.addRow(rowData)

        // Report progress
        if (onProgress && i % 100 === 0) {
            onProgress(Math.round((i / totalRows) * 100))
        }
    }

    // Generate buffer and download
    const buffer = await workbook.xlsx.writeBuffer()

    // Generate filename
    const timestamp = includeTimestamp
        ? `_${new Date().toISOString().slice(0, 10)}`
        : ''
    const fullFilename = `${filename}${timestamp}.xlsx`

    // Download file
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fullFilename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()

    // Cleanup
    setTimeout(() => {
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }, 100)

    onProgress?.(100)
}

/**
 * Export data to JSON
 */
export function exportToJson<T>(
    data: T,
    filename: string,
    includeTimestamp = true
): void {
    const timestamp = includeTimestamp
        ? `_${new Date().toISOString().slice(0, 10)}`
        : ''
    const fullFilename = `${filename}${timestamp}.json`
    const content = JSON.stringify(data, null, 2)
    downloadFile(content, fullFilename, 'application/json;charset=utf-8;')
}

/**
 * Download a file from base64-encoded data.
 * Processes in chunks to avoid browser string-size limits on large files.
 */
export function exportFile(
    base64Data: string,
    filename: string,
    mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
): void {
    // Strip data URI prefix (e.g. "data:application/...;base64,") and whitespace
    const cleanBase64 = base64Data
        .replace(/^data:[^;]+;base64,/, '')
        .replace(/\s/g, '')

    // Decode in chunks to handle large files (lakhs of rows).
    // Chunk size must be a multiple of 4 for valid base64 decoding.
    const CHUNK_SIZE = 524288 // 512KB, multiple of 4
    const byteArrays: BlobPart[] = []

    for (let offset = 0; offset < cleanBase64.length; offset += CHUNK_SIZE) {
        const chunk = cleanBase64.slice(offset, offset + CHUNK_SIZE)
        const byteCharacters = atob(chunk)
        const byteArray = new Uint8Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
            byteArray[i] = byteCharacters.charCodeAt(i)
        }
        byteArrays.push(byteArray)
    }

    const blob = new Blob(byteArrays, { type: mimeType })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none'

    document.body.appendChild(link)
    link.click()

    setTimeout(() => {
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }, 100)
}

/**
 * Download file
 */
function downloadFile(
    content: string,
    filename: string,
    mimeType: string
): void {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none'

    document.body.appendChild(link)
    link.click()

    // Cleanup
    setTimeout(() => {
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }, 100)
}

/**
 * Create export columns from object keys
 */
export function createColumnsFromData<T extends Record<string, unknown>>(
    sampleData: T,
    options?: {
        exclude?: (keyof T)[]
        headers?: Partial<Record<keyof T, string>>
        formatters?: Partial<
            Record<keyof T, (value: unknown, row: T) => string>
        >
    }
): ExportColumn<T>[] {
    const exclude: (keyof T)[] = options?.exclude || []
    const headers: Partial<Record<keyof T, string>> = options?.headers || {}
    const formatters: Partial<
        Record<keyof T, (value: unknown, row: T) => string>
    > = options?.formatters || {}

    return Object.keys(sampleData)
        .filter((key) => !exclude.includes(key as keyof T))
        .map((key) => ({
            key: key as keyof T,
            header: headers[key as keyof T] || formatHeader(key),
            format: formatters[key as keyof T],
        }))
}

/**
 * Format key as header (camelCase to Title Case)
 */
function formatHeader(key: string): string {
    return key
        .replace(/([A-Z])/g, ' $1')
        .replace(/[_-]/g, ' ')
        .replace(/^\w/, (c) => c.toUpperCase())
        .trim()
}

/**
 * Export hook for React components
 */
export function useExport<T>() {
    const exportCsv = async (options: ExportOptions<T>) => {
        await exportToCsv(options)
    }

    const exportExcel = async (options: ExportOptions<T>) => {
        await exportToExcel(options)
    }

    return {
        exportCsv,
        exportExcel,
        exportToCsv,
        exportToExcel,
        exportToJson,
    }
}

export default {
    exportToCsv,
    exportToExcel,
    exportToJson,
    createColumnsFromData,
    useExport,
}
