/**
 * Motor Insurance — Type Definitions
 * All interfaces (I-prefix) and type aliases for the Motor module
 */

import type {
    MOTOR_SEGMENT_CODES,
    MOTOR_COVERAGE_TYPES,
    MOTOR_ATTRIBUTE_TYPES,
    MOTOR_WORKFLOW_ACTIONS,
} from '../constants/motor'
import type {
    ProductKeyword,
    ProductKeywordValue,
} from '@/services/productConfig/types'
import type { IFailureDetail } from '@/utils/validationResultUtils'

// ─── Add-On Input ─────────────────────────────────────────────────────────────

/** ProductKeyword extended with pre-resolved options, used for add-on inline inputs */
export type IMotorAddOnInput = ProductKeyword & {
    options: ProductKeywordValue[]
}

// ─── Type Aliases ──────────────────────────────────────────────────────────────

export type MotorAddOnCategory =
    | 'OD_COVERS'
    | 'TP_COVERS'
    | 'PA_COVERS'
    | 'LEGAL_LIABILITY'
    | 'ASSISTANCE'
    | 'LIFESTYLE'
    | 'EV_COVERS'
    | 'DISCOUNTS'

export type MotorSegment =
    (typeof MOTOR_SEGMENT_CODES)[keyof typeof MOTOR_SEGMENT_CODES]

export type MotorCoverageType =
    (typeof MOTOR_COVERAGE_TYPES)[keyof typeof MOTOR_COVERAGE_TYPES]

export type MotorAttributeType =
    (typeof MOTOR_ATTRIBUTE_TYPES)[keyof typeof MOTOR_ATTRIBUTE_TYPES]

export type MotorWorkflowAction =
    (typeof MOTOR_WORKFLOW_ACTIONS)[keyof typeof MOTOR_WORKFLOW_ACTIONS]

export type MotorRole = 'AGENT' | 'UW' | 'CUSTOMER'

export type MotorSTPResult = 'STP' | 'NSTP' | 'PENDING'

export type MotorFuelType = 'PETROL' | 'DIESEL' | 'CNG' | 'ELECTRIC' | 'HYBRID'

export type MotorPackageId = 'BASIC' | 'RECOMMENDED' | 'PREMIUM'

// ─── Endorsement Types ─────────────────────────────────────────────────────────

export type MotorEndorsementType =
    | 'ADDRESS_CHANGE'
    | 'VEHICLE_DETAILS'
    | 'IDV_REVISION'
    | 'ADD_ON_CHANGE'
    | 'NCB_CORRECTION'
    | 'NAME_CHANGE'
    | 'HYPOTHECATION_ADD'
    | 'HYPOTHECATION_REMOVE'
    | 'HYPOTHECATION_CHANGE'
    | 'COVER_TYPE_CHANGE'
    | 'NOMINEE_CHANGE'
    | 'CNG_KIT_ADDITION'
    | 'GVW_REVISION'

export type MotorEndorsementStatus =
    | 'PENDING'
    | 'IN_REVIEW'
    | 'APPROVED'
    | 'REJECTED'

export interface IMotorEndorsementDocument {
    docId: string
    docName: string
    uploadDate: string
    fileSize: string
}

export interface IMotorTimelineEvent {
    id: string
    type:
        | 'ISSUANCE'
        | 'ENDORSEMENT'
        | 'CLAIM'
        | 'RENEWAL'
        | 'PREMIUM'
        | 'INSPECTION'
        | 'SERVICE'
    title: string
    description: string
    date: string
    actor: string
    status: 'COMPLETED' | 'PENDING' | 'IN_PROGRESS'
}

export interface IMotorEndorsement {
    endorsementId: string
    endorsementNumber: string
    endorsementType: MotorEndorsementType
    endorsementStatus: MotorEndorsementStatus
    requestDate: string
    effectiveDate?: string
    approvedDate?: string
    description: string
    changesSummary: Record<string, { from: string; to: string }>
    additionalPremium: number
    refundPremium: number
    requestedBy: string
    approvedBy?: string
    documents: IMotorEndorsementDocument[]
    timeline: IMotorTimelineEvent[]
}

// ─── Vehicle Data ──────────────────────────────────────────────────────────────

export interface IMotorVehicleData {
    registrationNumber: string
    segment: MotorSegment
    make: string
    model: string
    variant: string
    year: number
    fuelType: MotorFuelType
    seatingCapacity: number
    chassisNumber?: string
    engineNumber?: string
    isRenewal: boolean
    previousInsurerName?: string
    previousPolicyExpiry?: string
    previousClaimMade?: boolean
    idvMin?: number
    idvMax?: number
    idvRecommended?: number
    // Vehicle master codes (from manual entry cascade)
    makeCode?: string
    modelCode?: string
    variantCode?: string
    // Policy & customer fields
    registrationDate?: string
    policyStartDate?: string
    policyEndDate?: string
    customerType?: 'INDI' | 'CORP'
    rtoLocationCode?: string
}

// ─── Coverage / Add-Ons ───────────────────────────────────────────────────────

export interface IMotorCoverageSection {
    coverageType: MotorCoverageType
    baseODPremium?: number
    baseTPPremium?: number
    addOns: IMotorAddOn[]
}

export interface IMotorAddOn {
    addOnCode: string
    addOnName: string
    description: string
    premiumImpact: number
    isSelected: boolean
    isRecommended: boolean
    recommendationReason?: string
    category?: MotorAddOnCategory
    coveragegroup?: string
    coveragecategory?: 'ADDON' | 'DISCOUNT' | 'LOADING' | 'COVER'
    inputs: IMotorAddOnInput[]
    isMandatory?: boolean
    isSysMandatory?: boolean
    isLockedByPackage?: boolean
}

// ─── IDV & NCB ────────────────────────────────────────────────────────────────

export interface IMotorIDVConfig {
    selectedIDV: number
    minIDV: number
    maxIDV: number
    recommendedIDV: number
}

export interface IMotorNCBConfig {
    ncbRate: number
    hasClaimedLastYear: boolean
    previousYearIDV?: number
}

// ─── Premium Breakdown ────────────────────────────────────────────────────────

export interface IMotorPremiumBreakdown {
    odPremium: number
    tpPremium: number
    addOnPremiums: { addOnCode: string; addOnName: string; amount: number }[]
    ncbDiscount: number
    netPremium: number
    gst: number
    totalPremium: number
    stpResult: MotorSTPResult
    stpFailureReason?: string
    stpFailureDetails?: IFailureDetail[]
    inspectionRequired?: boolean
    inspectionType?: 'SELF' | 'THIRDPARTY'
    inspectionFailureReasons?: IFailureDetail[]
    quotationId?: string
}

// ─── Proposer / Nominee ───────────────────────────────────────────────────────

export interface IMotorProposerData {
    proposerName: string
    dob: string
    pan: string
    mobile: string
    email: string
    address: string
    city: string
    state: string
    pincode: string
}

export interface IMotorNomineeData {
    nomineeName: string
    relationship: string
    dob: string
    sharePercentage: number
}

// ─── Renewal Data ─────────────────────────────────────────────────────────────

export interface IMotorRenewalData {
    previousPolicyNumber?: string
    previousInsurerName?: string
    previousPolicyExpiry?: string
    previousPolicyNCB: number
    hasClaimedLastYear: boolean
    previousYearIDV?: number
    previousPolicyStartDate?: string
    previousPolicyType?: string
}

export interface IMotorRenewalPrefill {
    sublob: string
    vehicleData: Partial<IMotorVehicleData>
    coverageType: MotorCoverageType
    renewalData: IMotorRenewalData
    idvConfig: IMotorIDVConfig
    ncbConfig: IMotorNCBConfig
    proposerData: Partial<IMotorProposerData>
    nomineeData?: Partial<IMotorNomineeData>
}

// ─── Wizard Form State ────────────────────────────────────────────────────────

export interface IMotorFormData {
    productId?: number
    lob?: string
    sublob?: string
    vehicleData: Partial<IMotorVehicleData>
    coverageType: MotorCoverageType | null
    idvConfig: IMotorIDVConfig
    ncbConfig: IMotorNCBConfig
    selectedAddOns: string[]
    addOnInputValues: Record<string, Record<string, string>>
    selectedPackage: string | null
    premiumBreakdown: IMotorPremiumBreakdown | null
    proposerData: Partial<IMotorProposerData>
    nomineeData: Partial<IMotorNomineeData>
    quotationGroupId?: string
    quotationId?: string
    proposalId?: string
    renewalData?: IMotorRenewalData
    isRenewalJourney?: boolean
}

export interface IMotorPackagePricing {
    packageId: MotorPackageId
    totalPremium: number | null
    isLoading: boolean
    error: string | null
}

// ─── Quotation Reference ──────────────────────────────────────────────────────

export interface IMotorQuotationRef {
    quotationId: string
    quotationGroupId: string
    referenceNumber: string
    proposerName: string
    vehicleRegistration: string
    vehicleMakeModel: string
    segment: MotorSegment
    coverageType: MotorCoverageType
    totalPremium: number
    status: string
    stpResult: MotorSTPResult
    createdAt: string
    updatedAt: string
}

// ─── Workspace Filters ────────────────────────────────────────────────────────

export interface IMotorWorkspaceFilters {
    segment: MotorSegment | ''
    status: string
    search: string
    dateFrom: string
    dateTo: string
}

// ─── Product Data (from API) ──────────────────────────────────────────────────

export interface IMotorProductData {
    productId: string
    productCode: string
    segments: IMotorSegmentConfig[]
    coverageOptions: IMotorCoverageOption[]
    addOns: IMotorAddOnConfig[]
    proposerSections: IMotorProductSection[]
}

export interface IMotorSegmentConfig {
    segmentCode: MotorSegment
    segmentName: string
    allowedCoverageTypes: MotorCoverageType[]
}

export interface IMotorCoverageOption {
    coverageType: MotorCoverageType
    displayName: string
    description: string
    highlights: string[]
    isPopular: boolean
    applicableSegments: MotorSegment[]
}

export interface IMotorAddOnConfig {
    addOnCode: string
    addOnName: string
    description: string
    applicableSegments: MotorSegment[]
    applicableCoverageTypes: MotorCoverageType[]
    recommendedFor: { maxVehicleAge?: number; minVehicleAge?: number }
}

export interface IMotorProductSection {
    sectionCode: string
    sectionName: string
    fields: IMotorProductField[]
}

export interface IMotorProductField {
    fieldCode: string
    fieldName: string
    fieldType: string
    isRequired: boolean
    validations?: Record<string, unknown>
}

// ─── Vehicle Master (GetFieldValueCodeMasters) ────────────────────────────────

export interface IVehicleMasterRow {
    makecode: string
    make: string
    modelcode: string
    modelname: string
    vehiclecode: string
    variant: string
    fueltype: string
    seatcapacity: number
}

// ─── Vehicle Lookup ───────────────────────────────────────────────────────────

export interface IVehicleLookupResult {
    found: boolean
    registrationNumber: string
    segment: MotorSegment
    make: string
    model: string
    variant: string
    year: number
    fuelType: MotorFuelType
    seatingCapacity: number
    chassisNumber?: string
    engineNumber?: string
    makeCode?: string
    modelCode?: string
    variantCode?: string
    rtoLocationCode?: string
    idvRange?: { min: number; max: number; recommended: number }
}

export interface IMakeModel {
    makeCode: string
    makeName: string
    models: IModelVariant[]
}

export interface IModelVariant {
    modelCode: string
    modelName: string
    variants: IVariantDetail[]
}

export interface IVariantDetail {
    variantCode: string
    variantName: string
    fuelType: MotorFuelType
    seatingCapacity: number
}

// ─── Workflow ─────────────────────────────────────────────────────────────────

export interface IMotorWorkflowState {
    status: string
    allowedActions: MotorWorkflowAction[]
    wfHistory: IMotorWorkflowHistoryEntry[]
    wfRequestId?: string
}

export interface IMotorWorkflowHistoryEntry {
    action: MotorWorkflowAction
    actionBy: string
    actionAt: string
    remarks?: string
    fromStatus: string
    toStatus: string
}

// ─── Quote Share ──────────────────────────────────────────────────────────────

export interface IMotorQuoteShareToken {
    token: string
    expiresAt: string
    shareUrl: string
}

// ─── Product Suggestion API ───────────────────────────────────────────────────

export interface IMotorSuggestionRequest {
    productid: number
    lob: string
    sublob: string
    transactioncode: string
    calcstep: string
    prodtype: string
    companycode: string
    suggestionmethod: string
    param: Record<string, string | number | boolean>
}

export interface IMotorSuggestionPRValues {
    TOTAL_PAYABLE_PREM?: { '0': number }
    NET_OD_PREM?: { '0': number }
    NET_TP_PREM?: { '0': number }
    GST_AMOUNT?: { '0': number }
    TAX_AMOUNT?: { '0': number }
    TOTAL_PREM_BEFORE_TAX?: { '0': number }
    PREMIUM_WITH_TAX?: { '0': number }
    APPLICABLENCB?: { '0': number }
    VEHICLE_IDV_Y1?: { '0': number }
    MIN_IDVVALUE?: { '0': number }
    MAX_IDVVALUE?: { '0': number }
    [key: string]: { '0': number | string | unknown[] } | undefined
}

export interface IMotorPlanCalcRequest {
    productid: number
    lob: string
    sublob: string
    companycode: string
    transactioncode: string
    calcstep: string
    inputparams: Record<string, string | number | boolean | unknown[]>
}

export interface IMotorSuggestionPlan {
    setcode: string
    suggestioncode: string
    suggestionoutput: {
        calcoutput: { PR: IMotorSuggestionPRValues }
        inputstring: {
            inputparams: Record<string, string | number | boolean | unknown[]>
        }
        suggestiondetail: Array<{
            keyword: string
            keywordvalue: string
            suggestcode: string
            usepackageconfigonly: boolean
            sequenceno: number
        }>
    }
}

// ─── Post-Issuance Types ───────────────────────────────────────────────────────

export type MotorPolicyStatus =
    | 'INFORCE'
    | 'LAPSED'
    | 'CANCELLED'
    | 'EXPIRED'
    | 'PENDING_ISSUANCE'
    | 'SUSPENDED'

export type MotorClaimType = 'OD' | 'TP' | 'PA' | 'THEFT'

export type MotorClaimStatus =
    | 'FILED'
    | 'SURVEY_PENDING'
    | 'SURVEYOR_ASSIGNED'
    | 'UNDER_REVIEW'
    | 'APPROVED'
    | 'PAID'
    | 'REJECTED'
    | 'CLOSED'
    | 'WITHDRAWN'

export const MOTOR_CLAIM_STATUS_OPTIONS: Array<{
    value: MotorClaimStatus | ''
    label: string
}> = [
    { value: '', label: 'All Statuses' },
    { value: 'FILED', label: 'Filed' },
    { value: 'SURVEY_PENDING', label: 'Survey Pending' },
    { value: 'SURVEYOR_ASSIGNED', label: 'Surveyor Assigned' },
    { value: 'UNDER_REVIEW', label: 'Under Review' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'PAID', label: 'Paid' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'CLOSED', label: 'Closed' },
    { value: 'WITHDRAWN', label: 'Withdrawn' },
]

export type MotorLossType =
    | 'ACCIDENT'
    | 'THEFT'
    | 'FIRE'
    | 'FLOOD'
    | 'NATURAL_CALAMITY'
    | 'VANDALISM'
    | 'RIOT'

export interface IMotorPolicySummary {
    policyId: string
    policyNumber: string
    policyStatus: MotorPolicyStatus
    registrationNumber: string
    make: string
    model: string
    variant: string
    year: number
    segment: MotorSegment
    policyHolderName: string
    policyStartDate: string
    policyEndDate: string
    coverageType: MotorCoverageType
    totalPremium: number
    idv: number
    createdAt: string
    renewalDue: boolean
}

export interface IMotorHypothecationDetail {
    bankName: string
    branchName: string
    loanAccountNumber: string
    agreementDate: string
}

export interface IMotorProposerDetail {
    name: string
    dob: string
    pan: string
    mobile: string
    email: string
    address: string
    city: string
    state: string
    pincode: string
    customerType: 'INDIVIDUAL' | 'CORPORATE'
}

export interface IMotorNomineeDetail {
    name: string
    relationship: string
    dob: string
    sharePercentage: number
    isMinor?: boolean
    appointeeName?: string
}

export interface IMotorPolicyPremiumBreakdown {
    label: string
    amount: number
    isSubtotal?: boolean
    isDiscount?: boolean
    isTotal?: boolean
}

export interface IMotorPremiumScheduleItem {
    installment: number
    dueDate: string
    amount: number
    status: 'PAID' | 'UPCOMING' | 'OVERDUE'
    paidDate?: string
    transactionRef?: string
}

export interface IMotorPaymentEntry {
    id: string
    date: string
    description: string
    debit: number
    credit: number
    balance: number
    transactionRef?: string
}

export interface IMotorAddOnSummary {
    code: string
    name: string
    category: MotorAddOnCategory
    coverageLimit?: string
    premium: number
    isActive: boolean
}

export interface IMotorCoverItem {
    code: string
    name: string
    type: 'OD' | 'TP' | 'PA' | 'RIDER'
    sumInsured?: number
    premium: number
    status: 'ACTIVE' | 'INACTIVE' | 'EXCLUDED'
}

export interface IMotorClaimSummary {
    claimId: string
    claimNumber: string
    claimType: MotorClaimType
    claimStatus: MotorClaimStatus
    lossType: MotorLossType
    dateOfLoss: string
    dateOfIntimation: string
    claimAmount: number
    approvedAmount: number
    paidAmount: number
    surveyor?: string
    surveyDate?: string
}

export interface IMotorVehicleSnapshot {
    registrationNumber: string
    make: string
    model: string
    variant: string
    year: number
    fuelType: MotorFuelType
    chassisNumber: string
    engineNumber: string
    color?: string
}

export interface IMotorSurveyReport {
    surveyorName: string
    surveyorCode: string
    assignmentDate: string
    surveyDate: string
    damageAssessment: {
        partName: string
        estimatedCost: number
        approvedCost: number
    }[]
    remarks: string
    recommendation: string
}

export interface IMotorSettlementDetail {
    claimAmount: number
    deductible: number
    depreciation: number
    approvedAmount: number
    salvageValue: number
    netPayable: number
    paymentRef?: string
    paymentDate?: string
    bankName?: string
    accountNumber?: string
}

export interface IMotorDocument {
    docId: string
    docName: string
    docType:
        | 'POLICY'
        | 'CLAIMS'
        | 'KYC'
        | 'ENDORSEMENT'
        | 'INSPECTION'
        | 'OTHER'
    uploadDate: string
    fileSize: string
    url?: string
}

export interface IMotorPreviousPolicyInfo {
    policyNumber: string
    insurerName: string
    expiryDate: string
    claimMade: boolean
    ncbCarriedForward: number
}

export interface IMotorInspectionDetail {
    inspectionDate: string
    inspectorName: string
    reportStatus: 'CLEAR' | 'MINOR_DAMAGE' | 'MAJOR_DAMAGE' | 'PENDING'
    remarks?: string
}

export interface IMotorPolicy {
    policyId: string
    policyNumber: string
    policyStatus: MotorPolicyStatus
    registrationNumber: string
    make: string
    model: string
    variant: string
    year: number
    fuelType: MotorFuelType
    segment: MotorSegment
    color?: string
    bodyType?: string
    rtoCode: string
    rtoName: string
    registrationDate: string
    chassisNumber: string
    engineNumber: string
    policyHolderName: string
    policyStartDate: string
    policyEndDate: string
    coverageType: MotorCoverageType
    totalPremium: number
    idv: number
    idvMin: number
    idvMax: number
    ncbPercentage: number
    hypothecation?: IMotorHypothecationDetail
    proposerDetails: IMotorProposerDetail
    nomineeDetails: IMotorNomineeDetail
    premiumBreakdown: IMotorPolicyPremiumBreakdown[]
    premiumSchedule: IMotorPremiumScheduleItem[]
    paymentHistory: IMotorPaymentEntry[]
    addOns: IMotorAddOnSummary[]
    covers: IMotorCoverItem[]
    endorsements: IMotorEndorsement[]
    claims: IMotorClaimSummary[]
    documents: IMotorDocument[]
    timeline: IMotorTimelineEvent[]
    inspectionDetails?: IMotorInspectionDetail
    previousPolicy?: IMotorPreviousPolicyInfo
    insurerName: string
    rmName: string
    brokerName: string
    branchName: string
    createdAt: string
    renewalDue: boolean
}

export interface IMotorClaimsKPI {
    totalClaims: number
    openClaims: number
    underSurvey: number
    totalPaidAmount: number
    avgSettlementDays: number
}

export interface IMotorFullClaim extends IMotorClaimSummary {
    policyId: string
    policyNumber: string
    vehicleSnapshot: IMotorVehicleSnapshot
    fnolDescription: string
    location: string
    policeComplaint: boolean
    firNumber?: string
    hasInjuries: boolean
    isVehicleDriveable: boolean
    garageType?: 'NETWORK' | 'OWN'
    garageName?: string
    estimatedAmount: number
    thirdPartyDetails?: {
        name: string
        vehicle: string
        description: string
    }
    surveyReport?: IMotorSurveyReport
    settlementDetails?: IMotorSettlementDetail
    claimDocuments: IMotorDocument[]
    claimTimeline: IMotorTimelineEvent[]
}

export interface IMotorCustomerPolicy {
    policyId: string
    policyNumber: string
    policyStatus: MotorPolicyStatus
    registrationNumber: string
    makeModel: string
    policyStartDate: string
    policyEndDate: string
    totalPremium: number
    coverageType: MotorCoverageType
    daysToExpiry: number
    openClaims: number
}
