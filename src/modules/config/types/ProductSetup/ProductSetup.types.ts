import type { SelectedConfig } from '@/store/authStore'

/**
 * Core Product Master record
 */
export interface ProductMaster {
    productid: number
    producttype: 'PRODUCT' | 'RIDER' | 'COMBO'
    productname: string
    productcode: string
    lobcode: string
    lobname: string
    sublobcode: string
    sublobname: string
    uin: string | null
    version: number
    effectivedate: string
    expirydate: string | null
    islocked: boolean
    status: 'ACTV' | 'INACTV'
    description: string | null
    imageurl: string | null
    iskypapplicable: boolean
    iscisapplicable: boolean
    ispasaapplicable: boolean
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    lob?: string
    sublob?: string
    prodtype?: string // Backward compatibility
}

export interface ProductListParams {
    page: number
    pageSize: number
    productType?: 'PRODUCT' | 'RIDER' | 'COMBO'
    lobCode?: string
    status?: string
    searchText?: string
    sortBy?: string
    sortDirection?: 'ASC' | 'DESC'
    insurerCode?: string
}

export interface ProductVersion {
    versionid: number
    productid: number
    version: number
    effectivedate: string
    expirydate: string | null
    status: string
    addedby: string
    addeddate: string
}

export interface SaveProductData {
    producttype: string
    productname: string
    productcode?: string
    lobcode: string
    sublobcode: string
    uin?: string
    version?: number
    effectivedate: string
    expirydate?: string
    islocked: boolean
    description?: string
    imageurl?: string
    iskypapplicable: boolean
    iscisapplicable: boolean
    ispasaapplicable: boolean
}

/**
 * Props for the AddNewProductModal component
 */
export interface AddNewProductModalProps {
    /** Whether the modal is open and visible */
    isOpen: boolean
    /** Callback to close the modal */
    onClose: () => void
    /** Drives labels: 'PRODUCT' | 'RIDER' | 'COMBO'. Default is 'PRODUCT' */
    productType?: string
}

/**
 * Tabs available in the Product Setup Modal
 */
export type AddNewProductModalTab = 'create' | 'copy'

/**
 * Form state for creating a new product
 */
export interface ProductCreateForm {
    productname: string
    productid: string | number
    lob: string
    sublob: string
    description: string
    effectivefromdate: string
    effectivetilldate: string
    imageurl: string
    url: string
    islocked: boolean
    status: string
    metadata: string
}

/**
 * Error state for the product creation form
 */
export type ProductCreateErrors = Partial<
    Record<keyof ProductCreateForm, string>
>

/**
 * Standard option format for selects
 */
export interface ProductOption {
    value: string
    label: string
}

/**
 * Raw option from the field master API
 */
export interface FieldMasterOption {
    code: string
    display: string
}

/**
 * Response item from the field master API
 */
export interface FieldMasterResponseItem {
    mastertypecode: string
    validoptions: FieldMasterOption[]
}

/**
 * Props for the useLobSubLobFieldMasters hook
 */
export interface UseLobSubLobFieldMastersProps {
    selectedConfig: SelectedConfig
    selectedLob: string | null
}

/**
 * Return type for the useLobSubLobFieldMasters hook
 */
export interface UseLobSubLobFieldMastersReturn {
    fieldMastersData: FieldMasterResponseItem[] | undefined
    lobOptions: ProductOption[]
    sublobOptions: ProductOption[]
    lobsLoading: boolean
    isError: boolean
}

/**
 * Payload for the save product API
 */
export interface SaveProductPayload {
    productid: number | string | null
    riderid?: number | string | null
    productname: string | null
    ridername: string | null
    lob: string
    sublob: string
    prodtype: string
    companycode: string
    regcode: string | null
    shortform?: string | null
    productuin?: string | null
    description?: string | null
    effectivefromdate?: string | null
    effectivetilldate?: string | null
    imageurl?: string | null
    url?: string | null
    islocked?: boolean | null
    status?: string | null
    metadata?: string | null
    appcode?: string
}

/**
 * Product Version Detail from GetAllProductConfig API
 */
/** Shape of each item inside the envstatus array from the API */
export interface ProductVersionEnvStatusRecord {
    env: string
    status: string
    startdate?: string | null
    todate?: string | null
}

export interface ProductVersionDetail {
    /** Internal DB row id — not shown in UI but used when updating */
    id?: number | null
    versionid: number
    versionchangetype: string
    uin: string | null
    fromeffectivedate: string
    toeffectivedate: string | null
    versionstatus: string
    /** Can be an empty array, array of env-name strings, or array of envstatus objects */
    envstatus: Array<string | ProductVersionEnvStatusRecord>
    metadata: string | null
}

/**
 * Response item from GetAllProductConfig (PRODUCTVERSION inforequired)
 */
export interface ProductAllConfigResponse {
    productid: number
    productname: string
    productversion: ProductVersionDetail[]
}

// ── Add New Version Types ─────────────────────────────────────────────────────

/** Yes / No segmented control value */
export type YesNoOption = 'yes' | 'no'

/** Environment endpoint status */
export type EnvEndpointStatus = 'active' | 'disabled'

/** Single environment endpoint entry */
export interface EnvEndpointRow {
    environment: string
    startfrom: string
    endby: string
    status: EnvEndpointStatus
}

/** Props for the AddNewVersion slide panel */
export interface AddNewVersionProps {
    /** Whether the slide panel is open */
    isOpen: boolean
    /** Callback to close the panel */
    onClose: () => void
    /** Product ID this version belongs to */
    productId?: number
    /** Pre-filled read-only version ID (e.g. "10.200") — kept for backward compat */
    currentVersionId?: string
    /** Existing version data for pre-population (edit mode) */
    existingVersion?: ProductVersionDetail | null
    /** Callback invoked after a successful save to trigger parent refetch */
    onSaveSuccess?: () => void
}

/** Single environment status entry for SaveProductVersion API */
export interface ProductVersionEnvStatus {
    env: string
    status: string
    startdate: string | null
    todate: string | null
}

/** Single version item in the SaveProductVersion request body */
export interface SaveProductVersionItem {
    /** Internal DB id — hidden from UI, passed when updating an existing record */
    id?: number | null
    productid: number
    versionid: number
    versionchangetype: string
    uin: string | null
    fromeffectivedate: string
    toeffectivedate?: string | null
    status: string
    /** API requires envstatus to be sent as a JSON-stringified string, not a raw array */
    envstatus: string | null
    metadata?: string | null
    addedby: string
    updatedby?: string | null
}

/** Request payload for the SaveProductVersion API */
export interface SaveProductVersionPayload {
    productversionlist: SaveProductVersionItem[]
    companycode: string
    appcode?: string
}

/** State / geography option used in the geography select */
export interface StateOption {
    value: string
    label: string
}

/**
 * Interface for API Errors returned by the apiClient
 */
export interface BaseApiError {
    message: string
    response?: {
        data?: {
            statusMsg?: string
            statusCode?: number
            message?:
                | string
                | Array<{ key: string; value: string; type: string }>
        }
        status: number
    }
    apiMessages?: Array<{ key: string; value: string; type: string }>
    statusCode?: number
}
