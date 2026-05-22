/**
 * Document Configuration Service
 * API service for document configuration CRUD and detail pages.
 */

import apiClient from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type {
    IDocConfigItem,
    IDocConfigRequest,
    IDocConfigSectionRequest,
    IDocConfigSection,
    IDocConfigPropertiesRequest,
    IDocConfigProperty,
    IFieldValueCodeResponse,
    ISaveDocTypePayload,
    IVariantDependencyItem,
    ISaveVariantDependencyPayload,
    ISaveDocConfigMapPayload,
    IVariantMapItem,
    ISaveVariantMapPayload,
    IDocConfigTemplateRequest,
    IDocConfigTemplate,
    ISaveSectionFormPayload,
    IUpdateSectionFormPayload,
    ISectionDetail,
    ISectionMaster,
    IGetCssRequest,
    ICssResponse,
    ISaveCssPayload,
    IPreviewRequest,
    IPreviewResponse,
    IGetVariantDependencyRequest,
} from '../types'

/** Extract array from GenericAPIResponse or any response shape */
function extractArray<T>(data: unknown): T[] {
    if (Array.isArray(data)) return data
    if (data && typeof data === 'object') {
        const obj = data as Record<string, unknown>
        // Prefer the 'response' key from GenericAPIResponse<T>
        if (Array.isArray(obj.response)) return obj.response as T[]
        for (const [key, val] of Object.entries(obj)) {
            if (key !== 'message' && Array.isArray(val)) return val as T[]
        }
    }
    return []
}

/**
 * Fetch document configuration list
 */
export async function fetchDocConfigList(
    params: IDocConfigRequest
): Promise<IDocConfigItem[]> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_DOC_CONFIG_MAP,
        params
    )
    return extractArray<IDocConfigItem>(response.data)
}

/**
 * Save/update a document configuration
 */
export async function saveDocConfig(params: {
    configdocname: string
    addedupdatedby: string
}): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.SAVE_UPDATE,
        params
    )
    return response.data
}

/**
 * Fetch document config sections (STANDARD, HEADER, or FOOTER)
 */
export async function fetchDocConfigSections(
    params: IDocConfigSectionRequest
): Promise<IDocConfigSection[]> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_SECTIONS,
        params
    )
    return extractArray<IDocConfigSection>(response.data)
}

/**
 * Fetch document config properties
 */
export async function fetchDocConfigProperties(
    params: IDocConfigPropertiesRequest
): Promise<IDocConfigProperty[]> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_PROPERTIES,
        params
    )
    return extractArray<IDocConfigProperty>(response.data)
}

// ============================================================================
// Doc Config Editor — Field Value Code Masters
// ============================================================================

interface ApiResponse<T> {
    response: T
}

const DOC_CONFIG_FIELD_VALUE_CODES = [
    { fieldvaluecode: 'APILEVEL' },
    { fieldvaluecode: 'LOBMASTER' },
    { fieldvaluecode: 'SUBLOBMASTER' },
    { fieldvaluecode: 'TRANSACTIONMASTER' },
    { fieldvaluecode: 'productmaster' },
    { fieldvaluecode: 'RTKD' },
    { fieldvaluecode: 'RTCD' },
    { fieldvaluecode: 'RTDF' },
]

/**
 * Fetch all field value code masters needed by the DocConfig editor form
 */
export async function fetchDocConfigFieldMasters(): Promise<
    IFieldValueCodeResponse[]
> {
    const payload = {
        fieldvaluecode: DOC_CONFIG_FIELD_VALUE_CODES,
    }
    const response = await apiClient.post<
        ApiResponse<{ fieldvaluecoderesponse: IFieldValueCodeResponse[] }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)
    return response?.data?.response?.fieldvaluecoderesponse || []
}

/**
 * Fetch RTKD keywords with LOB/SUBLOB/TRANSACTIONCODE/PRODUCTID context.
 * Re-called when form context values change (DB: id=3913-3916).
 */
export async function fetchDocConfigRTKDKeywords(params: {
    lob: string
    sublob: string
    transactioncode: string
    productid: string
    companycode: string
}): Promise<IFieldValueCodeResponse[]> {
    const payload = {
        fieldvaluecode: [{ fieldvaluecode: 'RTKD' }],
        param: {
            lob: params.lob || '',
            sublob: params.sublob || '',
            transactioncode: params.transactioncode || '',
            productid: params.productid || null,
            COMPANYCODE: params.companycode || '',
        },
    }
    const response = await apiClient.post<
        ApiResponse<{ fieldvaluecoderesponse: IFieldValueCodeResponse[] }>
    >(API_ENDPOINTS.COMMON.GET_FIELD_VALUE_CODE_MASTERS, payload)
    return response?.data?.response?.fieldvaluecoderesponse || []
}

/**
 * Fetch document types list
 * GET /docconfig/api/getconfigdoctype/{searchtext}?companycode={companycode}
 */
export async function fetchDocTypes(): Promise<
    { doctypecode: string; doctypename: string }[]
> {
    const response = await apiClient.get<unknown>(
        `${API_ENDPOINTS.DOC_CONFIG.GET_DOC_TYPES}/all`
    )
    return extractArray<{ doctypecode: string; doctypename: string }>(
        response.data
    )
}

/**
 * Save a new document type
 */
export async function saveDocType(
    params: ISaveDocTypePayload
): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.SAVE_DOC_TYPE,
        params
    )
    return response.data
}

/**
 * Save variant dependency items (repeater section)
 */
export async function saveVariantDependency(
    items: ISaveVariantDependencyPayload[]
): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.SAVE_VARIANT_DEPENDENCY,
        items
    )
    return response.data
}

/**
 * Save/update the main doc config mapping
 */
export async function saveDocConfigMap(
    params: ISaveDocConfigMapPayload
): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.SAVE_UPDATE,
        params
    )
    return response.data
}

/**
 * Fetch variant map items (rate table rows) for a doc config
 */
export async function fetchVariantMap(params: {
    configdocmappingcode: string
    companycode: string | null
}): Promise<IVariantMapItem[]> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_VARIANT_MAP,
        params
    )
    return extractArray<IVariantMapItem>(response.data)
}

/**
 * Save variant map items (rate table rows)
 */
export async function saveVariantMap(
    items: ISaveVariantMapPayload[]
): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.SAVE_VARIANT_MAP,
        items
    )
    return response.data
}

/**
 * Delete a document configuration (soft delete via CommonCRUDOperation)
 */
export async function deleteDocConfig(
    configdocmappingcode: string
): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.COMMON_CRUD_OPERATION,
        {
            methodname: 'deletedata',
            req: {
                databasename: 'docconfig',
                tablename: 'configdocmap',
                conditions: `configdocmappingcode = '${configdocmappingcode.replace(/'/g, "''")}'`,
            },
        }
    )
    return response.data
}

// ============================================================================
// Templates
// ============================================================================

/**
 * Fetch all document config templates
 */
export async function fetchDocConfigTemplates(
    params: IDocConfigTemplateRequest
): Promise<IDocConfigTemplate[]> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_ALL_TEMPLATES,
        params
    )
    return extractArray<IDocConfigTemplate>(response.data)
}

// ============================================================================
// Section CRUD
// ============================================================================

/**
 * Fetch section master data (available section types/names)
 */
export async function fetchSectionMasters(params: {
    configdocmappingcode?: string
    sectioncode?: string
    sectiontype?: string
    productid?: number | null
    riderid?: number | null
    lob?: string | null
    sublob?: string | null
    transactioncode?: string | null
    companycode?: string | null
}): Promise<ISectionMaster[]> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_SECTION_MASTER,
        params
    )
    return extractArray<ISectionMaster>(response.data)
}

/**
 * Save a new section/header/footer
 */
export async function saveSectionForm(
    params: ISaveSectionFormPayload
): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.SAVE_SECTION_FORM,
        params
    )
    return response.data
}

/**
 * Update an existing section
 */
export async function updateSectionForm(
    params: IUpdateSectionFormPayload
): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.UPDATE_SECTION_FORM,
        params
    )
    return response.data
}

/**
 * Fetch detailed section information
 */
export async function fetchSectionDetails(
    configdocmappingid: string
): Promise<ISectionDetail | null> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_SECTION_DETAILS,
        { configdocmappingid }
    )
    const data = response.data as Record<string, unknown> | null
    if (data && typeof data === 'object' && 'response' in data) {
        return data.response as ISectionDetail | null
    }
    return data as ISectionDetail | null
}

// ============================================================================
// CSS Editor
// ============================================================================

/**
 * Fetch CSS styles for a document type
 */
export async function fetchCssStyles(
    params: IGetCssRequest
): Promise<ICssResponse | null> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_CSS_STYLES,
        params
    )
    const data = response.data as Record<string, unknown> | null
    if (data && typeof data === 'object' && 'response' in data) {
        return data.response as ICssResponse | null
    }
    return data as ICssResponse | null
}

/**
 * Save/update CSS styles
 */
export async function saveCssStyles(params: ISaveCssPayload): Promise<unknown> {
    const response = await apiClient.post(
        API_ENDPOINTS.DOC_CONFIG.SAVE_CSS,
        params
    )
    return response.data
}

// ============================================================================
// Preview
// ============================================================================

/**
 * Fetch document preview (HTML + CSS)
 */
export async function fetchDocPreview(
    params: IPreviewRequest
): Promise<IPreviewResponse | null> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_PREVIEW,
        params
    )
    const data = response.data as Record<string, unknown> | null
    if (data && typeof data === 'object' && 'response' in data) {
        return data.response as IPreviewResponse | null
    }
    return data as IPreviewResponse | null
}

// ============================================================================
// Variant Dependencies (GET)
// ============================================================================

/**
 * Fetch existing variant dependencies for a doc config
 */
export async function fetchVariantDependencies(
    params: IGetVariantDependencyRequest
): Promise<IVariantDependencyItem[]> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_VARIANT_DEPENDENCY,
        params
    )
    return extractArray<IVariantDependencyItem>(response.data)
}

/**
 * Fetch dynamic variant columns
 */
export async function fetchVariantDynamicColumns(params: {
    configdocmappingcode: string
    templatetype?: string
    companycode?: string
}): Promise<unknown[]> {
    const response = await apiClient.post<unknown>(
        API_ENDPOINTS.DOC_CONFIG.GET_VARIANT_DYNAMIC_COL,
        { templatetype: 'DATA', ...params }
    )
    return extractArray<unknown>(response.data)
}
