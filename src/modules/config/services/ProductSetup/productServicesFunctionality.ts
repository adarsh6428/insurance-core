/**
 * Product Setup Service
 * API service for product master CRUD operations
 */

import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type {
    ProductMaster,
    ProductVersion,
    ProductListParams,
    SaveProductData,
    SaveProductPayload,
    ProductAllConfigResponse,
    SaveProductVersionPayload,
} from '../../types/ProductSetup/ProductSetup.types'
import type {
    ApiResponse,
    PaginatedResponse,
    ConfigStepStatus,
} from '../../types'

const ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT
const STEPS_ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.STEPS

// ============================================================================
// Types
// ============================================================================

/**
 * Raw product response from API (different field names than UI types)
 */
interface RawProductMaster {
    productid: number
    productname: string
    productuin?: string | null
    shortform?: string | null
    prodtype: string // API uses 'prodtype' not 'producttype'
    description?: string | null
    status: string
    islocked: boolean
    fromeffectivedate: string // API uses 'fromeffectivedate' not 'effectivedate'
    toeffectivedate?: string | null
    imageurl?: string | null
    url?: string | null
    metadata?: string | null
    lob: string // API uses 'lob' not 'lobcode'
    sublob: string // API uses 'sublob' not 'sublobcode'
    companycode?: string
    regcode?: string
    version: number
    versionchangetype?: string
}

interface SaveProductResponse {
    statusCode: number
    statusMsg: string
    response: SaveProductPayload
    message?: Array<{
        key: string
        value: string
        type: string
    }>
}

// ============================================================================
// Mapping
// ============================================================================

/**
 * Map raw API response to UI-friendly ProductMaster type
 */
function mapRawProductToProductMaster(raw: RawProductMaster): ProductMaster {
    return {
        productid: raw.productid,
        producttype: (raw.prodtype || 'PRODUCT') as
            | 'PRODUCT'
            | 'RIDER'
            | 'COMBO',
        productname: raw.productname,
        productcode: raw.shortform || `PROD${raw.productid}`,
        lobcode: raw.lob,
        lobname: raw.lob, // API returns code, display same for now
        sublobcode: raw.sublob,
        sublobname: raw.sublob, // API returns code, display same for now
        uin: raw.productuin || null,
        version: raw.version,
        effectivedate: raw.fromeffectivedate,
        expirydate: raw.toeffectivedate || null,
        islocked: raw.islocked,
        status: (raw.status || 'INACTV') as 'ACTV' | 'INACTV',
        description: raw.description || null,
        imageurl: raw.imageurl || null,
        iskypapplicable: false,
        iscisapplicable: false,
        ispasaapplicable: false,
        addedby: '',
        addeddate: '',
        updatedby: null,
        updateddate: null,
    }
}

// ============================================================================
// Product List & Details
// ============================================================================

/**
 * Get paginated list of products
 * Note: Backend returns all products as array, pagination is done client-side
 */
export async function getProductList(
    params: ProductListParams
): Promise<PaginatedResponse<ProductMaster>> {
    const { companycode, regcode } = getSelectedConfig()

    // API returns array directly, not paginated response
    const response = await apiClient.post<ApiResponse<RawProductMaster[]>>(
        ENDPOINTS.GET_LIST,
        {
            companycode,
            regcode,
            filterparam: {
                ...(params.productType && { prodtype: params.productType }),
                ...(params.lobCode && { lob: params.lobCode }),
                ...(params.status && { status: params.status }),
            },
            inforequired: {},
        }
    )

    // Get raw products array and ensure it's an array
    const rawProducts = Array.isArray(response.data.response)
        ? response.data.response
        : []

    // Map to UI types and deduplicate by productid
    const seen = new Set<number>()
    let products = rawProducts.map(mapRawProductToProductMaster).filter((p) => {
        if (seen.has(p.productid)) return false
        seen.add(p.productid)
        return true
    })

    // Client-side filtering by search text
    if (params.searchText) {
        const search = params.searchText.toLowerCase()
        products = products.filter(
            (p) =>
                p.productname.toLowerCase().includes(search) ||
                p.productcode.toLowerCase().includes(search)
        )
    }

    // Client-side sorting
    if (params.sortBy) {
        const direction = params.sortDirection === 'DESC' ? -1 : 1
        const sortKey = params.sortBy as keyof ProductMaster
        products.sort((a, b) => {
            const aVal = a[sortKey]
            const bVal = b[sortKey]
            if (aVal === bVal) return 0
            if (aVal === null || aVal === undefined) return 1
            if (bVal === null || bVal === undefined) return -1
            return (aVal as any) < (bVal as any) ? -direction : direction
        })
    }

    // Calculate pagination
    const totalCount = products.length
    const pageNumber = params.page
    const pageSize = params.pageSize
    const startIndex = (pageNumber - 1) * pageSize
    const paginatedData = products.slice(startIndex, startIndex + pageSize)

    return {
        totalCount,
        pageNumber,
        pageSize,
        data: paginatedData,
    }
}

/**
 * Get single product by ID
 */
export async function getProductById(
    productId: number
): Promise<ProductMaster> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ProductMaster>>(
        ENDPOINTS.GET_BY_ID,
        {
            companycode,
            regcode,
            productid: productId,
        }
    )

    return response.data.response
}

/**
 * Get product at specific version
 */
export async function getProductVersion(
    productId: number,
    version: number
): Promise<ProductMaster> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ProductMaster>>(
        ENDPOINTS.GET_VERSION,
        {
            companycode,
            regcode,
            productid: productId,
            version,
        }
    )

    return response.data.response
}

/**
 * Get all versions of a product
 */
export async function getProductVersions(
    productId: number
): Promise<ProductVersion[]> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ProductVersion[]>>(
        ENDPOINTS.GET_VERSIONS,
        {
            companycode,
            regcode,
            productid: productId,
        }
    )

    return response.data.response
}

// ============================================================================
// Product CRUD Operations
// ============================================================================

/**
 * Create new product
 */
export async function createProduct(
    data: SaveProductData
): Promise<{ productid: number; productcode: string; version: number }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ productid: number; productcode: string; version: number }>
    >(ENDPOINTS.SAVE, {
        companycode,
        regcode,
        productmaster: data,
    })

    return response.data.response
}

/**
 * Update existing product
 */
export async function updateProduct(
    productId: number,
    data: SaveProductData
): Promise<{ productid: number; message: string }> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<{ productid: number; message: string }>
    >(ENDPOINTS.UPDATE, {
        companycode,
        regcode,
        productid: productId,
        productmaster: data,
    })

    return response.data.response
}

/**
 * Copy product functionality using the specialized /common/api/CopyProduct endpoint
 */
export async function copyProduct(data: {
    productid: string | number
    newproductid: string | number
    copyuserid: string
    // companycode: string
    // regcode: string
}) {
    const jsonParam = JSON.stringify({
        productid: { value: String(data.productid) },
        newproductid: { value: String(data.newproductid) },
        copyuserid: { value: data.copyuserid },
        // companycode: { value: data.companycode },
        // regcode: { value: data.regcode },
    })

    const response = await apiClient.post(API_ENDPOINTS.COMMON.COPY_PRODUCT, {
        jsonparam: jsonParam,
        // companycode: data.companycode, // Also passing at top level as requested/implied
        // regcode: data.regcode,
    })

    return response.data
}

// ============================================================================
// Configuration Steps
// ============================================================================

/**
 * Get configuration steps for a product
 */
export async function getConfigSteps(
    productId: number,
    version?: number
): Promise<ConfigStepStatus> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ConfigStepStatus>>(
        STEPS_ENDPOINTS.GET,
        {
            companycode,
            regcode,
            productid: productId,
            version,
        }
    )

    return response.data.response
}

/**
 * Save configuration step status (mark as complete/incomplete)
 */
export async function saveConfigStepStatus(
    productId: number,
    stepCode: string,
    isComplete: boolean,
    version?: number
): Promise<void> {
    const { companycode, regcode } = getSelectedConfig()

    await apiClient.post(STEPS_ENDPOINTS.SAVE_STATUS, {
        companycode,
        regcode,
        productid: productId,
        version,
        stepcode: stepCode,
        iscomplete: isComplete,
    })
}

/**
 * Save configuration step applicability
 */
export async function saveConfigStepApplicability(
    productId: number,
    stepCode: string,
    isApplicable: boolean,
    version?: number
): Promise<void> {
    const { companycode, regcode } = getSelectedConfig()

    await apiClient.post(STEPS_ENDPOINTS.SAVE_APPLICABILITY, {
        companycode,
        regcode,
        productid: productId,
        version,
        stepcode: stepCode,
        isapplicable: isApplicable,
    })
}

// ============================================================================
// Product Configuration
// ============================================================================

/**
 * Get complete product configuration (keywords, dependencies, etc.)
 */
export async function getProductConfig(
    productId: number,
    version?: number,
    effectiveDate?: string
) {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post(ENDPOINTS.GET_CONFIG, {
        companycode,
        regcode,
        productid: productId,
        version,
        effectivedate: effectiveDate,
    })

    return response.data.response
}

/**
 * Get all product versions using GetAllProductConfig with PRODUCTVERSION inforequired
 */
export async function getProductVersionList(
    productId: number
): Promise<ProductAllConfigResponse> {
    const { companycode, regcode } = getSelectedConfig()

    const response = await apiClient.post<
        ApiResponse<ProductAllConfigResponse[]>
    >(ENDPOINTS.GET_ALL_CONFIG, {
        filterparam: {},
        inforequired: { PRODUCTVERSION: '' },
        productid: productId,
        companycode,
        regcode,
    })

    const items = Array.isArray(response.data.response)
        ? response.data.response
        : []

    return (
        items[0] ?? {
            productid: productId,
            productname: '',
            productversion: [],
        }
    )
}

export async function saveProductWithCustomPayload(
    data: SaveProductPayload
): Promise<SaveProductResponse> {
    const response = await apiClient.post<SaveProductResponse>(
        ENDPOINTS.SAVE,
        data
    )

    return response.data
}

/**
 * Save or update a product version via SaveProductVersion API.
 * Accepts the full payload (productversionlist + companycode) and
 * forwards it as-is — the caller is responsible for building the payload.
 */
export async function saveProductVersion(
    payload: SaveProductVersionPayload
): Promise<unknown> {
    const response = await apiClient.post(
        ENDPOINTS.SAVE_PRODUCT_VERSION,
        payload
    )
    return response.data
}

// ============================================================================
// Export service object for convenience
// ============================================================================

export const productService = {
    // List & Details
    getList: getProductList,
    getById: getProductById,
    getVersion: getProductVersion,
    getVersions: getProductVersions,
    getVersionList: getProductVersionList,

    // CRUD
    create: createProduct,
    saveWithCustomPayload: saveProductWithCustomPayload,
    update: updateProduct,
    copyProduct: copyProduct,
    saveProductVersion: saveProductVersion,

    // Config Steps
    getConfigSteps,
    saveConfigStepStatus,
    saveConfigStepApplicability,

    // Full Config
    getConfig: getProductConfig,
}

export default productService
