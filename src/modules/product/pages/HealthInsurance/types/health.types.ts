/**
 * Health Insurance — Type Definitions
 * All interfaces (I-prefix) and type aliases for the Health Insurance demo module
 */

// ─── Type Aliases ──────────────────────────────────────────────────────────────

export type HealthPlanType =
    | 'INDIVIDUAL'
    | 'FAMILY_FLOATER'
    | 'MULTI_INDIVIDUAL'

export type HealthPlanTier = 'SILVER' | 'GOLD' | 'PLATINUM' | 'BASE'

export type HealthPolicyStatus =
    | 'INFORCE'
    | 'LAPSED'
    | 'CANCELLED'
    | 'EXPIRED'
    | 'PENDING_ISSUANCE'
    | 'FREE_LOOK'

export type HealthRelationship =
    | 'SELF'
    | 'SPOUSE'
    | 'SON'
    | 'DAUGHTER'
    | 'FATHER'
    | 'MOTHER'
    | 'FATHER_IN_LAW'
    | 'MOTHER_IN_LAW'

export type HealthClaimType =
    | 'HOSPITALIZATION'
    | 'DAY_CARE'
    | 'PRE_HOSPITALIZATION'
    | 'POST_HOSPITALIZATION'
    | 'DOMICILIARY'

export type HealthClaimStatus =
    | 'INTIMATED'
    | 'DOCUMENTS_PENDING'
    | 'UNDER_REVIEW'
    | 'PRE_AUTH_APPROVED'
    | 'APPROVED'
    | 'SETTLED'
    | 'REJECTED'
    | 'CLOSED'

export type HealthEndorsementType =
    | 'MEMBER_ADDITION'
    | 'MEMBER_DELETION'
    | 'SUM_INSURED_ENHANCEMENT'
    | 'SUM_INSURED_REDUCTION'
    | 'ROOM_CATEGORY_CHANGE'
    | 'PLAN_UPGRADE'
    | 'PLAN_DOWNGRADE'
    | 'ADDRESS_CHANGE'
    | 'NAME_CORRECTION'
    | 'NOMINEE_CHANGE'
    | 'CONTACT_UPDATE'
    | 'ZONE_CHANGE'

export type HealthEndorsementStatus =
    | 'PENDING'
    | 'IN_REVIEW'
    | 'APPROVED'
    | 'REJECTED'

// ─── Insured Member ────────────────────────────────────────────────────────────

export interface IHealthInsuredMember {
    memberId: string
    name: string
    dob: string
    age: number
    gender: 'MALE' | 'FEMALE'
    relationship: HealthRelationship
    sumInsured: number
    preExistingConditions?: string[]
    waitingPeriodStatus?: 'ACTIVE' | 'COMPLETED'
    // Health profile
    bloodGroup?: string
    height?: string
    weight?: string
    bmi?: number
    bmiCategory?: 'Underweight' | 'Normal' | 'Overweight' | 'Obese'
    // Medical history
    surgeries?: string[]
    currentMedications?: string[]
    allergies?: string[]
    // Habits
    smoker?: boolean
    alcoholConsumption?: 'None' | 'Occasional' | 'Regular'
    tobaccoUse?: boolean
    // Family medical history
    familyHistory?: { condition: string; relation: string }[]
    // Insurance history
    claimHistory?: { year: string; amount: number; reason: string }[]
    lastHealthCheckup?: string
    healthCheckupStatus?: 'Normal' | 'Under Observation' | 'Requires Follow-up'
}

// ─── Policy Summary (Listing) ──────────────────────────────────────────────────

export interface IHealthPolicySummary {
    policyId: string
    policyNumber: string
    policyStatus: HealthPolicyStatus
    policyHolderName: string
    planName: string
    planType: HealthPlanType
    planTier: HealthPlanTier
    memberCount: number
    members: string // e.g. "Self + Spouse + 2 Children"
    sumInsured: number
    totalPremium: number
    policyStartDate: string
    policyEndDate: string
    renewalDue: boolean
    zone: string
    createdAt: string
}

// ─── Endorsement Types ─────────────────────────────────────────────────────────

export interface IHealthEndorsementDocument {
    docId: string
    docName: string
    uploadDate: string
    fileSize: string
}

export interface IHealthTimelineEvent {
    id: string
    type:
        | 'ISSUANCE'
        | 'ENDORSEMENT'
        | 'CLAIM'
        | 'RENEWAL'
        | 'PREMIUM'
        | 'SERVICE'
    title: string
    description: string
    date: string
    actor: string
    status: 'COMPLETED' | 'PENDING' | 'IN_PROGRESS'
}

export interface IHealthEndorsement {
    endorsementId: string
    endorsementNumber: string
    endorsementType: HealthEndorsementType
    endorsementStatus: HealthEndorsementStatus
    requestDate: string
    effectiveDate?: string
    approvedDate?: string
    description: string
    changesSummary: Record<string, { from: string; to: string }>
    additionalPremium: number
    refundPremium: number
    requestedBy: string
    approvedBy?: string
    documents: IHealthEndorsementDocument[]
    timeline: IHealthTimelineEvent[]
    accounting?: IHealthAccountingEntry[]
    accountsentryids?: string[]
    receipts?: IHealthReceipt[]
    payouts?: IHealthPayout[]
}

// ─── Endorsement Listing (Workspace) ───────────────────────────────────────────

export interface IHealthEndorsementListItem extends IHealthEndorsement {
    policyNumber: string
    policyHolderName: string
    planName: string
}

// ─── Premium Breakdown ─────────────────────────────────────────────────────────

export interface IHealthPremiumBreakdownLine {
    label: string
    amount: number
    isSubtotal?: boolean
    isDiscount?: boolean
    isTotal?: boolean
}

// ─── Claim Summary ─────────────────────────────────────────────────────────────

export interface IHealthClaimSummary {
    claimId: string
    claimNumber: string
    claimType: HealthClaimType
    claimStatus: HealthClaimStatus
    memberName: string
    hospitalName: string
    admissionDate: string
    dischargeDate?: string
    claimAmount: number
    approvedAmount: number
    settledAmount: number
}

// ─── Payment History ───────────────────────────────────────────────────────────

export interface IHealthPaymentEntry {
    id: string
    date: string
    description: string
    debit: number
    credit: number
    balance: number
    transactionRef?: string
}

// ─── Document ──────────────────────────────────────────────────────────────────

export interface IHealthDocument {
    docId: string
    docName: string
    docType: 'POLICY' | 'CLAIMS' | 'KYC' | 'ENDORSEMENT' | 'MEDICAL' | 'OTHER'
    uploadDate: string
    fileSize: string
}

// ─── Coverage / Benefit ────────────────────────────────────────────────────────

export interface IHealthCoverItem {
    code: string
    name: string
    category: 'BASE' | 'ADDON' | 'RIDER'
    coverageLimit: string
    waitingPeriod?: string
    premium: number
    status: 'ACTIVE' | 'EXCLUDED'
}

// ─── Policy Detail (Full) ──────────────────────────────────────────────────────

export interface IHealthPolicy {
    policyId: string
    policyNumber: string
    policyStatus: HealthPolicyStatus
    policyHolderName: string
    planName: string
    planType: HealthPlanType
    planTier: HealthPlanTier
    zone: string
    roomCategory: string
    sumInsured: number
    totalPremium: number
    policyStartDate: string
    policyEndDate: string
    renewalDue: boolean
    cumulativeBonus: number
    cumulativeBonusPercentage: number
    portedFrom?: string
    proposerDetails: IHealthProposerDetail
    nomineeDetails: IHealthNomineeDetail
    insuredMembers: IHealthInsuredMember[]
    premiumBreakdown: IHealthPremiumBreakdownLine[]
    covers: IHealthCoverItem[]
    endorsements: IHealthEndorsement[]
    claims: IHealthClaimSummary[]
    documents: IHealthDocument[]
    timeline: IHealthTimelineEvent[]
    paymentHistory: IHealthPaymentEntry[]
    accounting?: IHealthAccountingEntry[]
    accountsentryids?: string[]
    receipts?: IHealthReceipt[]
    payouts?: IHealthPayout[]
    insurerName: string
    rmName: string
    brokerName: string
    branchName: string
    tpaName: string
    networkHospitals: number
    createdAt: string
}

export interface IHealthProposerDetail {
    name: string
    dob: string
    pan: string
    mobile: string
    email: string
    address: string
    city: string
    state: string
    pincode: string
}

export interface IHealthNomineeDetail {
    name: string
    relationship: string
    dob: string
    sharePercentage: number
    isMinor?: boolean
    appointeeName?: string
}

// ─── Accounting Entry ─────────────────────────────────────────────────────────

export interface IHealthAccountingEntry {
    accountsentryid: string
    acccode: string
    ledgercode: string
    ledgername: string
    ledgerdate?: string
    accountingtransactiontype: 'DR' | 'CR'
    currencycode: string
    amount: number
    referencedetails?: Record<string, string>
}

// ─── Receipt ──────────────────────────────────────────────────────────────────

export type HealthReceiptStatus =
    | 'SUBM'
    | 'ACPT'
    | 'DEPS'
    | 'RLSD'
    | 'BNCD'
    | 'CNCL'

export type HealthReceiptPurpose = 'NWBS' | 'RNWL' | 'ENDR' | 'REFU'

export interface IHealthReceipt {
    receiptid: string
    receiptstatus: HealthReceiptStatus
    effectivedate: string
    instrument: string
    receivedamount: number
    utilizedamount: number
    balanceamount: number
    currencycode: string
    purpose: HealthReceiptPurpose
    payername: string
    payertype: string
    reference?: string
}

// ─── Payout ───────────────────────────────────────────────────────────────────

export type HealthPayoutStatus =
    | 'PENDING'
    | 'APPROVED'
    | 'PROCESSED'
    | 'SETTLED'
    | 'REJECTED'

export interface IHealthPayout {
    payoutid: string
    approvalstatus: HealthPayoutStatus
    paymentstatus: string
    effectivedate: string
    payoutamount: number
    currencycode: string
    payeename: string
    payoutsource: string
    reference?: string
}

// ─── Claims KPI ────────────────────────────────────────────────────────────────

export interface IHealthClaimsKPI {
    totalClaims: number
    openClaims: number
    pendingDocuments: number
    totalSettledAmount: number
    avgSettlementDays: number
    claimRatio: number
}
