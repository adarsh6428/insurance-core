/**
 * useApiConfig Hooks
 * React Query hooks for API Config page (API List & API Groups)
 */

import { useQuery } from '@tanstack/react-query'
import {
    fetchApiList,
    fetchApiGroups,
    fetchApiMappingData,
    fetchSuggestedKeys,
    getApiConfigMasters,
    fetchPartnerMappingData,
    fetchApiDetail,
    fetchDataSources,
} from '../../services/APIconfig/ApiConfigService'
import type {
    ApiListingParams,
    MappingType,
    SuggestedKeyParams,
    DataSourceTabType,
} from '../../types/apiConfig/apiConfig.types'

export type BaseParams = Omit<ApiListingParams, 'apipurpose' | 'inforequired'>

/**
 * Hook to fetch API List data
 * @param params - base request params
 * @param apipurpose - server-side purpose filter (UICONFIG, EXTERNALSEND, EXTERNALPULL, or null for all)
 */
export function useApiList(
    params: BaseParams,
    apipurpose: string | null = null
) {
    return useQuery({
        queryKey: ['apiList', params, apipurpose],
        queryFn: () => fetchApiList(params, apipurpose),
    })
}

/**
 * Hook to fetch API Groups data
 * @param params - base request params
 * @param apipurpose - server-side purpose filter (UICONFIG, EXTERNALSEND, EXTERNALPULL, or null for all)
 */
export function useApiGroups(
    params: BaseParams,
    apipurpose: string | null = null
) {
    return useQuery({
        queryKey: ['apiGroups', params, apipurpose],
        queryFn: () => fetchApiGroups(params, apipurpose),
    })
}

/**
 * Hook to fetch API mapping data for a specific tab
 * @param apicode - the API code
 * @param mappingtype - Header | List | Property | Output
 * @param jsonuploadid - the upload ID for this API config
 * @param companycode - company code
 * @param productcode - product code
 * @param enabled - whether the query should run
 */
export function useApiMappingData(
    apicode: string,
    mappingtype: MappingType,
    jsonuploadid: string,
    companycode: string,
    productcode: string = '',
    enabled: boolean = true
) {
    return useQuery({
        queryKey: [
            'apiMappingData',
            apicode,
            mappingtype,
            jsonuploadid,
            companycode,
        ],
        queryFn: () =>
            fetchApiMappingData({
                productcode,
                apicode,
                mappingtype,
                jsonuploadid,
                companycode,
                param: { mappingType: mappingtype },
            }),
        enabled: enabled && !!apicode && !!companycode,
    })
}

/**
 * Hook to fetch suggested keys for the Key Value dropdown
 * @param params - suggested key request params
 * @param enabled - whether the query should run
 */
export function useSuggestedKeys(
    params: SuggestedKeyParams,
    enabled: boolean = true
) {
    return useQuery({
        queryKey: ['suggestedKeys', params],
        queryFn: () => fetchSuggestedKeys(params),
        enabled: enabled && !!params.apicode,
    })
}

// ============================================================================
// API Config Masters — single query, filtered via `select`
// ============================================================================

const API_CONFIG_MASTERS_KEY = ['apiConfigMasters'] as const
const API_CONFIG_MASTERS_STALE_TIME = 60 * 60 * 1000 // 1 hour

export const MASTER_TYPES = {
    MODL: 'MODL',
    MODULEFORMMASTER: 'MODULEFORMMASTER',
    APILEVEL: 'APILEVEL',
    APICATEGORYMASTER: 'APICATEGORYMASTER',
    ENCRYPTIONMASTER: 'ENCRYPTIONMASTER',
    ENVMN: 'ENVMN',
    SERVICEMASTER: 'SERVICEMASTER',
    ENVIRONMENT: 'ENVIRONMENT',
    APILOG: 'APILOG',
    TRANSACTIONMASTER: 'TRANSACTIONMASTER',
    PRODUCTMASTER: 'productmaster',
    APIMASTER: 'APIMASTER',
    GROUPMASTER: 'GROUPMASTER',
} as const

const apiConfigMastersQuery = {
    queryKey: API_CONFIG_MASTERS_KEY,
    queryFn: getApiConfigMasters,
    staleTime: API_CONFIG_MASTERS_STALE_TIME,
}

/** Single reusable hook — returns all masters when called without args, filtered when mastertypecode is provided */
export function useApiConfigMasters(
    mastertypecode?: keyof typeof MASTER_TYPES | string
) {
    return useQuery({
        ...apiConfigMastersQuery,
        select: (data) =>
            mastertypecode
                ? data.filter((item) => item.mastertypecode === mastertypecode)
                : data,
    })
}

/**
 * Hook to fetch partner value mapping data
 * @param jsonuploadid - the JSON upload ID for this API
 * @param enabled - whether the query should run
 */
export function usePartnerMappingData(
    jsonuploadid: string,
    enabled: boolean = true
) {
    return useQuery({
        queryKey: ['partnerMappingData', jsonuploadid],
        queryFn: () => fetchPartnerMappingData(jsonuploadid),
        enabled: enabled && !!jsonuploadid,
    })
}

/**
 * Hook to fetch full details of a single API via GetApiListingDetails
 * @param jsonuploadid - the API's unique id
 * @param companycode - company code
 * @param enabled - whether the query should run
 */
export function useApiDetail(
    jsonuploadid: string,
    companycode: string,
    enabled: boolean = true
) {
    return useQuery({
        queryKey: ['apiDetail', jsonuploadid],
        queryFn: () => fetchApiDetail(jsonuploadid, companycode),
        enabled: enabled && !!jsonuploadid && !!companycode,
    })
}

/**
 * Hook to fetch data sources for a specific API
 * @param apicode - the API code
 * @param tabType - ACTIVEDATASOURCE or ALLDATASOURCE
 * @param enabled - whether the query should run
 */
export function useDataSources(
    apicode: string,
    tabType: DataSourceTabType,
    enabled: boolean = true
) {
    return useQuery({
        queryKey: ['dataSources', apicode, tabType],
        queryFn: () => fetchDataSources(apicode, tabType),
        enabled,
    })
}
