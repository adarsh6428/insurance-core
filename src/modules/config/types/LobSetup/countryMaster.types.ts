/**
 * Country master record from the countrymaster table in commonconfig database.
 */
export interface ICountryMasterRecord {
    id: number
    countryname: string
    countrycode: string
    isdeleted?: boolean
    regcode?: string
    metadata?: unknown
    rownum?: number
}

/**
 * API response structure for country master CRUD operations.
 */
export interface ICountryMasterApiResponse {
    Item1?: {
        datatableresponse?: ICountryMasterRecord[]
        status?: string
    }
    response?: {
        Item1?: {
            datatableresponse?: ICountryMasterRecord[]
            status?: string
        }
    }
}

/**
 * Payload for saving/updating a country master record.
 */
export interface ICountryMasterSavePayload {
    id?: number
    countrycode: string
    countryname: string
}
