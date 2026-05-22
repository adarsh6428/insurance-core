export interface StateOption {
    rownum: number
    id: number
    statecode: string
    statename: string
    countrycode: string
    regcode: string
    metadata?: string | null
}

export interface CityOption {
    rownum: number
    id: number
    citycode: string
    cityname: string
    statecode: string
    countrycode: string
    regcode: string
    metadata?: string | null
    companycode?: string
}

export interface StateMasterItem {
    mastertypecode: string
    validoptions: StateOption[]
}

export interface StateMasterResponse {
    data: StateMasterItem[]
}

export interface CityMasterItem {
    mastertypecode: string
    validoptions: CityOption[]
}

export interface CityMasterResponse {
    data: CityMasterItem[]
}

export interface IGeography {
    id?: string
    name: string
    code: string
    type: string
    isActive: boolean
    isDeleted?: boolean
    loadingFactor?: number
    serviceTax?: number
}

export interface GeographyApiResponse {
    status?: string | Record<string, string>
    message?: string | Record<string, string>
    transformedData?: IGeography[]
    Item1?: {
        status?: string
        datatableresponse?: GeographyDataItem[]
        [key: string]: unknown
    }
    [key: string]: unknown
}

export interface GeographyPayload {
    productid: string
    riderid: string | null
    companycode: string
    productZoneList: Array<{
        pincode: number
        geography: string
        addeddate: string
        updateddate: string
        addedby: string
        updatedby: string
        regcode: string
        statecode: string
        citycode: string
        id?: string
    }>
    skipAppCode?: boolean
}

export interface GeographyDataItem {
    id?: string
    geography?: string
    name?: string
    statecode?: string
    code?: string
    citycode?: string
    type?: string
    isActive?: boolean
    pincode?: string | number
    serviceTax?: number | string
    [key: string]: unknown
}
export interface GeographyUploadModalProps {
    isOpen: boolean
    onClose: () => void
    onUpload?: (file: File) => void
}
