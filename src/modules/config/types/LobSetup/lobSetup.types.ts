import type { LucideIcon } from 'lucide-react'
import type { NavigateFunction } from 'react-router-dom'
import type { SelectedConfig } from '@/store/authStore'

import type { ProductMaster } from '../index'
export type { ProductMaster }

/**
 * Core type definition for master keyword values used in LOB and Sub-LOB setup.
 */
export interface MasterKeywordValue {
    keyword?: string
    keywordvalue: string
    keyworddisplay: string
    keyvalsequence?: number
    displaysequence?: number | null
    defaultselected?: boolean
    metadata?: string
    keywordname?: string
    [key: string]: unknown
}

/**
 * Standard API response structure for LOB setup data.
 */
export interface LobSetupResponse {
    statusCode: number
    statusMsg?: string
    response: MasterKeywordValue[]
}

/**
 * Single entry from the GetLobSubLobMaster API response.
 * Each item represents one flat LOB + Sub-LOB pairing.
 *
 * UI display  : lobdisplay  / sublobdisplay
 * Session key : lobvalue    / sublobvalue
 */
export interface LobSubLobMasterItem {
    id: number
    lobvalue: string
    lobdisplay: string
    sublobvalue: string
    sublobdisplay: string
    producttype: string
    metadata: string | null
    regcode: string
    companycode: string
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    isdeleted: boolean
}

/**
 * Standard API response structure for the GetLobSubLobMaster endpoint.
 */
export interface LobSubLobMasterResponse {
    statusCode: number
    statusMsg?: string
    response: LobSubLobMasterItem[]
}

/**
 * Standard API response structure for product master data.
 */
export interface ProductResponse {
    statusCode: number
    statusMsg?: string
    response: ProductMaster[]
}

/**
 * Structured Sub-LOB data used for UI rendering and internal state.
 */
export interface SubLOBData {
    id: string
    name: string
    code: string
    productCount: number
    icon: LucideIcon
    color: string
}

/**
 * Hierarchical LOB data structure containing nested Sub-LOBs.
 */
export interface LOBData {
    id: string
    name: string
    code: string
    productCount: number
    icon: LucideIcon
    color: string
    subLobs: SubLOBData[]
}

/**
 * Parameter interface for the Base Setup configuration generator.
 */
export interface BaseSetupConfigParams {
    t: (
        key: string,
        defaultValue?: string,
        options?: Record<string, string | number>
    ) => string
    navigate: NavigateFunction
    selectedConfig: SelectedConfig
    setSelectedConfig: (config: SelectedConfig) => void
    productContext?: ProductMaster
    parentLobId: string | null
    id: string | undefined
    isProductMode: boolean
}
