/**
 * State master record from the statemaster table in commonconfig database.
 */
export interface IStateMasterRecord {
    id: number
    statename: string
    statecode: string
    countrycode: string
    isdeleted?: boolean
    regcode?: string
    metadata?: unknown
    rownum?: number
}

/**
 * API response structure for state master CRUD operations.
 * The response can be nested at multiple paths depending on the API layer.
 */
export interface IStateMasterApiResponse {
    Item1?: {
        datatableresponse?: IStateMasterRecord[]
        status?: string
    }
    response?: {
        Item1?: {
            datatableresponse?: IStateMasterRecord[]
            status?: string
        }
    }
}

/**
 * Payload for saving/updating a state master record via CommonCRUDOperation.
 */
export interface IStateMasterSavePayload {
    id?: number
    statecode: string | null
    statename: string | null
    countrycode: string | null
}

/**
 * Country option for dropdown selection.
 */
export interface ICountryOption {
    value: string
    label: string
}
