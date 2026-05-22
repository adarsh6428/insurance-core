/**
 * LOB/SubLOB Service
 * Single source of truth using GetLobSubLobMaster API
 */
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { AxiosResponse } from 'axios'
import { validateAPIResponse } from '@/utils'

interface APIResponse<T> {
    statusCode: number
    statusMsg?: string
    response: T
}

// ===== Types =====

export interface LobSubLobMasterItem {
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

export interface LobSubLobMasterFilter {
    lobvalue?: string
    sublobvalue?: string
    producttype?: string
}

export interface LobOption {
    value: string
    label: string
}

export interface SubLobOption {
    value: string
    label: string
    lob: string
}

// ===== API =====

/**
 * Fetch LOB/SubLOB master data from GetLobSubLobMaster API
 */
export async function fetchLobSubLobMaster(
    filter?: LobSubLobMasterFilter
): Promise<LobSubLobMasterItem[]> {
    const { companycode, regcode } = getSelectedConfig()
    const response: AxiosResponse<APIResponse<LobSubLobMasterItem[]>> =
        await apiClient.post(API_ENDPOINTS.COMMON.GET_LOB_SUBLOB_MASTER, {
            ...filter,
            companycode,
            regcode,
        })

    return validateAPIResponse(
        response.data,
        'Failed to fetch LOB SubLOB master'
    )
}

// ===== Helpers =====

/**
 * Get unique LOB options from master data (deduplicated by lobvalue)
 */
export function getUniqueLobs(data: LobSubLobMasterItem[]): LobOption[] {
    const seen = new Map<string, string>()
    for (const item of data) {
        if (item.lobvalue && !seen.has(item.lobvalue)) {
            seen.set(item.lobvalue, item.lobdisplay || item.lobvalue)
        }
    }
    return Array.from(seen, ([value, label]) => ({ value, label }))
}

/**
 * Get SubLOB options filtered by LOB value
 */
export function getSubLobsByLob(
    data: LobSubLobMasterItem[],
    lobValue: string
): SubLobOption[] {
    const seen = new Map<string, SubLobOption>()
    for (const item of data) {
        if (
            item.lobvalue === lobValue &&
            item.sublobvalue &&
            !seen.has(item.sublobvalue)
        ) {
            seen.set(item.sublobvalue, {
                value: item.sublobvalue,
                label: item.sublobdisplay || item.sublobvalue,
                lob: item.lobvalue,
            })
        }
    }
    return Array.from(seen.values())
}

/**
 * Get all unique SubLOB options from master data
 */
export function getAllSubLobs(data: LobSubLobMasterItem[]): SubLobOption[] {
    const seen = new Map<string, SubLobOption>()
    for (const item of data) {
        if (item.sublobvalue && !seen.has(item.sublobvalue)) {
            seen.set(item.sublobvalue, {
                value: item.sublobvalue,
                label: item.sublobdisplay || item.sublobvalue,
                lob: item.lobvalue,
            })
        }
    }
    return Array.from(seen.values())
}

/**
 * Get LOB display name from code
 */
export function getLobDisplay(
    data: LobSubLobMasterItem[],
    lobValue: string
): string {
    const item = data.find((d) => d.lobvalue === lobValue)
    return item?.lobdisplay || lobValue
}

/**
 * Get SubLOB display name from code
 */
export function getSubLobDisplay(
    data: LobSubLobMasterItem[],
    sublobValue: string
): string {
    const item = data.find((d) => d.sublobvalue === sublobValue)
    return item?.sublobdisplay || sublobValue
}
