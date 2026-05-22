/**
 * RI Product Config Types
 */

import type { RiBaseEntity } from '@/types/reinsurance'

/**
 * RI Product Group Master
 */
export interface IRIProductGroupMaster extends RiBaseEntity {
    riproductgroupmasterid: number
    riproductgroupcode: string
    riproductgroupname: string
    description?: string
    status: string
    metadata?: string | null
    productMappedCount?: number
    // API response field names (lowercase versions)
    addedby?: string
    addeddate?: string
    updatedby?: string
    updateddate?: string
}

/**
 * RI Product Group Map - Product mapping to group
 */
export interface IRIProductGroupMap {
    riproductgroupid: number
    riproductgroupcode: string
    productid: number
    productname?: string
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromuwdate: string | null
    touwdate: string | null
    metadata?: string | null
    regcode?: string
    companycode?: string
    addedby?: string
    addeddate?: string
    updatedby?: string
    updateddate?: string
    isdeleted?: boolean
}

/**
 * Form data for creating/editing RI Product Group Master
 */
export interface IRIProductGroupFormData {
    id?: number
    riproductgroupcode: string
    riproductgroupname: string
    description: string
    status: string
}

/**
 * Form data for product mapping
 */
export interface IProductMappingFormData {
    id: number
    productid: number
    productname?: string
    fromeffectivedate: string
    toeffectivedate: string
    fromuwdate: string
    touwdate: string
    isNew?: boolean
    isEditing?: boolean
}

/**
 * API request for GetRIProductGroupMaster
 */
export interface IGetRIProductGroupMasterRequest {
    riproductgroupmasterid?: number | null
    riproductgroupcode?: string | null
    riproductgroupname?: string | null
    status?: string | null
    companycode?: string
    regcode?: string
}

/**
 * API request for SaveRIProductGroupMaster
 */
export interface ISaveRIProductGroupMasterRequest {
    id: number
    riproductgroupcode: string
    riproductgroupname: string
    description?: string | null
    status?: string | null
    metadata?: string | null
    regcode?: string
    companycode?: string
}

/**
 * API request for DeleteRIProductGroupMaster
 */
export interface IDeleteRIProductGroupMasterRequest {
    riproductgroupmasterid: number
    companycode?: string
}

/**
 * API request for GetRIProductGroupMap
 */
export interface IGetRIProductGroupMapRequest {
    riproductgroupid?: number | null
    riproductgroupcode?: string | null
    productid?: number | null
    companycode?: string
    regcode?: string
}

/**
 * API request for SaveRIProductGroupMapBulk
 */
export interface ISaveRIProductGroupMapBulkRequest {
    riproductgroupcode: string
    regcode?: string
    companycode?: string
    products: ISaveRIProductGroupMapItem[]
}

export interface ISaveRIProductGroupMapItem {
    id: number
    productid: number
    fromeffectivedate?: string | null
    toeffectivedate?: string | null
    fromuwdate?: string | null
    touwdate?: string | null
    metadata?: string | null
}

/**
 * API request for DeleteRIProductGroupMap
 */
export interface IDeleteRIProductGroupMapRequest {
    riproductgroupid: number
    companycode?: string
}

/**
 * Wizard step enum
 */
export enum WizardStep {
    GROUP_DETAILS = 1,
    PRODUCT_MAPPING = 2,
}

/**
 * Initial form data constants
 */
export const INITIAL_PRODUCT_GROUP_FORM_DATA: IRIProductGroupFormData = {
    riproductgroupcode: '',
    riproductgroupname: '',
    description: '',
    status: 'ACTV',
}

export const INITIAL_PRODUCT_MAPPING_FORM_DATA: IProductMappingFormData = {
    id: 0,
    productid: 0,
    productname: '',
    fromeffectivedate: '',
    toeffectivedate: '',
    fromuwdate: '',
    touwdate: '',
    isNew: true,
    isEditing: false,
}
