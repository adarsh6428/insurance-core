/**
 * Suggestion/Suitability Service
 * API service for product suggestion CRUD operations
 */

import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import type {
    ISuggestionMethod,
    ISuggestionGrid,
    ISuggestionDependency,
    ISuggestionSet,
    ISuggestionDetail,
} from '../types/suggestion.types'
import type { ApiResponse } from '../types'

const ENDPOINTS = API_ENDPOINTS.PRODUCT_CONFIG.SUGGESTION

// ============================================================================
// Types
// ============================================================================

export interface ILobSubLobMaster {
    id: number
    lobvalue: string
    lobdisplay: string
    sublobvalue: string
    sublobdisplay: string
    producttype?: string
    metadata?: string
    regcode: string
    companycode: string
}

export interface IGetMethodParams {
    ids?: string[]
    lob?: string
    sublob?: string
    suggestionmethod?: string
}

export interface IGetGridParams {
    ids?: string[]
    prodsuggestmethodid?: string
    setcode?: string
}

export interface IGetDependencyParams {
    ids?: string[]
    prodsuggestmethodid: string
}

export interface IGetSetParams {
    ids?: string[]
    setcode?: string
    productid?: number
    suggestcode?: string
}

export interface IGetDetailParams {
    ids?: string[]
    suggestmethodid: string
    setcodes?: string
    suggestcodes?: string
    prodtype?: string
    productid?: number
    riderid?: number | null
}

// ============================================================================
// LOB/Sub-LOB Master
// ============================================================================

export async function getLobSubLobMaster(params?: {
    lobvalue?: string
    sublobvalue?: string
    producttype?: string
}): Promise<ILobSubLobMaster[]> {
    const { regtype, regcode } = getSelectedConfig()
    const companycode = regtype === 'REG' ? 'DEFAULT' : regcode

    const response = await apiClient.post<ApiResponse<ILobSubLobMaster[]>>(
        API_ENDPOINTS.COMMON.GET_LOB_SUBLOB_MASTER,
        {
            lobvalue: params?.lobvalue || null,
            sublobvalue: params?.sublobvalue || null,
            producttype: params?.producttype || null,
            companycode,
        }
    )

    return response.data.response || []
}

export interface ICoverageMasterItem {
    coveragecode: string
    coveragename: string
    [key: string]: unknown
}

export async function getCoverageMaster(params?: {
    lob?: string | null
    sublob?: string | null
}): Promise<ICoverageMasterItem[]> {
    const { regtype, regcode } = getSelectedConfig()
    const companycode = regtype === 'REG' ? 'DEFAULT' : regcode

    const response = await apiClient.post<ApiResponse<ICoverageMasterItem[]>>(
        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_MASTER,
        {
            lob: params?.lob || null,
            sublob: params?.sublob || null,
            companycode,
            regcode,
        }
    )

    return response.data.response || []
}

// ============================================================================
// Suggestion Methods
// ============================================================================

export async function getSuggestMethods(
    params: IGetMethodParams
): Promise<ISuggestionMethod[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ISuggestionMethod[]>>(
        ENDPOINTS.GET_METHOD,
        {
            ids: params.ids || [],
            ...(params.lob && { lob: params.lob }),
            ...(params.sublob && { sublob: params.sublob }),
            ...(params.suggestionmethod && {
                suggestionmethod: params.suggestionmethod,
            }),
            companycode,
        }
    )

    return response.data.response || []
}

export async function saveSuggestMethods(
    methods: Array<{
        prodsuggestmethodid?: string
        lob: string
        sublob?: string
        suggestionmethod: string
        displaytext: string
        metadata?: string
        dependency: boolean
        filtercondition?: string
        isdeleted?: boolean
    }>
): Promise<unknown> {
    const { companycode, regcode } = getSelectedConfig()

    const payload = methods.map((m) => ({
        ...m,
        prodsuggestmethodid: m.prodsuggestmethodid || '',
        metadata: m.metadata || '{}',
        regcode,
        companycode,
    }))

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_METHOD,
        payload
    )

    return response.data.response
}

// ============================================================================
// Suggestion Grids
// ============================================================================

export async function getSuggestGrids(
    params: IGetGridParams
): Promise<ISuggestionGrid[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ISuggestionGrid[]>>(
        ENDPOINTS.GET_GRID,
        {
            ids: params.ids || [],
            prodsuggestmethodid: params.prodsuggestmethodid || '',
            setcode: params.setcode || '',
            companycode,
        }
    )

    return response.data.response || []
}

export async function saveSuggestGrids(
    grids: Array<{
        prodsuggestgridid?: string
        prodsuggestmethodid: string
        setcode: string
        metadata?: string
        isdeleted?: boolean
    }>
): Promise<unknown> {
    const { companycode, regcode } = getSelectedConfig()

    const payload = grids.map((g) => ({
        ...g,
        prodsuggestgridid: g.prodsuggestgridid || '',
        metadata: g.metadata || '{}',
        regcode,
        companycode,
    }))

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_GRID,
        payload
    )

    return response.data.response
}

// ============================================================================
// Suggestion Dependencies
// ============================================================================

export async function getSuggestDependencies(
    params: IGetDependencyParams
): Promise<ISuggestionDependency[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ISuggestionDependency[]>>(
        ENDPOINTS.GET_DEPENDENCY,
        {
            ids: params.ids || [],
            prodsuggestmethodid: params.prodsuggestmethodid,
            companycode,
        }
    )

    return response.data.response || []
}

export async function saveSuggestDependencies(
    dependencies: Array<{
        prodsuggestdependencyid?: string
        prodsuggestmethodid: string
        dependencykeyword: string
        datatype: string
        comparer: string
        chkfieldsource: boolean
        metadata?: string
        isdeleted?: boolean
    }>
): Promise<unknown> {
    const { companycode, regcode } = getSelectedConfig()

    const payload = dependencies.map((d) => ({
        ...d,
        prodsuggestdependencyid: d.prodsuggestdependencyid || '',
        metadata: d.metadata || '{}',
        regcode,
        companycode,
    }))

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_DEPENDENCY,
        payload
    )

    return response.data.response
}

// ============================================================================
// Suggestion Sets
// ============================================================================

export async function getSuggestSets(
    params: IGetSetParams
): Promise<ISuggestionSet[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ISuggestionSet[]>>(
        ENDPOINTS.GET_SET,
        {
            ids: params.ids || [],
            setcode: params.setcode || '',
            productid: params.productid ?? '',
            suggestcode: params.suggestcode || '',
            companycode,
        }
    )

    return response.data.response || []
}

export async function saveSuggestSets(
    sets: Array<{
        prodsuggestsetid?: string
        setcode: string
        productid: number
        suggestcode: string
        suggestname: string
        sequenceno: number
        addlcondition?: string
        metadata?: string
        isdeleted?: boolean
    }>
): Promise<unknown> {
    const { companycode, regcode } = getSelectedConfig()

    const payload = sets.map((s) => ({
        ...s,
        prodsuggestsetid: s.prodsuggestsetid || '',
        metadata: s.metadata || '{}',
        regcode,
        companycode,
    }))

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_SET,
        payload
    )

    return response.data.response
}

// ============================================================================
// Suggestion Details
// ============================================================================

export async function getSuggestDetails(
    params: IGetDetailParams
): Promise<ISuggestionDetail[]> {
    const { companycode } = getSelectedConfig()

    const response = await apiClient.post<ApiResponse<ISuggestionDetail[]>>(
        ENDPOINTS.GET_DETAIL,
        {
            ids: params.ids || [],
            suggestmethodid: params.suggestmethodid,
            setcodes: params.setcodes || '',
            suggestcodes: params.suggestcodes || '',
            prodtype: params.prodtype || 'PRODUCT',
            productid: params.productid ?? 0,
            riderid: params.riderid ?? null,
            companycode,
        }
    )

    return response.data.response || []
}

export async function saveSuggestDetails(
    details: Array<{
        prodsuggestdetailid?: string
        setcodes?: string
        suggestcodes?: string
        prodtype: string
        productid: number
        riderid?: number | null
        suggestmethodid: string
        keyword: string
        keywordvalue: string
        keywordtype: string
        sequenceno: number
        addlcondition?: string
        usepackageconfigonly: boolean
        isformula: boolean
        metadata?: string
        isdeleted?: boolean
    }>
): Promise<unknown> {
    const { companycode, regcode } = getSelectedConfig()

    const payload = details.map((d) => ({
        ...d,
        prodsuggestdetailid: d.prodsuggestdetailid || '',
        metadata: d.metadata || '{}',
        regcode,
        companycode,
    }))

    const response = await apiClient.post<ApiResponse<unknown>>(
        ENDPOINTS.SAVE_DETAIL,
        payload
    )

    return response.data.response
}

// ============================================================================
// Export service object
// ============================================================================

export const suggestionService = {
    // LOB/Sub-LOB
    getLobSubLobMaster,
    // Coverage
    getCoverageMaster,
    // Methods
    getMethods: getSuggestMethods,
    saveMethods: saveSuggestMethods,
    // Grids
    getGrids: getSuggestGrids,
    saveGrids: saveSuggestGrids,
    // Dependencies
    getDependencies: getSuggestDependencies,
    saveDependencies: saveSuggestDependencies,
    // Sets
    getSets: getSuggestSets,
    saveSets: saveSuggestSets,
    // Details
    getDetails: getSuggestDetails,
    saveDetails: saveSuggestDetails,
}
