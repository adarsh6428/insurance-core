/**
 * GHI Employee Portal Types
 * Types for the employee/HR self-service portal
 */

export interface IEmployeeProfile {
    employeeId: string
    memberId: string
    policyId: string
    quotationgroupid: string
    name: string
    email?: string
    phone?: string
    dateOfBirth: string
    gender: string
    relationship: string
    sumInsured: number
    planName: string
    policyNumber: string
    policyStartDate: string
    policyEndDate: string
    coverageStatus: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'CANCELLED'
    dependents: IEmployeeDependent[]
}

export interface IEmployeeDependent {
    memberId: string
    name: string
    relationship: string
    dateOfBirth: string
    gender: string
    sumInsured: number
    coverageStatus: 'ACTIVE' | 'INACTIVE' | 'PENDING'
}

export interface IHealthCard {
    policyNumber: string
    memberId: string
    memberName: string
    companyName: string
    planName: string
    sumInsured: number
    policyValidFrom: string
    policyValidTo: string
    tpaName?: string
    tpaContact?: string
    insurerName: string
    insurerHelpline?: string
    emergencyNumber?: string
}

export interface ICoverageSummary {
    planName: string
    sumInsured: number
    familyDefinition: string
    roomRentLimit?: string
    icuLimit?: string
    coPay?: string
    deductible?: string
    maternityIncluded: boolean
    maternityLimits?: string
    standardBenefits: ICoverageBenefit[]
    addOns: ICoverageBenefit[]
    exclusions: string[]
    waitingPeriods: IWaitingPeriod[]
}

export interface ICoverageBenefit {
    coverCode: string
    coverName: string
    enabled: boolean
    limits?: string
    subLimits?: string[]
}

export interface IWaitingPeriod {
    condition: string
    period: string
}

export interface ISIUtilization {
    memberId: string
    memberName: string
    totalSI: number
    claimedAmount: number
    remainingSI: number
    utilizationPercent: number
    claims: Array<{
        claimId: string
        date: string
        amount: number
        status: string
    }>
}

export interface IClaimRequest {
    claimType: 'CASHLESS' | 'REIMBURSEMENT'
    memberId: string
    hospitalId?: string
    hospitalName: string
    admissionDate: string
    dischargeDate?: string
    diagnosis: string
    estimatedAmount?: number
    documents: IClaimDocument[]
    remarks?: string
}

export interface IClaimDocument {
    documentType:
        | 'PREAUTH_FORM'
        | 'DISCHARGE_SUMMARY'
        | 'BILLS'
        | 'PRESCRIPTION'
        | 'ID_PROOF'
        | 'OTHER'
    fileName: string
    fileUrl?: string
    uploadedAt?: string
}

export interface IClaimStatus {
    claimId: string
    claimType: 'CASHLESS' | 'REIMBURSEMENT'
    status:
        | 'SUBMITTED'
        | 'UNDER_REVIEW'
        | 'DOCUMENTS_REQUESTED'
        | 'APPROVED'
        | 'PARTIALLY_APPROVED'
        | 'REJECTED'
        | 'PAYMENT_INITIATED'
        | 'SETTLED'
    hospitalName: string
    diagnosis: string
    claimedAmount: number
    approvedAmount?: number
    settledAmount?: number
    submittedDate: string
    lastUpdated: string
    timeline: IClaimTimelineEntry[]
    deficiencies?: IClaimDeficiency[]
}

export interface IClaimTimelineEntry {
    status: string
    date: string
    remarks?: string
    actor?: string
}

export interface IClaimDeficiency {
    documentType: string
    description: string
    requestedDate: string
    fulfilled: boolean
}

export interface IHospitalSearchResult {
    hospitalId: string
    name: string
    address: string
    city: string
    state: string
    pincode: string
    phone?: string
    specialties: string[]
    isCashless: boolean
    distance?: number
}

export const EMPLOYEE_COVERAGE_STATUS_LABELS: Record<string, string> = {
    ACTIVE: 'Active',
    INACTIVE: 'Inactive',
    PENDING: 'Pending',
    CANCELLED: 'Cancelled',
}

export const EMPLOYEE_COVERAGE_STATUS_COLORS: Record<
    string,
    { bg: string; text: string; darkBg: string; darkText: string }
> = {
    ACTIVE: {
        bg: 'bg-emerald-100',
        text: 'text-emerald-700',
        darkBg: 'dark:bg-emerald-900/30',
        darkText: 'dark:text-emerald-400',
    },
    INACTIVE: {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        darkBg: 'dark:bg-slate-800',
        darkText: 'dark:text-slate-300',
    },
    PENDING: {
        bg: 'bg-amber-100',
        text: 'text-amber-700',
        darkBg: 'dark:bg-amber-900/30',
        darkText: 'dark:text-amber-400',
    },
    CANCELLED: {
        bg: 'bg-rose-100',
        text: 'text-rose-700',
        darkBg: 'dark:bg-rose-900/30',
        darkText: 'dark:text-rose-400',
    },
}

export const CLAIM_STATUS_LABELS: Record<string, string> = {
    SUBMITTED: 'Submitted',
    UNDER_REVIEW: 'Under Review',
    DOCUMENTS_REQUESTED: 'Documents Requested',
    APPROVED: 'Approved',
    PARTIALLY_APPROVED: 'Partially Approved',
    REJECTED: 'Rejected',
    PAYMENT_INITIATED: 'Payment Initiated',
    SETTLED: 'Settled',
}

export const CLAIM_DOCUMENT_TYPE_LABELS: Record<string, string> = {
    PREAUTH_FORM: 'Pre-Auth Form',
    DISCHARGE_SUMMARY: 'Discharge Summary',
    BILLS: 'Bills & Invoices',
    PRESCRIPTION: 'Prescription',
    ID_PROOF: 'ID Proof',
    OTHER: 'Other',
}
