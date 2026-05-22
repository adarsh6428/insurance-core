export interface ISourceMasterPayload {
    templatetypecode?: string | null
    productid?: number | null
    appliedbyregcode?: string
    appcode?: string
    referencetype?: string
    companycode?: string
    param?: {
        REGCODE?: string
        productid?: number | null
        [key: string]: unknown
    }
    [key: string]: unknown
}

export interface ISourceDynamicColumnPayload {
    appcode: string
    appliedbyregcode: string
    referencetype: string
    companycode: string
}

/** Each row in rowsdata is a dynamic key-value object */
export type TSourceRowData = Record<string, unknown>

/** API response shape for GetSourceSubSourceList */
export interface ISourceApiResponse {
    statusCode: number
    statusMsg: string
    response: {
        templatecombinationid: string
        rowsdata: TSourceRowData[]
    }
    message: unknown[]
}

export interface IInputDataSource {
    code: string
    display: string
    fieldvaluecode: string
}

export interface IFieldValueCodeMastersPayload {
    fieldvaluecode: { fieldvaluecode: string }[]
    param?: {
        companycode: string
        productid?: number
    }
}

export interface ISourceColumnDefinition {
    sourcesubsourcedependencyuid: string
    dependencykeyword: string
    keywordtype: string
    datatype: string
    ismandatory: boolean
    inputdatasource: string | null
    priorityseq: number
    priorityscore: number
    filterorfetch: string
    comparer: string
    inputoroutput: string
    sequence: number
    [key: string]: unknown
}

/** Payload for SaveSourceMaster API */
export interface ISaveSourceMasterPayload {
    sourceuid: string | null
    templatecombinationuid: string
    regcode: string
    addedby: string
    companycode: string
    isfrompartnerconfig: boolean
    columnvalues: Record<string, string | null>
    sequence?: number | null
}

/** Payload for DeleteSourceMaster API */
export interface IDeleteSourceMasterPayload {
    sourceuid: string
    companycode: string
    deletedby: string
}

/** Sub-source entity — includes dynamic columns via index signature */
export interface ISubSource {
    id: string
    name: string
    status: 'active' | 'inactive'
    seq: number
    templateName: string | null
    [key: string]: unknown
}

/** Source entity for the Journey Configuration listing page.
 *  Fields are dynamic (driven by API column definitions) via the index signature.
 *  Only fields accessed directly in components are declared explicitly. */
export interface ISource {
    id: string
    sourceName: string
    status: 'active' | 'inactive'
    templateName: string | null
    sequence: number
    [key: string]: unknown
}

/** Panel type for expandable table rows */
export type TSourcePanelType = 'params' | 'subsources' | 'hierarchy' | null

/** Template section config for SourceTemplateModal */
export interface ISectionConfig {
    key: string
    label: string
    groupCode: string
    templatetypecode?: string | null
}

/** Payload for GetTemplateMaster API */
export interface IGetTemplateMasterPayload {
    companycode: string
    fk_templategroupcode: string
    fk_templatetypecode: string | null
}

/** Single item returned by GetTemplateMaster */
export interface ITemplateMasterItem {
    templateuid: string
    templatename: string
    appcode: string
    isdeleted?: boolean
    [key: string]: unknown
}

/** Payload for SaveUpdateTemplateAssignment API */
export interface ISaveUpdateTemplateAssignmentPayload {
    templateid: string
    companycode: string
    fktemplatetypecode: string | null
    fktemplategroupcode: string
    references: {
        referencetype: string
        referenceid: string
    }[]
}

/** Payload for GetTemplateAssignments API */
export interface IGetTemplateAssignmentsPayload {
    companycode: string
    filterparam: {
        referencetype: string
        referenceid: string
        templatetypecode: string | null
        templategroupcode: string
    }
    templateids: string[]
}

/** Single item returned by GetTemplateAssignments */
export interface ITemplateAssignmentItem {
    fktemplateid: string
    templatename: string
    regcode: string
    companycode: string
    metadata: unknown
    references: {
        referenceid: string
        referencetype: string
        referencename: string
        issubsourcepresent: boolean
    }[]
}

/** Single dependency item for SaveSubsourceDependency API */
export interface ISubsourceDependencyItem {
    sourcesubsourcedependencyid: string | null
    inputorcustom: string
    dependencykeyword: string
    datasource: string | null
    filterorfetch: string
    datatype: string
    comparer: string
    ismandatory: boolean
    keywordtype: string
}

/** Payload for SaveSubsourceDependency API */
export interface ISaveSubsourceDependencyPayload {
    referenceid: string
    appcode: string
    dependencies: ISubsourceDependencyItem[]
    addedby: string
    groupcode: string | null
    templatetypecode: string | null
}

/** Options for useSaveSubsourceDependency hook */
export interface IUseSaveSubsourceDependencyOptions {
    onSuccess?: () => void
}

/** Payload for SaveSubsourceMaster API */
export interface ISaveSubsourceMasterPayload {
    subsourceuid: string | null
    sourcetempcombinationuid: string
    regcode: string
    companycode: string
    addedby: string
    columnvalues: Record<string, string>
}

/** Payload for deleting a template assignment via CommonCRUDOperation */
export interface IDeleteTemplateAssignmentPayload {
    req: {
        tablename: string
        conditions: string
        databasename: string
    }
    methodname: string
}
