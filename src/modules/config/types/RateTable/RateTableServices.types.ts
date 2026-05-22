// ============================================================================
// Types
// ============================================================================

import type { RateTableConfig, RateTableDependency } from '..'

import type { MasterValidOption } from './SelectTemplateStep.types'

export interface GetRateTablesParams {
    productId: number
    version?: number
    status?: string
}

export interface RateTableWithDependencies extends RateTableConfig {
    dependencies?: RateTableDependency[]
}

export interface SaveRateTableData {
    ratetablename: string
    fromeffectivedate: string
    toeffectivedate?: string
    ismaxmatch: boolean
    istemplate: boolean
}

export interface SaveRateTableDependencyData {
    keyword: string
    comparer: string
    datatype: string
    filterorfetch: 'FETCH' | 'FILTER'
    validationratetype: string
    inputorcustom?: string
    ismandatory: boolean
    isnullable?: boolean
    sequence?: number
    priorityscore?: number
    prioritysequence?: number
    ratetabledependencyuid?: string
    editableby?: string | null
}

export interface RateTableTemplate {
    templateid: number
    templatename: string
    description?: string
    dependencies: RateTableDependency[]
}

export interface MasterOption {
    mastertypecode: string
    validoptions: MasterValidOption[]
}

export interface CreateUploadTemplateParams {
    productid: number | string | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    effectivedate: string | null
    prodtype: string | null
    companycode: string
    versionid: string | null
    uploadtypecode: string
    uploadtemplatecode: string
    typeuid: string
}

export interface UpdateSequenceItem {
    fkratetabletypeuid: string
    ratetabledependencyuid: string
    colindex: number
    companycode: string
}

// ============================================================================
// Rate Table Validation Flow Types
// ============================================================================

export interface ValidateFileResponse {
    statusCode: number
    statusMsg: string
    message: Array<{ key: string; value: string; type?: string }>
    response: string
}

export interface UploadFileResponse {
    statusCode: number
    statusMsg: string
    message: Array<{ key: string; value: string; type?: string }>
    response: {
        response: {
            ratetabletypeuid: string
            ratetabledetailsuid: string
            totalrowsuploaded: number
            existingrowscount: number
            duplicaterowscount: number
            duplicateentries: string[]
            rowsadded: number
            rowsskipped: number
        }
    }
}

export interface CheckUploadStatusResponse {
    statusCode: number
    statusMsg: string
    message: Array<{ key: string; value: string; type?: string }>
    response: {
        status: string
        totalrecorduploaded?: number
        successfulrecorduploaded?: number
        failedrecorduploaded?: number
        totalrecords?: number
        successrecords?: number
        failedrecords?: number
        uploaddatabatchid?: number
    }
}

export interface RateTableValidationStatus {
    totalRecords: number
    successRecords: number
    failedRecords: number
    batchId: string
    status: string
    totalrowsuploaded?: number
    duplicaterowscount?: number
    duplicateentries?: string[]
    rowsadded?: number
    rowsskipped?: number
}

export interface UploadRateTableResponse {
    rowsProcessed: number
    message: string
    totalrowsuploaded?: number
    duplicateentries?: string[]
    duplicaterowscount?: number
}

export type UploadValidationPhase =
    | 'idle'
    | 'uploading'
    | 'validating'
    | 'checking'
    | 'stats'
    | 'saved'
    | 'error'

export interface SplitRow {
    id: string
    parameter: string
    condition: string
}

// ============================================================================
// Split Data Save Types
// ============================================================================

export interface SplitLogic {
    seq: number
    condition: string
    ratetabledependencyuid: string
}

export interface SaveSplitDataInput {
    ratetabletypeuid: string | null
    ratetabledetailuid: string | null
    spliton: SplitLogic[]
    addedby?: string
    isdelete?: boolean
}

export interface SplitSaveResult {
    message: string
    savedSplits: SplitRow[]
    apiResponse?: unknown
}

// ============================================================================
// Save Rate Table Detail (Edit Applicability / Copy with new effective date)
// ============================================================================

// ============================================================================
// Browse Templates Types (GetAvailableRateTables & GetAvailableRateTableTemplates)
// ============================================================================

export interface AvailableRateTable {
    validationratetype: string
    ratetabletypedescription: string | null
    ratetabletypeuid: string
    ratetabledetailuid: string | null
    productid: number | null
    riderid: number | null
    templatecount: number | null
    ratetabletypeuidlist: string[]
    template: string | null
    status: string | null
    ratefiltertype: string | null
    editableby: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
}

export interface AvailableRateTableTemplateKeyword {
    name: string
}

export interface AvailableRateTableTemplate {
    title: string
    ratetabletypeuid: string
    Data: AvailableRateTableTemplateKeyword[]
}

export interface SaveRateTableDetailParams {
    productid: number | string | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    ratetype: string
    versionid: string | null
    prodtype: string | null
    companycode: string
    ratetabledetailuid: string
    fromEffectiveDate: string
    toEffectiveDate: string | null
    updatetype: 'update' | 'copy'
    param: {
        ratetabledetailuid: string
        fromEffectiveDate: string
        toEffectiveDate: string | null
        ratetype: string
        updatetype: 'update' | 'copy'
    }
}
