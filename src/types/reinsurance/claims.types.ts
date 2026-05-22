/**
 * Reinsurance Claims Types — aligned with backend DTOs (ClaimsController)
 *
 * Backend route prefix: POST reinsurance/api/<Action>
 * All property names are lowercase to match C# DTO serialization.
 */

// ============================================================================
// GENERIC API RESPONSE WRAPPER (mirrors GenericAPIResponse<T>)
// ============================================================================

export interface GenericAPIResponse<T> {
    statusCode: number
    statusMsg: string
    response: T | null
    message: MessageDto[]
    apiVersion: string
}

export interface MessageDto {
    key: string
    value: string
    type: string // ERROR | SUCCESS | INFO | WARNING
}

// ============================================================================
// SaveClaim — POST reinsurance/api/SaveClaim
// Unified endpoint for REGISTRATION / INVESTIGATION / ASSESSMENT
// ============================================================================

export type ClaimTransactionType =
    | 'REGISTRATION'
    | 'INVESTIGATION'
    | 'ASSESSMENT'
export type AmountCategory = 'INDEMNITY' | 'EXPENSE'

export interface SaveClaimRequest {
    transactiontype: ClaimTransactionType
    claimid: string
    policyid?: string // required for REGISTRATION; auto-resolved for others
    lossdate?: string // DateOnly — "YYYY-MM-DD"
    totalestimatedlossamount?: number
    notificationdate?: string // DateOnly
    claimtype?: string
    causeofloss?: string
    countrycode?: string
    currencycode?: string
    companycode: string
    regcode: string
    coverdetail: SaveClaimCoverDetailRequest[]
}

export interface SaveClaimCoverDetailRequest {
    coveragecode: string
    amountcategory: AmountCategory
    estimatedamount?: number
    remarks?: string
    additionalparams?: Record<string, unknown>
}

export interface SaveClaimResponse {
    claimintimationid: number
    claimid: string
    transactiontype: string
    status: string
    coverdetail: SaveClaimCoverResponse[]
    preliminarylossadvice: RegisterClaimPlaResponse[]
}

export interface SaveClaimCoverResponse {
    coveragecode: string
    amountcategory: string
    previousos: number
    newos: number
    oschange: number
}

export interface RegisterClaimPlaResponse {
    preliminarylossadviceid: number
    planumber: string
    coveragecode: string
    treatycode: string
    treatytypecode: string
    reinsurercode: string
    treatysicededpercent: number
    risicededpercent: number
    estimatedrecoveryamount: number
}

// ============================================================================
// GetClaimDetails — POST reinsurance/api/GetClaimDetails
// ============================================================================

export type ClaimInfoRequiredKey =
    | 'PRELIMINARYLOSSADVICE'
    | 'RESERVEINFO'
    | 'PAYMENTDETAIL'
    | 'RECOVERYDETAIL'

export interface GetClaimDetailsRequest {
    policyid: string // required
    claimid?: string // optional — omit to get all claims for the policy
    companycode: string
    regcode: string
    inforequired?: Partial<
        Record<ClaimInfoRequiredKey, Record<string, unknown>>
    >
}

export interface GetClaimDetailsResponse {
    claimdetail: ClaimDetail[]
}

export interface ClaimDetail {
    claimintimationid: number
    claimid: string
    policyid: string
    notificationdate: string | null // DateOnly
    dateofloss: string | null // DateOnly
    claimstatus: string
    claimtype: string | null
    causeofloss: string | null
    currencycode: string | null
    countrycode: string | null
    accountingperiod: string | null
    // always returned
    coverdetail: ClaimCoverDetail[]
    // always returned (empty if no recoveries)
    claimrecoverydetail: ClaimRecoveryDetail[]
    // conditional — null when not requested via inforequired
    preliminarylossadvice: ClaimPlaDetail[] | null
    claimreserve: ClaimReserve[] | null
    claimreservemovement: ClaimReserveMovement[] | null
    claimpayment: ClaimPayment[] | null
}

export interface ClaimCoverDetail {
    claimcoverdetailid: number
    coveragecode: string
    estimatedloss: number
    estimatedlosscurrency: string | null
    lossdescription: string | null
    claimcoverstatus: string // OPEN | CLOSED
}

export interface ClaimPlaDetail {
    preliminarylossadviceid: number
    claimcoverdetailid: number | null
    coveragecode: string
    planumber: string
    treatycode: string
    treatytypecode: string
    reinsurercode: string
    treatysicededpercent: number
    risicededpercent: number
    estimatedrecoveryamount: number
    advicedate: string | null
    sentdate: string | null
    acknowledgeddate: string | null
    bordeauxsubmissiondate: string | null
    status: string
    remarks: string | null
}

export interface ClaimReserve {
    claimreserveid: number
    claimcoverdetailid: number | null
    coveragecode: string
    treatycode: string
    treatytypecode: string
    amountcategory: string
    grossreserve: number
    recovery: number
    reservereleased: number
    netreserve: number
    reservedate: string | null
    status: string // OPEN | CLOSED
    remarks: string | null
    closeddate: string | null
}

export interface ClaimReserveMovement {
    claimreservemovementid: number
    claimreserveid: number
    claimcoverdetailid: number | null
    claimpaymentdetailid: number | null
    coveragecode: string
    transactiontype: string
    amountcategory: string
    treatycode: string
    treatytypecode: string
    treatysicededpercent: number
    transactionamount: number
    grossreserve: number
    openingreservebalance: number
    paidamount: number
    reservechange: number
    netreserve: number
    oschange: number
    cumpaid: number
    reservedate: string | null
    remarks: string | null
}

export interface ClaimPayment {
    claimpaymentdetailid: number
    claimpaymentreqid: string
    claimcoverdetailid: number | null
    coveragecode: string
    approvedamount: number
    approvaldate: string | null
    approvedby: string | null
    status: string
    remarks: string | null
}

export interface ClaimRecoveryDetail {
    claimrecoverydetailid: number
    claimcoverdetailid: number | null
    claimpaymentreqid: number | null
    coveragecode: string
    treatycode: string
    treatytypecode: string
    treatysicededpercent: number
    recoveryamount: number
    claimreinsurerrecoverydetail: ClaimReinsurerRecoveryDetail[]
}

export interface ClaimReinsurerRecoveryDetail {
    claimreinsurerrecoverydetailid: number
    reinsurercode: string
    risicededpercent: number
    recoveryamount: number
    settlementid: string | null
    settlementstatus: string | null
}

// ============================================================================
// ApproveClaim — POST reinsurance/api/ApproveClaim
// ============================================================================

export interface ApproveClaimRequest {
    claimid: string
    policyid: string
    approvaldate?: string // DateOnly
    companycode: string
    regcode: string
    coverdetail: ApproveClaimCoverDetailRequest[]
}

export interface ApproveClaimCoverDetailRequest {
    claimapprovalid?: string
    coveragecode: string
    amountcategory: AmountCategory
    approvedlossamount?: number
}

export interface ApproveClaimResponse {
    claimid: string
    status: string
    coverdetail: ApproveClaimCoverResponse[]
}

export interface ApproveClaimCoverResponse {
    claimapprovaldetailid: number
    coveragecode: string
    amountcategory: string
    approvedlossamount: number
    netreserve: number
    status: string
}

// ============================================================================
// UndoClaimRegistration — POST reinsurance/api/UndoClaimRegistration
// ============================================================================

export interface UndoClaimRegistrationRequest {
    claimid: string
    remarks?: string
}

export interface UndoClaimRegistrationResponse {
    claimid: string
    status: string
}

// ============================================================================
// UndoClaimApproval — POST reinsurance/api/UndoClaimApproval
// ============================================================================

export interface UndoClaimApprovalRequest {
    claimid: string
    claimapprovalid: string
    companycode: string
    regcode: string
}

export interface UndoClaimApprovalResponse {
    claimid: string
    claimapprovalid: string
    status: string
}

// ============================================================================
// UpdateClaimStatus — POST reinsurance/api/UpdateClaimStatus
// ============================================================================

export interface UpdateClaimStatusRequest {
    claimid: string
    policyid: string
    effectivedate?: string // DateOnly
    companycode: string
    regcode: string
    coverdetail: UpdateClaimStatusCoverDetailRequest[]
}

export interface UpdateClaimStatusCoverDetailRequest {
    coveragecode: string
    claimclosureflag?: string // "Y" | "N", default "N"
}

export interface UpdateClaimStatusResponse {
    claimid: string
    status: string
    coverdetail: UpdateClaimStatusCoverResponse[]
}

export interface UpdateClaimStatusCoverResponse {
    coveragecode: string
    netreserve: number
    status: string
}

// ============================================================================
// LEGACY TYPES — kept for backward compatibility with mock data
// These will be removed once all pages migrate to real API services.
// ============================================================================

import type { RiBaseEntity, ClaimStatus } from './common.types'

export type ArrangementType = 'quota_share' | 'surplus' | 'xl' | 'facultative'
export type RecoveryStatus =
    | 'pending'
    | 'requested'
    | 'received'
    | 'written_off'

/** @deprecated Use ClaimDetail from GetClaimDetails API instead */
export interface RiClaim extends RiBaseEntity {
    claimNumber: string
    policyNumber: string
    policyId: string
    proposalNumber?: string
    insuredName: string
    insuredAddress?: string
    productId: string
    productName: string
    lobId: string
    lobName: string
    departmentId: string
    departmentName: string
    underwritingYear: string
    dateOfLoss: string
    dateOfIntimation: string
    natureOfLoss: string
    causeOfLoss?: string
    locationOfLoss?: string
    description?: string
    sumInsured: number
    claimedAmount: number
    assessedAmount?: number
    settledAmount?: number
    outstandingAmount: number
    currency: string
    status: ClaimStatus
    cessionDetails: LegacyClaimCessionDetail[]
    reinsurerDetails: LegacyClaimReinsurerDetail[]
    recoveryDetails: LegacyClaimRecoveryDetail[]
}

export interface LegacyClaimCessionDetail {
    id: string
    claimId: string
    updateNumber: number
    layerNumber?: number
    arrangementType: ArrangementType
    treatyId: string
    treatyName: string
    sumInsured: number
    cessionPercentage: number
    claimPaidAmount: number
    outstandingAmount: number
    currency: string
}

export interface LegacyClaimReinsurerDetail {
    id: string
    claimId: string
    cessionDetailId: string
    reinsurerId: string
    reinsurerName: string
    brokerId?: string
    brokerName?: string
    sharePercentage: number
    claimPaidAmount: number
    outstandingAmount: number
    currency: string
}

export interface LegacyClaimRecoveryDetail {
    id: string
    claimId: string
    reinsurerDetailId: string
    recoveryAmount: number
    recoveryDate?: string
    status: RecoveryStatus
    referenceNumber?: string
    remarks?: string
}

/** @deprecated Use ClaimApportionment types via GetClaimDetails instead */
export interface ApportionmentDetail {
    arrangementType: ArrangementType
    treatyId: string
    treatyName: string
    reinsurerId: string
    reinsurerName: string
    sharePercentage: number
    apportionedAmount: number
    recoveredAmount: number
    outstandingAmount: number
    currency: string
}

export interface ClaimApportionment {
    claimId: string
    claimNumber: string
    policyNumber: string
    totalClaimAmount: number
    retainedAmount: number
    cededAmount: number
    currency: string
    apportionments: ApportionmentDetail[]
}

// ============================================================================
// CATASTROPHIC EVENT
// ============================================================================

export type CatEventStatus = 'open' | 'confirmed' | 'closed'
export type CatEventType =
    | 'earthquake'
    | 'flood'
    | 'cyclone'
    | 'terrorism'
    | 'riot'
    | 'other'

export interface CatastrophicClaimDetail {
    id: string
    claimId: string
    claimNumber: string
    policyNumber: string
    insuredName: string
    claimAmount: number
    recoveryAmount: number
    status: ClaimStatus
}

export interface CatastrophicEvent extends RiBaseEntity {
    eventCode: string
    eventName: string
    eventType: CatEventType
    eventDate: string
    eventFromDate: string
    eventToDate: string
    description?: string
    affectedTerritories: string[]
    treatyId?: string
    treatyName?: string
    status: CatEventStatus
    totalClaimsCount: number
    totalClaimAmount: number
    totalRecoveryAmount: number
    claims: CatastrophicClaimDetail[]
}

// ============================================================================
// RISK XL RECOVERY
// ============================================================================

export type XlRecoveryStatus = 'pending' | 'confirmed' | 'recovered'

export interface RiskXlClaimDetail {
    claimId: string
    claimNumber: string
    claimAmount: number
    cededAmount: number
}

export interface RiskXlLayerDetail {
    layerNumber: number
    deductible: number
    coverLimit: number
    recoveryAmount: number
}

export interface RiskXlReinsurerDetail {
    reinsurerId: string
    reinsurerName: string
    sharePercentage: number
    recoveryAmount: number
    status: XlRecoveryStatus
}

export interface RiskXlRecovery extends RiBaseEntity {
    eventCode?: string
    riProductId: string
    riProductName: string
    treatyId: string
    treatyName: string
    financialYearId: string
    financialYear: string
    netAmount: number
    deductible: number
    recoveryAmount: number
    currency: string
    status: XlRecoveryStatus
    claimDetails: RiskXlClaimDetail[]
    layerDetails: RiskXlLayerDetail[]
    reinsurerDetails: RiskXlReinsurerDetail[]
}

// ============================================================================
// STOP LOSS XL
// ============================================================================

export type StopLossStatus = 'pending' | 'processed' | 'confirmed'

export interface StopLossRecoveryDetail {
    reinsurerId: string
    reinsurerName: string
    sharePercentage: number
    recoveryAmount: number
    status: StopLossStatus
}

export interface StopLossXl extends RiBaseEntity {
    financialYearId: string
    financialYear: string
    treatyId: string
    treatyName: string
    riGroupId: string
    riGroupName: string
    riProductId: string
    riProductName: string
    totalPremium: number
    totalLoss: number
    claimRatio: number
    lossRatioThreshold: number
    excessAmount: number
    recoveryAmount: number
    currency: string
    status: StopLossStatus
    recoveryDetails: StopLossRecoveryDetail[]
}

// ============================================================================
// PRELIMINARY LOSS ADVICE (PLA)
// ============================================================================

export type PlaStatus = 'draft' | 'sent' | 'acknowledged'

export interface PlaRecipient {
    id: string
    reinsurerId: string
    reinsurerName: string
    email: string
    sentDate?: string
    acknowledgedDate?: string
    status: PlaStatus
}

export interface PreliminaryLossAdvice extends RiBaseEntity {
    plaNumber: string
    claimId: string
    claimNumber: string
    policyNumber: string
    insuredName: string
    treatyId: string
    treatyName: string
    dateOfLoss: string
    intimationDate: string
    estimatedLoss: number
    attachmentPoint?: number
    plaLimit?: number
    currency: string
    status: PlaStatus
    sentDate?: string
    acknowledgedDate?: string
    remarks?: string
    recipients: PlaRecipient[]
}

// ============================================================================
// CASH LOSS ADVICE (CLA)
// ============================================================================

export type ClaStatus = 'draft' | 'sent' | 'recovered'

export interface ClaRecipient {
    id: string
    reinsurerId: string
    reinsurerName: string
    email: string
    recoveryAmount: number
    sentDate?: string
    recoveredDate?: string
    status: ClaStatus
}

export interface CashLossAdvice extends RiBaseEntity {
    claNumber: string
    claimId: string
    claimNumber: string
    policyNumber: string
    insuredName: string
    treatyId: string
    treatyName: string
    settlementDate: string
    settlementAmount: number
    attachmentPoint?: number
    currency: string
    status: ClaStatus
    sentDate?: string
    recoveredDate?: string
    remarks?: string
    recipients: ClaRecipient[]
}

// ============================================================================
// CLAIM BORDEREAUX
// ============================================================================

export type BordereauxType = 'premium' | 'claim' | 'paid_claim' | 'outstanding'
export type BordereauxStatus = 'draft' | 'generated' | 'sent' | 'acknowledged'

export interface BordereauxItem {
    id: string
    policyNumber: string
    claimNumber?: string
    insuredName: string
    sumInsured?: number
    premium?: number
    claimAmount?: number
    paidAmount?: number
    outstandingAmount?: number
    cessionPercentage: number
    cededAmount: number
    commission?: number
    currency: string
}

export interface ClaimBordereaux extends RiBaseEntity {
    bordereauxNumber: string
    bordereauxType: BordereauxType
    treatyId: string
    treatyName: string
    reinsurerId: string
    reinsurerName: string
    financialYearId: string
    financialYear: string
    periodFrom: string
    periodTo: string
    status: BordereauxStatus
    totalItems: number
    totalAmount: number
    currency: string
    sentDate?: string
    acknowledgedDate?: string
    items: BordereauxItem[]
}
