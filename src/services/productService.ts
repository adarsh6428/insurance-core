import type { APIResponse } from '@/types'
import apiClient from '@/utils/apiClient'
import { API_ENDPOINTS, API_HEADERS } from '@/constants/api'
import type { AxiosResponse } from 'axios'
import { validateAPIResponse } from '@/utils'

/**
 * Product Master response type from GetProductMasterList API
 */
export interface ProductMaster {
    productid: number
    productname: string
    productdesc: string
    lob: string
    sublob: string
    producttype: string
    productcode?: string
    isactive: boolean
    regcode?: string
    companycode?: string
    lobname?: string
    sublobname?: string
    metadata?: string | null
}

/**
 * Filter parameters for products list API
 */
export interface ProductsListFilter {
    lob?: string
    prodtype?: string
}

/**
 * Fetch products list from API using GetProductMasterList
 * @param filter - Optional filter parameters (lob, prodtype)
 * @returns Array of ProductMaster objects
 */
export async function getProductsList(
    filter?: ProductsListFilter
): Promise<ProductMaster[]> {
    const requestBody = {
        filterparam: {
            ...(filter?.lob && { lob: filter.lob }),
            ...(filter?.prodtype && { prodtype: filter.prodtype }),
        },
        inforequired: {},
    }

    const response: AxiosResponse<APIResponse<ProductMaster[]>> =
        await apiClient.post(
            API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_LIST,
            requestBody,
            {
                headers: API_HEADERS.STANDARD,
            }
        )

    return validateAPIResponse(response.data, 'Failed to fetch products list')
}

/**
 * Get Products filtered by LOB code (client-side filter)
 * @param productsList Full products list
 * @param lobCode LOB code to filter by
 * @returns Filtered product items
 */
export function getProductsByLOB(
    productsList: ProductMaster[],
    lobCode: string
): ProductMaster[] {
    if (!lobCode) return productsList
    return productsList.filter((p) => p.lob === lobCode)
}

/**
 * Get Products filtered by SubLOB code (client-side filter)
 * @param productsList Full products list
 * @param sublobCode SubLOB code to filter by
 * @returns Filtered product items
 */
export function getProductsBySubLOB(
    productsList: ProductMaster[],
    sublobCode: string
): ProductMaster[] {
    if (!sublobCode) return productsList
    return productsList.filter((p) => p.sublob === sublobCode)
}

/**
 * Get Products filtered by LOB and/or SubLOB (client-side filter)
 * @param productsList Full products list
 * @param lobCode Optional LOB code to filter by
 * @param sublobCode Optional SubLOB code to filter by
 * @returns Filtered product items
 */
export function getProductsByScope(
    productsList: ProductMaster[],
    lobCode?: string,
    sublobCode?: string
): ProductMaster[] {
    let filtered = productsList
    if (lobCode) {
        filtered = filtered.filter((p) => p.lob === lobCode)
    }
    if (sublobCode) {
        filtered = filtered.filter((p) => p.sublob === sublobCode)
    }
    return filtered
}

/** Resolve productid → display name from product master list */
export function getProductDisplay(
    data: ProductMaster[],
    productid: number
): string {
    const item = data.find((p) => p.productid === productid)
    return item?.productname || ''
}
