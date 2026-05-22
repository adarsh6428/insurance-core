/**
 * Product Code Map Types
 */

import type { IFilterGroup } from '../ConditionBuilder/conditionBuilder.types'

// ─── Product Code Map Form Data ─────────────────────────────────────────────

export interface ProductCodeMapFormData {
    applyConditions: boolean
    filterGroup: IFilterGroup
    productcodemap: string
    effectivefromdate: string
    effectivetilldate: string
    fromversion: string
    toversion: string
}

// ─── Component Props ────────────────────────────────────────────────────────

export interface AddEditProductCodeMapPanelProps {
    isOpen: boolean
    onClose: () => void
    productId: number | null
    existingItem?: IProductCodeMap | null
}

// ─── API Types ──────────────────────────────────────────────────────────────

export interface IProductCodeMap {
    productcodemap: string
    versionid: string | number
    toversionid: string | number | null
    effectivefromdate: string
    effectivetilldate: string | null
    status: string
    productid: number
    filterquery: string | Record<string, unknown> | null
}
