/**
 * API Config Service
 * Handles API listing and API group data fetching
 */

import { apiClient } from '@/utils'
import { API_ENDPOINTS } from '@/constants/api'
import { validateAPIResponse } from '@/utils/apiUtils'
import type { APIResponse } from '@/utils/apiUtils'
import { getSelectedConfig } from '@/utils/apiClient'
import { getUser } from '@/store/authStore'
import type { ApiResponse } from '../../types'
import type {
    ApiListingParams,
    ApiListItem,
    ApiGroupItem,
    ApiGroupRawItem,
    ApiGroupApiItem,
    ApiMappingRequestParams,
    ApiMappingRow,
    SuggestedKeyParams,
    SuggestedKeyItem,
    ApiConfigMasterOption,
    ApiMappingSavePayload,
    PartnerMappingRow,
    PartnerMappingSavePayload,
    EncryptionMasterRow,
    DataSourceItem,
    DataSourceTabType,
    SaveGroupPayload,
    SaveSequencePayload,
    GroupDetailResponse,
    SaveNewApiPayload,
    UpdateApiPayload,
    ApiServiceMasterRow,
    ApiMasterRow,
} from '../../types/apiConfig/apiConfig.types'
import type { CommonCRUDApiResponse } from '../../types/ProductGenericSetup/types'

/** Extract array from any response shape */
function extractArray<T>(data: unknown): T[] {
    if (Array.isArray(data)) return data
    if (data && typeof data === 'object') {
        // Check known wrapper keys first, then any key holding an array
        for (const val of Object.values(data)) {
            if (Array.isArray(val)) return val as T[]
        }
    }
    return []
}

/**
 * Fetch API list
 * @param params - base request params
 * @param apipurpose - dynamic purpose filter (UICONFIG, EXTERNALSEND, EXTERNALPULL, or null for all)
 */
export async function fetchApiList(
    params: Omit<ApiListingParams, 'apipurpose' | 'inforequired'>,
    apipurpose: string | null = null
): Promise<ApiListItem[]> {
    const payload: ApiListingParams = {
        ...params,
        apipurpose,
    }

    const response = await apiClient.post<APIResponse<ApiListItem[]>>(
        API_ENDPOINTS.API_CONFIG.GET_API_LISTING_DETAILS,
        payload
    )

    const validated = validateAPIResponse(
        response.data,
        'Failed to fetch API list'
    )
    return extractArray<ApiListItem>(validated)
}

/**
 * Fetch API groups
 * @param params - base request params
 * @param apipurpose - dynamic purpose filter (UICONFIG, EXTERNALSEND, EXTERNALPULL, or null for all)
 */
export async function fetchApiGroups(
    params: Omit<ApiListingParams, 'apipurpose' | 'inforequired'>,
    apipurpose: string | null = null
): Promise<ApiGroupItem[]> {
    const payload: ApiListingParams = {
        ...params,
        apipurpose,
        inforequired: {
            GROUPDETAILS: '',
        },
    }

    const response = await apiClient.post<APIResponse<ApiGroupRawItem[]>>(
        API_ENDPOINTS.API_CONFIG.GET_API_LISTING_DETAILS,
        payload
    )

    const validated = validateAPIResponse(
        response.data,
        'Failed to fetch API groups'
    )
    const flatItems = extractArray<ApiGroupRawItem>(validated)

    // Group flat array by groupname
    const groupMap = new Map<string, ApiGroupItem>()
    for (const item of flatItems) {
        const key = item.groupname
        if (!groupMap.has(key)) {
            groupMap.set(key, {
                groupname: item.groupname,
                apigroupid: item.apigroupid,
                status: item.status,
                apicount: 0,
                apis: [],
            })
        }
        const group = groupMap.get(key)
        if (!group) continue
        const apiItem: ApiGroupApiItem = {
            id: item.id,
            apiname: item.apiname,
            apicode: item.apicode,
            lob: item.lob,
            sublob: item.sublob,
            transactioncode: item.transactioncode,
            productid: item.productid,
            sequenceno: item.sequenceno,
            apicallsequence: Number(
                item['apicallsequence'] ?? item.sequenceno ?? 0
            ),
        }
        group.apis.push(apiItem)
        group.apicount = group.apis.length
    }
    // Sort APIs within each group by apicallsequence
    for (const group of groupMap.values()) {
        group.apis.sort(
            (a, b) => (a.apicallsequence ?? 0) - (b.apicallsequence ?? 0)
        )
    }
    return Array.from(groupMap.values())
}

/**
 * Fetch API config request mapping data
 * @param params - mapping request params (apicode, mappingtype, etc.)
 */
export async function fetchApiMappingData(
    params: ApiMappingRequestParams
): Promise<ApiMappingRow[]> {
    const response = await apiClient.post<APIResponse<ApiMappingRow[]>>(
        API_ENDPOINTS.API_CONFIG.GET_API_CONFIG_REQUEST_MAP,
        params
    )

    const validated = validateAPIResponse(
        response.data,
        'Failed to fetch API mapping data'
    )
    return extractArray<ApiMappingRow>(validated)
}

/**
 * Fetch suggested keys for the Key Value dropdown
 * @param params - suggested key request params (apicode, mappingtype, etc.)
 */
export async function fetchSuggestedKeys(
    params: SuggestedKeyParams
): Promise<SuggestedKeyItem[]> {
    const response = await apiClient.post<APIResponse<SuggestedKeyItem[]>>(
        API_ENDPOINTS.API_CONFIG.GET_API_CONFIG_SUGGESTED_KEY,
        params
    )

    const validated = validateAPIResponse(
        response.data,
        'Failed to fetch suggested keys'
    )
    return extractArray<SuggestedKeyItem>(validated)
}

/**
 * Get master data for API config dropdowns (Data Type, Replace Type, Module, Module Form Code, API Level)
 * Uses the same GetFieldValueCodeMasters API as rate table masters
 */
export async function getApiConfigMasters(): Promise<ApiConfigMasterOption[]> {
    const selectedConfig = getSelectedConfig()

    const payload = {
        fieldvaluecode: [
            { fieldvaluecode: 'KEYWORDTYPEAPICONFIG' },
            { fieldvaluecode: 'APIREPLACETYPE' },
            { fieldvaluecode: 'APIJSONTYPE' },
            { fieldvaluecode: 'APIAPPENDTYPE' },
            { fieldvaluecode: 'MODL' }, // Module options
            { fieldvaluecode: 'MODULEFORMMASTER' }, // Module Form Code options
            { fieldvaluecode: 'APILEVEL' }, // API Level options
            { fieldvaluecode: 'APICATEGORYMASTER' }, // API Category options
            { fieldvaluecode: 'SERVICEMASTER' }, // Service/Endpoint Type options
            { fieldvaluecode: 'ENCRYPTIONMASTER' }, // Encryption Code options
            { fieldvaluecode: 'ENVMN' }, // Method Name options (GET, POST, etc.)
            { fieldvaluecode: 'ENVIRONMENT' }, // Choose Environment options
            { fieldvaluecode: 'APILOG' }, // API Log options
            { fieldvaluecode: 'TRANSACTIONMASTER' }, // Transaction options
            { fieldvaluecode: 'productmaster' }, // Product ID options
            { fieldvaluecode: 'APIMASTER' }, // API Code options (Manage Code)
            { fieldvaluecode: 'GROUPMASTER' }, // Group Masters options
        ],
        param: {
            companycode: selectedConfig.companycode,
        },
    }

    const response = await apiClient.post<
        ApiResponse<{ fieldvaluecoderesponse: ApiConfigMasterOption[] }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)

    return response?.data?.response?.fieldvaluecoderesponse || []
}

/**
 * Save API mapping data (Header / List / Property / Output)
 * @param payload - save payload with companycode and request items
 */
export async function saveApiMappingData(
    payload: ApiMappingSavePayload
): Promise<unknown> {
    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.API_CONFIG.SAVE_API_REQUEST_MAP,
        payload
    )

    return validateAPIResponse(response.data, 'Failed to save API mapping data')
}

/**
 * Delete an API mapping row (Header/List/Property/Output) via CommonCRUDOperation
 * @param id - the row ID to delete
 */
export async function deleteApiMappingRow(id: string): Promise<unknown> {
    const payload = {
        req: {
            tablename: 'uiapirequestmap',
            conditions: `id = '${id}'`,
            databasename: 'apiconfig',
        },
        methodname: 'DeleteData',
        param: {
            servicecode: 'APICONFIG',
            //wherecondition: `id = '${id}'`,
        },
    }

    const response = await apiClient.post(
        API_ENDPOINTS.API_CONFIG.COMMON_CRUD_OPERATION,
        payload,
        {
            skipCompanyCode: true,
            skipAppCode: true,
        }
    )

    return response.data
}

/**
 * Fetch partner value mapping data for a specific API
 * @param jsonuploadid - the JSON upload ID for this API
 */
export async function fetchPartnerMappingData(
    jsonuploadid: string
): Promise<PartnerMappingRow[]> {
    const response = await apiClient.get<APIResponse<PartnerMappingRow[]>>(
        `${API_ENDPOINTS.API_CONFIG.GET_PARTNER_VALUE_MAP}?jsonuploadId=${jsonuploadid}`
    )

    const validated = validateAPIResponse(
        response.data,
        'Failed to fetch partner mapping data'
    )
    return extractArray<PartnerMappingRow>(validated)
}

/**
 * Delete a partner mapping row via CommonCRUDOperation
 * @param id - the row ID to delete
 */
export async function deletePartnerMappingRow(id: string): Promise<unknown> {
    const payload = {
        req: {
            tablename: 'uipartnervaluemap',
            conditions: `id = '${id}'`,
            databasename: 'apiconfig',
        },
        methodname: 'DeleteData',
        param: {
            servicecode: 'APICONFIG',
            wherecondition: `id = '${id}'`,
        },
    }

    const response = await apiClient.post(
        API_ENDPOINTS.API_CONFIG.COMMON_CRUD_OPERATION,
        payload,
        {
            skipCompanyCode: true,
            skipAppCode: true,
        }
    )

    return response.data
}

/**
 * Save partner value mapping data
 * @param payload - list of partner mapping items to save
 */
export async function savePartnerMappingData(
    payload: PartnerMappingSavePayload
): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.API_CONFIG.SAVE_PARTNER_VALUE_MAP,
        payload,
        {
            skipCompanyCode: true,
            skipAppCode: true,
        }
    )

    return validateAPIResponse(
        response.data,
        'Failed to save partner mapping data'
    )
}

// ============================================================================
// API Detail (single API full data)
// ============================================================================

/**
 * Fetch full details for a single API via GetApiListingDetails
 * Uses jsonuploadid (the API's id) to get the complete data
 * @param jsonuploadid - the API's unique id
 * @param companycode - company code
 */
export async function fetchApiDetail(
    jsonuploadid: string,
    companycode: string
): Promise<ApiListItem | null> {
    const payload = {
        companycode,
        jsonuploadid,
        param: {
            jsonid: jsonuploadid,
        },
    }

    const response = await apiClient.post<APIResponse<ApiListItem[]>>(
        API_ENDPOINTS.API_CONFIG.GET_API_LISTING_DETAILS,
        payload
    )

    const validated = validateAPIResponse(
        response.data,
        'Failed to fetch API detail'
    )
    const rows = extractArray<ApiListItem>(validated)
    return rows.length > 0 ? rows[0] : null
}

// ============================================================================
// Encryption Master
// ============================================================================

/**
 * Fetch encryption master data from uiapiencryptionmaster table
 */
export async function fetchEncryptionMasterData(): Promise<
    EncryptionMasterRow[]
> {
    const response = await apiClient.post<
        CommonCRUDApiResponse<EncryptionMasterRow>
    >(API_ENDPOINTS.API_CONFIG.COMMON_CRUD_OPERATION, {
        req: {
            tablename: 'uiapiencryptionmaster',
            conditions: '',
            filterparam: {},
            databasename: 'apiconfig',
        },
        methodname: 'GetData',
        param: {
            servicecode: 'APICONFIG',
        },
    })

    return response?.data?.Item1?.datatableresponse ?? []
}

/**
 * Save encryption master data via SaveEncryptionMaster endpoint
 */
export async function saveEncryptionMasterData(row: {
    encruuid: string | null
    encrcode: string
    encrmethod: string
    encrparam: string
}): Promise<unknown> {
    const selectedConfig = getSelectedConfig()
    const user = getUser()
    const addedby = user?.id || ''

    const item = {
        encruuid: row.encruuid,
        encrcode: row.encrcode,
        encrmethod: row.encrmethod,
        encrparam: row.encrparam,
        companycode: selectedConfig.companycode || 'DEFAULT',
        addedby,
    }

    const response = await apiClient.post(
        API_ENDPOINTS.API_CONFIG.SAVE_ENCRYPTION_MASTER,
        {
            encryptionlist: [item],
            param: {
                encruuid: row.encruuid,
                encrcode: row.encrcode,
                encrmethod: row.encrmethod,
                encrparam: row.encrparam,
                addedby,
            },
        }
    )

    return validateAPIResponse(
        response.data,
        'Failed to save encryption master data'
    )
}

// ============================================================================
// Data Sources
// ============================================================================

/**
 * Fetch data sources for Active/All tabs
 * @param apicode - the API code to fetch data sources for
 * @param tabType - ACTIVEDATASOURCE or ALLDATASOURCE
 */
export async function fetchDataSources(
    apicode: string,
    tabType: DataSourceTabType
): Promise<DataSourceItem[]> {
    const payload = {
        productid: null,
        riderid: null,
        lob: null,
        sublob: null,
        transactioncode: null,
        effectivedate: null,
        companycode: null,
        versionid: 0,
        servicecode: 'apiconfig',
        tabtype: tabType,
        filterdataquery: JSON.stringify({ apicode }),
        param: {
            tabType,
        },
    }

    const response = await apiClient.post(
        API_ENDPOINTS.COMMON.GET_CONFIG_DATA_SOURCE,
        payload
    )

    // The response may be wrapped in different shapes — try common patterns
    const data = response?.data
    const responseBody = data?.response || data

    // Extract array from response
    if (Array.isArray(responseBody)) return responseBody
    if (responseBody && typeof responseBody === 'object') {
        for (const val of Object.values(responseBody)) {
            if (Array.isArray(val)) return val as DataSourceItem[]
        }
    }
    return []
}

/**
 * Save/add data sources to active for a specific API
 * @param apicode - the API code
 * @param fieldvaluecode - comma-separated data source keynames (e.g. 'GACI,CCAT')
 * @param id - the data source record id (null for new)
 */
export async function saveDataSourceToActive(
    apicode: string,
    fieldvaluecode: string,
    id: number | string | null = null
): Promise<unknown> {
    const user = getUser()
    const payload = {
        id,
        servicecode: 'apiconfig',
        lob: null,
        sublob: null,
        transactioncode: null,
        productid: null,
        filterdataquery: JSON.stringify({ apicode }),
        fieldvaluecode,
        addedupdatedby: user?.email || '',
    }

    const response = await apiClient.post(
        API_ENDPOINTS.COMMON.SAVE_UPDATE_CONFIG_DATA_SOURCE,
        payload
    )

    return validateAPIResponse(response.data, 'Failed to save data source')
}

export async function saveGroupSequence(
    payload: SaveSequencePayload
): Promise<unknown> {
    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.API_CONFIG.UPDATE_GROUP_DETAILS,
        payload
    )

    return validateAPIResponse(response.data)
}

export async function saveGroupDetails(
    payload: SaveGroupPayload
): Promise<unknown> {
    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.API_CONFIG.SAVE_GROUP_DETAILS,
        payload
    )

    return validateAPIResponse(response.data)
}

export async function updateGroupDetails(
    payload: SaveGroupPayload
): Promise<unknown> {
    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.API_CONFIG.UPDATE_GROUP_DETAILS,
        payload
    )

    return validateAPIResponse(response.data)
}

/**
 * Fetch group details by apigroupid
 */
export async function fetchGroupDetails(
    apigroupid: string,
    companycode: string,
    appcode: string = 'INSURANCEAPP'
): Promise<GroupDetailResponse | null> {
    const response = await apiClient.post<APIResponse<GroupDetailResponse>>(
        API_ENDPOINTS.API_CONFIG.GET_API_LISTING_DETAILS,
        { apigroupid, companycode, appcode }
    )

    return response?.data?.response ?? null
}

/**
 * Save a new API configuration
 */
export async function saveNewApi(payload: SaveNewApiPayload): Promise<unknown> {
    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.API_CONFIG.SAVE_NEW_API,
        payload
    )

    return validateAPIResponse(response.data, 'Failed to save API')
}

/**
 * Download API JSON via DownloadProductJsonNew
 * Returns { content: decoded string, filename: string }
 */
export async function downloadProductJson(
    jsonuploadid: string
): Promise<{ content: string; filename: string }> {
    const response = await apiClient.post<
        APIResponse<{ filebase64: string; filename: string }>
    >(API_ENDPOINTS.API_CONFIG.DOWNLOAD_PRODUCT_JSON, { jsonuploadid })

    const raw = response?.data?.response ?? response?.data
    const filebase64 = (raw as Record<string, unknown>)?.filebase64
    const filename = String(
        (raw as Record<string, unknown>)?.filename || 'download'
    )

    if (typeof filebase64 === 'string') {
        const decoded = atob(filebase64)
        return { content: decoded, filename }
    }

    return { content: JSON.stringify(raw, null, 2), filename }
}

/**
 * Download mapping file via DownloadFileNew
 * Returns { content: decoded string, filename: string }
 */
export async function downloadMappingFile(params: {
    companycode: string
    apicode: string
    mappingtype: string
    jsonuploadid: string
    addedby: string
}): Promise<{ content: string; filename: string }> {
    const response = await apiClient.post<
        APIResponse<{ filebase64: string; filename: string }>
    >(API_ENDPOINTS.API_CONFIG.DOWNLOAD_MAPPING_FILE, {
        companycode: params.companycode,
        productcode: null,
        apicode: params.apicode,
        addedby: params.addedby,
        mappingtype: params.mappingtype,
        file: null,
        jsonuploadid: params.jsonuploadid,
        lob: null,
        sublob: null,
        transactioncode: null,
        param: {
            mappingType: params.mappingtype,
        },
    })

    const raw = response?.data?.response ?? response?.data
    const filebase64 = (raw as Record<string, unknown>)?.filebase64
    const filename = String(
        (raw as Record<string, unknown>)?.filename ||
            `${params.apicode}_${params.mappingtype}`
    )

    if (typeof filebase64 === 'string') {
        const decoded = atob(filebase64)
        return { content: decoded, filename }
    }

    return { content: JSON.stringify(raw, null, 2), filename }
}

/**
 * Update an existing API configuration
 */
export async function updateApiMaster(
    payload: UpdateApiPayload
): Promise<unknown> {
    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.API_CONFIG.UPDATE_API_MASTER,
        payload
    )

    return validateAPIResponse(response.data, 'Failed to update API')
}

/**
 * Fetch API service master data for Manage Environments
 */
export async function fetchApiServiceMaster(
    companyCode: string
): Promise<ApiServiceMasterRow[]> {
    const response = await apiClient.get<APIResponse<ApiServiceMasterRow[]>>(
        `${API_ENDPOINTS.API_CONFIG.GET_API_SERVICE_MASTER}/ALL/UICONFIGServiceCode?companyCode=${companyCode}`
    )

    const data = response?.data?.response ?? response?.data
    return Array.isArray(data) ? data : extractArray<ApiServiceMasterRow>(data)
}

/**
 * Save/update a service master row in Manage Environments
 */
export async function saveServiceMaster(row: {
    id: string | number | null
    servicecode: string
    servicename: string
    apienvironment: string
    serviceurldomain: string
    serviceapikey: string | null
    companycode: string
    addedby: string
}): Promise<unknown> {
    const payload = {
        servicelist: [row],
        param: {
            apienvironment: row.apienvironment || null,
            addedby: row.addedby || null,
        },
    }

    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.API_CONFIG.SAVE_SERVICE_MASTER,
        payload
    )

    return validateAPIResponse(response.data, 'Failed to save service master')
}

/**
 * Fetch API master data for Manage Code
 * @param searchText - search term (empty for all)
 * @param searchType - '@type' for all, 'SEARCH' for filtered
 */
export async function fetchApiMaster(
    searchText: string = '',
    searchType: string = '@type'
): Promise<ApiMasterRow[]> {
    const params = new URLSearchParams({ ApiMasterSearchType: searchType })
    if (searchText && searchType === 'SEARCH') {
        params.set('ApiMasterSearchText', searchText)
        params.set('ApiName', searchText)
    }

    const response = await apiClient.get<APIResponse<ApiMasterRow[]>>(
        `${API_ENDPOINTS.API_CONFIG.GET_API_MASTER}?${params.toString()}`
    )

    const data = response?.data?.response ?? response?.data
    return Array.isArray(data) ? data : extractArray<ApiMasterRow>(data)
}

/**
 * Delete an API by jsonuploadId
 */
export async function deleteApiDetails(
    jsonuploadId: string,
    companycode: string
): Promise<unknown> {
    const user = getUser()
    const updatedby = user?.email || 'System'

    const response = await apiClient.post<APIResponse<unknown>>(
        API_ENDPOINTS.API_CONFIG.DELETE_API_DETAILS,
        {
            jsonuploadId,
            updatedby,
            companycode,
            param: {
                jsonuploadId,
                updatedby,
            },
        }
    )

    return validateAPIResponse(response.data)
}
