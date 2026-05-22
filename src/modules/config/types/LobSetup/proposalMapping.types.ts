// ============ KEYWORD GROUP (LOB FLOW) ============

export interface KeywordGroup {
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
}

export interface GetKeywordGroupParams {
    lob: string | null
    sublob: string | null
    companycode: string
    calcstep: string
    transactioncode: string
}

export interface SaveKeywordGroupItem {
    regcode: string
    companycode: string
    lob: string | null
    sublob: string | null
    productid: string | null
    riderid: string | null
    transactioncode: string
    calcstep: string
    prodtype: string | null
    addedby: string
    keywordgroupname: string
    keywordgroupid?: string
    metadata: string
}

export interface SaveKeywordGroupPayload {
    keywordgrouplist: SaveKeywordGroupItem[]
}

// ============ MAPPING KEYWORD GROUP (PRODUCT FLOW) ============

export interface GetMappingKeywordGroupParams {
    productid: string | null
    riderid: string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    effectivedate: string | null
    prodtype: string | null
    companycode: string
}

export interface MappingKeywordGroup {
    keywordgroupid: string
    keywordgroupname: string
    fromversionid: number | null
    [key: string]: unknown
}

export interface SaveKeywordGroupProductMappingPayload {
    productid: string
    riderid: string | null
    lob: string
    sublob: string | null
    transactioncode: string
    calcstep: string
    prodtype: string | null
    companycode: string
    keywordgroupid: string
    fromversionid: number
    param: {
        keywordgroupid: string
    }
}

// ============ DELETE KEYWORD GROUP ============

export interface DeleteKeywordGroupPayload {
    req: {
        tablename: string
        conditions: string
        databasename: string
    }
    methodname: string
    param: {
        servicecode: string
    }
}

// ============ INPUT KEYWORDS (CONFIGURE) ============

export interface GetProposalKeywordsParams {
    productid: string | null
    fieldsToMatch: string | null
    riderid: string | null
    lob: string | null
    transactioncode: string
    calcstep: string
    sublob: string | null
    prodtype: string | null
    companycode: string
    versionid: string | null
    keywordsection: string | null
    keywordgroupid: string[]
    isdependacy: boolean
    keyword: string | null
}

export interface ProposalKeyword {
    keyword: string
    keywordname: string
    keywordsection: string | null
    keywordtype: string | null
    [key: string]: unknown
}
