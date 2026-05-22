/**
 * Export Service - Streaming export for large datasets
 *
 * Calls backend /api/Export endpoint which streams CSV/Excel directly.
 * Handles large datasets (10k+ records) without memory issues.
 */
import { apiClient, getApiBaseUrl } from '@/utils/apiClient'

export interface ExportColumnConfig {
    /** JSON path to the data field (e.g., "receiptid", "payerdetails.payername", "items[*].name") */
    path: string
    /** Column header for export */
    header: string
}

export interface ExportRequest {
    /** Entity name (e.g., "receipts", "cashdeposits", "bankguarantees") */
    entity: string
    /** Company code for tenant isolation */
    companycode?: string
    /** Filter parameters */
    filters: Record<string, unknown>
    /** Column configuration */
    columns: ExportColumnConfig[]
    /** Export format: "csv" or "excel" */
    format: 'csv' | 'excel'
}

export interface ExportConfigResponse {
    availableEntities: string[]
    supportedFormats: string[]
    maxRows: number
}

export interface ExportResult {
    success: boolean
    /** Columns that were skipped because they're not allowed in backend */
    skippedColumns: string[]
}

export interface EntityExportConfig {
    entity: string
    allowedPaths: string[]
    filterMapping: Record<string, string>
}

/**
 * Stream export data from backend
 * Downloads file directly without loading into memory
 * Returns info about any skipped columns
 */
export async function streamExport(
    request: ExportRequest
): Promise<ExportResult> {
    // Add companycode from auth storage if not already set
    const requestWithCompany = { ...request }
    if (!requestWithCompany.companycode) {
        const authStorage = sessionStorage.getItem('auth-storage')
        if (authStorage) {
            try {
                const authData = JSON.parse(authStorage)
                requestWithCompany.companycode = authData?.state?.companyCode
            } catch {
                // Ignore parse errors
            }
        }
    }

    const response = await fetch(
        `${getApiBaseUrl()}/pastransaction/api/Export`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
            },
            body: JSON.stringify(requestWithCompany),
        }
    )

    if (!response.ok) {
        const errorText = await response.text()
        let errorMessage = 'Export failed'
        try {
            const errorJson = JSON.parse(errorText)
            errorMessage = errorJson.error || errorMessage
        } catch {
            errorMessage = errorText || errorMessage
        }
        throw new Error(errorMessage)
    }

    // Check for skipped columns header
    const skippedColumnsHeader = response.headers.get('X-Skipped-Columns')
    const skippedColumns = skippedColumnsHeader
        ? skippedColumnsHeader.split(',').filter(Boolean)
        : []

    // Get filename from Content-Disposition header
    const disposition = response.headers.get('Content-Disposition')
    const filenameMatch = disposition?.match(/filename=(.+)/)
    const filename =
        filenameMatch?.[1] ||
        `${request.entity}_${new Date().toISOString().slice(0, 10)}.${request.format === 'csv' ? 'csv' : 'xlsx'}`

    // Download the streamed file
    const blob = await response.blob()
    downloadBlob(blob, filename)

    return {
        success: true,
        skippedColumns,
    }
}

/**
 * Get export configuration for an entity or all entities
 */
export async function getExportConfig(
    entity?: string
): Promise<ExportConfigResponse | EntityExportConfig> {
    const url = entity
        ? `/pastransaction/api/ExportConfig?entity=${encodeURIComponent(entity)}`
        : '/pastransaction/api/ExportConfig'

    const response = await apiClient.get(url)
    return response.data
}

/**
 * Download blob as file
 */
function downloadBlob(blob: Blob, filename: string): void {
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
 * Get auth headers from sessionStorage or auth store
 */
function getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {}

    // Get token from sessionStorage (adjust based on your auth implementation)
    const authStorage = sessionStorage.getItem('auth-storage')
    if (authStorage) {
        try {
            const authData = JSON.parse(authStorage)
            const token = authData?.state?.token
            if (token) {
                headers['Authorization'] = `Bearer ${token}`
            }

            // Add RegCode header
            const regCode = authData?.state?.selectedEnvironment?.regCode
            if (regCode) {
                headers['RegCode'] = regCode
            }
        } catch {
            // Ignore parse errors
        }
    }

    return headers
}

export default {
    streamExport,
    getExportConfig,
}
