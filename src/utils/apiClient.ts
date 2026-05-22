import axios, { AxiosInstance, AxiosResponse } from 'axios'
import { toast } from './toast'
import {
    getSecureSessionItem,
    setSecureSessionItem,
    SECURE_STORAGE_KEYS,
} from './secureStorage'
import { API_ENDPOINTS } from '@/constants/api'
import logger from './logger'
import {
    getSelectedConfig,
    getApiBaseUrl,
    getUser,
    useAuthStore,
} from '../store/authStore'
import { getClientConfig } from '@/config/client'
import { emitSessionExpired } from '@/lib/sessionEvents'

// Re-export for convenience - reads from Zustand store, cleared on logout
export { getSelectedConfig, getApiBaseUrl }
export type { SelectedConfig } from '../store/authStore'

// Extend AxiosRequestConfig to support suppressToast option
declare module 'axios' {
    export interface AxiosRequestConfig {
        /** Set to true to suppress automatic toast notifications for errors */
        suppressToast?: boolean
        customBaseUrl?: string
        skipCompanyCode?: boolean
        skipAppCode?: boolean
    }
}

export const apiClient: AxiosInstance = axios.create({
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 30000, // 30 seconds
    // baseURL is set dynamically in request interceptor via getApiBaseUrl()
})

// Request interceptor to add Bearer token, RegCode header, companycode, and dynamic baseURL
apiClient.interceptors.request.use(
    (config) => {
        // Get the selected config (from auth store, set at login)
        const selectedConfig = getSelectedConfig()
        // Fallback to client config if store values are empty (before login)
        const clientConfig = getClientConfig()
        const userState = useAuthStore.getState()
        const regcode = selectedConfig.regcode || clientConfig.regCode
        const companycode =
            selectedConfig.companycode || clientConfig.companyCode

        // Override baseURL with dynamically selected environment
        config.baseURL = config.customBaseUrl || getApiBaseUrl()

        // Add Bearer token (encrypted storage)
        const token = getSecureSessionItem<string>(
            SECURE_STORAGE_KEYS.ACCESS_TOKEN
        )
        if (token && config.headers) {
            config.headers['Authorization'] = `Bearer ${token}`
            config.headers['APIKey'] = import.meta.env.VITE_API_KEY || ''
            // Dynamic id header - use actual user email
            config.headers['id'] = userState.user?.email || ''
        }

        // Add RegCode header dynamically
        if (config.headers) {
            config.headers['RegCode'] = regcode
        }

        // Add AppCode header dynamically
        const appcode = selectedConfig.appcode || clientConfig.appCode
        if (appcode && config.headers) {
            config.headers['AppCode'] = appcode
        }

        // Add user headers from logged-in user
        // 'id' header is used by backend for claimUserId (addedby/updatedby)
        // 'userid' header is for legacy compatibility
        const user = getUser()
        if (config.headers && user) {
            if (user.id) {
                config.headers['id'] = user.id
                config.headers['userid'] = user.id
            }
            if (user.role) config.headers['rolecode'] = user.role
        }

        // For FormData, delete Content-Type header so axios can auto-detect with proper boundary
        if (config.data instanceof FormData && config.headers) {
            delete config.headers['Content-Type']
        }

        // Axios strips Content-Type when there is no request body (e.g. GET requests).
        // Some backend endpoints require Content-Type even on GET, so set an empty
        // string body to prevent Axios from removing the header.
        if (
            config.method?.toLowerCase() === 'get' &&
            config.data === undefined
        ) {
            config.data = ''
        }

        // Add companycode to request body for POST/PUT/PATCH if not already present
        // Skip FormData - it cannot be spread and must have companycode added manually
        if (
            config.data &&
            typeof config.data === 'object' &&
            !Array.isArray(config.data) &&
            !(config.data instanceof FormData)
        ) {
            const method = config.method?.toLowerCase()
            if (method === 'post' || method === 'put' || method === 'patch') {
                // Only add if companycode is not already in the request data
                if (
                    !config.skipCompanyCode &&
                    !('companycode' in config.data)
                ) {
                    config.data = {
                        ...config.data,
                        companycode: companycode,
                    }
                }
                // Add appcode to request body if not already present
                if (!config.skipAppCode && !('appcode' in config.data)) {
                    const bodyAppcode =
                        selectedConfig.appcode || clientConfig.appCode
                    if (bodyAppcode) {
                        config.data = {
                            ...config.data,
                            appcode: bodyAppcode,
                        }
                    }
                }
            }
        }

        return config
    },
    (error) => Promise.reject(error)
)

// Response interceptor for error handling and token refresh
apiClient.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error) => {
        const originalRequest = error.config

        // If 401 Unauthorized, try to refresh token
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true // prevent infinite loop

            const refreshToken = getSecureSessionItem<string>(
                SECURE_STORAGE_KEYS.REFRESH_TOKEN
            )
            if (!refreshToken) {
                // No refresh token - emit session expired event (will show modal)
                emitSessionExpired(
                    'token_expired',
                    'No refresh token available'
                )
                return Promise.reject(error)
            }

            try {
                // Call refresh token API using dynamic base URL
                // Backend expects GET with token in URL path (URL encoded)
                const encodedToken = encodeURIComponent(refreshToken)
                const response = await axios.get(
                    `${getApiBaseUrl()}/${API_ENDPOINTS.AUTH.REFRESH_TOKEN}/${encodedToken}`
                )

                // Backend returns GenericAPIResponse<tokenresponse> with response.accesstoken, response.refreshtoken
                const {
                    accesstoken: accessToken,
                    refreshtoken: newRefreshToken,
                } = response.data?.response || {}

                // Validate we got valid tokens
                if (!accessToken || !newRefreshToken) {
                    throw new Error('Invalid token response from server')
                }

                // Save new tokens (encrypted storage)
                setSecureSessionItem(
                    SECURE_STORAGE_KEYS.ACCESS_TOKEN,
                    accessToken
                )
                setSecureSessionItem(
                    SECURE_STORAGE_KEYS.REFRESH_TOKEN,
                    newRefreshToken
                )

                // Silent refresh - no toast needed for smooth UX
                logger.info('API', 'Session refreshed successfully')

                // Retry original request with new access token
                originalRequest.headers['Authorization'] =
                    `Bearer ${accessToken}`
                return apiClient(originalRequest)
            } catch (refreshError) {
                logger.error('API', 'Refresh token failed', refreshError)
                // Refresh failed - emit session expired event (will show modal)
                emitSessionExpired('refresh_failed', 'Token refresh failed')
                return Promise.reject(refreshError)
            }
        }

        // Check if toast should be suppressed (for custom error handling like modals)
        const suppressToast = originalRequest?.suppressToast === true

        // Other errors - show toast notification (unless suppressed)
        if (error.response) {
            const data = error.response.data

            if (!suppressToast) {
                // Handle wrapped response: {statusCode, statusMsg, message: [{key, value, type}]}
                if (
                    data &&
                    typeof data === 'object' &&
                    Array.isArray(data.message) &&
                    data.message.length > 0
                ) {
                    toast.fromApiResponses(data.message)
                }
                // Handle array of API response messages: [{key, value, type}]
                else if (Array.isArray(data) && data.length > 0) {
                    toast.fromApiResponses(data)
                }
                // Handle single API response message: {key, value, type}
                else if (data && typeof data === 'object' && 'value' in data) {
                    toast.fromApiResponse(data)
                }
                // Handle standard error format: {message} or {statusMsg}
                else {
                    const errorMessage =
                        (typeof data?.message === 'string'
                            ? data.message
                            : null) ||
                        data?.statusMsg ||
                        `Error: ${error.response.status}`
                    toast.error(errorMessage)
                }
            }

            // Enrich original error with convenience properties while preserving
            // error.response.data (GenericAPIResponse) for extractApiErrorMessages
            if (
                data &&
                typeof data === 'object' &&
                Array.isArray(data.message) &&
                data.message.length > 0
            ) {
                error.apiMessages = data.message
                error.message = data.message
                    .map((m: { value?: string }) => m.value)
                    .filter(Boolean)
                    .join(', ')
            } else if (typeof data?.message === 'string') {
                error.message = data.message
            } else if (data?.statusMsg) {
                error.message = data.statusMsg
            }
            error.statusCode = data?.statusCode || error.response.status
            return Promise.reject(error)
        } else if (error.request) {
            if (!suppressToast) {
                toast.error(
                    'No response from server. Please check your connection.'
                )
            }
            throw new Error(
                'No response from server. Please check your connection.'
            )
        } else {
            if (!suppressToast) {
                toast.error('An unexpected error occurred')
            }
            throw error
        }
    }
)

export default apiClient
