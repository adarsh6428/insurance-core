/**
 * Claims Processing Types
 * Types for the claims adjudication workspace UI
 */

export type ClaimProcessingTab =
    | 'details'
    | 'documents'
    | 'reserve'
    | 'settlement'
    | 'notes'
    | 'timeline'

export type ClaimQueueView = 'myQueue' | 'pool' | 'all'

export interface IClaimQueueFilters {
    view: ClaimQueueView
    status?: string[]
    claimType?: string[]
    fromDate?: string
    toDate?: string
    searchTerm?: string
    assignedTo?: string
}

export interface IClaimEligibilityResult {
    isEligible: boolean
    memberActive: boolean
    policyActive: boolean
    withinPolicyPeriod: boolean
    conditionCovered: boolean
    waitingPeriodCleared: boolean
    subLimitAvailable: boolean
    remainingSI: number
    checks: IEligibilityCheck[]
}

export interface IEligibilityCheck {
    checkName: string
    passed: boolean
    message: string
    severity: 'info' | 'warning' | 'error'
}

export interface IClaimActionRequest {
    claimId: string
    actionCode: string
    remarks?: string
    approvedAmount?: number
    rejectionReason?: string
}

export interface IClaimReserveUpdate {
    claimId: string
    reserveType: 'INIT' | 'REVISED' | 'FINAL'
    amount: number
    remarks?: string
}

export interface IClaimSettlementEntry {
    claimId: string
    settlementAmount: number
    deductions: number
    netPayable: number
    payeeName: string
    paymentMode: string
    bankDetails?: {
        accountNumber: string
        bankName: string
        ifscCode: string
    }
    remarks?: string
}

export interface IClaimDashboardKPIs {
    totalPending: number
    avgTATDays: number
    totalSettledAmount: number
    totalReserveAmount: number
    approvalRate: number
    claimsByStatus: Array<{ status: string; count: number }>
    claimsByType: Array<{ type: string; count: number }>
}

export const CLAIM_QUEUE_VIEW_LABELS: Record<ClaimQueueView, string> = {
    myQueue: 'My Queue',
    pool: 'Pool',
    all: 'All Claims',
}
