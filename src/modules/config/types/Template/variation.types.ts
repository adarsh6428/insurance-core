import type { SelectValue } from '@/components/ui/form-inputs/Select'

/** Navigation state passed to VariationPage */
export interface IVariationLocationState {
    templateId: string
    controlId: string
    parentcontrolid: string
    propertyKey: string
    propertyLabel: string
    module: string
    moduleformcode: string
    companycode: string
    referenceid: string
}

/** Optional props for VariationPage when embedded as a tab (overrides location.state) */
export interface IVariationPageProps {
    companycode?: string
    templateId?: string
    referenceid?: string
    controlId?: string
    propertyKey?: string
    propertyLabel?: string
    parentcontrolid?: string
    module?: string
    moduleformcode?: string
}

/** Variance row type options */
export type VarianceType = 'Input' | 'Custom' | 'Output'

/** Variance row requirement options */
export type VarianceRequirement = 'Mandatory' | 'Optional'

/** A single variance parameter row */
export interface IVarianceRow {
    id: number
    type: VarianceType
    keyword: string
    dataType: string
    keywordType: string
    requirement: VarianceRequirement
    comparer: string
    sourcesubsourcedependencyid: string | null
}

/** A single entry in the variations table */
export interface IVariationEntry {
    id: number
    value: string
    productinputdatauid: string | null
    metadata: Record<string, unknown>
}

/** Value type for variance row field changes */
export type VarianceFieldValue = string | boolean | SelectValue | SelectValue[]

/** Master keyword item from GetMasterKeywords API */
export interface IMasterKeywordItem {
    keywordid: number
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype: string
    [key: string]: unknown
}

/** A single dependency item in the save payload */
export interface ISaveDependencyItem {
    sourcesubsourcedependencyid: string | null
    inputorcustom: string
    dependencykeyword: string
    filterorfetch: string
    datatype: string
    sequence: number
    datasource: string | null
    comparer: string
    ismandatory: boolean
    keywordtype: string
}

/** Payload for SaveTemplateProductInputDependency API */
export interface ISaveInputDependencyPayload {
    referenceid: string
    appcode: string
    dependencies: ISaveDependencyItem[]
    companycode: string
    addedby: string
}

/** A single input data item in SaveTemplateProductInputData payload */
export interface ISaveInputDataItem {
    productinputdatauid: string | null
    metadata: string
    sequence: number
}

/** Payload for SaveTemplateProductInputData API */
export interface ISaveInputDataPayload {
    fktemplateproductinputuid: string
    listinputs: ISaveInputDataItem[]
    regcode: string
    addedby: string
    companycode: string
}

/** Dependency keyword item from GET response */
export interface IDepKeywordItem {
    sourcesubsourcedependencyid: string | null
    inputorcustom: string
    dependencykeyword: string
    filterorfetch: string
    datatype: string
    datasource: string | null
    comparer: string
    ismandatory: boolean
    keywordtype: string
    sequence: number | null
}

/** Input data item from GET response */
export interface IInputDataItem {
    productinputdatauid: string
    metadata: string
    sequence: number
}

/** GET API response for GetTemplateProductDependencyData */
export interface IGetDependencyDataResponse {
    referenceid: string
    listdepkeywords: IDepKeywordItem[]
    listinputs: IInputDataItem[]
}

/** Payload for SaveTemplateProductInputDirectDependency API */
export interface ISaveDirectDependencyPayload {
    fktemplateuid: string
    productid: number | null
    riderid: number | null
    keywordgroupid: null
    inputkey: string
    listinputproperties: { propertyname: string; propertyvalue: null }[]
    metadata: null
    hasaddlcondition: null
    addlcondition: null
    fromversionid: null
    toversionid: null
    fromeffectivedate: null
    toeffectivedate: null
    addedby: string
    module: string
    moduleformcode: string
    parentcontrolid: string
    companycode: string
}

/** Response item from SaveTemplateProductInputDirectDependency */
export interface IDirectDependencyResponseItem {
    templateproductinputuid: string
    [key: string]: unknown
}

/** Payload for GetDependenciesDynamicColumn API */
export interface IGetDependenciesDynamicColumnPayload {
    referencetype: 'TEMPLATEINPUTTYPE'
    referenceid: string
    appcode: 'CONFIG'
    groupcode: 'JOUR'
    companycode: string
}

/** A single dynamic column from GetDependenciesDynamicColumn response */
export interface IDynamicColumnItem {
    sourcesubsourcedependencyuid: string
    referencetype: string | null
    referenceid: string
    regcode: string | null
    appcode: string | null
    dependencykeyword: string
    filterorfetch: string
    datatype: string
    comparer: string
    datasource: string | null
    addedby: string | null
    updatedby: string | null
    addeddate: string
    updateddate: string | null
    inputoroutput: string
    companycode: string | null
    isdeleted: boolean
    ismandatory: boolean | null
    keywordtype: string
    sequence: number | null
    inputdatasource: string | null
    priorityseq: number | null
    priorityscore: number | null
}
