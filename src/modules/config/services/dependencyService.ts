/**
 * Dependency Service
 * API service for keyword dependency CRUD operations
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { fileToBase64 } from '@/services/bulkUploadService'
import type { BulkUploadBatchResponse } from '@/types/bulkUpload.types'
import type {
    ApiResponse,
    IProductKeywordFilter,
    KeyDependency,
    KeyDependencyValue,
} from '../types'

const ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.DEPENDENCY
const BULK_ENDPOINTS = API_ENDPOINTS.BULK_UPLOAD

// ============================================================================
// Types
// ============================================================================

export interface DependencyFilter {
    productid: string | number | null
    riderid?: number | string | null
    lob?: string | null
    sublob?: string | null
    transactioncode?: string | null
    calcstep?: string | null
    prodtype?: string | null
    companycode?: string | null
    versionid?: string | number | null
    fieldsToMatch?: string[]
    keywordname?: string | null
    keywordgroupid?: string[] | null
    isformatedres?: boolean
}

export interface SaveKeyDependencyData {
    keydependentid: string | number | null
    transactioncode: string | null
    sublob: string | null
    lob: string | null
    productid: number | string | null
    riderid: number | string | null
    calcstep: string | null
    changedkeyword: string
    changedkeywordvalue: string
    actionedkeyword: string
    actiontotake: string
    operatortype: string
    companycode: string | null
    fkkeywordgroupid: string | null
    addedby: string
}

export interface UpsertKeyDependencyParams {
    productid: string | number | null
    riderid: number | string | null
    transactioncode: string | null
    sublob: string | null
    lob: string | null
    calcstep: string | null
    prodtype: string | null
    versionid: string | number | null
}

export interface SaveKeyDependencyValueDto {
    keyvaluedependentid: string | null
    sublob: string | null
    lob: string | null
    productid: number | string | null
    riderid: number | string | null
    transactioncode: string | null
    calcstep: string | null
    changedkeyword: string
    changedkeywordvalue: string
    actionedkeyword: string
    actionedkeywordvalue: string
    actiontotake: string
    companycode: string | null
    addedby: string
    fkkeywordgroupid: string | null
}

export interface UpsertKeyDependencyValueParams {
    productid: number | string | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    prodtype: string | null
}

export interface DeleteKeyDependencyValueParams {
    productid: number | string | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    versionid: string | number | null
    fieldsToMatch: string[]
    prodtype: string | null
    companycode: string | null
    keywordid: string
}

export interface DownloadTemplateParams {
    productid: string | number | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    regcode: string | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string | null
    companycode: string | null
    versionid: number | string | null
    uploadtypecode: string
    uploadtemplatecode: string
    extraparams: string
}

// ============================================================================
// Key Dependencies
// ============================================================================

export async function getKeyDependencies(
    filter: DependencyFilter
): Promise<KeyDependency[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<KeyDependency[]>>(
        ENDPOINTS.GET_LIST,
        {
            productid: filter.productid,
            riderid: filter.riderid ?? null,
            lob: filter.lob,
            transactioncode: filter.transactioncode,
            calcstep: filter.calcstep,
            sublob: filter.sublob,
            prodtype: filter.prodtype,
            companycode,
            versionid: filter.versionid,
            fieldsToMatch: filter.fieldsToMatch ?? ['productid'],
            keywordname: filter.keywordname,
            keywordgroupid: filter.keywordgroupid ?? [],
        }
    )
    return response.data.response
}

export async function upsertKeyDependency(
    params: UpsertKeyDependencyParams,
    data: SaveKeyDependencyData[]
): Promise<{ message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.UPSERT,
        {
            productid: params.productid,
            riderid: params.riderid,
            transactioncode: params.transactioncode,
            sublob: params.sublob,
            lob: params.lob,
            calcstep: params.calcstep,
            prodtype: params.prodtype,
            companycode,
            versionid: params.versionid,
            regcode,
            keydependenciesdto: data,
            param: {
                keydependenciesdto: data,
            },
        }
    )
    return response.data.response
}

export interface DeleteKeyDependencyParams {
    productid: number | string
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    versionid: string | number | null
    prodtype: string | null
    keywordid: string
}

export async function deleteKeyDependency(
    params: DeleteKeyDependencyParams
): Promise<{ message: string }> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.DELETE,
        {
            productid: params.productid,
            riderid: params.riderid,
            lob: params.lob,
            sublob: params.sublob,
            transactioncode: params.transactioncode,
            calcstep: params.calcstep,
            versionid: params.versionid,
            fieldsToMatch: ['productid'],
            prodtype: params.prodtype,
            companycode,
            keywordid: params.keywordid,
        }
    )
    return response.data.response
}

// ============================================================================
// Key Dependency Values
// ============================================================================

export async function getKeyDependencyValues(
    filter: DependencyFilter
): Promise<KeyDependencyValue[]> {
    const response = await apiClient.post<ApiResponse<KeyDependencyValue[]>>(
        ENDPOINTS.GET_VALUES,
        {
            productid: filter.productid,
            riderid: filter.riderid ?? null,
            lob: filter.lob,
            transactioncode: filter.transactioncode,
            calcstep: filter.calcstep,
            sublob: filter.sublob,
            prodtype: filter.prodtype,
            versionid: filter.versionid,
            companycode: filter.companycode,
            keywordname: filter.keywordname,
            isformatedres: filter.isformatedres ?? true,
            keywordgroupid: filter.keywordgroupid ?? [],
        }
    )
    return response.data.response
}

export async function upsertKeyDependencyValue(
    params: UpsertKeyDependencyValueParams,
    data: SaveKeyDependencyValueDto[]
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.UPSERT_VALUE,
        {
            productid: params.productid,
            riderid: params.riderid,
            lob: params.lob,
            sublob: params.sublob,
            transactioncode: params.transactioncode,
            calcstep: params.calcstep,
            companycode: params.companycode,
            prodtype: params.prodtype,
            keydependencyvalues: data,
        }
    )
    return response.data.response
}

export async function deleteKeyDependencyValue(
    params: DeleteKeyDependencyValueParams
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.DELETE_VALUE,
        {
            productid: params.productid,
            riderid: params.riderid,
            lob: params.lob,
            sublob: params.sublob,
            transactioncode: params.transactioncode,
            calcstep: params.calcstep,
            versionid: params.versionid,
            fieldsToMatch: params.fieldsToMatch,
            prodtype: params.prodtype,
            companycode: params.companycode,
            keywordid: params.keywordid,
        }
    )
    return response.data.response
}

// ============================================================================
// Template Download (for Excel export)
// ============================================================================

export async function downloadTemplate(
    params: DownloadTemplateParams
): Promise<{ filebase64: string; filename?: string } | null> {
    const response = await apiClient.post(
        BULK_ENDPOINTS.CREATE_TEMPLATE,
        params
    )
    const data = response.data

    let filebase64: string | undefined
    let filename: string | undefined

    // Case 1: response IS the base64 string directly
    if (typeof data?.response === 'string' && data.response.length > 100) {
        filebase64 = data.response
    }
    // Case 2: direct properties
    else if (data?.filebase64) {
        filebase64 = data.filebase64
        filename = data.filename
    }
    // Case 3: nested in response object
    else if (data?.response?.filebase64) {
        filebase64 = data.response.filebase64
        filename = data.response.filename
    }

    if (filebase64) {
        return { filebase64, filename }
    }

    return null
}

// ============================================================================
// Generic Config File Validate / Upload
// ============================================================================

export interface ConfigFileOperationParams {
    file: File
    filter: IProductKeywordFilter
    addedby: string
    uploadtypecode: string
    uploadtemplateid: number
    extraparams?: Record<string, unknown>
}

/**
 * Validate a config file via bulk upload.
 * Works for keydependency, keydependencyvalue, productkeywordvalue, etc.
 */
export async function validateConfigFile(
    params: ConfigFileOperationParams
): Promise<BulkUploadBatchResponse> {
    const fileBase64 = await fileToBase64(params.file)
    const fileExtension: '.xlsx' | '.xls' = params.file.name
        .toLowerCase()
        .endsWith('.xlsx')
        ? '.xlsx'
        : '.xls'

    const request = {
        productid: params.filter.productid
            ? String(params.filter.productid)
            : null,
        lob: params.filter.lob || null,
        sublob: params.filter.sublob || null,
        transactioncode: params.filter.transactioncode,
        calcstep: params.filter.calcstep,
        companycode: params.filter.companycode,
        keywordgroupid: '',
        filebase64: fileBase64,
        uploadtypecode: params.uploadtypecode,
        uploadtemplateid: params.uploadtemplateid,
        fileextension: fileExtension,
        istargettable: false,
        addedby: params.addedby,
        prodtype: params.filter.prodtype || 'PRODUCT',
        riderid: params.filter.riderid || null,
        versionid: params.filter.versionid || null,
    }

    const response = await apiClient.post<BulkUploadBatchResponse>(
        BULK_ENDPOINTS.VALIDATE_FILE,
        request
    )
    return response.data
}

/**
 * Upload a config file to save records via bulk upload.
 * Works for keydependency, keydependencyvalue, productkeywordvalue, etc.
 */
export async function uploadConfigFile(
    params: ConfigFileOperationParams
): Promise<BulkUploadBatchResponse> {
    const fileBase64 = await fileToBase64(params.file)
    const fileExtension: '.xlsx' | '.xls' = params.file.name
        .toLowerCase()
        .endsWith('.xlsx')
        ? '.xlsx'
        : '.xls'

    const request = {
        productid: params.filter.productid
            ? String(params.filter.productid)
            : null,
        lob: params.filter.lob || null,
        sublob: params.filter.sublob || null,
        transactioncode: params.filter.transactioncode,
        calcstep: params.filter.calcstep,
        companycode: params.filter.companycode,
        extraparams: JSON.stringify(
            params.extraparams ?? {
                keywordgroupid: params.filter.keywordgroupid || null,
                isoverride: false,
            }
        ),
        filebase64: fileBase64,
        uploadtypecode: params.uploadtypecode,
        uploadtemplateid: params.uploadtemplateid,
        fileextension: fileExtension,
        istargettable: false,
        addedby: params.addedby,
        prodtype: params.filter.prodtype || 'PRODUCT',
        riderid: params.filter.riderid || null,
        versionid: params.filter.versionid || null,
    }

    const response = await apiClient.post<BulkUploadBatchResponse>(
        BULK_ENDPOINTS.UPLOAD_FILE,
        request
    )
    return response.data
}

// ============================================================================
// Export service object
// ============================================================================

export const dependencyService = {
    getDependencies: getKeyDependencies,
    upsertDependency: upsertKeyDependency,
    deleteDependency: deleteKeyDependency,
    getDependencyValues: getKeyDependencyValues,
    upsertDependencyValue: upsertKeyDependencyValue,
    deleteDependencyValue: deleteKeyDependencyValue,
    downloadTemplate,
    validateConfigFile,
    uploadConfigFile,
}

export default dependencyService
