/**
 * API Config Types
 * Types for API List and API Groups pages
 */

import type { UseFieldArrayReturn } from 'react-hook-form'
import type { AddApiFormData } from '../../pages/APIconfig/schemas/addApi.schema'

// ============================================================================
// Request Params
// ============================================================================

export interface ApiListingParams {
    productid: string | number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    effectivedate: string | null
    versionid: number
    apipurpose: string | null
    companycode: string
    filterparam: {
        noofrecord: number
    }
    inforequired?: {
        GROUPDETAILS: string
    }
}

/** Shared params for both API List and API Groups queries */
export interface ApiParams {
    productid: string | number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    effectivedate: string | null
    versionid: number
    apipurpose: string | null
    companycode: string
    filterparam: { noofrecord: number }
}

// ============================================================================
// API List Response
// ============================================================================

export interface ApiListItem {
    id: string
    apiname: string
    apicode: string
    lob: string
    sublob: string
    transactioncode: string
    productid: number
    apipurpose: string
    sequenceno: number
    [key: string]: unknown
}

// ============================================================================
// API Groups Response
// ============================================================================

/** Raw flat item returned by the backend when GROUPDETAILS is requested */
export interface ApiGroupRawItem {
    id: string
    apiname: string
    apicode: string
    lob: string
    sublob: string
    transactioncode: string
    productid: string
    sequenceno: number
    groupname: string
    apigroupid: string
    status: string
    [key: string]: unknown
}

/** Grouped structure used by the UI (derived from raw items) */
export interface ApiGroupItem {
    groupname: string
    apigroupid: string
    status: string
    apicount: number
    apis: ApiGroupApiItem[]
}

export interface ApiGroupApiItem {
    id: string
    apiname: string
    apicode: string
    lob: string
    sublob: string
    transactioncode: string
    productid: string
    sequenceno: number
    apicallsequence: number
    [key: string]: unknown
}

// ============================================================================
// API Mapping
// ============================================================================

export interface ApiMappingRow {
    id: string
    keyname: string
    keyvalue: string
    keydatatype: string
    jsontype?: string
    condition: string
    isapplicable: boolean
    skipsaving?: boolean
    sequenceno: number
    replacetype?: string
}

export interface MapPropertyRow {
    id: string
    keyname: string
    keyvalue: string
    replacetype: string
    keydatatype: string
    condition: string
    appendtype: string
    isapplicable: boolean
    sequenceno: number
}

// ============================================================================
// API Mapping Request/Response
// ============================================================================

export type MappingType = 'Header' | 'List' | 'Property' | 'Output'

export interface ApiMappingRequestParams {
    productcode: string
    apicode: string
    mappingtype: MappingType
    jsonuploadid: string
    companycode: string
    param: {
        mappingType: MappingType
    }
}

// ============================================================================
// Suggested Key (Key Value dropdown)
// ============================================================================

export interface SuggestedKeyParams {
    productid: string | null
    apicode: string
    mappingtype: MappingType
    lob: string
    sublob: string
    transactioncode: string
}

export interface SuggestedKeyItem {
    key: string
}

// ============================================================================
// Master Options (GetFieldValueCodeMasters response)
// ============================================================================

export interface ApiConfigMasterValidOption {
    code: string
    display: string
    keyword?: string
    description?: string
    keywordtype?: string
    keyworddatatype?: string
    type?: string
    datatype?: string
    [key: string]: unknown
}

export interface ApiConfigMasterOption {
    mastertypecode: string
    validoptions: ApiConfigMasterValidOption[]
}

// ============================================================================
// Save Mapping Payload
// ============================================================================

export interface ApiMappingSaveRequestItem {
    productid: string | null
    apicode: string
    keyname?: string
    keyvalue?: string
    condition: string | null
    parentkeyname: string
    parentobjectname: string
    jsontype?: string
    bodytype: string
    requesttype: string
    addedby: string | null
    mappingtype: MappingType
    rowaddedbyuser: boolean
    isapplicable: boolean
    sequenceno: number
    keydatatype?: string
    servicecode: string
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    effectivedate: string | null
    versionid: number
    jsonuploadid: string
    regcode: string
    updatedby: string
    isdeleted: boolean
    replacetype?: string
    appendtype?: string
    skipsaving?: boolean
}

export interface ApiMappingSavePayload {
    companycode: string
    request: ApiMappingSaveRequestItem[]
}

// ============================================================================
// Route State
// ============================================================================

export interface ApiConfigRouteState {
    productid: string
    lob: string
    sublob: string
    transactioncode: string
    companycode: string
    versionid: number
    apipurpose: string
}

export interface ApiMappingRouteState {
    apicode: string
    apiname: string
    jsonuploadid: string
    productcode: string
}

// ============================================================================
// Partner Mapping
// ============================================================================

export interface PartnerMappingRow {
    id: string
    keyname: string
    keyvalue: string
    partnervalue: string
    sequenceno: number
}

export interface PartnerMappingRouteState {
    apicode: string
    apiname: string
    companycode: string
    jsonuploadid: string
}

export interface PartnerMappingSaveItem {
    id: string | null
    keyname: string
    keyvalue: string
    partnervalue: string
    addedby: string
    apicode: string
    jsonuploadid: string
}

export interface PartnerMappingSavePayload {
    partnervaluelist: PartnerMappingSaveItem[]
}

// ============================================================================
// General Details Step
// ============================================================================

export interface GeneralDetailsStepProps {
    endpointFields: UseFieldArrayReturn<AddApiFormData, 'endpoints'>
    encryptionFields: UseFieldArrayReturn<AddApiFormData, 'encryptionRows'>
    onAddEndpoint: () => void
    onRemoveEndpoint: (index: number) => void
    onAddEncryptionRow: () => void
    onRemoveEncryptionRow: (index: number) => void
}

// ============================================================================
// Add API Side Panel
// ============================================================================

export type AddApiPanelMode = 'add' | 'edit'

export interface AddApiSidePanelProps {
    isOpen: boolean
    onClose: () => void
    editingApi?: ApiListItem | null
    panelMode?: AddApiPanelMode
}

// ============================================================================
// Add API Page
// ============================================================================

export interface AddApiRouteState {
    editingApi?: ApiListItem | null
    panelMode?: 'add' | 'edit'
}

// ============================================================================
// Data Sources
// ============================================================================

export interface DataSourceItem {
    id: string
    name: string
    type: string | null
    sampleReqJson: string
    config: string
    [key: string]: unknown
}

export interface DataSourcesStepProps {
    t: (key: string, fallback: string) => string
    apicode: string
    allDataSources: DataSourceItem[]
    activeDataSources: DataSourceItem[]
    searchTerm: string
    onSearchChange: (value: string) => void
    activeTab: string
    onActiveTabChange: (tab: string) => void
}

// ============================================================================
// Add Code Modal
// ============================================================================

export interface AddCodeFormData {
    apiName: string
    apiCode: string
    apiCategory: string
}

// ============================================================================
// Mapping Table Config
// ============================================================================

export type OptionMap = Record<string, { value: string; label: string }[]>

export type BaseRow = { id: string }

export type MappingColumnDef = {
    key: string
    header: string
    cellType: 'input' | 'select' | 'creatable-select' | 'switch'
    optionsKey?:
        | 'typeOptions'
        | 'keyValueOptions'
        | 'replaceTypeOptions'
        | 'dataTypeOptions'
        | 'jsonTypeOptions'
        | 'appendTypeOptions'
    placeholder?: string
    width?: string
    minWidth?: string
    dropdownMinWidth?: number
}

export type TabConfig = {
    columns: MappingColumnDef[]
    enableDragDrop: boolean
    actionsType: 'default' | 'property'
}

// ============================================================================
// Editable Config Table
// ============================================================================

export interface EditableColumnOption {
    value: string
    label: string
}

export interface EditableColumn {
    key: string
    header: string
    type: 'input' | 'select' | 'textarea'
    placeholder?: string
    options?: EditableColumnOption[]
    minWidth?: string
    multiSelect?: boolean
    searchable?: boolean
}

export interface EditableConfigTableProps {
    columns: EditableColumn[]
    rows: Record<string, string>[]
    onFieldChange: (id: string, field: string, value: string) => void
    onAddRow: () => string
    onDeleteRow: (id: string) => void
    onSaveRow?: (id: string) => Promise<void> | void
    onDiscardRow?: (id: string) => void
    stickyHeader?: boolean
    hideAddButton?: boolean
}

// ============================================================================
// Encryption Master
// ============================================================================

export interface EncryptionMasterRow {
    encruuid: string
    encrcode: string
    encrmethod: string
    encrparam: string
    regcode?: string
    companycode?: string
    metadata?: unknown
    [key: string]: unknown
}

// ============================================================================
// Data Source Tab Type
// ============================================================================

export type DataSourceTabType = 'ACTIVEDATASOURCE' | 'ALLDATASOURCE'

// ============================================================================
// Save Group Payload
// ============================================================================

export interface SaveGroupPayload {
    apigroupid?: string
    groupname: string | null
    groupcodetype: string
    stepcode: string | null
    stepname: string | null
    productid: string | number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    addedby: string
    stepapimaprequests: Array<{
        apicode: string
        jsonuploadid: string
        apicallsequence?: number
    }>
    companycode: string
}

// ============================================================================
// Save Sequence Payload
// ============================================================================

/** Payload for saving reordered sequence only */
export interface SaveSequencePayload {
    apigroupid: string
    groupname: string
    addedby: string
    companycode: string
    stepapimaprequests: Array<{
        apicode: string
        apicallsequence: number
        jsonuploadid: string
    }>
}

// ============================================================================
// Group Detail Response
// ============================================================================

/**
 * Response shape from GetApiListingDetails when called with apigroupid
 */
export interface GroupDetailResponse {
    groupname: string
    groupcodetype: string | null
    stepcode: string | null
    stepname: string | null
    productid: string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    addedby: string | null
    companycode: string | null
    stepapimaprequests: Array<{
        stepengid: number
        apicode: string
        apitype: string | null
        apicallsequence: number
        apidependency: string | null
        jsonuploadid: string
        filterdataquery: string | null
    }>
}

// ============================================================================
// Add Group Panel
// ============================================================================

export interface AddGroupFormData {
    groupName: string
    groupCode: 'STANDARD' | 'CUSTOM'
    groupMasters: string
    apiLevel: string
    stepCode: string
    stepName: string
    lob: string
    sublob: string
    transactionCode: string
    productId: string
}

export interface EditingGroupApiMap {
    apicode: string
    jsonuploadid: string
    apicallsequence: number
}

export interface EditingGroup {
    groupname: string
    apigroupid: string
    stepcode?: string | null
    stepname?: string | null
    lob?: string | null
    sublob?: string | null
    transactioncode?: string | null
    productid?: string | number | null
    stepapimaprequests?: EditingGroupApiMap[]
}

export interface AddGroupPanelProps {
    isOpen: boolean
    onClose: () => void
    onSave?: (data: AddGroupFormData) => void
    /** When provided, opens with group details pre-filled */
    editingGroup?: EditingGroup | null
    /** 'add' = new group, 'addApi' = add API to existing group (rules step), 'edit' = edit group (basic step) */
    mode?: 'add' | 'addApi' | 'edit'
}

// ============================================================================
// Save New API
// ============================================================================

export interface SaveNewApiRequestDetail {
    apiurl: string | null
    apiinvokemethodname: string | null
    apienvironment: string | null
    servicecode: string | null
    requestdetaildeleted: boolean
}

export interface SaveNewApiEncryptionDetail {
    environment: string | null
    reqencrcode: string | null
    respencrcode: string | null
    reqencrprop: string | null
    respencrprop: string | null
    apilog: string | null
    reqencrflag: string | null
    resencrflag: string | null
}

export interface SaveNewApiPayload {
    moduleapicode: string
    apiname: string
    module: string | null
    moduleformcode: string | null
    isdeleted: boolean
    requestdetail: SaveNewApiRequestDetail[]
    jsonrequest: {
        apirequest: string | null
        bodytype: string
        sampleresponse: string | null
        apilogfilterdataquery: string | null
        dependentapi: string | null
        apilog: string | null
        metadict: {
            samplejsonresponse: string | null
        }
        encrdetails: string | null
    }
    apiheaders: string
    requiredparams: string
    regcode: string
    addedby: string
    updatedby: string
    productid: string | number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    apipurpose: string
    apicategory: string
    apilevel: string
    companycode: string
    existingcompanycode: string
    effectivedate: string
}

export interface UpdateApiPayload extends SaveNewApiPayload {
    id: string
    rider: number
    requestdetail: Array<SaveNewApiRequestDetail & { requestdetailid?: number }>
}

// ============================================================================
// Manage Environments Side Panel
// ============================================================================

export interface ApiServiceMasterRow {
    id: number
    servicecode: string
    servicename: string
    apienvironment: string
    serviceurldomain: string
    serviceapikey: string
    addedby: string
    updatedby: string
    isdeleted: boolean
    regcode: string
    companycode: string
    [key: string]: unknown
}

export interface ManageEnvironmentsSidePanelProps {
    isOpen: boolean
    onClose: () => void
}

export interface AddNewEnvironmentPanelProps {
    isOpen: boolean
    onClose: () => void
}

// ============================================================================
// API Master (Manage Code)
// ============================================================================

export interface ApiMasterRow {
    id: number
    apicode: string
    apiname: string
    apipurpose: string
    apicategory: string
    companycode: string
    addedby: string
    updatedby: string
    isdeleted: boolean
    regcode: string
    [key: string]: unknown
}

// ============================================================================
// Side Panel Props
// ============================================================================

export interface EncryptionDetailsSidePanelProps {
    isOpen: boolean
    onClose: () => void
}

export interface ManageCodeSidePanelProps {
    isOpen: boolean
    onClose: () => void
}
