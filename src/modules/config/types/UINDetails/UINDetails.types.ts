/**
 * UIN Details Types
 */

import type { IFilterGroup } from '../ConditionBuilder/conditionBuilder.types'

// ─── UIN Form Data ──────────────────────────────────────────────────────────

export interface UINFormData {
    applyConditions: boolean
    filterGroup: IFilterGroup
    uin: string
    hasCoverageCode: boolean
    coveragecode: string
    effectivefromdate: string
    effectivetilldate: string
    fromversion: string
    toversion: string
}

// ─── Component Props ────────────────────────────────────────────────────────

export interface AddEditUINPanelProps {
    isOpen: boolean
    onClose: () => void
    productId: number | null
    existingItem?: IProductUIN | null
    onSaveSuccess?: () => void
}

// ─── API Types ──────────────────────────────────────────────────────────────

export interface IProductUIN {
    uin: string
    coveragecode: string
    versionid: string | number
    toversionid: string | number | null
    effectivefromdate: string
    effectivetilldate: string | null
    status: string
    productid: number
    filterquery: string | Record<string, unknown> | null
}

export interface IGetProductUINPayload {
    productid: number
}

export interface ISaveProductUINItem {
    productid: number
    riderid: number | null
    uin: string
    coveragecode: string | null
    effectivefromdate: string
    effectivetilldate: string | null
    versionid: number | string
    toversionid: number | string | null
    addedby: string
    companycode: string
    filterquery: unknown | null
}

// ─── Condition Builder Types ─────────────────────────────────────────────────

export interface IKeywordOption {
    keywordid: string
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype: string
    lob: string
    sublob: string
    productid: number
    transactioncode: string
    calcstep: string
    prodtype: string
    inputoroutput: string
    ismandatory: boolean
    isdeleted: boolean
}

export interface IKeywordValueOption {
    keyword: string
    keyworddisplay: string
    keywordsValue: string
}

// ─── Coverage Map Types ──────────────────────────────────────────────────────

export interface IProductCoverageMap {
    productcoveragemapuid: string
    coveragecode: string
    coveragename: string
    coveragegroup: string
    coverageflag: string | null
    coveragetype: string | null
    addontype: string | null
    lob: string
    sublob: string
    productid: number
    transactioncode: string
    calcstep: string
    prodtype: string
    fromversionid: number
    toversionid: number | null
    fromeffectivedate: string
    toeffectivedate: string | null
}
