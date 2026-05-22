/**
 * Rate Table Service
 * API service for rate table CRUD operations
 */

import { API_ENDPOINTS } from '@/constants/api'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'

import type {
    RateTableRawResponse,
    RateTableData,
    ApiResponse,
} from '../../types'
import type {
    AvailableRateTable,
    AvailableRateTableTemplate,
    CreateUploadTemplateParams,
    MasterOption,
    RateTableTemplate,
    SaveRateTableData,
    SaveRateTableDependencyData,
    UpdateSequenceItem,
    ValidateFileResponse,
    UploadFileResponse,
    CheckUploadStatusResponse,
    SaveSplitDataInput,
    SaveRateTableDetailParams,
    UploadRateTableResponse,
} from '../../types/RateTable/RateTableServices.types'
import type { RawRateTableDependency } from '../../types/RateTable/SelectTemplateStep.types'

const ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.RATE_TABLE

// ============================================================================
// Rate Table List & Details
// ============================================================================

/**
 * Get rate table config list with advanced filtering
 */
export async function getRateTableConfigList(params: {
    productid: number | string | null
    riderid?: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    effectivedate?: string | null
    prodtype: string | null
    companycode: string
    versionid: string | null
    fieldsToMatch: string[]
    ratetype: string
    fromEffectiveDate?: string
    toEffectiveDate?: string
    editableby?: string
    ratefiltertype?: string | null
}): Promise<RateTableRawResponse[]> {
    const response = await apiClient.post<ApiResponse<RateTableRawResponse[]>>(
        ENDPOINTS.GET_LIST,
        params
    )
    return response?.data?.response
}

/**
 * Get available rate table templates
 */
/**
 * Get dependency data from template
 */
export async function getDependencyDataFromTemplate(
    ratetabletypeuid: string | number
): Promise<RawRateTableDependency[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.get<ApiResponse<RawRateTableDependency[]>>(
        ENDPOINTS.GET_AVAILABLEDEPENDENCYFETCHDATA,
        {
            params: {
                companycode,
                ratetabletypeuid,
            },
        }
    )

    return response?.data?.response
}

/**
 * Get available rate table templates
 */
export async function getRateTableTemplates(
    productId: number
): Promise<RateTableTemplate[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<RateTableTemplate[]>>(
        ENDPOINTS.GET_TEMPLATES,
        {
            companycode,
            regcode,
            productid: productId,
        }
    )

    return response?.data?.response
}

/**
 * Get rate table data (actual rate values)
 */
export async function getRateTableData(
    productId: number,
    ratetableid: string | number,
    page?: number,
    pageSize?: number
): Promise<{ data: RateTableData[]; totalCount: number }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ data: RateTableData[]; totalCount: number }>
    >(ENDPOINTS.GET_DATA, {
        companycode,
        regcode,
        productid: productId,
        ratetableid,
        pageNumber: page,
        pageSize,
    })

    return response?.data?.response
}

// ============================================================================
// Rate Table CRUD Operations
// ============================================================================

/**
 * Add a new rate table type
 */
export async function addRateTable(
    productId: number,
    data: SaveRateTableData,
    version?: number
): Promise<{ ratetableid: number; message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ ratetableid: number; message: string }>
    >(ENDPOINTS.ADD_TYPE, {
        companycode,
        regcode,
        productid: productId,
        version,
        ratetableconfig: data,
    })

    return response?.data?.response
}

/**
 * Add rate table dependencies (keywords)
 */
export async function addRateTableDependencies(
    productId: number,
    ratetableid: string | number,
    dependencies: SaveRateTableDependencyData[],
    version?: number
): Promise<{ message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.ADD_DEPENDENCIES,
        {
            companycode,
            regcode,
            productid: productId,
            version,
            ratetableid,
            dependencies,
        }
    )

    return response?.data?.response
}

/**
 * Save rate table type and dependencies in bulk
 */
export async function saveRateTableBulk(
    _productId: number,
    data: SaveRateTableData & { ratetableid?: string | number },
    dependencies: SaveRateTableDependencyData[]
): Promise<{ ratetabletypeuid: string }> {
    const {
        companycode,
        productid,
        riderid,
        lob,
        sublob,
        transactioncode,
        calcstep,
        prodtype,
        versionid,
        ratetype,
    } = getSelectedConfig()

    // Valid GUID check — only server-generated IDs are valid GUIDs, client-generated ones are not
    const isValidGuid = (id?: string) =>
        !!id &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            id
        )

    // API expects a flat array of dependency items with embedded context
    const payload = dependencies.map((dep) => ({
        productid: productid ?? null,
        riderid: riderid ?? null,
        lob: lob || null,
        sublob: sublob || null,
        transactioncode: transactioncode || null,
        calcstep: calcstep || null,
        effectivedate: null,
        prodtype: prodtype || null,
        companycode,
        versionid: versionid || null,
        ratefiltertype: data.ismaxmatch ? 'maxmatch' : null,
        validationratetype: dep.validationratetype,
        ratetabletemplate: data.istemplate ? 'template' : 'custom',
        ratetabletypedescription: '',
        keyword: dep.keyword,
        comparer: dep.comparer,
        datatype: dep.datatype,
        filterorfetch: dep.filterorfetch,
        inputorcustom: dep.inputorcustom || 'INPUT',
        ismandatory: dep.ismandatory,
        isnullable: dep.isnullable ?? false,
        sequence: dep.sequence,
        priorityscore: dep.priorityscore,
        prioritysequence: dep.prioritysequence,
        editableby: dep.editableby ?? null,
        ratetype: ratetype || 'RATE',
        ...(data.ratetableid
            ? { fkratetabletypeuid: String(data.ratetableid) }
            : {}),
        ...(isValidGuid(dep.ratetabledependencyuid)
            ? { ratetabledependencyuid: dep.ratetabledependencyuid }
            : {}),
    }))

    const response = await apiClient.post<
        ApiResponse<{ ratetabletypeuid: string }>
    >(ENDPOINTS.ADD_BULK, payload)

    return response?.data?.response
}

/**
 * Delete a rate table type and its dependencies
 */
export async function deleteRateTable(params: {
    ratetabletypeuid: string
    ratetabledetailuid?: string | null
}): Promise<{ message: string }> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.DELETE,
        {
            ratetabletypeuid: params.ratetabletypeuid,
            ratetabledetailuid: params.ratetabledetailuid || null,
            companycode,
            param: {
                ratetabletypeuid: params.ratetabletypeuid,
                ratetabledetailuid: params.ratetabledetailuid || null,
            },
        }
    )

    return response?.data?.response
}

/**
 * Update rate table dependency sequence (reorder)
 */

export async function updateRateTableDependencySequence(
    sequenceData: UpdateSequenceItem[]
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.UPDATE_SEQUENCE,
        sequenceData
    )

    return response?.data?.response
}

// ============================================================================
// Rate Table Data Operations
// ============================================================================

/**
 * Upload rate table data from file (base64)
 */
export async function uploadRateTableData(
    productId: number,
    ratetableid: string | number,
    fileBase64: string,
    fileName: string
): Promise<UploadRateTableResponse> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<UploadRateTableResponse>>(
        ENDPOINTS.UPLOAD_DATA_BASE64,
        {
            companycode,
            regcode,
            productid: productId,
            ratetableid,
            filedata: fileBase64,
            filename: fileName,
        }
    )

    return response?.data?.response
}

/**
 * Edit rate table data (individual row)
 */
export async function editRateTableData(
    productId: number,
    ratetableid: string | number,
    rowData: RateTableData
): Promise<{ message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.EDIT_DATA,
        {
            companycode,
            regcode,
            productid: productId,
            ratetableid,
            ratedata: rowData,
        }
    )

    return response?.data?.response
}

/**
 * Download rate table data as Excel
 */
export async function downloadRateTableExcel(
    productId: number,
    ratetableid: string | number
): Promise<Blob> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post(
        ENDPOINTS.DOWNLOAD_EXCEL,
        {
            companycode,
            regcode,
            productid: productId,
            ratetableid,
        },
        {
            responseType: 'blob',
        }
    )

    return response?.data
}

// ============================================================================
// Upload Template Operations
// ============================================================================

/**
 * Create upload data template (returns base64 Excel)
 */
export async function createUploadDataTemplate(
    params: CreateUploadTemplateParams
): Promise<string> {
    const response = await apiClient.post<ApiResponse<string>>(
        API_ENDPOINTS.BULK_UPLOAD.CREATE_TEMPLATE,
        params
    )

    if (response.data.messages?.length) {
        response.data.messages.forEach((msg) => {
            const type = msg.messageType?.toLowerCase() as
                | 'success'
                | 'error'
                | 'warning'
                | 'info'
                | undefined
            toast[type || 'info'](msg.message)
        })
    }

    return response?.data?.response
}

// ============================================================================
// Rate Table Validation Flow
// ============================================================================

/**
 * Validate rate table file (Validatefile endpoint)
 * Sends file for async validation, returns batch ID
 */
export async function validateRateTableFile(params: {
    ratetabletypeuid: string
    fileBase64: string
    fileName: string
}): Promise<string> {
    const {
        companycode,
        productid,
        riderid,
        lob,
        sublob,
        transactioncode,
        calcstep,
        prodtype,
        versionid,
    } = getSelectedConfig()

    const response = await apiClient.post<ValidateFileResponse>(
        API_ENDPOINTS.BULK_UPLOAD.VALIDATE_FILE,
        {
            productid: productid ?? null,
            riderid: riderid ?? null,
            lob: lob || null,
            sublob: sublob || null,
            transactioncode: transactioncode || null,
            calcstep: calcstep || null,
            effectivedate: null,
            prodtype: prodtype || null,
            companycode,
            versionid: versionid || null,
            filebase64: params.fileBase64,
            uploadtypecode: 'ratetable',
            uploadtemplateid: 5,
            typeuid: params.ratetabletypeuid,
            fileextension: params.fileName.toLowerCase().endsWith('.xlsx')
                ? '.xlsx'
                : '.xls',
            addedby: getUser()?.email ?? 'System',
            istargettable: false,
        },
        { timeout: 300000 } // 5 min timeout for large file uploads
    )

    if (response.data.message?.length) {
        toast.fromApiResponses(response.data.message)
    }

    return response?.data?.response
}

/**
 * Check rate table upload/validation status (CheckUploadStatus endpoint)
 */
export async function checkRateTableUploadStatus(
    batchId: string
): Promise<CheckUploadStatusResponse['response']> {
    const response = await apiClient.get<CheckUploadStatusResponse>(
        `${API_ENDPOINTS.BULK_UPLOAD.CHECK_STATUS}/${batchId}`
    )

    if (response.data.message?.length) {
        toast.fromApiResponses(response.data.message)
    }

    return response?.data?.response
}

/**
 * Download records Excel by status (uploaded/success/failed)
 * Returns base64 Excel string
 */
export async function downloadExcelStatusBased(
    batchId: string,
    recordsType: 'uploaded' | 'success' | 'failed'
): Promise<string> {
    const response = await apiClient.get<ApiResponse<string>>(
        `${API_ENDPOINTS.BULK_UPLOAD.GET_RECORDS_EXCEL}/${batchId}/${recordsType}`,
        { timeout: 300000 } // 5 min timeout for large datasets
    )

    if (response.data.messages?.length) {
        response.data.messages.forEach((msg) => {
            const type = msg.messageType?.toLowerCase() as
                | 'success'
                | 'error'
                | 'warning'
                | 'info'
                | undefined
            toast[type || 'info'](msg.message)
        })
    }

    return response?.data?.response
}

/**
 * Save/commit rate table file (Uploadfile endpoint)
 * Called after validation to persist the data
 */
export async function saveRateTableFile(params: {
    ratetabletypeuid: string
    fileBase64: string
    fileName: string
    editableby?: string
    isReplaceMode?: boolean
}): Promise<{
    ratetabletypeuid: string
    ratetabledetailuid: string
    totalrowsuploaded: number
    duplicaterowscount: number
    duplicateentries: string[]
    rowsadded: number
    rowsskipped: number
}> {
    const {
        companycode,
        productid,
        riderid,
        lob,
        sublob,
        transactioncode,
        calcstep,
        prodtype,
        versionid,
    } = getSelectedConfig()

    const response = await apiClient.post<UploadFileResponse>(
        API_ENDPOINTS.BULK_UPLOAD.UPLOAD_FILE,
        {
            productid: productid ?? null,
            riderid: riderid ?? null,
            lob: lob || null,
            sublob: sublob || null,
            transactioncode: transactioncode || null,
            calcstep: calcstep || null,
            effectivedate: null,
            prodtype: prodtype || null,
            companycode,
            versionid: versionid || null,
            filebase64: params.fileBase64,
            uploadtypecode: 'ratetable',
            uploadtemplateid: 5,
            typeuid: params.ratetabletypeuid,
            fileextension: params.fileName.toLowerCase().endsWith('.xlsx')
                ? '.xlsx'
                : '.xls',
            addedby: getUser()?.email ?? 'System',
            istargettable: false,
            extraparams: JSON.stringify({
                isreplacemode: params.isReplaceMode ?? true,
                editableby: params.editableby || null,
            }),
        },
        { timeout: 300000 } // 5 min timeout for large file uploads
    )

    if (response.data.message?.length) {
        toast.fromApiResponses(response.data.message)
    }

    // API nests data at response.response
    const data = response?.data?.response?.response

    // Normalize: API returns 'ratetabledetailsuid' (with 's'), downstream uses 'ratetabledetailuid'
    return {
        ratetabletypeuid: data?.ratetabletypeuid,
        ratetabledetailuid: data?.ratetabledetailsuid,
        totalrowsuploaded: data?.totalrowsuploaded ?? 0,
        duplicaterowscount: data?.duplicaterowscount ?? 0,
        duplicateentries: data?.duplicateentries ?? [],
        rowsadded: data?.rowsadded ?? 0,
        rowsskipped: data?.rowsskipped ?? 0,
    }
}

// ============================================================================
// Export service object for convenience
// ============================================================================

// ============================================================================
// Split Data Operations
// ============================================================================

/**
 * Save split data configuration for a rate table
 */
export async function saveSplitData(
    params: SaveSplitDataInput
): Promise<unknown> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_SPLIT_DATA,
        params
    )

    return response?.data?.response
}

/**
 * Get master data for rate table configuration (dropdowns)
 */
export async function getRateTableMasters(): Promise<MasterOption[]> {
    const selectedConfig = getSelectedConfig()

    const payload = {
        fieldvaluecode: [
            { fieldvaluecode: 'RTCD' },
            { fieldvaluecode: 'RTKD' },
            { fieldvaluecode: 'RTDF' },
            { fieldvaluecode: 'RTNTKEYWORDTYPE' },
        ],
        param: {
            companycode: selectedConfig.companycode,
            productid: selectedConfig.productid ?? null,
            riderid: selectedConfig.riderid ?? null,
            lob: selectedConfig.lob || null,
            sublob: selectedConfig.sublob || null,
            transactioncode: selectedConfig.transactioncode || null,
            calcstep: selectedConfig.calcstep || null,
            effectivedate: null,
            prodtype: selectedConfig.prodtype || null,
            iscombine: true,
            isskipdefault: true,
            ratefiltertype: false,
        },
    }

    const response = await apiClient.post<
        ApiResponse<{ fieldvaluecoderesponse: MasterOption[] }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)

    return response?.data?.response?.fieldvaluecoderesponse || []
}

// ============================================================================
// Rate Table Data Panel Operations
// ============================================================================

/**
 * Fetch rate table data with proper ratetabletypeuid/ratetabledetailuid params
 */
export async function fetchRateTableViewData(params: {
    ratetabletypeuid: string
    ratetabledetailuid?: string | null
    pageNumber?: number
    pageSize?: number
}): Promise<{ ratedata: RateTableData[]; totalCount: number }> {
    const { companycode, productid } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<Record<string, unknown>>>(
        ENDPOINTS.GET_DATA,
        {
            companycode,
            productid: productid ?? null,
            ratetabletypeuid: params.ratetabletypeuid || null,
            ratetabledetailuid: params.ratetabledetailuid || null,
            pageNumber: params.pageNumber || 1,
            pageSize: params.pageSize || 1000,
        }
    )

    const raw = response?.data?.response
    const ratedata = (raw?.ratedata ?? raw?.data ?? []) as RateTableData[]
    const totalCount = Number(
        raw?.totalCount ?? raw?.count ?? raw?.totalcount ?? raw?.total ?? 0
    )

    return { ratedata, totalCount }
}

/**
 * Download rate table data as Excel using ratetabletypeuid
 */
export async function downloadRateTableViewExcel(params: {
    ratetabletypeuid: string
    ratetabledetailuid?: string | null
}): Promise<{ filename: string; base64string: string; filetype: string }> {
    const { companycode, productid } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{
            filename: string
            base64string: string
            filetype: string
        }>
    >(
        ENDPOINTS.DOWNLOAD_EXCEL,
        {
            companycode,
            productid: productid ?? null,
            ratetabletypeuid: params.ratetabletypeuid || null,
            ratetabledetailuid: params.ratetabledetailuid || null,
            filterparam: {
                startfrom: 0,
                noofrecord: 1000000,
            },
            param: {
                ratetabletypeuid: params.ratetabletypeuid || null,
                ratetabledetailuid: params.ratetabledetailuid || null,
            },
        },
        { timeout: 300000 } // 5 min timeout for large rate tables
    )

    return response?.data?.response
}

/**
 * Add/update rate table rows via UpsertRateTableData
 */
export async function upsertRateTableRow(params: {
    ratetabledetailuid: string
    rows: { rowindex: number | null; rowdata: (string | null)[] }[]
    editableby?: string
}): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const payload: Record<string, unknown> = {
        companycode,
        ratetabledetailuid: params.ratetabledetailuid,
        rows: params.rows,
    }
    if (params.editableby) {
        payload.editableby = params.editableby
    }

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.UPSERT_DATA,
        payload
    )

    return response?.data?.response
}

/**
 * Delete a rate table row via EditRateTableRateData with isdelete flag
 */
export async function deleteRateTableRow(params: {
    ratetabledetailuid: string
    rowindex: string | number
}): Promise<unknown> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.UPSERT_DATA,
        {
            companycode,
            ratetabledetailuid: params.ratetabledetailuid,
            rows: [{ rowindex: String(params.rowindex) }],
        }
    )

    return response?.data?.response
}

/**
 * Save rate table detail (edit applicability or copy with new effective date)
 */
export async function saveRateTableDetail(
    params: SaveRateTableDetailParams
): Promise<unknown> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_DETAIL,
        params
    )

    return response?.data?.response
}

// ============================================================================
// Browse Templates Operations
// ============================================================================

/**
 * Get available rate tables (for Browse Templates flow - step 1)
 */
export async function getAvailableRateTables(): Promise<AvailableRateTable[]> {
    const {
        companycode,
        productid,
        riderid,
        lob,
        sublob,
        transactioncode,
        calcstep,
        prodtype,
        versionid,
    } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<AvailableRateTable[]>>(
        ENDPOINTS.GET_AVAILABLE_RATE_TABLES,
        {
            productid: productid ?? null,
            riderid: riderid ?? null,
            lob: lob || null,
            sublob: sublob || null,
            transactioncode: transactioncode || null,
            calcstep: calcstep || null,
            effectivedate: null,
            prodtype: prodtype || null,
            companycode,
            versionid: versionid || null,
            template: 'template',
        }
    )

    return response?.data?.response
}

/**
 * Get available rate table templates (for Browse Templates flow - step 2)
 */
export async function getAvailableRateTableTemplates(
    ratetabletypeuidlist: string[]
): Promise<AvailableRateTableTemplate[]> {
    const {
        companycode,
        productid,
        riderid,
        lob,
        sublob,
        transactioncode,
        calcstep,
        prodtype,
        versionid,
    } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<AvailableRateTableTemplate[]>
    >(ENDPOINTS.GET_TEMPLATES, {
        productid: productid ?? null,
        riderid: riderid ?? null,
        lob: lob || null,
        sublob: sublob || null,
        transactioncode: transactioncode || null,
        calcstep: calcstep || null,
        effectivedate: null,
        prodtype: prodtype || null,
        companycode,
        versionid: versionid || null,
        ratetabletypeuidlist,
    })

    return response?.data?.response
}

export const rateTableService = {
    // List & Details
    getConfigList: getRateTableConfigList,
    getTemplates: getRateTableTemplates,
    getData: getRateTableData,
    getDependencyData: getDependencyDataFromTemplate,
    getMasters: getRateTableMasters,
    getAvailableRateTables,
    getAvailableRateTableTemplates,

    // CRUD
    add: addRateTable,
    addDependencies: addRateTableDependencies,
    saveBulk: saveRateTableBulk,
    updateDependencySequence: updateRateTableDependencySequence,
    delete: deleteRateTable,

    // Template
    createUploadTemplate: createUploadDataTemplate,

    // Data Operations
    uploadData: uploadRateTableData,
    editData: editRateTableData,
    downloadExcel: downloadRateTableExcel,

    // Validation Flow
    validateFile: validateRateTableFile,
    checkUploadStatus: checkRateTableUploadStatus,
    downloadExcelStatusBased,
    saveFile: saveRateTableFile,

    // Split Data
    saveSplitData,

    // Applicability
    saveDetail: saveRateTableDetail,

    // Data Panel
    fetchViewData: fetchRateTableViewData,
    downloadViewExcel: downloadRateTableViewExcel,
    deleteRow: deleteRateTableRow,
    upsertRow: upsertRateTableRow,
}

export default rateTableService
