import type { IModuleFormMappingItem } from './template.types'

// ─── Panel Props ─────────────────────────────────────────────────────────────

export interface IControlEditPanelProps {
    isOpen: boolean
    onClose: () => void
    item: IModuleFormMappingItem | null
    templateId: string
    module: string
    moduleformcode: string
    companycode: string
    onSaveSuccess?: () => void
    /** Fund strategy code — when provided, panel uses fund-specific properties and API params */
    fundstrategycode?: string | null
    /** When true, panel uses fund-specific property list (8 properties) */
    isFundPanel?: boolean
}

// ─── API Types ───────────────────────────────────────────────────────────────

/** Single item from GetTemplateProductInput API response */
export interface ITemplateProductInputItem {
    templateproductinputuid: string
    templateuid: string
    inputkey: string | null
    propertyname: string
    hasdependency: boolean
    propertyvalue: string | null
    metadata: string | null
    hasaddlcondition: string | null
    addlcondition: string | null
    regcode: string | null
    addedby: string | null
    updatedby: string | null
    addeddate: string
    updateddate: string | null
    isdeleted: boolean
    fromversionid: string | null
    toversionid: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    referencecode: string | null
    companycode: string | null
}

/** Payload for GetTemplateProductInput API */
export interface IGetTemplateProductInputPayload {
    fktemplateuid: string
    productid: number | null | string
    riderid: number | null
    keywordgroupid: null
    inputkey: string
    module: string | null
    moduleformcode: string | null
    parentcontrolid: string | null
    companycode: string
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    fieldsToMatch: string[]
    prodtype: string | null
    frombondliquid: string | null
    fundstrategycode: string | null
}

// ─── UI Types ────────────────────────────────────────────────────────────────

export interface IDropdownOption {
    label: string
    value: string
}

export type PropertyInputType = 'text' | 'dropdown' | 'multiselect'

/** Definition for a single property row in the control edit panel */
export interface IPropertyDef {
    key: string
    label: string
    inputType: PropertyInputType
    defaultValue: string
    options?: IDropdownOption[]
}

/** A single property row displayed in the edit panel */
export interface IPropertyRow {
    key: string
    label: string
    value: string
    inputType: PropertyInputType
    options?: IDropdownOption[]
    isSelected: boolean
    hasDependency: boolean
    templateproductinputuid: string
}

// ─── Save API Types ─────────────────────────────────────────────────────────

/** Single property item in SaveTemplateProductInput payload */
export interface ISaveInputPropertyItem {
    propertyname: string
    propertyvalue: string
    hasdependency: boolean
}

/** Payload for SaveTemplateProductInput API */
export interface ISaveTemplateProductInputPayload {
    fktemplateuid: string
    productid: number | null | string
    riderid: number | null
    keywordgroupid: null
    inputkey: string
    listinputproperties: ISaveInputPropertyItem[]
    metadata: null
    hasaddlcondition: null
    addlcondition: null
    fromversionid: null
    toversionid: null
    fromeffectivedate: null
    toeffectivedate: null
    addedby: string
    module: string | null
    moduleformcode: string | null
    parentcontrolid: string | null
    fundstrategycode: string | null
    frombondliquid: string | null
    companycode: string
}
