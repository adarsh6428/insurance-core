import { ProductKeyword } from '@/types'

export type ProductSetupTabType =
    | 'basic'
    | 'input'
    | 'ptppt'
    | 'fund'
    | 'risk'
    | 'addon'
    | 'coverage'
    | 'policyterm'
    | 'relationship'
    | 'geography'

export type InputFromSource = 'RISK' | 'COVERAGE' | 'RISKANDCOVERAGE'

export interface IInputContext {
    from: InputFromSource
    riskitemcode?: string
    coveragecode?: string
    coverageriskcategory: 'RISKITEM_ATTR' | 'COV_ATTR'
}

export interface ITabProps {
    onSave: (data: unknown) => void
}

export interface IBasicFormData {
    productType: string
    productId: string
    productName: string
    version: string
    uin: string
    lob: string
    subLob: string
    launchDate: string
    description: string
    isProductLocked: boolean
    isKYPApplicable: boolean
    isCISApplicable: boolean
    isPASAApplicable: boolean
}

export interface FieldValueCodeOption {
    keyworddisplay: string
    keywordvalue: string
    companycode?: string
    metadata?: string
    [key: string]: unknown
}

// API Response Types
export interface ProductMasterRecord {
    productid: number
    version: string | null
    productname: string
    productuin: string | null
    effectivetilldate: string | null
    prodtype: string
    effectivefromdate: string | null
    description: string | null
    imageurl: string | null
    url: string | null
    shortform: string | null
    islocked: boolean
    regcode: string
    status: string
    lob: string
    sublob: string
    companycode: string
    metadata: string | null
    fromeffectivedate: string
    toeffectivedate: string | null
}

export interface ProductDetailsResponse {
    statusCode: number
    statusMsg: string
    response?: ProductMasterRecord[]
    totalRecords?: number
}

export interface IPaymentTerm {
    id: string
    name: string
    frequency: string
    mode: string
    gracePeriod: number
    lateFee: number
    description: string
    isActive: boolean
}

export interface IFundMapping {
    id: string
    fundName: string
    fundCode: string
    fundType: string
    allocationPercentage: number
    riskLevel: string
    minInvestment: number
    description: string
    isActive: boolean
}

export interface IRiskCoverage {
    productcoveragemapuid: string
    coveragecode: string
    coveragename: string
    coveragegroup: string
    coveragegroupcode: string | null
    coveragedescription: string | null
    coveragetype: string | null
    dependentcoveragecode: string | null
    coverageflag: string | null
    coverageamount: string | null
    fromeffectivedate: string | null
    toeffectivedate: string | null
    covercalcdescr: string | null
    covercategorybaseaddon: string | null
    covercategorybenefitpremisc: string | null
    refcoveramount: string | null
    outputformula: string | null
    iscoveragerequired: string | null
    lob: string
    sublob: string | null
    regcode: string
    companycode: string
    fromversionid: string | number
    [key: string]: string | number | boolean | null | undefined
}

export interface IRiskItem {
    riskitemmasteruid?: string | null
    productriskitemmapuid: string
    riskitemcode: string
    riskitemname: string
    parentriskitemcode?: string | null
    parentriskitem?: string | null
    coveragescope?: string | null
    [key: string]: string | number | boolean | null | undefined
}

export type RiskCoverageSubTab = 'coverage' | 'risk' | 'risk_coverage_mapping'

export interface CoverageSubTabProps {
    coverageItems: IRiskCoverage[]
    onExport: () => void
}

export interface CoverageFormValues {
    coveragecode: string
    coveragename: string
    coveragegroup: string
    coveragedescription: string
    coveragetype: string
    coverageamount: string
}

export interface CoverageGroupMasterItem {
    coveragegroupcode: string
    coveragegroupname?: string
    [key: string]: string | number | boolean | null | undefined
}

export interface RiskFormValues {
    riskitemcode: string
    riskitemname: string
    parentriskitem: string
    coveragescope: string
}

export type RiskItemBasic = Pick<
    IRiskItem,
    | 'riskitemcode'
    | 'riskitemname'
    | 'parentriskitemcode'
    | 'coveragescope'
    | 'riskitemmasteruid'
>

export type RiskItemWithSelection = RiskItemBasic & { isSelected: boolean }

export type CoverageItemWithSelection = IRiskCoverage & { isSelected: boolean }

export interface RiskSubTabProps {
    riskItems: IRiskCoverageMapping[]
    riskCoverageItems: IRiskCoverageMapping[]
    onExport: () => void
}

export interface SaveProductCoverageRiskMapItem {
    coverageriskitemmapuid?: string
    productcoverageriskmapuid?: string
    updatedby?: string | null
    riskitemname: string | null
    coveragecode: string | null
    riskitemcode: string | null
    regcode: string | null
    companycode: string | null
    fromversionid: string | null
    addedby: string | null
    lob: string | null
    sublob?: string | null
}

export interface RiskCoverageMappingSubTabProps {
    riskItems: IRiskCoverageMapping[]
    coverageItems: IRiskCoverage[]
    riskCoverageItems: IRiskCoverageMapping[]
    onExport: () => void
    onSaveMapping?: (items: SaveProductCoverageRiskMapItem[]) => void
    isSaving?: boolean
}

export interface RiskCoverageMappingFormValues {
    riskSearch: string
    coverageSearch: string
}

export interface RiskCoverageMappingEditFormValues {
    riskitemcode: string
    riskitemname: string
    coveragecode: string
    coveragename: string
}
export interface IRiskCoverageMapping {
    productcoverageriskmapuid: string
    coverageriskitemmapuid?: string
    productriskitemmapuid?: string
    lob: string
    sublob: string | null
    productid: number
    riderid: string | null
    transactioncode: string
    calcstep: string
    prodtype: string
    coveragetype: string | null
    riskitemcode: string
    coveragecode: string
    coveragename: string
    riskitemname: string
    coverageflag: string
    coverageamount: string
    parentcoveragecode: string | null
    addontype: string
    coveragecategory: string
    premcalcatcovlevel: string | null
    fromversionid: number
    toversionid: string | null
    fromeffectivedate: string
    toeffectivedate: string | null
    regcode: string
    companycode: string
    metadata: string | null
    [key: string]: string | number | boolean | null | undefined
}
export interface IRiskItemResponse {
    response: IRiskItem[]
}

export interface IAddOn {
    id: string
    name: string
    code: string
    type: string
    category: string
    premiumRate: number
    maxCoverage: number
    minAge: number
    maxAge: number
    description: string
    benefits: string[]
    isActive: boolean
    isPopular: boolean
}

export interface ICoverageType {
    applicable: boolean
    familyCombo: boolean
    type: string
    setupStatus: 'Manage Setup' | null
}

export interface InsuredCategoryItem {
    id?: string
    selected?: boolean
    familyCombo?: boolean
    category?: string
    minCount?: number
    maxCount?: number
    section?: string
    isSubset?: boolean
    subset?: string
    // API response fields
    keywordvalue?: string
    keyworddisplay?: string
    mincount?: number
    maxcount?: number
    issubset?: boolean
    familycombo?: number
    [key: string]: unknown
}

export interface InsuredCategoryResponse {
    statusCode?: number
    statusMsg?: string
    response?: InsuredCategoryItem[]
}

// Type for all possible field values in InsuredCategoryItem
export type InsuredCategoryFieldValue =
    | string
    | number
    | boolean
    | undefined
    | null
    | { target: { value: string | number | boolean } } // For input events
    | { value: string | number | boolean } // For select events
    | (string | number | boolean)[] // For select arrays

export interface FamilyComboItem {
    id?: string
    applicable?: boolean
    familyId?: string
    // API response fields
    keywordvalue?: string
    keyworddisplay?: string
    isapplicable?: number
    [key: string]: unknown
}

export interface FamilyComboResponse {
    statusCode?: number
    statusMsg?: string
    response?: FamilyComboItem[]
}

export interface InsuredCategorySidePanelProps {
    isOpen: boolean
    onClose: () => void
    coverageType?: string
    coverageTypeDisplay?: string
    hasFamilyCombo?: boolean
}

export interface FamilyComboTabProps {
    coverageType?: string
    onCompleteSetup?: () => void
    insuredCategorySaveResponse?: unknown
}

export interface ICoverageTypeRow {
    id: string
    applicable: boolean
    familyCombo: boolean
    type: string
    keywordvalue: string
    keyworddisplay: string
    keywordvalueid?: string
    [key: string]: unknown
}

export interface CoverageTypeItem {
    id?: string
    applicable?: boolean
    familyCombo?: boolean
    type?: string
    keywordvalue?: string
    keyworddisplay?: string
    keywordvalueid?: string
    [key: string]: unknown
}
// Coverage Type API Types
export interface ICoverageTypeRequest {
    productid: string
    riderid: string | null
    lob: string
    transactioncode: string
    calcstep: string
    sublob: string | null
    effectivedate: string | null
    prodtype: string
    versionid: string | null
    keyword: string
    companycode: string
    param: {
        keyword: string[]
    }
}
export interface ICoverageTypeResponse {
    statusCode: number
    statusMsg: string
    data: ProductKeyword[]
}

export interface IGeography {
    id: string
    name: string
    code: string
    type: string
    isActive: boolean
    loadingFactor?: number
    serviceTax?: number
}

export interface IPolicyTerm {
    id: string
    termType: string
    minTerm: number
    maxTerm: number
    premiumFrequency: string
    gracePeriod: number
    isActive: boolean
}

export interface IRelationship {
    id: string
    relationshipType: string
    relationshipCode: string
    minAge: number
    maxAge: number
    maxPercentage: number
    isMandatory: boolean
    isActive: boolean
}

//# services types

// Basic information
export interface CommonCRUDRequest {
    req: {
        tablename: string
        conditions?: string
        databasename: string
        filterparams?: {
            StartFrom?: string
            NoOfRecord?: string
        }
    }
    methodname: 'GetData' | 'InsertData' | 'UpdateData' | 'DeleteData'
    skipAppCode?: boolean
    skipCompanyCode?: boolean
}

export interface CommonCRUDResponse {
    statusCode: number
    statusMsg: string
    Item1?: {
        datatableresponse?: object[]
    }
    totalRecords?: number
}

//# genericinput

export interface GetKeywordsParams {
    productId: number
    transactioncode: string
    calcstep: string
    companycode: string
    keyword: string
}

export interface getKeywordsResponse {
    statusCode: number
    statusMsg: string
    data: ProductKeyword[]
}

export interface fetchMasterKeywordsResponse {
    statusCode: number
    statusMsg: string
    data: ProductKeyword[]
}

export interface getProductKeywordParams {
    productid: string
    fieldsToMatch: string[]
    riderid: string | null
    lob: string
    transactioncode: string
    calcstep: string
    sublob: string
    prodtype: string
    companycode: string
    versionid: string
    keywordsection: string
    keywordgroupid: string[]
    isdependacy: boolean
    regcode?: string
    keyword?: string
}

export interface getProductKeywordResponse {
    statusCode: number
    statusMsg: string
    data: ProductKeyword[]
}

export type InputSubTab =
    | 'mode'
    | 'life_assured'
    | 'proposer'
    | 'bonus_scenario'
    | 'product_channel'

export interface KeywordSectionTableProps {
    title: string
    keywordsection: string
    showSettings?: boolean
    onSave?: (selectedItems: IKeywordSectionDetail[]) => void
}

export interface IKeywordSectionDetail extends ProductKeyword {
    isselected: boolean
    keywordid?: string | null
}

export type ILifeAssuredDetail = IKeywordSectionDetail
export type IProposerDetail = IKeywordSectionDetail
export type IProsperDetail = IKeywordSectionDetail

export interface IBonusScenario {
    id: string
    selected: boolean
    key: string
    value: string
}

export interface IProductChannel {
    id: string
    selected: boolean
    channelName: string
    value: string
}

export interface IMasterData extends ProductKeyword {
    isSelected: boolean
    keyworddisplay: string
    keywordvalue: string
    keywordvalueId?: string | null
    parsedMetadata?: string | number
    hasFundInput?: boolean
    originalKeywordValue?: string
}

/* -------------------------------------------------------------------------- */
/*                          Fund Mapping Types                                */
/* -------------------------------------------------------------------------- */

export interface FundMasterRecord {
    fundcode: string
    funddescription?: string
    fundname?: string
    fundtype?: string
    fundmasteruid?: string
    fundfmcid?: number | string
    [key: string]: string | number | boolean | null | undefined
}

export interface FundRuleRecord {
    fundallocation?: string
    fundstrategycode?: string
    productid?: number
    [key: string]: string | number | boolean | null | undefined
}

export interface SettingsFormValues {
    selectedFund: string
}

export interface AddStrategyFormValues {
    strategyCode: string
    strategyName: string
}

export interface FundRuleItem {
    fundruleid: number
    productid: number
    fundstrategycode: string
    fromage: number
    toage: number
    frompm: number
    topm: number
    fromremainingpm: number
    toremainingpm: number
    metadata: string | null
    fundallocation: string
    companycode: string
    [key: string]: string | number | boolean | null | undefined
}

export interface FundRuleDependOn {
    age: boolean
    pm: boolean
    remainingpm: boolean
}

export interface GetFundRuleResponse {
    fundRules: FundRuleItem[]
    dependon: FundRuleDependOn
}

export interface FundAllocationItem {
    fundcode: string
    defaultfund?: number
    [key: string]: string | number | boolean | null | undefined
}
export interface ProductFundMapRecord {
    fundcode: string
    fundstrategycode: string
    productid: number | string
    companycode: string
    defaultfund?: boolean | number
    [key: string]: string | number | boolean | null | undefined
}
export type FundSubTab = 'fund_mapping' | 'fund_strategy_creation'

export interface FundMappingRow extends FundMasterRecord {
    isDefault: boolean
    isFundApplicable: boolean
}

export interface FundMappingSubTabProps {
    fundMasterRaw: FundMasterRecord[]
    activeFundStrategyCode: string
}

export interface FundStrategyCreationSubTabProps {
    masterValue: ProductKeyword[]
    fundMasterRaw: FundMasterRecord[]
    onNavigateToMapping: (strategyCode: string) => void
}

export interface UpsertMasterKeywordValueItem {
    lob: string
    sublob: string | null
    productid: number
    transactioncode: string
    keyword: string
    keyworddisplay: string
    keywordvalue: string
    metadata?: string
    regcode: string
    addedby: string | null
    id?: string | null
}

export interface SaveProductFundMapItem {
    fundstrategycode: string
    productid: number
    transactioncode: string
    fundcode: string
    fromeffectivedate: string
    toeffectivedate: string
    companycode: string
    regCode: string
    defaultfund: number
}

export interface SaveFundRuleItem {
    productid: number
    fundstrategycode: string
    fromage: string
    toage: string
    frompm: string
    topm: string
    fromremainingpm: string
    toremainingpm: string
    addedby: string | null
    addeddate: string
    regcode: string
    fundallocation: string
    companycode: string
    fromversionid: number
    fundruleid: number
    toversionid: number
    fromeffectivedate: string | null
    toeffectivedate: string | null
}

export interface CommonCRUDApiResponse<T = unknown> {
    statusCode: number
    statusMsg: string
    Item1?: {
        datatableresponse?: T[]
    }
    response?: T[]
}
/* -------------------------------------------------------------------------- */
/*                         PT PPT Types                                */
/* -------------------------------------------------------------------------- */

export interface PtPptConfigListParams {
    productid?: number | string | null
    riderid?: number | string | null
    lob: string | null
    sublob: string | null
    transactioncode: string | null
    calcstep: string | null
    prodtype: string | null
    companycode: string
    versionid: string | null
    fieldsToMatch: string[] | null
}

export interface IPtPptRow {
    rowId: string
    prPt: string
    displayPrPt: string
    prPpt: string
    displayPrPpt: string
    sequence: number
    [key: string]: string | number | null
}
