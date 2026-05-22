export interface IRelationship {
    id: string
    isApplicable: boolean
    relationshipName: string
    keywordValue: string
    crossRelationship: string[]
    coverageType: string[]
    category: string
    gender: string
    keywordvalueid?: string
}

export interface RelationshipOption {
    value: string
    label: string
}

export interface IMasterRelationshipItem {
    id: number
    keyword: string
    keyworddisplay: string
    keywordvalue: string
    status: string
    metadata: string | null
    companycode: string
    defaultselected: boolean
    isdeleted: boolean
    [key: string]: unknown
}

export interface IMasterRelationshipResponse {
    statusCode: number
    statusMsg: string
    response: IMasterRelationshipItem[]
}

export interface IProductRelationshipItem {
    rownum?: number
    lob: string | null
    sublob: string | null
    productid: number
    riderid: string | null
    transactioncode: string
    calcstep: string
    keyword: string
    keyworddisplay: string
    keywordvalue: string
    defaultselected: boolean
    metadata: string | null
    regcode: string
    companycode: string
    prodtype: string
    fromversionid: number
    keywordvalueid: string
    [key: string]: unknown
}

export interface IProductRelationshipCRUDResponse {
    Item1?: {
        datatableresponse?: IProductRelationshipItem[]
        [key: string]: unknown
    }
    [key: string]: unknown
}

export interface IProductKeywordConfigResponse {
    statusCode: number
    statusMsg: string
    response: IProductRelationshipItem[]
}

export interface IRelationshipMetadata {
    GENDER?: string
    CATEGORY?: string
    gender?: string
    category?: string
    coveragetype?: string
    crossrelationship?: string
    lob?: string
    sublob?: string
}

export interface IFieldValueCodeOption {
    rownum?: number
    id: number
    keyword: string
    keyworddisplay: string
    keywordvalue: string
    status: string
    metadata: string | null
    regcode: string
    companycode: string
    defaultselected: boolean
    [key: string]: unknown
}

export interface IFieldValueCodeResponse {
    statusCode: number
    statusMsg: string
    response: {
        fieldvaluecoderesponse: Array<{
            mastertypecode: string
            validoptions: IFieldValueCodeOption[]
            [key: string]: unknown
        }>
        [key: string]: unknown
    }
}
