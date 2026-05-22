/** Template entity returned by GetTemplateMaster API */
export interface ITemplateRow {
    templateuid: string
    templatename: string
    appcode: string
    isdeleted?: boolean
    updateddate?: string
    addeddate?: string
    [key: string]: unknown
}

/** Tab configuration for template groups */
export interface ITemplateTab {
    key: string
    label: string
    groupCode: string
    /** Sub-tabs within a main tab (e.g., Product Access / Product Config / Proposal) */
    subTabs?: ITemplateSubTab[]
}

/** Sub-tab within a main template tab */
export interface ITemplateSubTab {
    key: string
    label: string
    /** Group code used in fk_templategroupcode for API call */
    groupCode: string
}

/** Payload for DeleteTemplateMaster API */
export interface IDeleteTemplateMasterPayload {
    templateuid: string
    deletedby: string
    param?: { templateuid: string }
}

/** Payload for GetUIWorkflowData API */
export interface IGetUIWorkflowDataPayload {
    productid: null
    riderid: number
    lob: null
    sublob: null
    transactioncode: null
    calcstep: null
    effectivedate: null
    prodtype: string
    versionid: number
    fieldsToMatch: unknown[]
    filterparam: {
        templateid: string
    }
    inforequired: {
        WORKFLOWSTEPMAP: string
        WORKFLOWCONDITIONMASTER: string
        WORKFLOWSTEPTRANSITIONMAP: string
    }
    companycode: string
}

/** Workflow step from API */
export interface IWorkflowStep {
    id: number
    templateid: string
    journeystep: string
    sequencenumber: number
    description: string
    coordinate: string | null
    isdeleted: boolean
    isapplicable: boolean
    [key: string]: unknown
}

/** Workflow transition from API */
export interface IWorkflowTransition {
    transitionid: string
    templateid: string
    journeystep: string
    nextjourneystep: string
    isdeleted: boolean
    [key: string]: unknown
}

/** Single condition item inside metadata JSON */
export interface IWorkflowConditionMetadata {
    key: string
    value: string
    sequence: number
    conjunction: string | null
    conditionquery: string | null
    operatorsymbol: string
}

/** Workflow condition from API */
export interface IWorkflowCondition {
    id: number
    templateid: string
    conditiontype: 'STEP' | 'TRANSITION'
    referencecode: string
    key: string | null
    value: string | null
    operatorsymbol: string | null
    conjunction: string | null
    sequence: number
    conditionquery: string | null
    isdeleted: boolean
    metadata: string | null
}

/** Single coordinate item for SaveWorkflowStepMapCoordinate API */
export interface IWorkflowStepCoordinate {
    description: string
    journeystep: string
    coordinate: {
        x: string
        y: string
    }
}

/** Payload for SaveWorkflowStepMapCoordinate API */
export interface ISaveWorkflowStepMapCoordinatePayload {
    templateid: string
    listuiworkflowstepmapcoordinate: IWorkflowStepCoordinate[]
}

/** Single step item for SaveWorkflowStepMap API */
export interface ISaveWorkflowStepMapItem {
    id: number
    templateid: string
    journeystep: string
    sequencenumber: number
    updatedby: string
    updateddate: string
    companycode: string
    isapplicable: boolean
    description: string
    dependencies: string | null
}

/** Payload for SaveWorkflowStepMap API */
export interface ISaveWorkflowStepMapPayload {
    listuiworkflowstepmap: ISaveWorkflowStepMapItem[]
}

/** Single transition item for SaveWorkflowTransition API */
export interface ISaveWorkflowTransitionItem {
    transitionid: string | null
    templateid: string
    journeystep: string
    nextjourneystep: string
    isdeleted: boolean
}

/** Payload for SaveWorkflowTransition API */
export interface ISaveWorkflowTransitionPayload {
    addedby: string
    listuiworkflowtransition: ISaveWorkflowTransitionItem[]
    companycode: string
    param: {
        listuiworkflowtransition: ISaveWorkflowTransitionItem[]
    }
}

/** A single condition entry inside SaveWorkflowCondition */
export interface ISaveWorkflowConditionItem {
    key: string
    value: string
    operatorsymbol: string
    conjunction: string | null
    sequence: number
    conditionquery: string | null
}

/** Payload for SaveWorkflowCondition API */
export interface ISaveWorkflowConditionPayload {
    templateid: string
    conditiontype: 'STEP' | 'TRANSITION'
    referencecode: string
    multipleconditions: ISaveWorkflowConditionItem[]
    addedby: string
    isdeleted?: boolean
    info?: {
        inforequired: string
    }
}

/** Master keyword item for condition builder dropdown */
export interface IMasterKeyword {
    keyword: string
    keywordcaption: string
    [key: string]: unknown
}

/** API response for master keywords */
export interface IMasterKeywordsApiResponse {
    statusCode: number
    response: IMasterKeyword[]
}

/** Payload for SaveTemplateMaster API */
export interface ISaveTemplateMasterPayload {
    fktemplatecombinationuid: null
    templatename: string
    appcode: string
    parentproductid: null
    metadata: null
    appliedregcode: string
    fk_templategroupcode: string
    fk_templatetypecode: null
    templatevariationlevel: null
    addedby: string
    companycode: string
    referencetemplateuid: string | null
}

/** Single item from GetTemplateCustomConfig API response */
export interface ITemplateCustomConfigItem {
    templatecustomconfiguid: string
    templateuid: string
    journeycustomquescode: string
    journeycustomquesresp: string
    metadata: string | null
    regcode: string
    addedby: string
    updatedby: string
    addeddate: string
    updateddate: string
    sequence: number
    companycode: string
    isdeleted: boolean
}

/** Single item in SaveTemplateCustomConfig list */
export interface ISaveTemplateCustomConfigItem {
    templatecustomconfiguid: string
    journeycustomquescode: string
    journeycustomquesresp: string
    metadata: null
    sequence: number
    fk_templateuid: string
    regcode: string
    addedby: string
}

/** Payload for SaveTemplateCustomConfig API */
export interface ISaveTemplateCustomConfigPayload {
    fk_templateuid: string
    listsavetemplatecustomconfig: ISaveTemplateCustomConfigItem[]
    companycode: string
    addedby: string
    param: {
        listsavetemplatecustomconfig: ISaveTemplateCustomConfigItem[]
        addeddate: string
    }
}

/** kycdata JSON item inside journeycustomquesresp */
export interface IKycDataItem {
    type: string
    minattempts: string
    isallowed: boolean
    iseditable: boolean
}

/** ocrdoclist JSON item inside journeycustomquesresp */
export interface IOcrDocItem {
    doctype: string
    minattempts: string
    isallowed: boolean
}

/** Single section item from GetUISectionList API */
export interface IUISectionItem {
    sectionname: string
    sectioncode: string
    parentsectioncode: string | null
    module: string
    moduleformcode: string
    parentid: string | null
    controlid: string | null
}

/** Single form control item from GetModuleFormMappingForm API */
export interface IModuleFormMappingItem {
    id: number
    sequence: number
    parentid: string
    controlid: string
    controlidproperty: Record<string, unknown> | null
    caption: string
    controltype: string
    filterdataquery: string | null
    fieldvaluemasterdata: string
    regcode: string
    productid: string | null
    riderid: string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    companycode: string
}

/** Payload for GetModuleFormMappingForm API */
export interface IGetModuleFormMappingPayload {
    module: string
    moduleformcode: string
    productid: string | null
    sublob: string | null
    riderid: string | null
    lob: string | null
    transactioncode: string | null
    companycode: string
}

/** Response from GetModuleFormMappingForm API */
export interface IModuleFormMappingResponse {
    module: string
    moduleformcode: string
    moduleformmappingformdata: IModuleFormMappingItem[]
}

/** Response from GetTemplatelogo API */
export interface ITemplateLogoResponse {
    templogocontentuid: string
    templateuid: string
    logobase64: string
    isbeforemainlogo: boolean
}

/** Payload for GetTemplatelogo API */
export interface IGetTemplateLogoPayload {
    templateuid: string
    companycode: string
    addedby: string
}

/** Payload for SaveUpdateTemplatelogo API */
export interface ISaveTemplateLogoPayload {
    templateuid: string
    companycode: string
    logobase64: string
    isbeforemainlogo: boolean
    addedby: string
    templatelogocontentuid?: string
    param: {
        templateuid: string
        logobase64: string
        isbeforemainlogo: boolean
        templatelogocontentuid?: string
    }
}

/** Payload for DeleteTemplatelogo API */
export interface IDeleteTemplateLogoPayload {
    templogocontentuid: string
    templateuid: string
    companycode: string
    deletedby: string
}

/** Single item from GettemplateLoaderList API response */
export interface ITemplateLoaderItem {
    sectionsmapped: number
    loadercode: string
    templateloadername: string
    loadercontentid: string
}

/** Payload for GettemplateLoaderList API */
export interface IGetTemplateLoaderListPayload {
    productid: null
    riderid: null
    prodtype: null
    lob: null
    sublob: null
    versionid: null
    fktemplateuid: string
    companycode: string
}

/** Loader message item inside loadercontrolvalue JSON */
export interface ILoaderMessageItem {
    message: string
    sequence: number
}

/** Response from GetLoaderFromLoaderCode API */
export interface ILoaderDetailResponse {
    temploadercontentuid: string
    fktemplateuid: string | null
    loadercode: string
    loadercontrolvalue: string
}

/** Payload for GetLoaderFromLoaderCode API */
export interface IGetLoaderFromLoaderCodePayload {
    loadercontentuid: null
    loadercode: string
    companycode: string
}

/** Payload for Gettemplateloader API (Edit mode) */
export interface IGetTemplateLoaderPayload {
    loadercontentuid: string
    loadercode: string
    companycode: string
}

/** Params for useThemesSection hook */
export interface IUseThemesSectionParams {
    templateId: string
    companycode: string
}

/** Single theme item from GetAllTheme API response */
export interface IThemeItem {
    id: number
    regcode: string
    themecode: string
    themedetails: string
    addedby: string
    updatedby: string
    addeddate: string
    updateddate: string
    isdeleted: boolean
}

/** Parsed themedetails JSON color section — keys are dynamic from database */
export interface IThemeColors {
    [key: string]: string | Record<string, string>
    common: Record<string, string>
}

/** Parsed themedetails JSON font sizes section */
export interface IThemeFontSizes {
    [key: string]: string
}

/** Parsed themedetails JSON structure */
export interface IParsedThemeDetails {
    color: IThemeColors
    fontsizes: IThemeFontSizes
    fontfamily: Record<string, string>
}

/** Payload for GetAllTheme API */
export interface IGetAllThemePayload {
    themecode: string
    regcode: string
    sourcefilter: string
}

/** Payload for fetching all themes list (Choose Theme) */
export interface IGetAllThemeListPayload {
    regcode: string
    param: {
        regcode: string
    }
}

/** Payload for SaveAllTheme API */
export interface ISaveAllThemePayload {
    id: number
    regcode: string
    themecode: string
    themedetails: string
    updatedby: string
}

/** Payload for UpdateThemeMaster API */
export interface IUpdateThemeMasterPayload {
    id: number
    regcode: string
    themecode: string
    themedetails: string
    addedby: string
}

/** Payload for SaveThemeMaster API (create new theme) */
export interface ISaveThemeMasterPayload {
    regcode: string
    themecode: string
    themedetails: string
    addedby: string
}

/** Payload for SaveTemplateThemeMapping API (Choose Theme → Continue) */
export interface ISaveTemplateThemeMappingPayload {
    themecode: string
    addedby: string
    templateuid: string
    iscustomized: boolean
}

/** Response from GetTemplateTheme API */
export interface ITemplateThemeResponse {
    thememappinguid: string
    templateuid: string
    themecode: string
    metadata: string | null
    regcode: string
    addedby: string
    updatedby: string
    addeddate: string
    updateddate: string
    iscustomized: boolean
    companycode: string
    isdeleted: boolean
}

/** Params for useLoadersSection hook */
export interface IUseLoadersSectionParams {
    templateId: string
    companycode: string
}

/** Props for ThemesSection component */
export interface IThemesSectionProps {
    templateId: string
    companycode: string
}

/** Props for LoadersSection component */
export interface ILoadersSectionProps {
    templateId: string
    companycode: string
    isAddModalOpen: boolean
    onCloseAddModal: () => void
}

/** Props for AddLoaderModal component */
export interface IAddLoaderModalProps {
    isOpen: boolean
    templateId: string
    companycode: string
    editItem?: ITemplateLoaderItem | null
    onClose: () => void
    onSaveSuccess?: () => void
}

/** Single item from GetUISectionLoaderList API response */
export interface IUISectionLoaderItem {
    sectionid: string
    sectionname: string
    module: string
    moduleformcode: string
    metadata: string | null
    loadercode: string
    companycode: string
    sectioncode: string
}

/** Payload for GetUISectionLoaderList API */
export interface IGetUISectionLoaderListPayload {
    fktemplateuid: string
    loadercontentuid: string
    loadercode: string
    companycode: string
}

/** Payload for GettemplateLoaderSectionsList API */
export interface IGetTemplateLoaderSectionsListPayload {
    fktemplateuid: string
    loadercontentuid: string
    companycode: string
}

/** Payload for SaveSectionLoaderMapping API */
export interface ISaveSectionLoaderMappingPayload {
    loadercontentuid: string
    loadercode: string
    fktemplateuid: string
    sectioncodes: string[]
    companycode: string
    addedby: string
}

/** Payload for DeleteLoader API */
export interface IDeleteLoaderPayload {
    loaderid: string
    loadercode: string
    companycode: string
    deletedby: string
}

/** Props for LoaderSectionModal component */
export interface ILoaderSectionModalProps {
    isOpen: boolean
    templateId: string
    companycode: string
    loaderItem: ITemplateLoaderItem | null
    onClose: () => void
    onSaveSuccess?: () => void
}

/** Payload for SaveUILoaderContent API */
export interface ISaveUILoaderContentPayload {
    temploadercontentuid: string | null
    fktemplateuid: string
    loadercode: string
    loadercontrolvalues: string
    templateloadername: string
    metadata: null
    addedby: string
    companycode: string
    appcode: string
}

/** Row item from GetTemplateProductAccessData API */
export interface ITemplateProductAccessRow {
    templateproductaccessuid: string
    templateuid: string
    productid: number
    productsequence: number
    metadata: string | null
    regcode: string
    addedby: string
    updatedby: string
    addeddate: string
    updateddate: string
    isdeleted: boolean
    fromversionid: number | null
    toversionid: number | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    companycode: string | null
    productname: string | null
    lob: string | null
    sublob: string | null
    isdefault: boolean
    templateu: string | null
    [key: string]: unknown
}

/** Navigation state passed when clicking a template row */
export interface ITemplateNavigationState {
    template: ITemplateRow
    subTabKey: string | null
    groupCode: string
}

/** Single product item in SaveTemplateProducts payload */
export interface ISaveTemplateProductItem {
    productid: number
    productname: string
    lob: string | null
    sublob: string | null
}

/** Payload for SaveTemplateProducts API */
export interface ISaveTemplateProductsPayload {
    templateuid: string
    templateproducts: ISaveTemplateProductItem[]
}
// ─── Banner Types ────────────────────────────────────────────────────────────

/** Response from GetBannerFromBannerCode API */
export interface IBannerDetailResponse {
    tempbannercontentuid: string
    fktemplateuid: string | null
    bannercode: string
    bannercontrolvalue: string
}

/** Payload for GetBannerFromBannerCode API (Add mode) */
export interface IGetBannerFromBannerCodePayload {
    bannercontentuid: string | null
    bannercode: string
    companycode: string
}

/** Payload for Gettemplatebanner API (Edit mode) */
export interface IGetTemplateBannerPayload {
    bannercontentuid: string
    companycode: string
}

/** Parsed BANNERICON from bannercontrolvalue JSON */
export interface IBannerIconData {
    Text: string
    Image: string
}

/** Parsed BANNERCTATEXT from bannercontrolvalue JSON */
export interface IBannerCTAData {
    Text: string
    ModuleForm?: string
    RedirectionURL?: string | null
    OpenInNewTab?: boolean | string | null
}

/** Parsed BANNERTEXT from bannercontrolvalue JSON */
export interface IBannerTextData {
    Text: string
}

/** Parsed BANNERIMAGE from bannercontrolvalue JSON */
export interface IBannerImageData {
    Image: string
}

/** Parsed bannercontrolvalue JSON structure */
export interface IBannerControlValue {
    BANNERICON?: IBannerIconData
    BANNERTEXT?: IBannerTextData
    BANNERIMAGE?: IBannerImageData
    BANNERCTATEXT?: IBannerCTAData
    SHOWCANCELBUTTON?: boolean | null
}

/** Props for AddBannerModal component */
export interface IAddBannerModalProps {
    isOpen: boolean
    templateId: string
    companycode: string
    editItem?: ITemplateBannerItem | null
    onClose: () => void
    onSaveSuccess?: () => void
}

/** Single item from GettemplateBannerList API response */
export interface ITemplateBannerItem {
    sectionsmapped: number
    bannercode: string
    templatebannername: string
    bannercontentid: string
}

/** Payload for GettemplateBannerList API */
export interface IGetTemplateBannerListPayload {
    fktemplateuid: string
    companycode: string
}

/** Params for useBannersSection hook */
export interface IUseBannersSectionParams {
    templateId: string
    companycode: string
}

/** Props for BannersSection component */
export interface IBannersSectionProps {
    templateId: string
    companycode: string
    isAddModalOpen: boolean
    onCloseAddModal: () => void
}

/** Single item from GetUISectionBannerList API response */
export interface IUISectionBannerItem {
    sectionid: number
    sectionname: string
    module: string
    moduleformcode: string
    metadata: string | null
    bannercode: string
    companycode: string
    sectioncode: string
}

/** Payload for GetUISectionBannerList API */
export interface IGetUISectionBannerListPayload {
    companycode: string
    fktemplateuid: string
    bannercontentuid: string
}

/** Props for BannerSectionModal component */
export interface IBannerSectionModalProps {
    isOpen: boolean
    templateId: string
    companycode: string
    bannerItem: ITemplateBannerItem | null
    onClose: () => void
    onSaveSuccess?: () => void
}

/** Payload for GettemplateSectionsList API (banner saved sections) */
export interface IGetTemplateBannerSectionsListPayload {
    fktemplateuid: string
    bannercontentuid: string
    companycode: string
}

/** Payload for DeleteBanner API */
export interface IDeleteBannerPayload {
    bannerid: string
    bannercode: string
    companycode: string
    deletedby: string
}

/** Payload for SaveSectionBannerMapping API */
export interface ISaveSectionBannerMappingPayload {
    bannercode: string
    bannercontentuid: string
    fktemplateuid: string
    sectioncodes: string[]
    companycode: string
    addedby: string
}

/** Configuration fields for UpdateTemplateProductAccessData API */
export interface ITemplateProductAccessConfig {
    isonepagerallowed: boolean
    isrecommended: boolean
    posversionallowed: boolean
    ispartnerdiscountallowed: boolean
    wmmallowed: boolean
    isisnpallowed: boolean
    isnginjourney: boolean
    isshortjourneyallowed: boolean
    isstaffrateallowed: boolean
    issisoallowed: boolean
    sisominpremiumamt: number
    pivcforir: string
    pivcfornri: string
}

/** Payload for UpdateTemplateProductAccessData API */
export interface IUpdateTemplateProductAccessPayload {
    templateproductaccessuid: string
    templateuid: string
    productid: number
    templateproductaccessconfigs: ITemplateProductAccessConfig
    companycode: string
    addedby: string
}

/** Payload for UpdateDefaultProduct API */
export interface IUpdateDefaultProductPayload {
    templateuid: string
    templateproductaccessuid: string
    addedby: string
    companycode: string
}

/** Fund strategy item for fund listing */
export interface IFundStrategyItem {
    keywordvalue: string
    keyworddisplay: string
    isAllowed: boolean
    [key: string]: unknown
}

/** Navigation state for fund listing page */
export interface IFundListingNavState {
    templateName?: string
    productName?: string
}

/** Navigation state for fund details page */
export interface IFundDetailsNavState {
    templateId: string
    templateName: string
    productId: number
    productName: string
    fundStrategyCode: string
    fundStrategyName: string
    companycode: string
    /** When set, this is a nested (second-level) view — no action buttons */
    frombondliquid?: string | null
}

/** Single property inside a fund master item */
export interface IFundInputProperty {
    propertyname: string
    propertyvalue: string | number | null
    hasdependency: boolean
}

/** Single fund master item from GetFundsMasterList API response */
export interface IFundMasterItem {
    inputkey: string
    fundname?: string
    fundcode?: string
    fundid?: number
    fundtype?: string
    fundallocated?: number | null
    isvisible?: boolean
    listinputproperties?: IFundInputProperty[]
    [key: string]: unknown
}

/** Payload for GetFundsMasterList API */
export interface IGetFundsMasterListPayload {
    fktemplateuid: string
    productid: number
    fundstrategycode: string
    frombondliquid: string | null
    companycode: string
    param: {
        productid: number
        fundstrategycode: string | number
    }
}

/** Single fund detail item in SaveTemplateFundAllocation payload */
export interface ISaveFundDetailItem {
    inputkey: string
    listinputproperties: {
        propertyname: string
        propertyvalue: number | string | null
        hasdependency: boolean
    }[]
}

/** Payload for SaveTemplateFundAllocation API */
export interface ISaveTemplateFundAllocationPayload {
    fktemplateuid: string
    productid: number
    fundstrategycode: string
    fundsdetail: ISaveFundDetailItem[]
    metadata: null
    hasaddlcondition: null
    addlcondition: null
    fromversionid: null
    toversionid: null
    fromeffectivedate: null
    toeffectivedate: null
    addedby: string
    keywordgroupid: null
    module: null
    moduleformcode: null
    parentcontrolid: null
    frombondliquid: string | null
    companycode: string
}

/** Navigation state for fund more details page (per-fund view with tabs) */
export interface IFundMoreDetailsNavState {
    templateId: string
    templateName: string
    productId: number
    productName: string
    fundStrategyCode: string
    fundStrategyName: string
    companycode: string
    fundCode: string
    fundName: string
    lob?: string
    sublob?: string
}

/** Fund input row for Product Input tab */
export interface IFundInputRow {
    propertyname: string
    propertyvalue: string | null
    hasdependency: boolean
    templateproductinputuid: string
}

/** Product keyword row for Product Input keyword table */
export interface IProductKeywordRow {
    keywordid: string
    keyword: string
    keywordcaption: string
    keywordtype: string
}

/** Payload for getproductkeyword API in fund context */
export interface IGetProductKeywordPayload {
    productid: number
    riderid: string | null
    keywordgroupid: string[]
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    fieldsToMatch: string[]
    prodtype: string
    companycode: string
    versionid: string
}

/** Validation rule row for Product Validation tab */
export interface IValidationRuleRow {
    id: string
    ruleName: string
    type: string
    keyword: string
    conditionType: string
    dependency: string
    sequenceNo: number
}

/** Navigation state for rider listing page */
export interface IRiderListingNavState {
    templateName?: string
    productName?: string
}

/** Single rider item from GetRiderMasterList API response */
export interface IRiderMasterItem {
    productid: number
    productname: string | null
    shortform: string | null
    lob: string | null
    sublob: string | null
    status: string | null
    /** Computed field: true if rider is NOT in GetTemplateProductMetaDetail, false if present */
    isAllowed: boolean
    [key: string]: unknown
}

/** Payload for GetTemplateProductMetaDetail API */
export interface IGetTemplateProductMetaDetailPayload {
    templateuid: string
    productid: number
    referencetype: string
    companycode: string
    param: {
        templateuid: string
        productid: number
        referencetype: string
    }
}

/** Single item from GetTemplateProductMetaDetail API response */
export interface ITemplateProductMetaDetailItem {
    refid: number
    flagvalue: boolean
    [key: string]: unknown
}

/** Single ref object in SaveTemplateProductMetaDetail payload */
export interface ISaveTemplateProductMetaRefObj {
    refid: number
    flagvalue: boolean
}

/** Payload for SaveTemplateProductMetaDetail API */
export interface ISaveTemplateProductMetaDetailPayload {
    templateuid: string
    productid: number
    refobj: ISaveTemplateProductMetaRefObj[]
    referencetype: string
    companycode: string
    addedby: string
}

/** Single product item extracted from GetAllProductConfig API response */
export interface IProductMasterItem {
    productid: number
    productname: string
    prodtype: string | null
    lob: string | null
    sublob: string | null
    status: string | null
    companycode: string | null
    [key: string]: unknown
}
/** Payload for SaveUIBannerContent API */
export interface ISaveUIBannerContentPayload {
    tempbannercontentuid: string | null
    fktemplateuid: string
    referencecode: null
    templatebannername: string
    bannercode: string
    bannercontrolvalues: string
    productid: null
    appcode: string
    addedby: string
    companycode: string
}

// ─── Error Types ────────────────────────────────────────────────────────────

/** Single error item from GetApiErrorMessages API response */
export interface ITemplateErrorItem {
    apimsguid: string
    tempapimsguid: string | null
    apicode: string
    apiname: string
    apistatuscode: string
    apirespproperty: string
    apicurrentmsg: string
    apiresponcemsg: string | null
    metadata: string | null
    isdeleted: boolean
    [key: string]: unknown
}

/** Payload for GetApiErrorMessages API */
export interface IGetApiErrorMessagesPayload {
    companycode: string
    productid: null
    riderid: null
    prodtype: null
    lob: null
    sublob: null
    versionid: null
    fktemplateuid: string
}

/** Single system error item from GetSystemErrorMessages API response */
export interface ISystemErrorItem {
    messageid: number
    tempapimsguid: string | null
    messagecodetype: string
    messagekeytype: string
    messagetype: string
    message: string
    responcemessage: string | null
    regcode: string | null
    metadata: string | null
    isdeleted: boolean | null
    [key: string]: unknown
}

/** Payload for GetSystemErrorMessages API */
export interface IGetSystemErrorMessagesPayload {
    companycode: string
    regcode: string
    appcode: string
    fktemplateuid: string
}

/** Payload for SaveApiMsgTemplate API */
export interface ISaveApiMsgTemplatePayload {
    productid: null
    riderid: null
    prodtype: null
    selectedLOB: null
    selectedSubLOB: null
    selectedVersionId: null
    tempapimsguid: string | null
    fktemplateuid: string
    standardorcustom: string | null
    messagecategory: string
    referencecode: string
    apirespmessage: string
    appcode: string
    addedby: string
}

/** Single product standard error item from GetProductStandardErrorMsgs API response */
export interface IProductStandardErrorItem {
    errorcode: string
    currerrormessage: string
    updatederrormessage: string | null
    tempmsguid: string | null
}

/** Payload for GetProductStandardErrorMsgs API */
export interface IGetProductStandardErrorPayload {
    calcstep: string
    keycategory: string
    keyname: string
    fktemplateuid: string
}

/** Single product custom error item from GetProductCustomErrorMsgs API response */
export interface IProductCustomErrorItem {
    validationcode: string
    message: string
    revisedmessage: string | null
    tempmsguid: string | null
    [key: string]: unknown
}

/** Payload for GetProductCustomErrorMsgs API */
export interface IGetProductCustomErrorPayload {
    productid: number
    riderid: null
    lob: string | null
    sublob: string | null
    transactioncode: null
    calcstep: null
    effectivedate: string
    versionid: number
    fieldsToMatch: null
    prodtype: null
    companycode: string
    appcode: string
    appliedbyregcode: string
    templatecode: null
    fktemplateuid: string
}

/** Params for useErrorsSection hook */
export interface IUseErrorsSectionParams {
    templateId: string
    companycode: string
    activeTab: string
    activeProductSubTab?: string
}

/** Props for ErrorsSection component */
export interface IErrorsSectionProps {
    templateId: string
    companycode: string
}

/** Props for ErrorConfigModal component */
export interface IErrorConfigModalProps {
    isOpen: boolean
    templateId: string
    companycode: string
    item: ITemplateErrorItem | null
    onClose: () => void
    onSaveSuccess?: () => void
}

/** Props for SystemErrorConfigModal component */
export interface ISystemErrorConfigModalProps {
    isOpen: boolean
    templateId: string
    companycode: string
    item: ISystemErrorItem | null
    onClose: () => void
    onSaveSuccess?: () => void
}

/** Props for ProductStandardErrorConfigModal component */
export interface IProductStandardErrorConfigModalProps {
    isOpen: boolean
    templateId: string
    item: IProductStandardErrorItem | null
    onClose: () => void
    onSaveSuccess?: () => void
}
