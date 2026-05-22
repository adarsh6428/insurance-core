/**
 * Types for Document Configuration module
 */

// ============================================================================
// Doc Config List
// ============================================================================

export interface IDocConfigItem {
    lob: string | null
    sublob: string | null
    productid: number | null
    riderid: number | null
    transactioncode: string | null
    configdocmappingcode: string
    configdocname: string
    doccateg: string | null
    configdoctype: string | null
    referredtemplate: string | null
    fromversionid: number | null
    toversionid: number | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    statuscode: string | null
    statusname: string | null
    docproperties: unknown | null
    applicablestates: string | null
    variationtype: string | null
    addedby: string | null
    updatedby: string | null
    addeddate: string | null
    updateddate: string | null
    companycode: string | null
}

export interface IDocConfigRequest {
    productid: number | null
    riderid: number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    companycode: string | null
    doccategory: string | null
}

// ============================================================================
// Sections (Sections / Headers / Footers)
// ============================================================================

export type SectionType = 'STANDARD' | 'HEADER' | 'FOOTER'

export type DocConfigDetailTab =
    | 'sections'
    | 'headers'
    | 'footers'
    | 'properties'

export interface IDocConfigSectionRequest {
    configdocmappingcode: string
    sectiontype: SectionType
    configdocvariantid: string | null
}

export interface IDocConfigSection {
    [key: string]: unknown
}

// ============================================================================
// Document Properties
// ============================================================================

export interface IDocConfigPropertiesRequest {
    configdocmappingcode: string
    configdocvariantid: string | null
    companycode: string | null
}

export interface IDocConfigPropertyOption {
    code: string
    display: string | null
}

export interface IDocConfigProperty {
    name: string
    code: string
    type: string | null
    apiresponsevalue: string | null
    propertyfieldvaluemasterdata: {
        code: string
        lookup: string
        display: string
        masterconfig: {
            fieldvaluesource: string
            inlinemasterproperty: string
        }
    } | null
    options: IDocConfigPropertyOption[] | null
    lastedited: string | null
    [key: string]: unknown
}

// ============================================================================
// Doc Config Editor — Field Value Code Masters
// ============================================================================

export interface IFieldValueOption {
    code: string
    display: string | null
    keyword?: string
    description?: string
    keywordtype?: string
    keyworddatatype?: string
    type?: string
    datatype?: string
    [key: string]: unknown
}

export interface IFieldValueCodeResponse {
    mastertypecode: string
    mastertypedescription: string | null
    validoptions: IFieldValueOption[]
    finalpropertyvalue: string | null
    module: string
    moduleformcode: string
}

// ============================================================================
// Doc Config Editor — Save Payloads
// ============================================================================

export interface ISaveDocTypePayload {
    doctypename: string
    addedupdatedby: string
    companycode: string
}

export interface ISaveVariantDependencyPayload {
    configdocmappingcode: string
    dependencykeyword: string
    comparer: string
    inputoroutput: 'INPUT' | 'CUSTOM' | 'OUTPUT'
    addedupdatedby: string
    keywordtype: string
    datatype: string
    filterorfetch: string
    singleorrange: string
    datasource: string | null
    companycode: string
}

export interface ISaveVariantMapPayload {
    configdocmappingcode: string
    customjson: string
    addedupdatedby: string
    companycode: string
}

export interface ISaveDocConfigMapPayload {
    configdocmappingcode: string
    doccateg: string
    lob: string | null
    sublob: string | null
    productid: number | null
    riderid: number | null
    transactioncode: string | null
    configdoctype: string
    referredtemplate: string | null
    referredconfigdocvariantid: string | null
    addedupdatedby: string
    statuscode: string
    configdocvariantid: string | null
    variationtype: 'SINGLE' | 'MULTIPLE'
    companycode: string | null
    docproperties?: string
}

export interface IVariantDependencyItem {
    id: number
    variantdependencyid: string
    configdocmappingcode: string
    dependencykeyword: string
    filterorfetch: string
    singleorrange: string
    datatype: string
    comparer: string
    datasource: string | null
    inputoroutput: string
    addedby: string
    updatedby: string | null
    addeddate: string
    updateddate: string | null
    isdeleted: boolean
    sectioncode: string | null
    dependencttype: string
    keywordtype: string
    regcode: string
    companycode: string
}

export interface IVariantMapItem {
    id: number
    configdocvariantid: string
    configdocmappingcode: string
    customjson: string
    metadata: string | null
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    isdeleted: boolean
    docproperties: string | null
    statuscode: string
    regcode: string
    companycode: string
    addedupdatedby?: string
}

// ============================================================================
// Component Props
// ============================================================================

export interface IDocConfigAddModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (data: { configdocname: string }) => Promise<void>
    isSaving: boolean
}

export interface IDocConfigEditorProps {
    isOpen: boolean
    onClose: () => void
    editItem: IDocConfigItem | null
    isSaving: boolean
}

// ============================================================================
// Sub-Component Props
// ============================================================================

/** Shared option type used across all dropdowns */
export interface ISelectOption {
    value: string
    label: string
}

export interface IDocumentLevelTypeSectionProps {
    levelOptions: ISelectOption[]
    typeOptions: ISelectOption[]
    showAddType: boolean
    setShowAddType: (show: boolean) => void
    newTypeName: string
    setNewTypeName: (name: string) => void
    onAddNewType: () => void
    isAddingType: boolean
}

export interface IConditionalFieldsSectionProps {
    showLob: boolean
    showSublob: boolean
    showTransaction: boolean
    showProduct: boolean
    lobOptions: ISelectOption[]
    sublobOptions: ISelectOption[]
    transactionOptions: ISelectOption[]
    productOptions: ISelectOption[]
}

export interface IVariantDependencySectionProps {
    keywordOptions: ISelectOption[]
    comparerOptions: ISelectOption[]
    onSave: () => void
    isSaving: boolean
    isSaved: boolean
    configdocmappingcode: string
    ioOptions?: readonly ISelectOption[]
}

export interface IPillToggleProps {
    value: string
    options: readonly ISelectOption[]
    onChange: (value: string) => void
    disabled: boolean
}

export interface IDependencyRowProps {
    index: number
    keywordOptions: ISelectOption[]
    comparerOptions: ISelectOption[]
    onRemove: () => void
    disabled: boolean
    canRemove: boolean
    ioOptions: readonly ISelectOption[]
}

export interface IRateTableSectionProps {
    columns: { key: string; label: string }[]
    rows: import('./schemas/docConfigEditor.schema').RateTableRowFormItem[]
    onAddRow: () => void
    onRemoveRow: (id: string) => void
    onUpdateCell: (rowId: string, columnKey: string, value: string) => void
}

export interface IPropertiesPanelProps {
    data: IDocConfigProperty[]
    isLoading: boolean
    onSave?: (
        properties: {
            code: string
            type: string
            apiresponsevalue: string
            lastedited: string
        }[]
    ) => Promise<void>
    isSaving?: boolean
}

// ============================================================================
// Templates
// ============================================================================

export interface IDocConfigTemplateRequest {
    productid: number | null
    riderid: number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    companycode: string | null
    configdoctype: string | null
    doccategory: string | null
}

export interface IDocConfigTemplate {
    id: number
    configdocmappingcode: string | null
    doccateg: string | null
    configdoctype: string | null
    iscustom: string | null
    referredtemplate: string | null
    configdocvariantid: string | null
    htmlcontains: string | null
    cssstyle: string | null
}

// ============================================================================
// Section CRUD
// ============================================================================

export interface ISaveSectionFormPayload {
    configdocmappingcode: string
    sectiontype: string
    sectionname: string
    configdocvariantid: string | null
    addedupdatedby: string
    sectionvariations?: { configdocmappingid?: string; customjson: string }[]
}

export interface IUpdateSectionFormPayload {
    configdocmappingid: string
    configdocmappingcode: string | null
    sectioncode: string | null
    sectiontype: string | null
    sectionname: string | null
    sequenceno: number | null
    htmlcontains: string | null
    applicableproperties: string | null
    sectionproperties: string | null
    sectionapplicability: string | null
    statuscode: string | null
    configdocvariantid: string | null
    assignedpages: string | null
    addedupdatedby: string
}

export interface ISectionDetail {
    configdocmappingcode: string
    sectioncode: string
    sectionname: string
    sectiontype: string
    sequenceno: number | null
    htmlcontains: string | null
    applicableproperties: string | null
    sectionapplicability: string | null
    sectionproperties: string | null
    statuscode: string | null
}

export interface ISectionMaster {
    sectioncode: string
    sectionname: string
    sectiontype: string
}

// ============================================================================
// CSS Editor
// ============================================================================

export interface IGetCssRequest {
    productid: number | null
    riderid: number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    companycode: string | null
    configdoctype: string | null
}

export interface ICssResponse {
    id: number | null
    css: string
    configdoctype: string
}

export interface ISaveCssPayload {
    id: number | null
    lob: string | null
    sublob: string | null
    productid: number | null
    riderid: number | null
    companycode: string | null
    configdoctype: string | null
    css: string
    transactioncode: string | null
    addedupdatedby: string
}

// ============================================================================
// Preview
// ============================================================================

export interface IPreviewRequest {
    configdocmappingcode: string
    configdocvariantid: string | null
    regcode: string | null
    companycode: string | null
}

export interface IPreviewResponse {
    configdoctype: string | null
    sectioncode: string | null
    sectiontype: string | null
    sectionname: string | null
    configdocmappingcode: string | null
    sequenceno: number | null
    htmlcontains: string | null
    cssstyle: string | null
}

// ============================================================================
// Variant Dependency GET
// ============================================================================

export interface IGetVariantDependencyRequest {
    configdocmappingcode: string
    sectioncode: string | null
    companycode: string | null
}

// ============================================================================
// New Component Props
// ============================================================================

export interface ITemplateSelectionSectionProps {
    templates: IDocConfigTemplate[]
    isLoading: boolean
    selectedTemplateId: number | null
    onSelectTemplate: (id: number | null) => void
    skipTemplate: boolean
    onSkipChange: (skip: boolean) => void
}

export interface IAddSectionSidebarProps {
    isOpen: boolean
    onClose: () => void
    sectionType: SectionType
    configdocmappingcode: string
    onSave: (data: {
        sectionname: string
        sectiontype: string
    }) => Promise<void>
    isSaving: boolean
}

export interface ICssEditorSidebarProps {
    isOpen: boolean
    onClose: () => void
    initialCss: string
    configdoctype: string
    onSave: (css: string) => Promise<void>
    isSaving: boolean
    isLoading: boolean
}

export interface IPreviewModalProps {
    isOpen: boolean
    onClose: () => void
    docName: string
    previewData: IPreviewResponse[] | null
    cssStyle: string | null
    isLoading: boolean
}

export interface ISectionDetailPanelProps {
    isOpen: boolean
    onClose: () => void
    section: IDocConfigSection | null
    configdoctype: string
}

export interface ITemplateEditorPanelProps {
    isOpen: boolean
    onClose: () => void
    section: IDocConfigSection | null
    configdocmappingcode: string
    configdoctype: string
    onSaveSuccess?: () => void
}
