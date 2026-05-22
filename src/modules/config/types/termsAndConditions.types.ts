/**
 * Terms & Conditions Config Types
 * Type definitions for T&C master configuration admin
 */

import type { TermType } from '@/types/TermsAndConditions.types'

/** Re-export from shared types — single source of truth */
export type { TermType }

/** Response from GetTermAndConditionMaster - matches backend termconditionmasterresponse */
export interface ITermConditionMasterResponse {
    termsconditionid: number
    termcode: string | null
    termtype: string | null
    lob: string | null
    sublob: string | null
    productid: number | null
    riderid: number | null
    coveragecode: string | null
    coveragename: string | null
    category1: string | null
    category2: string | null
    category3: string | null
    category4: string | null
    category5: string | null
    description1: string | null
    description2: string | null
    description3: string | null
    description4: string | null
    description5: string | null
    mandatoryflag: string | null
    dependenttermcode: string | null
    dependenttype: string | null
    rulecondition: string | null
    termversion: number | null
    metadata: string | null
    displayorder: number | null
    visibletoroles: string | null
    editablebyroles: string | null
    defaultselectedbyroles: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromversionid: number | null
    toversionid: number | null
    regcode: string | null
    companycode: string | null
    // Computed role-based flags
    isvisible: boolean
    iseditable: boolean
    isdefaultselected: boolean
}

/** Request item for SaveUpdateTermAndConditionMaster - matches backend termconditionmasteritem */
export interface ITermConditionMasterItem {
    termsconditionid?: number | null
    termcode?: string | null
    termtype?: string | null
    lob?: string | null
    sublob?: string | null
    productid?: number | null
    riderid?: number | null
    coveragecode?: string | null
    category1?: string | null
    category2?: string | null
    category3?: string | null
    category4?: string | null
    category5?: string | null
    description1?: string | null
    description2?: string | null
    description3?: string | null
    description4?: string | null
    description5?: string | null
    mandatoryflag?: string | null
    dependenttermcode?: string | null
    dependenttype?: string | null
    rulecondition?: string | null
    termversion?: number | null
    metadata?: string | null
    displayorder?: number | null
    visibletoroles?: string | null
    editablebyroles?: string | null
    defaultselectedbyroles?: string | null
    fromeffectivedate?: string | null
    toeffectivedate?: string | null
    fromversionid?: number | null
    toversionid?: number | null
    isvisible?: boolean | null
    iseditable?: boolean | null
    isdefaultselected?: boolean | null
    regcode?: string | null
    companycode?: string | null
    addedby?: string | null
    updatedby?: string | null
    isdeleted?: boolean
}

/** Request payload for SaveUpdateTermAndConditionMaster */
export interface ISaveTermConditionMasterRequest {
    termconditionlist: ITermConditionMasterItem[]
}

/** Parameters for fetching T&C master list */
export interface IGetTermConditionMasterParams {
    productid?: number
    lob?: string
    sublob?: string
    rolecode?: string
}

// ============================================================================
// Component Props Types
// ============================================================================

export interface ITermRowProps {
    item: ITermConditionMasterResponse
    onEdit: () => void
    onDelete: () => void
}

export interface IDeleteConfirmProps {
    item: ITermConditionMasterResponse
    isPending: boolean
    onConfirm: () => void
    onCancel: () => void
}

export interface ITermsAndConditionsEditorProps {
    isOpen: boolean
    onClose: () => void
    onSave: () => void
    editItem?: ITermConditionMasterResponse | null
    defaultLob?: string
    defaultSublob?: string
    defaultProductId?: number
    defaultTermType?: TermType
}
