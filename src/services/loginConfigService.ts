import { API_ENDPOINTS } from '@/constants/api'
import { IPayload } from '@/types/Ilogin'
import type { ApiResponse } from '@/types/api.types'
import apiClient from '@/utils/apiClient'
import { logger } from '@/utils/logger'

export interface LoginResponse {
    statusCode: number
    message?: string | Array<{ key?: string; value?: string; type?: string }>
    response?: {
        accesstoken?: string
        refreshtoken?: string
        userdetails?: Record<string, unknown>
    }
}

export interface LoginApiOptions extends IPayload {
    /** Override the RegCode header for this request */
    regcode?: string
}

/**
 * Login API call with proper error handling
 * @param options - Login options including url, payload, and optional regcode override
 */
export const loginAPi = async ({
    url,
    payload,
    regcode,
}: LoginApiOptions): Promise<LoginResponse> => {
    try {
        const response = await apiClient.post<LoginResponse>(url, payload, {
            // Override RegCode header if provided
            ...(regcode && {
                headers: {
                    RegCode: regcode,
                },
            }),
            // Suppress toast for login - we handle errors manually
            suppressToast: true,
        })
        return response.data
    } catch (error) {
        // apiClient throws custom error with apiMessages and statusCode attached
        const apiError = error as Error & {
            apiMessages?: Array<{ key?: string; value?: string; type?: string }>
            statusCode?: number
        }

        // If we have apiMessages, construct a LoginResponse from the error
        if (apiError.apiMessages || apiError.statusCode) {
            return {
                statusCode: apiError.statusCode || 400,
                message: apiError.apiMessages || apiError.message,
                response: undefined,
            }
        }

        logger.error('Auth', 'Login API failed', error)
        throw error
    }
}

/**
 * Fetch user role for a given email (used after Microsoft SSO login)
 * Returns the role code if found, or null if no data
 */
export async function fetchUserRole(email: string): Promise<string | null> {
    try {
        const response = await apiClient.get<
            ApiResponse<Array<Record<string, unknown>>>
        >(
            `${API_ENDPOINTS.USER_MANAGEMENT.GET_USER_ROLE}/${email}?isAgentReferral=false`,
            { suppressToast: true }
        )
        const roles = response.data.response ?? []
        if (roles.length === 0) return null
        return String(roles[0].rolecode ?? '')
    } catch {
        logger.error('Auth', 'Failed to fetch user role for SSO user')
        return null
    }
}

export interface RoleOption {
    value: string
    label: string
}

export async function fetchRoleMasterOptions(): Promise<RoleOption[]> {
    const response = await apiClient.get<
        ApiResponse<Array<Record<string, unknown>>>
    >(`${API_ENDPOINTS.USER_MANAGEMENT.GET_ROLE_MASTER}`)
    const roles = response.data.response ?? []
    return roles.map((role) => ({
        value: String(role.rolecode ?? ''),
        label: String(role.rolename ?? role.rolecode ?? ''),
    }))
}
