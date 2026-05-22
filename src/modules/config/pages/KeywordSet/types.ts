/**
 * Types for KeywordSet Configuration module
 * Aligned with real backend API: GetKeywordSet, UpsertKeywordSet, DeleteKeywordSet
 */

// ============================================================================
// KeywordSet List Item (API response shape)
// ============================================================================

export interface IKeywordSetItem {
    keywordsetid: string
    keywordsetcode: string
    regcode: string | null
    companycode: string | null
    lob: string | null
    sublob: string | null
    productid: number | null
    riderid: number | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string | null
    metadata: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromversionid: number
    toversionid: number | null
    fromriderversionid: number
    toriderversionid: number | null
    keywordgroupid: string | null
    isdeleted: boolean
    // Read-only fields
    addedby?: string | null
    updatedby?: string | null
    addeddate?: string | null
    updateddate?: string | null
}

// ============================================================================
// API Request Types
// ============================================================================

export interface IKeywordSetListRequest {
    lob: string | null
    productid: number | null
    transactioncode: string | null
    calcstep: string | null
    effectivedate: string | null
    companycode: string | null
    versionid: number | null
    riderversionid: number | null
}

export interface IKeywordSetUpsertItem {
    keywordsetid?: string | null
    keywordsetcode: string
    lob: string | null
    sublob: string | null
    productid: number | null
    riderid: number | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string | null
    metadata: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromversionid: number | null
    fromriderversionid: number | null
    keywordgroupid: string | null
    isdeleted: boolean
    companycode: string | null
}

export interface IKeywordSetDeleteRequest {
    keywordsetids: string[]
    companycode: string | null
}

// ============================================================================
// Keyword Set Keywords (fetch keywords within a set)
// ============================================================================

export interface IKeywordSetKeywordsRequest {
    keywordsetcodes: string[]
    companycode: string | null
    regcode: string | null
    appcode: string | null
}

// ============================================================================
// Component Props
// ============================================================================

export interface IKeywordSetEditorProps {
    isOpen: boolean
    onClose: () => void
    editItem: IKeywordSetItem | null
    onSave: (data: IKeywordSetUpsertItem) => Promise<void>
    isSaving: boolean
}
