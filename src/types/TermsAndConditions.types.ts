/**
 * Terms data structure for storing in formData (controlled pattern)
 * This is the single source of truth for terms selections in wizard flow
 */
export interface TermsData {
    sections: TermSection[]
    /** Existing termsconditionid from saved data (for updates) */
    existingTermsConditionId?: string | null
    /** Whether data has been loaded from API */
    isLoaded?: boolean
}

export interface TermsAndConditionsProps {
    /** LOB filter */
    lob?: string
    /** SubLOB filter */
    sublob?: string
    /** Product ID filter */
    productId?: number
    /** Quotation ID - if not provided, reads from sessionStorage */
    quotationId?: string
    /** Read-only mode - disables add, edit, save actions */
    readOnly?: boolean
    /** Whether user can create new items (UW/HOUW/ADMIN only) - defaults to true */
    canCreate?: boolean
    /** Whether to show the save button - defaults to true */
    showSaveButton?: boolean
    /**
     * Controlled mode: Current terms data (from formData)
     * When provided, component becomes controlled and uses this as source of truth
     */
    value?: TermsData
    /**
     * Controlled mode: Called when terms data changes
     * Parent should store this in formData
     */
    onChange?: (data: TermsData) => void
}

export interface TermItem {
    termsconditionid: string
    description1: string
    isdefaultselected: boolean
    isvisible: boolean
    isEditable: boolean
    termcode: string
    coveragecode: string
    coveragename?: string
    termcategory?: string
}

export interface TermsCardProps {
    title: string
    items: TermItem[]
    onChange: (id: string) => void
    onAdd: (item: TermItem) => void
}

export interface TermsAndConditionsAddNewProps {
    isOpen: boolean
    onClose: () => void
    title: string
    onAdd: (item: TermItem) => void
    items: TermItem[]
}

export interface NewItemState {
    title: string
}

export type TermType = 'CLAUSE' | 'WARRANTY' | 'EXCLUSION'
export interface RawTermItem {
    termsconditionid: string
    description1: string
    isdefaultselected?: boolean
    isEditable?: boolean
    isvisible?: boolean
    termtype?: TermType
    termcode: string
    coveragecode: string
    coveragename?: string
    termcategory?: string
    /** Comma-separated list of roles that can see this term (e.g., "UW,AGNT,BROKER,OPS") */
    visibletoroles?: string
    /** Comma-separated list of roles that can edit this term (e.g., "UW,BROKER") */
    editablebyroles?: string
    /** Comma-separated list of roles that have this term pre-selected (e.g., "BROKER,OPS") */
    defaultselectedbyroles?: string
}
export interface TermSection {
    type: TermType
    title: string
    items: TermItem[]
}

export interface UseAdditionalTermsAndConditionsOptions {
    companycode: string
    quotationid: string
    filterparam: {
        rolecode: string
    }
    userid: string
}

export interface TermJsonDetail {
    termcode: string
    coveragecode: string
    coveragename?: string
    termcategory?: string
    termsconditionid: string
    description1: string
    isdefaultselected?: boolean
    isvisible?: boolean
}

export interface TermJsonItem {
    termtype: TermType
    termdetails: TermJsonDetail[]
    termjson: string
}

export interface AdditionalTermsResponse {
    termsconditionid: string
    quotationid: string
    termjson: string
}

export interface TermDetail {
    termcode: string
    termcategory: string
    coveragecode: string
    coveragename?: string
    isdefaultselected: boolean
    isvisible: boolean
    termsconditionid: string
    description1: string
}

export interface TermConditionList {
    quotationid: string
    quotationgroupid?: string
    termtype: string
    termdetails: TermDetail[]
}

/** DTO for term condition - matches quotpoltermconditiondto */
export interface TermConditionDto {
    termsconditionid?: number
    quotationid?: string
    quotationgroupid?: string | null
    policyid?: string
    memberid?: string
    coveragecode?: string
    termjson?: string
    rolecode?: string
    productid?: number
    riderid?: number
    effectivedate?: string
    addedby?: string
    updatedby?: string
}

/** Request payload for SaveQuotPolTermCondition */
export interface TermsAndConditionsSubmitForm {
    termcondition: TermConditionDto
    userid: string
    companycode?: string
}

/** Response from SaveQuotPolTermCondition */
export interface SaveTermConditionResponse {
    termsconditionid: number
    quotationid?: string
    quotationgroupid?: string
    policyid?: string
    effectivedate?: string
    isnewrecord: boolean
}
