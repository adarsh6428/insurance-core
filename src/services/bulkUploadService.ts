/**
 * Bulk Upload Service
 * Handles bulk upload operations for receipts and other entities
 */
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import toast from '@/utils/toast'
import { storage } from '@/hooks/useStorage'
import type {
    BulkUploadTemplateRequest,
    BulkUploadValidateRequest,
    BulkUploadBatchResponse,
    BulkUploadStatusResponse,
    BulkUploadTypeCode,
    BulkUploadTemplateCode,
} from '@/types/bulkUpload.types'

// Template ID mapping for different upload types (from API config)
const TEMPLATE_IDS: Record<BulkUploadTypeCode, number> = {
    savereceipt: 61,
    receiptmapping: 63,
    savecashdeposit: 64,
    savebankguarantee: 65, // TODO: Verify correct template ID
    savecreditline: 66, // TODO: Verify correct template ID
    savepayout: 68,
}

// Template code mapping
const TEMPLATE_CODES: Record<BulkUploadTypeCode, BulkUploadTemplateCode> = {
    savereceipt: 'tm_savereceipt',
    receiptmapping: 'tm_receiptmapping',
    savecashdeposit: 'tm_savecashdeposit',
    savebankguarantee: 'tm_savebankguarantee',
    savecreditline: 'tm_savecreditline',
    savepayout: 'tm_savepayout',
}

/**
 * Convert File to base64 string
 */
export const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.readAsDataURL(file)
        reader.onload = () => {
            // Extract base64 string (remove data:*/*;base64, prefix)
            const result = reader.result as string
            const base64 = result.split(',')[1]
            resolve(base64)
        }
        reader.onerror = (error) => reject(error)
    })
}

/**
 * Download base64 file as download
 */
export const downloadBase64File = (
    base64: string,
    fileName: string,
    mimeType: string = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
): void => {
    const link = document.createElement('a')
    link.href = `data:${mimeType};base64,${base64}`
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
}

/**
 * Download bulk upload template
 */
export const downloadBulkUploadTemplate = async (
    uploadTypeCode: BulkUploadTypeCode
): Promise<{ filebase64: string; filename: string } | null> => {
    const config = getSelectedConfig()

    const request: BulkUploadTemplateRequest = {
        productid: null,
        riderid: null,
        lob: null,
        sublob: null,
        regcode: config.regcode,
        transactioncode: null,
        calcstep: null,
        prodtype: null,
        companycode: config.companycode,
        versionid: 1,
        uploadtypecode: uploadTypeCode,
        uploadtemplatecode: TEMPLATE_CODES[uploadTypeCode],
        extraparams: null,
    }

    const response = await apiClient.post(
        API_ENDPOINTS.BULK_UPLOAD.CREATE_TEMPLATE,
        request
    )

    const data = response.data

    // Try to find filebase64 in various possible locations
    let filebase64: string | undefined
    let filename: string | undefined

    // Case 1: response IS the base64 string directly (API returns base64 in response field)
    if (typeof data?.response === 'string' && data.response.length > 100) {
        filebase64 = data.response
        filename = `${uploadTypeCode}_template.xlsx`
    }
    // Case 2: Check direct properties (lowercase)
    else if (data?.filebase64) {
        filebase64 = data.filebase64
        filename = data.filename
    }
    // Case 3: Check nested in response object
    else if (data?.response?.filebase64) {
        filebase64 = data.response.filebase64
        filename = data.response.filename
    }
    // Case 4: Check camelCase variants
    else if (data?.fileBase64) {
        filebase64 = data.fileBase64
        filename = data.fileName
    } else if (data?.response?.fileBase64) {
        filebase64 = data.response.fileBase64
        filename = data.response.fileName
    }

    if (filebase64) {
        return {
            filebase64,
            filename: filename || 'receipt_upload_template.xlsx',
        }
    }

    return null
}

/**
 * Build the upload request object
 */
const buildUploadRequest = async (
    file: File,
    uploadTypeCode: BulkUploadTypeCode
): Promise<BulkUploadValidateRequest> => {
    const config = getSelectedConfig()
    const fileBase64 = await fileToBase64(file)
    const fileExtension = file.name.toLowerCase().endsWith('.xlsx')
        ? '.xlsx'
        : '.xls'
    const userEmail = storage.getData<string>('useremail') || 'system'

    return {
        productid: null,
        lob: null,
        sublob: null,
        transactioncode: null,
        calcstep: null,
        companycode: config.companycode,
        keywordgroupid: '',
        filebase64: fileBase64,
        uploadtypecode: uploadTypeCode,
        uploadtemplateid: TEMPLATE_IDS[uploadTypeCode],
        fileextension: fileExtension,
        istargettable: false,
        addedby: userEmail,
        prodtype: null,
        riderid: null,
        versionid: null,
    }
}

/**
 * Validate bulk upload file (async - returns batch ID)
 * After calling this, poll checkUploadStatus until status is not 'Processing'
 */
export const validateBulkUploadFile = async (
    file: File,
    uploadTypeCode: BulkUploadTypeCode
): Promise<BulkUploadBatchResponse> => {
    const request = await buildUploadRequest(file, uploadTypeCode)

    const response = await apiClient.post<BulkUploadBatchResponse>(
        API_ENDPOINTS.BULK_UPLOAD.VALIDATE_FILE,
        request,
        { timeout: 300000 } // 5 min timeout for large file uploads
    )

    return response.data
}

/**
 * Upload file to create records (async - returns batch ID)
 * Call this after validation completes successfully
 */
export const uploadBulkUploadFile = async (
    file: File,
    uploadTypeCode: BulkUploadTypeCode
): Promise<BulkUploadBatchResponse> => {
    const request = await buildUploadRequest(file, uploadTypeCode)

    const response = await apiClient.post<BulkUploadBatchResponse>(
        API_ENDPOINTS.BULK_UPLOAD.UPLOAD_FILE,
        request,
        { timeout: 300000 } // 5 min timeout for large file uploads
    )

    return response.data
}

/**
 * Check upload/validation batch status
 */
export const checkUploadStatus = async (
    batchId: number | string
): Promise<BulkUploadStatusResponse> => {
    const response = await apiClient.get<BulkUploadStatusResponse>(
        `${API_ENDPOINTS.BULK_UPLOAD.CHECK_STATUS}/${batchId}`
    )

    if (response.data.message?.length) {
        toast.fromApiResponses(response.data.message)
    }

    return response.data
}

/**
 * Normalize status response to handle both API response formats
 */
export const normalizeStatusResponse = (
    response: BulkUploadStatusResponse['response']
): {
    status: string
    totalRecords: number
    successRecords: number
    failedRecords: number
    isComplete: boolean
    isSuccess: boolean
} => {
    // Handle different field names
    const totalRecords =
        response.totalrecorduploaded ?? response.totalrecords ?? 0
    const successRecords =
        response.successfulrecorduploaded ?? response.successrecords ?? 0
    const failedRecords =
        response.failedrecorduploaded ?? response.failedrecords ?? 0

    // Normalize status - handle various formats: "Processing", "In process", "In Progress", etc.
    const statusLower = response.status?.toLowerCase().replace(/\s+/g, '') || ''
    const isProcessing =
        statusLower === 'processing' ||
        statusLower === 'inprocess' ||
        statusLower === 'inprogress' ||
        statusLower === 'file upload is in process.' ||
        statusLower.includes('process')
    const isComplete = !isProcessing
    const isSuccess = statusLower === 'completed' || statusLower === 'success'

    return {
        status: response.status,
        totalRecords,
        successRecords,
        failedRecords,
        isComplete,
        isSuccess,
    }
}

/**
 * Calculate progressive polling interval based on attempt number
 * Starts fast for quick operations, slows down for longer ones
 * @param attempt - Current attempt number (1-indexed)
 * @returns Interval in milliseconds
 */
const getProgressiveInterval = (attempt: number): number => {
    if (attempt <= 4) return 1000 // First 4 attempts: 1 second
    if (attempt <= 8) return 3000 // Attempts 5-8: 3 seconds
    if (attempt <= 12) return 5000 // Attempts 9-12: 5 seconds
    return 8000 // Attempts 13+: 8 seconds
}

/**
 * Poll for batch status until complete with progressive intervals
 * Starts with fast polling (1s), gradually increases if operation takes longer
 * @param batchId - The batch ID to poll
 * @param onProgress - Optional callback for progress updates (includes attempt number and next interval)
 * @param shouldAbort - Optional callback to check if polling should stop (e.g., when modal closes)
 * @param maxAttempts - Maximum polling attempts (default 60)
 */
export const pollUploadStatus = async (
    batchId: number | string,
    onProgress?: (
        status: BulkUploadStatusResponse['response'],
        normalized: ReturnType<typeof normalizeStatusResponse>,
        attempt: number,
        nextIntervalMs: number
    ) => void,
    shouldAbort?: () => boolean,
    maxAttempts: number = 60
): Promise<{
    raw: BulkUploadStatusResponse['response']
    normalized: ReturnType<typeof normalizeStatusResponse>
} | null> => {
    let attempts = 0

    while (attempts < maxAttempts) {
        // Check if we should abort before each API call
        if (shouldAbort?.()) {
            return null // Caller closed/aborted
        }

        attempts++
        const statusResponse = await checkUploadStatus(batchId)

        // Check again after API call returns
        if (shouldAbort?.()) {
            return null
        }

        if (statusResponse.statusCode === 200) {
            const status = statusResponse.response
            const normalized = normalizeStatusResponse(status)
            const nextInterval = getProgressiveInterval(attempts + 1)

            // Call progress callback with current attempt number (1-indexed) and next interval
            onProgress?.(status, normalized, attempts, nextInterval)

            // Check if processing is complete
            if (normalized.isComplete) {
                return { raw: status, normalized }
            }
        }

        // Wait with progressive interval before next poll
        const currentInterval = getProgressiveInterval(attempts)
        await new Promise((resolve) => setTimeout(resolve, currentInterval))
    }

    throw new Error(
        `Upload processing timed out after ${maxAttempts} attempts. Batch ID: ${batchId}. Please check status manually or contact support.`
    )
}

/**
 * Record types for GetExcelStatusBased API
 * UI uses 'all' but API expects 'uploaded' for all records
 */
export type BulkUploadRecordType = 'failed' | 'success' | 'all'

/**
 * Download records Excel file by status (failed/success/all)
 * Returns base64 Excel file with the requested records
 * Note: 'all' is mapped to 'uploaded' for the API
 */
export const downloadRecordsExcel = async (
    batchId: number | string,
    recordsType: BulkUploadRecordType = 'failed'
): Promise<{ filebase64: string; filename: string } | null> => {
    // API uses 'uploaded' for all records
    const apiRecordsType = recordsType === 'all' ? 'uploaded' : recordsType

    const response = await apiClient.get<{
        statusCode: number
        response: string
        statusMsg?: string
    }>(
        `${API_ENDPOINTS.BULK_UPLOAD.GET_RECORDS_EXCEL}/${batchId}/${apiRecordsType}`,
        { timeout: 300000 } // 5 min timeout for large datasets
    )

    const data = response.data

    if (data.statusCode === 200 && data.response) {
        // API returns base64 string directly in response field
        return {
            filebase64: data.response,
            filename: `bulk_upload_${recordsType}_records_${batchId}.xlsx`,
        }
    }

    return null
}

/**
 * Download failed records as Excel file
 * Convenience wrapper for downloadRecordsExcel with recordsType='failed'
 */
export const downloadFailedRecordsExcel = async (
    batchId: number | string
): Promise<boolean> => {
    const result = await downloadRecordsExcel(batchId, 'failed')

    if (result && result.filebase64) {
        downloadBase64File(result.filebase64, result.filename)
        return true
    }

    return false
}

/**
 * Get template ID for upload type
 */
export const getTemplateId = (uploadTypeCode: BulkUploadTypeCode): number => {
    return TEMPLATE_IDS[uploadTypeCode]
}

/**
 * Export errors to CSV
 */
export const exportErrorsToCsv = (
    errors: Array<{
        row: number
        column: string
        field: string
        value: string
        message: string
    }>,
    fileName: string = 'bulk_upload_errors.csv'
): void => {
    // CSV headers
    const headers = ['Row', 'Column', 'Field', 'Value', 'Error Message']

    // Convert errors to CSV rows
    const rows = errors.map((error) =>
        [
            error.row.toString(),
            error.column,
            error.field,
            `"${(error.value || '').replace(/"/g, '""')}"`, // Escape quotes
            `"${(error.message || '').replace(/"/g, '""')}"`,
        ].join(',')
    )

    // Combine headers and rows
    const csvContent = [headers.join(','), ...rows].join('\n')

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)
}

/**
 * Validate file type
 */
export const isValidExcelFile = (file: File): boolean => {
    const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
        'application/vnd.ms-excel', // .xls
    ]
    const validExtensions = ['.xlsx', '.xls']

    const hasValidType = validTypes.includes(file.type)
    const hasValidExtension = validExtensions.some((ext) =>
        file.name.toLowerCase().endsWith(ext)
    )

    return hasValidType || hasValidExtension
}

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'

    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export default {
    downloadBulkUploadTemplate,
    validateBulkUploadFile,
    uploadBulkUploadFile,
    checkUploadStatus,
    pollUploadStatus,
    downloadRecordsExcel,
    downloadFailedRecordsExcel,
    fileToBase64,
    downloadBase64File,
    getTemplateId,
    exportErrorsToCsv,
    isValidExcelFile,
    formatFileSize,
}
