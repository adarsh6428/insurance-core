/**
 * Reinsurance Masters Types - Master data type definitions
 */
import type { RiBaseEntity } from './common.types'

// ============================================================================
// COUNTRY & CURRENCY
// ============================================================================

export interface RiCountry extends RiBaseEntity {
    countryCode: string
    countryName: string
    shortName: string
    currencyCode?: string
    economicStatus: 'developed' | 'developing' | 'emerging'
    currencyStability: 'stable' | 'moderate' | 'volatile'
    insuranceRegulations: string
    marketPractice: string
    politicalStability: 'stable' | 'moderate' | 'unstable'
    isActive: boolean
}

export interface RiCurrency extends RiBaseEntity {
    currencyCode: string
    currencyName: string
    currencyShortName: string
    symbol: string
    countryCode: string
    countryName: string
    decimalPlaces: number
    isBaseCurrency: boolean
    isActive: boolean
}

// ============================================================================
// PARTNER (UserManagement)
// ============================================================================

export type PartnerType = 'REINSURER' | 'BROKER' | 'INSURER' | 'VENDOR'
export type PartnerSubType = 'FOREIGN' | 'DOMESTIC' | 'BRANCH'
export type AddressType = 'REGISTERED' | 'COMMUNICATION' | 'BRANCH' | 'BILLING'

export interface PartnerMetadata {
    partnertype: PartnerType
    partnersubtype?: PartnerSubType
    countrycode?: string
    currency?: string
    website?: string
    panno?: string
    gstno?: string
    tanno?: string
    headquarterslocation?: string
    brokertype?: string
    taxidentificationnumber?: string
    // Address fields (stored in metadata)
    addressline1?: string
    addressline2?: string
    cityname?: string
    statename?: string
    pincode?: string
    countryname?: string
    addresscountrycode?: string
    // Reinsurer-specific fields (stored in metadata)
    reinsurertype?: string
    reinsurersubtype?: ReinsurerSubType
    orderofpreference?: number
    irdairegistrationno?: string
    filingreferenceno?: string
    frnvalidfrom?: string
    frnvalidto?: string
    registrationdate?: string
    maxcapacity?: number
    retentioncapacity?: number
    sortorder?: number
    reinsurerid?: number
    currencycode?: string
    collateralflag?: boolean
    collateraltype?: string
    withheldpercentage?: number
}

export interface PartnerMaster {
    partnerid: string | null
    partnercode: string
    partnername: string
    metadata: PartnerMetadata
    isactive: boolean
    addedby?: string
    addeddate?: string
    updatedby?: string
    updateddate?: string
    companycode?: string
    regcode?: string
}

export interface UserAddress {
    useraddressid: number
    userid: string // Links to partnercode
    addresstype: AddressType
    addressline1: string
    addressline2?: string
    addressline3?: string
    addressline4?: string
    addressline5?: string
    cityname: string
    statename?: string
    pincode: string
    countryname: string
    countrycode: string
    latitude?: number
    longitude?: number
    isprimary: boolean
    isactive: boolean
    companycode?: string
    regcode?: string
}

export interface UserBankDetail {
    userbankdetailid: number
    userid: string // Links to partnercode
    bankname: string
    branchname?: string
    bankaccountno: string
    accountholdername?: string
    ifsccode?: string
    isprimary: boolean
    isactive: boolean
    metadata?: {
        swiftcode?: string
        currency?: string
        accounttype?: string
        iban?: string
    }
    companycode?: string
    regcode?: string
}

// ============================================================================
// REINSURER
// ============================================================================

export type ReinsurerSubType = 'LIFE' | 'GENERAL' | 'COMPOSITE'

export interface Reinsurer extends RiBaseEntity {
    reinsurercode: string
    reinsurerid?: number
    reinsurername: string
    reinsurertype: string | null
    reinsurersubtype: string | null
    orderofpreference?: number
    irdaiRegistrationNo?: string
    filingreferenceno?: string
    frnvalidfrom?: string
    companycode?: string
    frnvalidto?: string
    irdairegistrationno?: string
    registrationdate?: string
    maxcapacity?: number
    retentioncapacity?: number
    sortorder?: number
    isactive: boolean
    metadata?: Record<string, unknown>
    // Partner data from UserManagement (optional - loaded separately)
    partnerInfo?: PartnerMaster
    addresses?: UserAddress[]
    userBankDetails?: UserBankDetail[]
}

// Reinsurer Contact (stored in separate table)
export interface ReinsurerContact {
    reinsurerContactId: number
    reinsurerCode: string
    addressType: 'GENERAL' | 'CLAIMS' | 'UNDERWRITING' | 'ACCOUNTING'
    contactPersonName: string
    designation?: string
    telephone?: string
    mobile?: string
    fax?: string
    email?: string
    isPrimary: boolean
}

// Reinsurer Bank Account (stored in separate table)
export interface ReinsurerBankAccount {
    reinsurerBankAccountId: number
    reinsurerCode: string
    bankCode?: string
    bankName: string
    branchCode?: string
    branchName?: string
    accountType: 'SETTLEMENT' | 'CLAIMS' | 'PREMIUM'
    accountNumber: string
    accountName: string
    currencyId?: number
    ibanNumber?: string
    swiftCode?: string
    ifscCode?: string
    isDefault: boolean
    status: 'ACTIVE' | 'INACTIVE'
}

export interface ReinsurerCreditRating {
    id: string
    ratingAuthorityId: string
    authorityName: string
    ratingCode: string
    ratingDescription: string
    effectiveFrom: string
    effectiveTo?: string
}

// ============================================================================
// BROKER
// ============================================================================

export type BrokerType = 'DIRECT' | 'COMPOSITE' | 'SPECIALIST'

export interface Broker extends RiBaseEntity {
    brokerCode: string
    brokerName: string
    brokerType: BrokerType
    licenseNumber?: string
    licenseValidFrom?: string
    licenseValidTo?: string
    remarks?: string
    sortOrder?: number
    isActive: boolean
    metadata?: Record<string, unknown>
}

// Broker Contact (stored in separate table)
export interface BrokerContact {
    contactId: number
    brokerCode: string
    contactType: 'GENERAL' | 'ACCOUNTING' | 'CLAIMS' | 'UNDERWRITING'
    contactPerson: string
    email?: string
    phone?: string
    mobile?: string
    fax?: string
    address?: string
    city?: string
    state?: string
    countryCode?: string
    zipCode?: string
    isPrimary: boolean
    isActive: boolean
}

// Broker Bank Account (stored in separate table)
export interface BrokerBankAccount {
    accountId: number
    brokerCode: string
    accountType: 'COMMISSION' | 'SETTLEMENT' | 'PRIMARY'
    bankName: string
    branchName?: string
    accountNumber: string
    accountHolderName: string
    ifscCode?: string
    swiftCode?: string
    iban?: string
    currency: string
    isPrimary: boolean
    isActive: boolean
}

// ============================================================================
// LINE OF BUSINESS & DEPARTMENT
// ============================================================================

export interface RiLineOfBusiness extends RiBaseEntity {
    lobCode: string
    lobName: string
    lobShortName: string
    description?: string
    sortOrder: number
    isActive: boolean
}

export interface RiDepartment extends RiBaseEntity {
    departmentCode: string
    departmentName: string
    lobId: string
    lobName: string
    description?: string
    isActive: boolean
}

// ============================================================================
// PRODUCT
// ============================================================================

export interface RiProduct extends RiBaseEntity {
    productCode: string
    productName: string
    productShortName: string
    lobId: string
    lobName: string
    departmentId: string
    departmentName: string
    policyType: string
    isPolicyCessionRequired: boolean
    isClaimCessionRequired: boolean
    description?: string
    isActive: boolean
    groupCode: string
    groupName: string
    lob: string
    productid: string
    productname: string
    shortform: string
    productId?: string
}

// ============================================================================
// RI GROUPS
// ============================================================================

export type RiGroupType = 'PROP' | 'NONPROP'

export interface RIGroup extends RiBaseEntity {
    groupCode: string
    groupName: string
    description?: string
    lobCode?: string // LOB code for filtering
    lob: string // LOB name for display
    effectiveFrom: string
    effectiveTo?: string
    isActive: boolean
    groupType: RiGroupType
}

export interface ProportionalRiGroup extends RiBaseEntity {
    financialYearId: string
    financialYear: string
    groupCode: string
    groupName: string
    description?: string
    effectiveFrom: string
    effectiveTo?: string
    isActive: boolean
}

export type XlType =
    | 'risk'
    | 'catastrophe'
    | 'risk_cum_catastrophe'
    | 'stop_loss'

export interface NonProportionalRiGroup extends RiBaseEntity {
    financialYearId: string
    financialYear: string
    xlGroupCode: string
    xlGroupName: string
    xlType: XlType
    aggregateCover?: number
    description?: string
    isActive: boolean
}

// ============================================================================
// GRADING
// ============================================================================

export type RiskLevel = 'low' | 'medium' | 'high' | 'very_high'

export interface GradeDetail {
    code: string
    name: string
    description?: string
    retentionPercentage: number
    riskLevel: RiskLevel
    sortOrder: number
    isConfirmed: boolean
}

export interface Grading extends RiBaseEntity {
    departmentId: string
    departmentName: string
    productId: string
    productName: string
    effectiveFrom: string
    effectiveTo?: string
    grades: GradeDetail[]
}

// ============================================================================
// PERIOD MASTER
// Reinsurance Period (Financial Year/Calendar Year/Quarters/Months)
// Supports hierarchical structure: Year → Quarter → Month
// ============================================================================

export interface Period extends RiBaseEntity {
    periodCode: string // "AY2024-25", "Q1-2024", "APR-2024"
    periodName: string // "Accounting Year 2024-2025"
    periodTypeCode?: string // "accountingyear", "uwyear", "accountingperiod"
    startDate: string // ISO date format
    endDate: string // ISO date format
    periodLevel?: string // "year", "quarter", "month"
    parentPeriodId?: string // UUID of parent period for hierarchy
    parentPeriodName?: string // Name of parent period (read-only from API)
    countryCode?: string // "IN"
    isActive: boolean
    metadata?: string // JSON string for additional custom data

    // Legacy fields (may not be in new API)
    isCurrent?: boolean
    isClosed?: boolean
    closedDate?: string
    closedBy?: string
    sortOrder?: number
}

// ============================================================================
// PI/GNPI MASTER
// Premium Income / Gross Net Premium Income for treaty calculations
// ============================================================================

export interface PiGnpiMaster extends RiBaseEntity {
    yearId: number
    lobCode: string
    lobName: string
    grossPremium: number
    netPremium: number
    piPercentage: number
    gnpiAmount: number
    currencyId?: number
}

// ============================================================================
// PML CONFIGURATION
// ============================================================================

export interface PmlConfiguration extends RiBaseEntity {
    financialYearId: string
    financialYear: string
    lobId: string
    lobCode: string
    lobName: string
    productId: string
    productCode: string
    productName: string
    sectionCode?: string
    sectionName?: string
    pmlSiPercentage: number // PML as % of SI
    effectiveFrom: string
    effectiveTo?: string
}

// ============================================================================
// RI LIMIT
// ============================================================================

export type RiLimitType = 'automatic' | 'facultative'

export interface RiLimit extends RiBaseEntity {
    productId: string
    productName: string
    productCode: string
    riskAmount: number
    currency: string
    limitType: RiLimitType
    description?: string
    effectiveFrom: string
    effectiveTo?: string
}

// ============================================================================
// RATING AUTHORITY & REINSURER RATINGS
// ============================================================================

export interface RatingAuthority extends RiBaseEntity {
    authorityCode: string
    authorityName: string
    authorityShortName: string
    countryCode: string
    countryName: string
    website?: string
    description?: string
    isIrdaiRecognized?: boolean
    isActive: boolean
}

export interface ReinsurerRating extends RiBaseEntity {
    reinsurerCode: string
    reinsurerName?: string
    ratingCode: string
    ratingDescription?: string
    agencyCode: string
    agencyName?: string
    effectiveFrom: string
    effectiveTo?: string
    remarks?: string
}

// ============================================================================
// TREATY TYPE MASTER (Legacy - kept for backward compatibility)
// ============================================================================

export type TreatyCategory =
    | 'proportional'
    | 'nonproportional'
    | 'PROP'
    | 'NONPROP'

export interface TreatyTypeMaster {
    treatytypeid: number
    treatytypecode: string
    treatytypename: string
    treatycategory: TreatyCategory
    treatysubtype: string
    description: string | null
    sortorder: number
    isactive: boolean
    isdeleted: boolean
    addedby: string
    addeddate: string
    updatedby: string | null
    updateddate: string | null
    regcode: string
    companycode: string
    metadata: Record<string, unknown> | null
}

// ============================================================================
// TREATY SETUP (New API response structure)
// ============================================================================

export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected'
export type BusinessType = 'domestic' | 'foreign'
export type ReinsuranceType = 'inward' | 'outward'
export type ReinsuranceMethod = 'runoff' | 'cutoff' | 'cleancut'

export interface TreatySetup {
    treatyid: string
    treatycode: string
    treatyname: string
    treatyuin: string | null
    treatytypecode: string
    businesstype: BusinessType
    reinsurancetype: ReinsuranceType
    isretrocession: boolean
    ratebasis: string
    fromeffectivedate: string
    toeffectivedate: string
    underwritingyear: number
    accountingyearid: string | null
    renewaldate: string | null
    currencycode: string
    reinsurancemethod: ReinsuranceMethod
    noticeperiodforcancellation: number | null
    treatylimit: number | null
    annualaggregatetreatylimit: number | null
    cashcalllimit: number | null
    premiumreservepercentage: number | null
    premiumreserveholdingperiod: number | null
    lossreservepercentage: number | null
    lossreserveholdingperiod: number | null
    approvalstatus: ApprovalStatus
    approvedby: string | null
    approveddate: string | null
    versionno: number
    parenttreatyid: string | null
    remarks: string | null
    sortorder: number
    isactive: boolean
    regcode: string
    companycode: string
    metadata: Record<string, unknown> | null
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    isdeleted: boolean
}

// RI PRODUCT GROUP MASTER (Map RI Group to Product)
// ============================================================================

export interface RIProductGroupMaster {
    riproductgroupmasterid?: string
    productid: string
    coveragegroup: string
    programvaryingparameter?: Record<string, unknown>
    ripropgroup?: string
    rigrouptype: RiGroupType
    cessionvaryingparameter?: Record<string, unknown>
    regcode?: string
    companycode?: string
    metadata?: Record<string, unknown>
    addedby?: string
    addeddate?: string
    updatedby?: string
    updateddate?: string
    isdeleted?: boolean
}

export interface SaveRIProductGroupMasterRequest {
    riproductgroupmasterid?: string
    productid: string
    coveragegroup: string | null
    programvaryingparameter?: Record<string, unknown>
    ripropgroup?: string
    rigrouptype: RiGroupType
    cessionvaryingparameter?: string[]
    regcode?: string
    companycode?: string
    metadata?: Record<string, unknown>
}

export interface RIProductGroupMapping {
    riproductgroupmasterid?: string
    coveragegroup: string | null
    programvaryingparameter: string | null
    ripropgroup?: string
    rigrouptype: RiGroupType
    cessionvaryingparameter: string | null
    metadata: Record<string, unknown> | null
}

export interface SaveRIProductGroupMasterAPIPayload {
    groupmappings: RIProductGroupMapping[]
    regcode: string
    companycode: string
    productid: string
}

export interface GetRIProductGroupMasterRequest {
    riproductgroupmasterid?: string
    productid?: string
    coveragegroup?: string
    ripropgroup?: string
    rigrouptype?: string
    regcode?: string
    companycode: string
}

export interface DeleteRIProductGroupMasterRequest {
    riproductgroupmasterid: string
    companycode: string
    regcode: string
}

// ============================================================================
// PRODUCT COVERAGE GROUP MAPPING
// ============================================================================

export interface ProductCoverageGroupMapping {
    id: string
    coverageName: string
    coverageCode: string
    selectedRiGroupId: string
    selectedAdditionalOption: string
}

export interface GetProductCoverageGroupMappingRequest {
    productid: string
    companycode?: string
    regcode?: string
}

// ============================================================================
// RI COVERAGE GROUP MAPPING (Reinsurance Coverage Group to Coverage Code mapping)
// ============================================================================

/** SI Inclusion type - either include or exclude the sum insured */
export type SIInclusionType = 'INCL' | 'EXCL'

/** Comparer for condition evaluation */
export type ConditionComparer =
    | 'IN'
    | 'NOTIN'
    | 'EQ'
    | 'NEQ'
    | 'GT'
    | 'LT'
    | 'GTEQ'
    | 'LTEQ'

/** Logical operator for combining conditions */
export type LogicalOperator = 'AND' | 'OR'

/** Single leaf condition */
export interface ConditionItem {
    attribute: string
    comparer: ConditionComparer
    /** Comma-separated string of values */
    values: string
}

/** A group of conditions combined by a logical operator */
export interface ConditionGroup {
    conditions: ConditionItem[]
    logicalOperator: LogicalOperator
}

/** Top-level grouped conditions structure (matches productuin pattern) */
export interface GroupedConditions {
    conditions: ConditionGroup[]
    logicalOperator: LogicalOperator
}

/** API response for RI Coverage Group Mapping */
export interface RICoverageGroupMappingAPIResponse {
    ricoveragegroupmappingid: number
    coveragegroupcode: string
    coveragecode: string
    siinclusion: SIInclusionType
    pmlpercentage: number | null
    regcode: string
    companycode: string
    metadata: string | null
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    isdeleted: boolean
}

/** Frontend-friendly RI Coverage Group Mapping interface */
export interface RICoverageGroupMapping {
    id: number
    coverageGroupCode: string
    coverageGroupName?: string
    coverageCode: string
    coverageName?: string
    lineOfBusiness?: string
    siInclusion: SIInclusionType
    pmlPercentage: number | null
    regcode: string
    companycode: string
    addedDate: string
    updatedDate: string | null
    addedBy: string
    updatedBy: string | null
    isDeleted: boolean
}

/** Request to get RI Coverage Group Mappings */
export interface GetRICoverageGroupMappingRequest {
    ricoveragegroupmappingid?: number
    coveragegroupcode?: string
    coveragecode?: string
    companycode?: string
    regcode?: string
}

/** Request to save RI Coverage Group Mapping (supports bulk) */
export interface SaveRICoverageGroupMappingRequest {
    ricoveragegroupmappingid?: number
    coveragegroupcode: string
    coveragecode: string
    siinclusion?: SIInclusionType
    pmlpercentage?: number
    companycode?: string
    regcode?: string
    metadata?: string
}

/** Request to delete RI Coverage Group Mapping */
export interface DeleteRICoverageGroupMappingRequest {
    ricoveragegroupmappingid: number
}

// ============================================================================
// PRODUCT COVERAGE GROUP MAPPING (Product + Coverage Group + Coverage)
// ============================================================================

/** API response for Product Coverage Group Mapping */
export interface ProductCoverageGroupMappingAPIResponse {
    riprodcovergroupmappingid: number
    productid: string
    coveragegroupcode: string
    coveragecode: string
    siinclusion: SIInclusionType
    pmlpercentage: number | null
    regcode: string
    companycode: string
    metadata: string | null
    addeddate: string
    updateddate: string | null
    addedby: string
    updatedby: string | null
    isdeleted: boolean
}

/** Request to save Product Coverage Group Mapping (supports bulk) */
export interface SaveProductCoverageGroupMappingRequest {
    riprodcovergroupmappingid?: number
    productid: string
    coveragegroupcode: string
    coveragecode: string
    siinclusion?: SIInclusionType
    pmlpercentage?: number
    companycode?: string
    regcode?: string
    metadata?: string
}

/** Request to delete Product Coverage Group Mapping */
export interface DeleteProductCoverageGroupMappingRequest {
    riprodcovergroupmappingid: number
}
