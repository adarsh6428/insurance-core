// ─── AddOn Management (Rider) Types ──────────────────────────────────────────

export interface ProductRiderMapRecord {
    rownum: number
    productid: number
    riderid: number
    validation: string | null
    useridermode: boolean
    evalsequence: string | null
    iswop: boolean | null
    wopcalcindividual: string | null
    wopvalindividual: string | null
    wopproducts: string | null
    isdiffformula: boolean
    pt: string | null
    ppt: string | null
    regcode: string
    companycode: string
    fromversionid: number
    toversionid: number | null
    fromeffectivedate: string
    toeffectivedate: string | null
    metadata: string | null
    id: number
    lob: string
    sublob: string | null
    fromriderversionid: number
    toriderversionid: number | null
}

export interface ProductMasterRiderRecord {
    productid: number
    productname: string
    sublob: string | null
}

export interface CommonCRUDResponse<T> {
    Item1?: {
        datatableresponse?: T[]
        status?: string
    }
    Item3?: number
}

export interface IRiderRow {
    id: string
    riderName: string
    modalFactors: string
    pt: number
    ppt: number
    riderWaiver: string
    applicableRiders: string
    evalSequence: number
    lob: string
    sublob: string | null
    riderid: number
    wopcalcindividual: boolean
    wopvalindividual: boolean
    wopproducts: string | null
}

export interface IWopConfig {
    wopcalcindividual: boolean
    wopvalindividual?: boolean
    wopproducts: string[]
}

export interface ICalcTypeMappingRow {
    id: string
    coverageType: string
    calculationType: string
}

export interface IProductRiderCalcTypeRecord {
    rownum: number
    id: number
    productid: number
    riderid: number
    coveragetype: string
    calculationtype: string
    companycode: string
    regcode: string
    fromeffectivedate: string
    toeffectivedate: string | null
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
}

export interface ISaveProductRiderMapItem {
    riderid: number
    addeddate: string
    addedby: string
    regcode: string
    fromeffectivedate: string
    wopcalcindividual?: number
    wopvalindividual?: number
    wopproducts?: string
}

export interface ISaveProductRiderMapPayload {
    companycode: string
    productid: string | number
    lob: string
    sublob?: string
    productridermaplist: ISaveProductRiderMapItem[]
}

export interface ISaveProductRiderCalcTypeItem {
    coveragetype: string
    isaggregate: boolean
    regcode: string
    addedby: string
    fromeffectivedate: string
    toeffectivedate: string
    toversionid: number | null
    fromversionid: number
    addeddate: string
    calculationtype?: string
}

export interface ISaveProductRiderCalcTypePayload {
    productid: string
    riderid: string
    companycode: string
    productridercalculationtypelist: ISaveProductRiderCalcTypeItem[]
}

export interface ICalcTypeMappingModalProps {
    isOpen: boolean
    onClose: () => void
    riderRow: IRiderRow | null
    onSave: (riderRow: IRiderRow, mappings: ICalcTypeMappingRow[]) => void
    mappings: ICalcTypeMappingRow[]
    isLoading?: boolean
    isSaving?: boolean
}

export interface RiderMapSidebarProps {
    isOpen: boolean
    onClose: () => void
    riders: ProductMasterRiderRecord[]
    mappedRiderIds: Set<number>
    isSaving: boolean
    onSave: (selectedRiderIds: number[]) => Promise<void>
}

export interface WopConfigSidebarProps {
    isOpen: boolean
    onClose: () => void
    riderRow: IRiderRow | null
    productOptions: { label: string; value: string }[]
    isSaving: boolean
    onSave: (config: IWopConfig) => Promise<void>
}
export interface ToggleRowProps {
    label: string
    checked: boolean
    onChange: (value: boolean) => void
}

export interface ProductMultiSelectProps {
    label: string
    placeholder: string
    options: { label: string; value: string }[]
    selectedValues: string[]
    onChange: (values: string[]) => void
}
