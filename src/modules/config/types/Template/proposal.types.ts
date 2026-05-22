/** Proposal item displayed in the Proposal Listing tab */
export interface IProposalListingItem {
    keywordgroupid: string
    keywordgroupname: string
    regcode: string
    companycode: string
    lob: string | null
    sublob: string | null
    productid: string | null
    riderid: string | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string | null
    addedby: string | null
    metadata: string | null
    isdefault?: boolean
    [key: string]: unknown
}

/** Single row from GetKeywordgroupTemplateProductMapping API response */
export interface IKeywordGroupTemplateProductMapRow {
    keywordgrouptemplateproductmappingid: string
    regcode: string
    companycode: string
    lob: string | null
    sublob: string | null
    productid: string | null
    riderid: string | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string | null
    keywordgroupid: string
    templateuid: string
    metadata: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    fromversionid: number | null
    toversionid: string | null
    isdeleted: boolean
    addeddate: string | null
    updateddate: string | null
    addedby: string | null
    updatedby: string | null
    [key: string]: unknown
}

/** Combined row for the Product Map table UI (product + its mapped proposal) */
export interface IProductMapTableRow {
    productid: number
    productname: string
    lob: string | null
    sublob: string | null
    mappedKeywordGroupId: string
}

/** Navigation state passed when clicking a Proposal template row */
export interface IProposalDetailNavigationState {
    templateuid: string
    templatename: string
    groupCode: string
}
