/** Navigation state passed when navigating to rider details page */
export interface IRiderDetailNavigationState {
    templateId: string
    templateName: string
    productId: number
    productName: string
    riderId: number
    riderName: string
    lob: string
    sublob: string
    companycode: string
}

/** Payload for getproductkeyword API */
export interface IGetProductKeywordPayload {
    productid: null
    riderid: number
    keywordgroupid: unknown[]
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    fieldsToMatch: string[]
    prodtype: string
    companycode: string
    versionid: null
}

/** Single keyword item from getproductkeyword API response */
export interface IRiderKeywordItem {
    keywordid: string
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype: string
    lob: string
    sublob: string
    productid: number
    riderid: string | null
    transactioncode: string
    calcstep: string
    parentkeyword: string | null
    keysequence: number | null
    defaultvalue: string
    ismandatory: boolean
    inputoroutput: string
    [key: string]: unknown
}
