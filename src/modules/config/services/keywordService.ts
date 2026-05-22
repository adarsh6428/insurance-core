/**
 * Keyword Service
 * API service for product keyword CRUD operations
 */

import { API_ENDPOINTS } from '@/constants/api'
import { fileToBase64 } from '@/services/bulkUploadService'
import type { BulkUploadBatchResponse } from '@/types/bulkUpload.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'

import type {
    ApiResponse,
    IProductKeywordFilter,
    KeyDependency,
    KeywordValue,
    ProductKeyword,
} from '../types'
import type {
    IUpsertProductKeywordBatchPayload,
    IUpsertExistingKeywordPayload,
    ICustomPropertiesSavePayload,
    GetMasterKeywordsParams,
    GetMappingKeywordGroupIdParams,
    SaveDynamicModuleFormParams,
    IMasterKeywordUpsertPayload,
    IMasterKeywordValueUpsertPayload,
    IMasterKeywordDeletePayload,
} from '../types/inputKeywords/NewKeywordListV1Types'

const ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD

// ============================================================================
// Types
// ============================================================================

export interface GetKeywordsParams {
    productId: number
    version?: number
    section?: string
    searchText?: string
    otherData?: Record<string, unknown>
}

export interface KeywordWithValues extends ProductKeyword {
    values?: KeywordValue[]
    dependencies?: KeyDependency[]
}

export interface SaveKeywordData {
    keyword: string
    keywordcaption: string
    keywordsection: string
    datatype: string
    listvaluedatatype?: string
    parentkeyword?: string
    keysequence: number
    ismandatory: boolean
    regex?: string
    minvalue?: number
    maxvalue?: number
    minlength?: number
    maxlength?: number
    defaultvalue?: string
    defaultvisibility?: string
    defaultaccess?: string
    defaultvalueadditionstep?: string
    addonstype?: string | null
    isoverride?: boolean
    customproperties?: Record<string, string>
}

export interface UpsertProductKeywordItem {
    keywordid?: string | null
    metadata?: string | null
    lob: string | null
    sublob: string | null
    productid: string | number | null
    riderid?: number | string | null
    transactioncode: string | null
    calcstep: string | null
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype: string
    parentkeyword?: string | null
    keysequence: string | number
    defaultvalue?: string
    ismandatory: boolean
    inputoroutput?: string
    reversecalctype?: string | null
    addonstype?: string | null
    controlgivento?: string | null
    seporagg?: string | null
    defaultuibehavior?: string
    defaultaccess?: string
    maxrepeatercount?: string | null
    keyminvalue?: string | number | null
    keymaxvalue?: string | number | null
    minlength?: string | number | null
    maxlength?: string | number | null
    regex?: string | null
    lookupccondition?: string | null
    addlcondition?: string | null
    addedby?: string
    updatedby?: string | null
    isdeleted?: boolean
    regcode?: string
    defaultadditionstep?: string | null
    fromeffectivedate?: string | null
    toeffectivedate?: string | null
    companycode?: string
    prodtype?: string | null
    fromversionid?: string | number | null
    toversionid?: string | number | null
    fkkeywordgroupid?: string | null
    chkfieldsource?: boolean | null
    keywordsection?: string | null
    coveragecode?: string | null
    riskitemcode?: string | null
    coverageriskcategory?: string | null
    customproperties?: Record<string, string>
    keywordsetcode?: string | null
}

export interface UpsertProductKeywordPayload {
    productid: string | number | null
    riderid?: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string | null
    companycode: string | null
    versionid: string | number
    mergemetadata?: string
    skipcaptioncheck?: boolean
    productkeywords: UpsertProductKeywordItem[]
}

export interface SaveKeywordValueData {
    keyword: string
    keyvalue: string
    keytext: string
    isapplicable: boolean
    defaultselected: boolean
    sequence: number
}

export interface KeywordGroup {
    groupname: string
    groupdescription?: string
    sequence: number
}

// ============================================================================
// Keyword List & Details
// ============================================================================

/**
 * Get list of keywords for a product
 */
export async function getKeywordList(
    params: GetKeywordsParams
): Promise<ProductKeyword[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
        ENDPOINTS.GET_LIST,
        {
            companycode,
            regcode,
            productid: params.productId,
            version: params.version,
            keywordsection: params.section,
            searchtext: params.searchText,
            ...(params.otherData && { ...params.otherData }),
        }
    )
    return response.data.response
}

/**
 * Get keyword values for a specific keyword
 */
export async function getKeywordValues(
    productId: number,
    keyword?: string,
    version?: number
): Promise<KeywordValue[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<KeywordValue[]>>(
        ENDPOINTS.GET_VALUES,
        {
            companycode,
            regcode,
            productid: productId,
            keyword,
            version,
            calcstep: 'NBQUOTE',
            transactioncode: 'ISSU',
        }
    )

    return response.data.response
}

/**
 * Get keyword groups (sections) for a product
 */
export async function getKeywordGroups(
    productId: number
): Promise<KeywordGroup[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<KeywordGroup[]>>(
        ENDPOINTS.GET_GROUPS,
        {
            companycode,
            regcode,
            productid: productId,
        }
    )

    return response.data.response
}

// ============================================================================
// Keyword CRUD Operations
// ============================================================================

/**
 * Create or update a keyword
 */
export async function upsertKeyword(
    productId: number,
    data: SaveKeywordData,
    version?: number
): Promise<{ keywordid: number; message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ keywordid: number; message: string }>
    >(ENDPOINTS.UPSERT, {
        companycode,
        regcode,
        productid: productId,
        version,
        productkeyword: data,
    })

    return response.data.response
}

/**
 * Delete a keyword
 */
export async function deleteKeyword(params: {
    productid: number | null
    transactioncode: string | null
    sublob: string | null
    lob: string | null
    calcstep: string | null
    keywordidslist: string[]
}): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.DELETE,
        {
            productid: params.productid,
            transactioncode: params.transactioncode,
            sublob: params.sublob,
            lob: params.lob,
            calcstep: params.calcstep,
            keywordidslist: params.keywordidslist,
        }
    )

    return response.data.response
}

/**
 * Replace keyword name (updates keyword name across all references)
 */
export async function replaceKeyword(
    productId: number,
    oldKeyword: string,
    newKeyword: string,
    version?: number
): Promise<{ message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.REPLACE,
        {
            companycode,
            regcode,
            productid: productId,
            oldkeyword: oldKeyword,
            newkeyword: newKeyword,
            version,
        }
    )

    return response.data.response
}

// ============================================================================
// Keyword Value CRUD Operations
// ============================================================================

/**
 * Create or update a keyword value
 */
export async function upsertKeywordValue(
    productId: number,
    data: SaveKeywordValueData,
    version?: number
): Promise<{ valueid: number; message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ valueid: number; message: string }>
    >(ENDPOINTS.UPSERT_VALUE, {
        companycode,
        regcode,
        productid: productId,
        version,
        productkeywordvalue: data,
    })

    return response.data.response
}

/**
 * Delete a keyword value
 */
export async function deleteKeywordValue(
    productId: number,
    keyword: string,
    keyvalue: string,
    version?: number
): Promise<{ message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.DELETE_VALUE,
        {
            companycode,
            regcode,
            productid: productId,
            keyword,
            keyvalue,
            version,
        }
    )

    return response.data.response
}

/**
 * Replace keyword value (updates value across all references)
 */
export async function replaceKeywordValue(
    productId: number,
    keyword: string,
    oldValue: string,
    newValue: string,
    version?: number
): Promise<{ message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.REPLACE_VALUE,
        {
            companycode,
            regcode,
            productid: productId,
            keyword,
            oldvalue: oldValue,
            newvalue: newValue,
            version,
        }
    )

    return response.data.response
}

// ============================================================================
// Keyword Value Full Payload Operations
// ============================================================================

export interface MasterKeywordValueRaw {
    id?: number | null
    keyword: string
    keywordvalue: string
    keyworddisplay: string
    keyvalsequence?: number
    displaysequence?: number | null
    defaultselected?: boolean
    addeddate?: string | null
    updateddate?: string | null
}

export interface UpsertProductKeywordValueItem {
    productid: string | number | null
    riderid?: number | string | null
    lob: string | null
    transactioncode: string | null
    calcstep: string | null
    sublob: string | null
    prodtype: string | null
    companycode: string | null
    versionid: string
    regcode: string
    keywordvalueid?: string | null
    fkkeywordgroupid?: string | null
    keyword: string
    keyworddisplay: string
    keywordvalue: string
    keyvalsequence: number | null
    addedby: string
    updatedby?: string | null
    isdeleted?: boolean
    updateddate?: string | null
    defaultselected?: boolean
    metadata?: string | null
    fromeffectivedate?: string | null
    toeffectivedate?: string | null
    fromversionid?: number
    toversionid?: number | null
}

export interface UpsertProductKeywordValuePayload {
    productid: string | number | null
    riderid?: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    prodtype: string | null
    productkeywordvalues: UpsertProductKeywordValueItem[]
}

export interface DeleteProductKeywordValueByIdPayload {
    productid: string | number | null
    riderid?: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    versionid: string | number
    fieldsToMatch: string[]
    prodtype: string | null
    companycode: string | null
    keywordvalueid: string
}

/**
 * Get product keyword values with full filter payload.
 * POST /productconfig/api/GetProductKeywordValue
 */
export async function getProductKeywordValueFull(
    filter: IProductKeywordFilter,
    keyword: string,
    isdependacy = true
): Promise<KeywordValue[]> {
    const response = await apiClient.post<ApiResponse<KeywordValue[]>>(
        ENDPOINTS.GET_VALUES,
        {
            productid: filter.productid ? String(filter.productid) : null,
            riderid: filter.riderid || null,
            transactioncode: filter.transactioncode,
            sublob: filter.sublob || null,
            lob: filter.lob || null,
            calcstep: filter.calcstep,
            companycode: filter.companycode,
            prodtype: filter.prodtype || null,
            keywordlist: [keyword],
            isdependacy,
            keywordgroupid: filter.keywordgroupid || null,
            keywordsection: isdependacy ? '' : null,
        }
    )
    return response.data.response
}

/**
 * Get master keyword values for a specific keyword.
 * POST /common/api/GetMasterKeywordValues
 */
export async function getMasterKeywordValuesForKeyword(
    keyword: string,
    companycode: string | null
): Promise<MasterKeywordValueRaw[]> {
    const response = await apiClient.post<ApiResponse<MasterKeywordValueRaw[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        { keywordname: keyword, companycode }
    )
    return response.data.response
}

/**
 * Upsert product keyword values with full payload (productkeywordvalues array).
 * POST /productconfig/api/UpsertProductKeywordValue
 */
export async function upsertProductKeywordValueFull(
    payload: UpsertProductKeywordValuePayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.UPSERT_VALUE,
        payload
    )
    return response.data.response
}

/**
 * Delete a product keyword value by keywordvalueid.
 * POST /productconfig/api/DeleteProductKeywordValue
 */
export async function deleteProductKeywordValueById(
    payload: DeleteProductKeywordValueByIdPayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.DELETE_VALUE,
        payload
    )
    return response.data.response
}

// ============================================================================
// Keyword Group Operations
// ============================================================================

/**
 * Save/update a keyword group (section)
 */
export async function saveKeywordGroup(
    productId: number,
    group: KeywordGroup
): Promise<{ message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.SAVE_GROUP,
        {
            companycode,
            regcode,
            productid: productId,
            keywordgroup: group,
        }
    )

    return response.data.response
}

// ============================================================================
// Product Keywords (filtered by LOB/SubLOB/CalcStep)
// ============================================================================

/**
 * Get product keywords with full filter payload
 * Used for LOB/SubLOB-scoped keyword browsing
 */
export async function getProductKeywords(
    filter: IProductKeywordFilter
): Promise<ProductKeyword[]> {
    const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
        ENDPOINTS.GET_LIST,
        filter
    )
    return response.data.response
}

/**
 * Get master keywords list (all available keywords)
 * Used by the ExistingInputTab to show all keywords with pre-selection
 * API: common/api/GetMasterKeywords  Body: { companycode }
 */
export async function getMasterKeywords(
    params: GetMasterKeywordsParams
): Promise<ProductKeyword[]> {
    const response = await apiClient.post<ApiResponse<ProductKeyword[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORDS,
        params
    )

    return response.data.response
}

// ============================================================================
// Batch Upsert Operations (Save Sequence & Existing Input)
// ============================================================================

/**
 * Batch upsert product keywords for save sequence.
 * Sends all keywords in a single request with fieldsToMatch: [""]
 */
export async function upsertProductKeywordBatch(
    payload: IUpsertProductKeywordBatchPayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.UPSERT,
        payload
    )
    return response.data.response
}

/**
 * Batch upsert existing keywords into a product.
 * Sends selected keywords with fieldsToMatch: ["productid"]
 */
export async function upsertExistingKeywords(
    payload: IUpsertExistingKeywordPayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.UPSERT,
        payload
    )
    return response.data.response
}

// ============================================================================
// Upsert Product Keyword (Full Payload)
// ============================================================================

/**
 * Upsert product keyword with full payload matching backend format.
 * POST /productconfig/api/UpsertProductKeyword
 */
export async function upsertProductKeywordFull(
    payload: UpsertProductKeywordPayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.UPSERT,
        payload
    )
    return response.data.response
}

// ============================================================================
// Save Product Keyword Datasource
// ============================================================================

export interface SaveDatasourceItem {
    lob: string | null
    sublob: string | null
    productid: string | number | null
    riderid?: number | string | null
    transactioncode: string | null
    calcstep: string | null
    sourcetype: string
    keyword: string
    storepriority: string
    metadata: string
    fieldvaluecode?: string | null
    regcode: string
    addedby: string
    isdeleted: boolean
    companycode: string | null
    prodtype: string | null
    fromversionid?: string | number | null
    toversionid?: string | number | null
    fkkeywordgroupid?: string | null
}

export interface SaveDatasourcePayload {
    productid: string | number | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    versionid: string
    fieldsToMatch: string[]
    prodtype: string | null
    companycode: string | null
    productkeyworddatasources: SaveDatasourceItem[]
    param: {
        skipparamreplace: boolean
        productkeyworddatasources: SaveDatasourceItem[]
        fieldsToMatch: string
    }
}

/**
 * Save product keyword datasource configuration.
 * POST /productconfig/api/saveproductkeyworddatasource
 */
export async function saveProductKeywordDatasource(
    payload: SaveDatasourcePayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        ENDPOINTS.SAVE_DATASOURCE,
        payload
    )
    return response.data.response
}

// ============================================================================
// Get Product Keyword Datasource
// ============================================================================

export interface GetDatasourceParams {
    productid: string | number | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    keyword: string
    companycode: string | null
    prodtype: string
}

export interface DatasourceItem {
    lob: string | null
    sublob: string | null
    productid: string | number | null
    riderid: number | string | null
    transactioncode: string | null
    calcstep: string | null
    sourcetype: string
    keyword: string
    storepriority: string
    metadata: string
    fieldvaluecode: string | null
    regcode: string
    addedby: string
    isdeleted: boolean
    companycode: string | null
    prodtype: string
    fromversionid: string | number | null
    toversionid: string | number | null
    fkkeywordgroupid: string | null
}

/**
 * Get product keyword datasource configuration.
 * POST /productconfig/api/getproductkeyworddatasource
 */
export async function getProductKeywordDatasource(
    params: GetDatasourceParams
): Promise<DatasourceItem[]> {
    const response = await apiClient.post<ApiResponse<DatasourceItem[]>>(
        ENDPOINTS.GET_DATASOURCE,
        params
    )
    return response.data.response ?? []
}

// ============================================================================
// Role Master
// ============================================================================

/**
 * Get role master list for a given platform
 * GET /usermanagement/api/GetRoleMaster/{platform}
 */
export async function getRoleMaster(
    platform?: string
): Promise<Array<{ value: string; label: string }>> {
    const url = platform
        ? `${API_ENDPOINTS.USER_MANAGEMENT.GET_ROLE_MASTER}/${platform}`
        : API_ENDPOINTS.USER_MANAGEMENT.GET_ROLE_MASTER
    const response =
        await apiClient.get<ApiResponse<Array<Record<string, unknown>>>>(url)
    const roles = response.data.response ?? []
    return roles.map((role) => ({
        value: String(role.rolecode ?? role.code ?? ''),
        label: String(
            role.rolename ?? role.name ?? role.rolecode ?? role.code ?? ''
        ),
    }))
}

// ============================================================================
// Keyword Value Upload Validation
// ============================================================================

export interface KeywordValueValidateRequest {
    productid: string | number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    keywordgroupid: string[] | null
    filebase64: string
    uploadtypecode: 'productkeywordvalue'
    uploadtemplateid: number
    fileextension: '.xlsx' | '.xls'
    istargettable: boolean
    addedby: string
    prodtype: string | null | number
    riderid: string | null | number
    versionid: string | number | null
}

async function validateKeywordValueFile(
    file: File,
    filter: IProductKeywordFilter,
    addedby: string
): Promise<BulkUploadBatchResponse> {
    const fileBase64 = await fileToBase64(file)
    const fileExtension: '.xlsx' | '.xls' = file.name
        .toLowerCase()
        .endsWith('.xlsx')
        ? '.xlsx'
        : '.xls'

    const request: KeywordValueValidateRequest = {
        productid: filter.productid ? String(filter.productid) : null,
        lob: filter.lob || null,
        sublob: filter.sublob || null,
        transactioncode: filter.transactioncode,
        calcstep: filter.calcstep,
        companycode: filter.companycode,
        keywordgroupid: filter.keywordgroupid || null,
        filebase64: fileBase64,
        uploadtypecode: 'productkeywordvalue',
        uploadtemplateid: 24,
        fileextension: fileExtension,
        istargettable: false,
        addedby,
        prodtype: filter.prodtype || null,
        riderid: filter.riderid || null,
        versionid: filter.versionid || null,
    }

    const response = await apiClient.post<BulkUploadBatchResponse>(
        API_ENDPOINTS.BULK_UPLOAD.VALIDATE_FILE,
        request
    )
    return response.data
}

/**
 * Upload keyword value file to save records.
 * POST /commontransaction/api/Uploadfile
 */
export interface KeywordValueUploadRequest {
    productid: string | number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    extraparams: string
    filebase64: string
    uploadtypecode: 'productkeywordvalue'
    uploadtemplateid: number
    fileextension: '.xlsx' | '.xls'
    istargettable: boolean
    addedby: string
    prodtype: string | null | number
    riderid: string | null | number
    versionid: string | number | null
}

async function uploadKeywordValueFile(
    file: File,
    filter: IProductKeywordFilter,
    addedby: string
): Promise<BulkUploadBatchResponse> {
    const fileBase64 = await fileToBase64(file)
    const fileExtension: '.xlsx' | '.xls' = file.name
        .toLowerCase()
        .endsWith('.xlsx')
        ? '.xlsx'
        : '.xls'

    const request: KeywordValueUploadRequest = {
        productid: filter.productid ? String(filter.productid) : null,
        lob: filter.lob || null,
        sublob: filter.sublob || null,
        transactioncode: filter.transactioncode,
        calcstep: filter.calcstep,
        companycode: filter.companycode,
        extraparams: JSON.stringify({
            keywordgroupid: filter.keywordgroupid || null,
            isoverride: false,
        }),
        filebase64: fileBase64,
        uploadtypecode: 'productkeywordvalue',
        uploadtemplateid: 24,
        fileextension: fileExtension,
        istargettable: false,
        addedby,
        prodtype: filter.prodtype || null,
        riderid: filter.riderid || null,
        versionid: filter.versionid || null,
    }

    const response = await apiClient.post<BulkUploadBatchResponse>(
        API_ENDPOINTS.BULK_UPLOAD.UPLOAD_FILE,
        request
    )
    return response.data
}

// ============================================================================
// LOB Flow — Master-Level Operations
// ============================================================================

/**
 * Upsert master keyword (LOB flow).
 * POST /common/api/UpsertMasterKeyword
 */
export async function upsertMasterKeyword(
    payload: IMasterKeywordUpsertPayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        API_ENDPOINTS.COMMON.UPSERT_MASTER_KEYWORD,
        payload
    )
    return response.data.response
}

/**
 * Upsert master keyword values (LOB flow).
 * POST /common/api/UpsertMasterKeywordValue
 */
export async function upsertMasterKeywordValue(
    payload: IMasterKeywordValueUpsertPayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        API_ENDPOINTS.COMMON.UPSERT_MASTER_KEYWORD_VALUE,
        payload
    )
    return response.data.response
}

/**
 * Delete master keyword values (LOB flow).
 * POST /common/api/DeleteMasterKeywordValues
 */
export async function deleteMasterKeywordValues(
    payload: IMasterKeywordDeletePayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        API_ENDPOINTS.COMMON.DELETE_MASTER_KEYWORD_VALUES,
        payload
    )
    return response.data.response
}

/**
 * Delete a single master keyword (LOB flow).
 * POST /common/api/DeleteMasterKeyword
 */
export async function deleteMasterKeyword(
    payload: IMasterKeywordDeletePayload
): Promise<{ message: string }> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
        API_ENDPOINTS.COMMON.DELETE_MASTER_KEYWORD,
        payload
    )
    return response.data.response
}

/**
 * Fetch master keyword values by keyword names array.
 * POST /common/api/GetMasterKeywordValues
 * Used to fetch keyword group names in LOB list view.
 */
export async function getMasterKeywordValuesByNames(
    keywordnames: string[],
    companycode?: string | null,
    options?: {
        groupprioritykeys?: string[]
    }
): Promise<MasterKeywordValueRaw[]> {
    const payload: Record<string, unknown> = { keywordnames }
    if (companycode) payload.companycode = companycode
    if (options?.groupprioritykeys)
        payload.groupprioritykeys = options.groupprioritykeys
    const response = await apiClient.post<ApiResponse<MasterKeywordValueRaw[]>>(
        API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
        payload
    )
    return response.data.response
}

// ============================================================================
// Export service object for convenience
// ============================================================================

export const keywordService = {
    // Keywords
    getList: getKeywordList,
    getProductKeywords,
    getMasterKeywords,
    getValues: getKeywordValues,
    getGroups: getKeywordGroups,
    upsert: upsertKeyword,
    delete: deleteKeyword,
    replace: replaceKeyword,

    // Batch operations
    upsertBatch: upsertProductKeywordBatch,
    upsertExisting: upsertExistingKeywords,
    upsertFull: upsertProductKeywordFull,

    // Values
    upsertValue: upsertKeywordValue,
    deleteValue: deleteKeywordValue,
    replaceValue: replaceKeywordValue,
    getProductKeywordValueFull,
    getMasterKeywordValuesForKeyword,
    upsertProductKeywordValueFull,
    deleteProductKeywordValueById,

    // Groups
    saveGroup: saveKeywordGroup,

    // Datasource
    getDatasource: getProductKeywordDatasource,
    saveDatasource: saveProductKeywordDatasource,

    // Role Master
    getRoleMaster,

    // Upload Validation & Save
    validateKeywordValueFile,
    uploadKeywordValueFile,

    // Dynamic Fields
    getMappingKeywordGroupId,
    saveDynamicModuleForm,

    // LOB Flow — Master-Level Operations
    upsertMasterKeyword,
    upsertMasterKeywordValue,
    deleteMasterKeywordValues,
    deleteMasterKeyword,
    getMasterKeywordValuesByNames,
}

// ============================================================================
// Field Value Code Masters (GetFieldValueCodeMasters)
// ============================================================================

export interface FieldValueCodeOption {
    code: string
    display: string
    keyword?: string
    description?: string
    keywordtype?: string
    keyworddatatype?: string
    type?: string
    datatype?: string
    [key: string]: unknown
}

export async function fetchFieldValueCodeOptions(
    fieldvaluecode: string,
    filter: IProductKeywordFilter,
    customParam?: Record<string, unknown>
): Promise<FieldValueCodeOption[]> {
    const payload = {
        companycode: filter.companycode || getSelectedConfig().companycode,
        fieldvaluecode: [{ fieldvaluecode }],
        param:
            customParam !== undefined
                ? customParam
                : {
                      productid: filter.productid ?? null,
                      riderid: filter.riderid ?? null,
                      lob: filter.lob || null,
                      sublob: filter.sublob || null,
                      transactioncode: filter.transactioncode,
                      calcstep: filter.calcstep,
                      prodtype: filter.prodtype || null,
                      COMPANYCODE: filter.companycode || null,
                      versionid: filter.versionid || null,
                  },
    }

    const response = await apiClient.post<
        ApiResponse<{
            fieldvaluecoderesponse: {
                mastertypecode: string
                validoptions: FieldValueCodeOption[]
            }[]
        }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)

    const fieldResponse = response?.data?.response?.fieldvaluecoderesponse?.[0]
    return fieldResponse?.validoptions ?? []
}

// ============================================================================
// Batched Field Value Code Masters (multiple codes in one API call)
// ============================================================================

export async function fetchMultipleFieldValueCodeOptions(
    fieldvaluecodes: string[],
    filter: IProductKeywordFilter,
    customParam?: Record<string, unknown>
): Promise<Record<string, FieldValueCodeOption[]>> {
    const payload = {
        companycode: filter.companycode || getSelectedConfig().companycode,
        fieldvaluecode: fieldvaluecodes.map((code) => ({
            fieldvaluecode: code,
        })),
        param:
            customParam !== undefined
                ? customParam
                : {
                      productid: filter.productid ?? null,
                      riderid: filter.riderid ?? null,
                      lob: filter.lob || null,
                      sublob: filter.sublob || null,
                      transactioncode: filter.transactioncode,
                      calcstep: filter.calcstep,
                      prodtype: filter.prodtype || null,
                      COMPANYCODE: filter.companycode || null,
                      versionid: filter.versionid || null,
                  },
    }

    const response = await apiClient.post<
        ApiResponse<{
            fieldvaluecoderesponse: {
                mastertypecode: string
                validoptions: FieldValueCodeOption[]
            }[]
        }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)

    const result: Record<string, FieldValueCodeOption[]> = {}
    const responseList = response?.data?.response?.fieldvaluecoderesponse ?? []
    for (const entry of responseList) {
        result[entry.mastertypecode] = entry.validoptions ?? []
    }
    return result
}

// ============================================================================
// Build Select Options from Field Value Code response
// ============================================================================

/**
 * Maps raw FieldValueCodeOption[] to {value, label} pairs using the
 * specified code and display keys from the response objects.
 */
export function buildFieldValueCodeSelectOptions(
    rawOptions: FieldValueCodeOption[],
    codeKey: string,
    displayKey: string
): { value: string; label: string }[] {
    return rawOptions.map((opt) => ({
        value: String(opt[codeKey] ?? ''),
        label: String(opt[displayKey] ?? ''),
    }))
}

/**
 * Finds a master by code and builds select options from its valid options.
 */
export function getOptionsForCode(
    masters: {
        mastertypecode: string
        validoptions: Record<string, unknown>[]
    }[],
    code: string,
    codeKey = 'code',
    displayKey = 'display'
): { value: string; label: string }[] {
    const master = masters.find(
        (m) => m.mastertypecode.toUpperCase() === code.toUpperCase()
    )
    if (!master) return []
    return buildFieldValueCodeSelectOptions(
        master.validoptions.map((o) => ({
            ...o,
            code: String(o['code'] ?? ''),
            display: String(o['display'] ?? ''),
        })),
        codeKey,
        displayKey
    )
}

// ============================================================================
// Dynamic Fields — GetMappingKeywordGroupId & SaveDynamicModuleForm
// ============================================================================

/**
 * Get mapping keyword group IDs for dynamic fields.
 * POST /productconfig/api/GetMappingKeywordGroupId
 */
export async function getMappingKeywordGroupId(
    params: GetMappingKeywordGroupIdParams
): Promise<string[]> {
    const response = await apiClient.post<ApiResponse<string[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.GET_MAPPING_KEYWORD_GROUP_ID,
        params
    )
    return response.data.response ?? []
}

/**
 * Save dynamic module form after regcode selection.
 * POST /uiconfig/api/SaveDynamicModuleForm
 */
export async function saveDynamicModuleForm(
    params: SaveDynamicModuleFormParams
): Promise<boolean> {
    const response = await apiClient.post<ApiResponse<boolean>>(
        API_ENDPOINTS.UICONFIG.SAVE_DYNAMIC_MODULE_FORM,
        params
    )
    return response.data.response
}

// ============================================================================
// Upsert Product Keyword — Custom Properties payload
// ============================================================================

export async function upsertProductKeywordCustomProperties(
    payload: ICustomPropertiesSavePayload
): Promise<unknown> {
    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.UPSERT,
        payload
    )
    return response.data.response
}

// ============================================================================
// Keyword Property Override — Get & Save
// ============================================================================

export interface KeywordPropertyOverrideResponse {
    statusCode: number
    statusMsg: string
    response?: unknown[]
    message?: unknown[]
    [key: string]: unknown
}

export async function getKeywordPropertyOverride(
    payload: Record<string, unknown>
): Promise<KeywordPropertyOverrideResponse> {
    const response = await apiClient.post<KeywordPropertyOverrideResponse>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.GET_PROPERTY_OVERRIDE,
        payload
    )
    return response.data
}

export async function saveKeywordPropertyOverride(
    payload: Record<string, unknown>
): Promise<KeywordPropertyOverrideResponse> {
    const response = await apiClient.post<KeywordPropertyOverrideResponse>(
        API_ENDPOINTS.PRODUCT_CONFIG.KEYWORD.SAVE_PROPERTY_OVERRIDE,
        payload
    )
    return response.data
}

export default keywordService
