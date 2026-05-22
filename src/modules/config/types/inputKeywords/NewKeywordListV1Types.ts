import type React from 'react'

// ============================================================================
// Keyword Types
// ============================================================================

export type KeywordDataType =
    | 'String'
    | 'Integer'
    | 'Decimal'
    | 'Date'
    | 'List'
    | 'Boolean'
export type KeywordVisibility = string
export type KeywordAccess = string

export interface ProductKeyword {
    keywordid: string
    keyworddisplay?: string
    lob: string
    sublob: string
    productid: number
    riderid: string | null
    transactioncode: string
    calcstep: string
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype: KeywordDataType
    parentkeyword: string | null
    keysequence: number | null
    defaultvalue: string
    ismandatory: boolean
    inputoroutput: string
    reversecalctype: string | null
    addonstype: string | null
    controlgivento: string | null
    seporagg: string | null
    defaultuibehavior: string
    maxrepeatercount: number | null
    keyminvalue: number | null
    keymaxvalue: number | null
    minlength: number | null
    maxlength: number | null
    regex: string | null
    lookupccondition: string | null
    addlcondition: string | null
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    metadata: string | Record<string, unknown> | null
    isdeleted: boolean
    regcode: string
    chkfieldsource: string | boolean | null
    defaultadditionstep: string | null
    fromeffectivedate: string
    toeffectivedate: string | null
    companycode: string
    prodtype: string
    fromversionid: number
    toversionid: number | null
    fkkeywordgroupid: string | null
    keywordsection: string | null
    coveragecode: string | null
    riskitemcode: string | null
    propertytype: string | null
    coverageriskcategory: string | null
    fromriderversionid: number
    toriderversionid: number | null
    editable: string
    datatype: KeywordDataType
    listvaluedatatype: KeywordDataType | null
    defaultvisibility: KeywordVisibility
    defaultaccess: KeywordAccess
    minvalue: number | null
    maxvalue: number | null
}

export interface KeywordValue {
    [x: string]: unknown
    valueid: number
    productid: number
    keyword: string
    keyvalue: string
    keytext: string
    isapplicable: boolean
    defaultselected: boolean
    sequence: number
}

export interface KeyDependency {
    keydependentid: number
    productid: number
    transactioncode: string
    sublob: string
    lob: string
    calcstep: string
    changedkeyword: string
    changedkeywordvalue: string
    actionedkeyword: string
    actiontotake: string
    operatortype: string
    companycode: string
    riderid: string | null
    fkkeywordgroupid: string | null
    addedby: string
}

export interface KeyDependencyValueItem {
    keyvaluedependentid: string | null
    changedkeyword: string
    changedkeywordvalue: string
    actiontotake: string
    actionedkeyword?: string
    actionedkeywordvalue?: string
    sublob?: string | null
    lob?: string | null
    productid?: number | string
    riderid?: string | null
    transactioncode?: string
    calcstep?: string
    companycode?: string | null
    addedby?: string
    fkkeywordgroupid?: string | null
}

export interface KeyDependencyValue {
    keyword: string
    keywordvalue: string
    keyvaluedependencylist: KeyDependencyValueItem[] | null
}

// ============================================================================
// Product Keyword Filter
// ============================================================================

export interface IProductKeywordFilter {
    productid: string | number | null
    fieldsToMatch: string | null
    riderid: number | string | null
    lob: string | null
    transactioncode: string | null
    calcstep: string | null
    sublob: string | null
    prodtype: string | null
    companycode: string | null
    versionid: string | number | null
    keywordsection: string | null
    keywordgroupid: string[] | null
    isdependacy: boolean
    keyword: string | null
    keywordsetcode?: string | null
    regcode?: string | null
}

// ============================================================================
// Keyword Form State Types
// ============================================================================

export interface KeywordFormData {
    keyword: string
    keywordcaption: string
    keywordsection: string
    keywordtype: string
    keyworddatatype: string
    listvaluedatatype: string
    parentkeyword: string
    keysequence: string
    ismandatory: boolean
    regex: string
    minvalue: string
    maxvalue: string
    minlength: string
    maxlength: string
    defaultvalue: string
    defaultvisibility: KeywordVisibility
    defaultaccess: KeywordAccess
}

export interface FieldSourceRow {
    id: string
    storepriority: string
    sourcetype: string
    fieldvaluesource: string
    propertyinfo: string
    expression: string
    methodname: string
    fieldvaluecode: string
    lookup: string
    keywordvalue: string
    keyworddisplay: string
}

export interface NewInputFormData extends KeywordFormData {
    fromversionid: string
    toversionid: string
    fromeffectivedate: string
    toeffectivedate: string
    inputoroutput: string
    keywordsectiondropdown: string
    coveragecode: string
    riskitemcode: string
    coverageriskcategory: string
    chkfieldsource: boolean
    addonstype: string
    defaultvalueadditionstep: string
    fieldSourceRows: FieldSourceRow[]
}

// ============================================================================
// Get Master Keywords Params
// ============================================================================
export type GetMasterKeywordsParams = {
    companycode: string | null
    keywordsection?: string | null
    lob?: string
    sublob?: string | null
    calcstep?: string
    transactioncode?: string
    prodtype?: string | null
    regcode?: string
    riskitemcode?: string | null
    coveragecode?: string | null
    param?: Record<string, string | null>
}

// ============================================================================
// Route & UI Types
// ============================================================================

export interface INewKeywordV1RouteState {
    productid?: number | null
    lob?: string | null
    sublob?: string | null
    transactioncode?: string
    calcstep?: string
    keywordgroupid?: string | null
    isdependacy?: boolean
    riderid?: string | null
    prodtype?: string | null
    companycode?: string
    versionid?: number | null
    keywordsection?: string | null
    /** Set by Settings button from Risk & Coverage tabs */
    from?: 'RISK' | 'COVERAGE' | 'RISKANDCOVERAGE'
    riskitemcode?: string | null
    coveragecode?: string | null
    coverageriskcategory?: 'RISKITEM_ATTR' | 'COV_ATTR'
}

// Keyword with isShow flag used in batch upsert payloads
export interface IProductKeywordWithShow extends ProductKeyword {
    isShow: boolean
}

export interface ISequenceKeyword {
    keywordid: string | number
    keyword: string
    keysequence: number
}

// Batch upsert payload for save sequence (fieldsToMatch: [""])
export interface IUpsertProductKeywordBatchPayload {
    productid: string | number | null
    riderid: string | number | null
    lob: string | null
    transactioncode: string | null
    calcstep: string | null
    sublob: string | null
    prodtype: string | null
    companycode: string | null
    versionid: string | number | null
    regcode: string
    fieldsToMatch: string[]
    productkeywords: ISequenceKeyword[]
    param?: {
        productkeywords: ISequenceKeyword[]
    }
}

// Minimal keyword payload used for existing input save
export interface IExistingInputKeywordPayload {
    productid: number | null
    riderid: number | string | null
    lob: string | null
    transactioncode: string | null
    calcstep: string | null
    sublob: string | null
    prodtype: string | null
    companycode: string | null
    versionid: string | number | null
    inputoroutput: string
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype: string
    addedby: string
    fkkeywordgroupid: string | null
    keywordsetcode?: string | null
}

// Batch upsert payload for existing input save (fieldsToMatch: ["productid"])
export interface IUpsertExistingKeywordPayload {
    productid: string | number | null
    riderid: number | string | null
    lob: string | null
    transactioncode: string | null
    calcstep: string | null
    sublob: string | null
    prodtype: string | null
    companycode: string | null
    versionid: string | number | null
    regcode: string
    fieldsToMatch: string[]
    productkeywords: IExistingInputKeywordPayload[]
    param: {
        productkeywords: IExistingInputKeywordPayload[]
        fieldsToMatch: string
    }
}

// ============================================================================
// Logic Hook Return Types
// ============================================================================

export interface IUseNewKeywordListV1LogicReturn {
    routeState: INewKeywordV1RouteState
    isLobFlow: boolean

    keywords: ProductKeyword[]
    isLoading: boolean
    isFetching: boolean
    hasError: boolean

    searchTerm: string
    setSearchTerm: (value: string) => void
    filteredKeywords: ProductKeyword[]

    stats: {
        total: number
        byDatatype: Record<string, number>
        mandatoryCount: number
        sectionCount: number
    }

    viewMode: 'table' | 'grouped' | 'groupedByCoverage'
    setViewMode: (mode: 'table' | 'grouped' | 'groupedByCoverage') => void

    handleExportCsv: () => void

    groupedKeywords: Record<string, ProductKeyword[]>
    groupedByCoverageCode: Record<string, ProductKeyword[]>

    deletingKeyword: ProductKeyword | null
    setDeletingKeyword: (kw: ProductKeyword | null) => void

    isKeywordEditable: (kw: ProductKeyword) => boolean
    getNotEditableMessage: (kw: ProductKeyword) => string

    editabilityFilter: 'all' | 'editable' | 'non-editable'
    setEditabilityFilter: (value: 'all' | 'editable' | 'non-editable') => void
    editabilityCounts: { all: number; editable: number; nonEditable: number }

    isAddDrawerOpen: boolean
    openAddDrawer: () => void
    closeAddDrawer: () => void

    editingKeyword: ProductKeyword | null
    openEditDrawer: (kw: ProductKeyword) => void
    closeEditDrawer: () => void

    viewingKeyword: ProductKeyword | null
    openViewDrawer: (kw: ProductKeyword) => void
    closeViewDrawer: () => void

    apiFilter: IProductKeywordFilter

    selectedKeywordIds: Set<string>
    setSelectedKeywordIds: (ids: Set<string>) => void
    clearSelection: () => void
    handleBulkDelete: () => Promise<void>
    isBulkDeleting: boolean
    isBulkDeleteConfirmOpen: boolean
    setIsBulkDeleteConfirmOpen: (open: boolean) => void

    // Delete All
    handleDeleteAll: () => Promise<void>
    isDeleteAllConfirmOpen: boolean
    setIsDeleteAllConfirmOpen: (open: boolean) => void

    // Pagination tracking
    currentPage: number
    pageSize: number
    handlePageChange: (page: number, newPageSize?: number) => void
    paginatedKeywords: ProductKeyword[]

    // Data type filter
    activeDataTypeFilter: string | null
    setActiveDataTypeFilter: (dataType: string | null) => void

    // Per-section reorder
    groupedKeywordsWithReorder: Record<string, ProductKeyword[]>
    handleSectionReorder: (section: string, items: ProductKeyword[]) => void
    handleSectionSequenceChange: (
        section: string,
        keywordId: string,
        newSequence: number
    ) => void
    hasSectionReorderChanges: (section: string) => boolean
    isSectionSaving: (section: string) => boolean
    resetSectionReorder: (section: string) => void
    saveSectionSequence: (section: string) => Promise<void>
}

export interface IGroupedSectionProps {
    section: string
    keywords: ProductKeyword[]
    isExpanded: boolean
    onToggle: () => void
    isKeywordEditable: (kw: ProductKeyword) => boolean
    getNotEditableMessage: (kw: ProductKeyword) => string
    onEdit: (kw: ProductKeyword) => void
    onView: (kw: ProductKeyword) => void
    showReorderControls: boolean
    onReorder: (section: string, items: ProductKeyword[]) => void
    onSequenceChange: (
        section: string,
        keywordId: string,
        newSequence: number
    ) => void
    hasChanges: boolean
    isSaving: boolean
    onSave: (section: string) => void
    onReset: (section: string) => void
}

// ============================================================================
// Tab Component Types
// ============================================================================

export interface BasicInfoTabProps {
    apiFilter: IProductKeywordFilter
    isEditMode?: boolean
    isLobFlow?: boolean
    readOnly?: boolean
}

export interface ListValuesTabProps {
    keyword: string
    apiFilter: IProductKeywordFilter
    isLobFlow?: boolean
    readOnly?: boolean
}

export interface LocalRow {
    id: string
    keywordvalue: string
    keyworddisplay: string
    keyvalsequence: number
}

export interface DependenciesTabProps {
    keyword: string
    apiFilter: IProductKeywordFilter
    isAddMode?: boolean
    readOnly?: boolean
}

export interface DependencyRow {
    id: string
    keydependentid: number | null
    fieldName: string
    fieldValue: string
    operator: string
    action: string
    logicOperator: string
    isNew?: boolean
}

export interface DependencyListValuesTabProps {
    keyword: string
    apiFilter: IProductKeywordFilter
    isAddMode?: boolean
    readOnly?: boolean
}

export interface DepValueRow {
    id: string
    keyvaluedependentid: string | null
    controlId: string
    parentValue: string
    property: string
    isNew?: boolean
}

export interface AccordionGroup {
    key: string
    keyword: string
    keywordvalue: string
}

export interface MetadataPropertyOption {
    value: string | number
    label: string
    type?: string
    rawFieldValueMasterData?: unknown
}

export interface CustomPropertiesTabProps {
    apiFilter: IProductKeywordFilter
    onSaveSuccess: () => void
    /** Dropdown options for custom properties. Each option's `type` field determines the value input type. */
    propertyOptions?: MetadataPropertyOption[]
    /** Existing keyword data for edit mode — used to pre-populate metadata rows */
    editingKeyword?: ProductKeyword | null
    isLobFlow?: boolean
    readOnly?: boolean
}

export interface DropdownMasterDataConfig {
    code: string
    lookup: string
    display: string
    fieldvaluecode: string
}

export interface CustomPropertyRow {
    id: string
    selectedOption: string
    fieldType: string
    enteredValue: string
    /** For dropdown type: parsed propertyfieldvaluemasterdata config */
    dropdownMasterDataConfig?: DropdownMasterDataConfig | null
    /** For dropdown type: fetched value options */
    dropdownOptions?: { value: string; label: string }[]
}

export interface ICustomPropertiesKeywordItem {
    keywordid: string
    metadata: string
    keyword: string
    keywordgroupid: string | null
}

export interface ICustomPropertiesSavePayload {
    productid: string | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string | null
    companycode: string | null
    versionid: string
    fieldsToMatch: string[]
    productkeywords: ICustomPropertiesKeywordItem[]
    param: {
        fieldsToMatch: string
        productkeywords: ICustomPropertiesKeywordItem[]
    }
}

// ============================================================================
// LOB Flow (Master-Level) Payload Types
// ============================================================================

export interface IMasterKeywordItem {
    lob: string | null
    sublob: string | null
    keyword: string
    keywordcaption: string
    keywordtype: string
    keyworddatatype: string
    defaultvalue: string | null
    ismandatory: boolean
    defaultuibehavior: string
    maxrepeatercount: string | null
    keyminvalue: string | number | null
    keymaxvalue: string | number | null
    minlength: string | number | null
    maxlength: string | number | null
    regex: string | null
    lookupccondition: string | null
    addlcondition: string | null
    addedby: string
    regcode: string | null
    companycode: string | null
    keywordid: string | number
    coverageriskcategory: string | null
    coveragecode: string | null
    riskitemcode: string | null
    metadata?: string | null
}

export interface IMasterKeywordUpsertPayload {
    productid: string | number | null
    riderid: string | number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    versionid: string | number | null
    fieldsToMatch: (string | null)[]
    prodtype: string | null
    companycode: string | null
    masterkeywords: IMasterKeywordItem[]
}

export interface IMasterKeywordValueItem {
    id: number
    keyword: string
    keyworddisplay: string
    keywordvalue: string | null
    regcode: string | null
    companycode: string | null
    lob: string | null
    sublob: string | null
    isdeleted: boolean
    defaultselected: boolean
}

export interface IMasterKeywordValueUpsertPayload {
    companycode: string | null
    masterkeywordvaluedtoList: IMasterKeywordValueItem[]
    productid?: string | number | null
    riderid?: string | number | null
    lob?: string | null
    sublob?: string | null
    transactioncode?: string | null
    calcstep?: string | null
    versionid?: string | number | null
    fieldsToMatch?: (string | null)[]
    prodtype?: string | null
}

export interface IMasterKeywordDeletePayload {
    productid: string | number | null
    riderid: string | number | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    versionid: string | number | null
    fieldsToMatch: (string | null)[]
    prodtype: string | null
    companycode: string | null
    keywordid: string | number | null
}

// ============================================================================
// Drawer & Logic Hook Types
// ============================================================================

export interface AddNewInputDrawerProps {
    isOpen: boolean
    onClose: () => void
    apiFilter: IProductKeywordFilter
    existingKeywords: ProductKeyword[]
    isLobFlow?: boolean
}

export interface EditKeywordDrawerProps {
    isOpen: boolean
    onClose: () => void
    editingKeyword: ProductKeyword | null
    apiFilter: IProductKeywordFilter
    isLobFlow?: boolean
    readOnly?: boolean
}

export type EditSection =
    | 'basicInfo'
    | 'listValues'
    | 'dependencies'
    | 'depListValues'
    | 'customProperties'
    | 'validations'

export interface UseEditKeywordDrawerLogicProps {
    editingKeyword: ProductKeyword | null
    apiFilter: IProductKeywordFilter
    onClose: () => void
}

// ============================================================================
// Bulk Upload Flow Types (shared across List Values, Dependencies, Dep Values)
// ============================================================================

export type BulkUploadFlowState =
    | 'idle'
    | 'file_selected'
    | 'validating'
    | 'checking_status'
    | 'complete'
    | 'error'

export interface BulkUploadResult {
    status: string
    totalRecords: number
    successRecords: number
    failedRecords: number
    batchId: string | number
}

export interface UseBulkUploadFlowOptions {
    /** Called when the user clicks "Validate File" – should POST the file to the Validatefile API */
    validateFn: (
        file: File
    ) => Promise<{ response: string | number; statusCode: number }>
    /** Called when the user clicks "Save Records" – should POST the file to the Uploadfile API */
    uploadFn: (
        file: File
    ) => Promise<{ response: string | number; statusCode: number }>
    /** Called after save records succeeds (e.g., invalidate queries) */
    onSaveSuccess?: () => void
    /** Prefix for downloaded record filenames (default: 'bulk_upload') */
    downloadFilePrefix?: string
}

export interface UseBulkUploadFlowReturn {
    uploadFlowState: BulkUploadFlowState
    selectedFile: File | null
    uploadBatchId: string | number | null
    uploadResult: BulkUploadResult | null
    uploadError: string
    fileInputRef: React.RefObject<HTMLInputElement>
    handleUpload: () => void
    handleFileSelected: (e: React.ChangeEvent<HTMLInputElement>) => void
    handleValidateFile: () => Promise<void>
    handleCheckStatus: () => Promise<void>
    handleSaveRecords: () => Promise<void>
    handleDownloadRecords: (
        recordsType: 'failed' | 'success' | 'all'
    ) => Promise<void>
    handleReupload: () => void
    isValidating: boolean
    isCheckingStatus: boolean
    isSaving: boolean
    isDownloadingRecords: boolean
}

export interface BulkUploadFlowPanelProps {
    flow: UseBulkUploadFlowReturn
}

/** @deprecated Use BulkUploadFlowState instead */
export type KeywordUploadFlowState = BulkUploadFlowState

/** @deprecated Use BulkUploadResult instead */
export type KeywordUploadResult = BulkUploadResult

// ============================================================================
// Bulk Operations Modal Types (Listing Page)
// ============================================================================

export type BulkOperationCategory =
    | 'keywords'
    | 'listValues'
    | 'dependencies'
    | 'depListValues'
    | 'dataSource'

export interface IBulkOperationsModalProps {
    isOpen: boolean
    onClose: () => void
    apiFilter: IProductKeywordFilter
    isLobFlow?: boolean
}

export interface IBulkOperationsCategorySectionProps {
    title: string
    icon: React.ReactNode
    flow: UseBulkUploadFlowReturn
    onDownloadTemplate: () => void
    isDownloading: boolean
}

export interface IRegcodePopoverProps {
    apiFilter: IProductKeywordFilter
}

// ============================================================================
// Dynamic Fields — GetMappingKeywordGroupId & SaveDynamicModuleForm
// ============================================================================

export interface GetMappingKeywordGroupIdParams {
    productid: string | number | null
    riderid?: number | string | null
    prodtype: string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    param: Record<string, unknown>
}

export interface SaveDynamicModuleFormParams {
    productid: string | number | null
    riderid?: number | string | null
    prodtype: string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    filterdataquery?: string | null
    skipSave: boolean
    param: Record<string, unknown>
}

// ============================================================================
// Bulk Operations Hook & Modal Internal Types
// ============================================================================

export interface CategoryConfig {
    uploadtypecode: string
    uploadtemplatecode: string
    uploadtemplateid: number
    downloadFilePrefix: string
    templateFilename: string
}

export interface UseBulkOperationsModalReturn {
    isOpen: boolean
    open: () => void
    close: () => void
    selectedCategory: BulkOperationCategory
    setSelectedCategory: (cat: BulkOperationCategory) => void
    flows: Record<BulkOperationCategory, UseBulkUploadFlowReturn>
    handleDownloadTemplate: (category: BulkOperationCategory) => Promise<void>
    isDownloading: Record<BulkOperationCategory, boolean>
    keywordUploadMode: 'append' | 'overwrite'
    setKeywordUploadMode: (mode: 'append' | 'overwrite') => void
}

export interface CategoryMeta {
    key: BulkOperationCategory
    labelKey: string
    defaultLabel: string
    icon: React.ReactNode
}

export interface BulkOperationsModalInnerProps extends IBulkOperationsModalProps {
    modal: UseBulkOperationsModalReturn
}

// ============================================================================
// Similar Keywords (UpsertProductKeyword error response)
// ============================================================================

export interface ISimilarKeyword {
    keyword: string
    keywordcaption: string
    [key: string]: unknown
}

export interface IUpsertKeywordErrorResponse {
    statusCode: number
    messages: { message: string; messageCode: string; messageType?: string }[]
    additionalinfo?: {
        similarkeywords?: ISimilarKeyword[]
    }
}

// ============================================================================
// Keyword Property Override Types
// ============================================================================

// ── Domain Types ──

export interface IOverrideCondition {
    attribute: string
    comparer: string
    values: string
}

export interface IFilterGroup {
    conditions: (IOverrideCondition | IFilterGroup)[]
    logicalOperator: 'AND' | 'OR'
}

export const isFilterGroup = (
    item: IOverrideCondition | IFilterGroup
): item is IFilterGroup => (item as IFilterGroup).conditions !== undefined

export interface IKeywordPropertyOverride {
    keywordoverrideid: string
    keywordid: string
    keyword: string
    rulename: string
    propertyname: string
    propertyvalue: string
    propertytype: string
    displaypropertyname: string
    conditionlogic: 'AND' | 'OR'
    priority: number
    status: string
    isdeleted: boolean
    conditions: IOverrideCondition[]
}

// ── Validation Types ──

export interface IConditionError {
    attribute?: string
    comparer?: string
    values?: string
}

export interface IOverrideError {
    keyword?: string
    rulename?: string
    propertyname?: string
    propertyvalue?: string
    priority?: string
    conditions?: IConditionError[]
}

// ── API Payloads ──

export interface IGetKeywordPropertyOverridePayload {
    productid: number | string | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    versionid: number | string | null
    riderversionid: number | string | null
    service: string
    modelname: string
    propertycontext: string | null
    effectivedate: string | null
    keyword: string | null
}

export interface ISaveKeywordPropertyOverridePayload {
    productid: number | string | null
    riderid: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    companycode: string | null
    versionid: number | string | null
    riderversionid: number | string | null
    service: string
    apiname: string
    modelname: string
    propertycontext: string | null
    addedby: string | null
    keywordpropertyoverridelist: unknown[]
}

// ── Dropdown Option ──

export interface IPropertyOption {
    id: number
    keyword: string
    keyworddisplay: string
    keywordvalue: string
    status: string
    [key: string]: unknown
}

// ── Component & Hook Props ──

export interface ValidationsTabProps {
    apiFilter: IProductKeywordFilter
    keyword: string
    isLobFlow?: boolean
    readOnly?: boolean
}

export interface ValidationRuleInlineEditorProps {
    override: IKeywordPropertyOverride | null
    filterGroup: IFilterGroup
    onCancel: () => void
    onSave: (updated: IKeywordPropertyOverride, fg: IFilterGroup) => void
    propertyOptions: { value: string; label: string }[]
    operatorOptions: { value: string; label: string }[]
    keywordOptions: { value: string; label: string }[]
    isPropertyLoading: boolean
    isOperatorLoading: boolean
    isKeywordLoading: boolean
    onMount: () => void
    createEmptyOverride: () => IKeywordPropertyOverride
    createEmptyGroup: () => IFilterGroup
    createEmptyCondition: () => IOverrideCondition
    collectFlatConditions: (group: IFilterGroup) => IOverrideCondition[]
    validateOverride: (override: IKeywordPropertyOverride) => IOverrideError
    isSaving?: boolean
    readOnly?: boolean
    allKeywords: ProductKeyword[]
    fetchKeywordValues: (
        kwName: string
    ) => Promise<{ value: string; label: string }[]>
}

export interface IUseValidationsTabProps {
    apiFilter: IProductKeywordFilter
    keyword: string
    isLobFlow?: boolean
}
