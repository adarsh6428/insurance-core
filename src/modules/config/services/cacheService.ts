import axios from 'axios'
import { API_ENDPOINTS } from '@/constants/api'
import { getApiBaseUrl } from '@/utils/apiClient'
import { getMsalInstance, LOGIN_SCOPES } from '@/config/msal'

const CACHE_STATS = API_ENDPOINTS.PRODUCT_CONFIG.CACHE_STATS

// ============ MSAL-AUTHENTICATED AXIOS FOR CACHE STATS ============
// CacheStats API requires Azure AD authentication (not the app's JWT)

const getAzureToken = async (): Promise<string> => {
    const msalInstance = await getMsalInstance()
    const accounts = msalInstance.getAllAccounts()
    if (accounts?.length === 0) {
        throw new Error('No Microsoft account signed in. Please sign in first.')
    }
    const result = await msalInstance.acquireTokenSilent({
        ...LOGIN_SCOPES,
        account: accounts[0],
    })
    // Use idToken — the CacheStats API validates against the Azure AD app's
    // client ID as audience, not the Microsoft Graph audience.
    return result.idToken
}

const cacheApi = axios.create({
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
})

cacheApi.interceptors.request.use(async (config) => {
    config.baseURL = getApiBaseUrl()
    const token = await getAzureToken()
    config.headers['Authorization'] = `Bearer ${token}`
    return config
})

// Unwrap .NET API envelope: { statusCode: 200, response: ... } → response
cacheApi.interceptors.response.use((response) => {
    const data = response?.data
    if (
        data &&
        typeof data === 'object' &&
        !Array.isArray(data) &&
        'response' in data
    ) {
        response.data = data?.response
    }
    return response
})

// ============ CACHE STATS DASHBOARD APIs ============

export const getCacheStatsAll = async () => {
    const { data } = await cacheApi.get(CACHE_STATS.ALL)
    return data ?? {}
}

export const getCacheStatsServices = async () => {
    const { data } = await cacheApi.get(CACHE_STATS.SERVICES)
    return data ?? []
}

export const getCacheStatsOrphans = async () => {
    const { data } = await cacheApi.get(CACHE_STATS.ORPHANS)
    return data ?? { totalorphans: 0, totalsizeformatted: '0 B' }
}

export const getCacheStatsTopKeys = async (limit = 20) => {
    const { data } = await cacheApi.get(
        `${CACHE_STATS.TOP_KEYS}?limit=${limit}`
    )
    return data ?? []
}

export const getCacheStatsTables = async (serviceName: string) => {
    const { data } = await cacheApi.get(`${CACHE_STATS.TABLES}/${serviceName}`)
    return data ?? []
}

export const browseKeys = async (body: {
    servicename?: string
    tablename?: string
    pattern?: string
    sortby?: string
    sortdesc?: boolean
    page?: number
    pagesize?: number
}) => {
    // API requires all fields lowercase, with defaults
    const { data } = await cacheApi.post(CACHE_STATS.BROWSE, {
        servicename: body.servicename || '',
        tablename: body.tablename || '',
        pattern: body.pattern || '*',
        sortby: body.sortby || 'size',
        sortdesc: body.sortdesc ?? true,
        page: body.page || 1,
        pagesize: body.pagesize || 50,
    })
    return data ?? { keys: [], totalpages: 1, page: 1, totalcount: 0 }
}

export const getKeyDetail = async (serviceName: string, key: string) => {
    const { data } = await cacheApi.get(
        `${CACHE_STATS.KEY}/${serviceName}?key=${encodeURIComponent(key)}`
    )
    return data
}

export const deleteCacheKey = async (serviceName: string, key: string) => {
    const { data } = await cacheApi.delete(
        `${CACHE_STATS.KEY}/${serviceName}?key=${encodeURIComponent(key)}`
    )
    return data
}

export const deleteCacheService = async (serviceName: string) => {
    const { data } = await cacheApi.delete(
        `${CACHE_STATS.SERVICE}/${serviceName}`
    )
    return data
}

export const deleteCacheByTable = async (
    tableName: string,
    serviceName?: string
) => {
    const url = serviceName
        ? `${CACHE_STATS.TABLE}/${tableName}?serviceName=${serviceName}`
        : `${CACHE_STATS.TABLE}/${tableName}`
    const { data } = await cacheApi.delete(url)
    return data
}

export const deleteCacheByPattern = async (
    serviceName: string,
    pattern: string
) => {
    const { data } = await cacheApi.delete(
        `${CACHE_STATS.PATTERN}/${serviceName}?pattern=${encodeURIComponent(pattern)}`
    )
    return data
}

export const deleteCacheOrphans = async () => {
    const { data } = await cacheApi.delete(CACHE_STATS.ORPHANS)
    return data
}

export const deleteAllCaches = async () => {
    const { data } = await cacheApi.delete(CACHE_STATS.ALL)
    return data
}
