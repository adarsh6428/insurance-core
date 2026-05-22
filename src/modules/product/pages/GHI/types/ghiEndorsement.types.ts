/**
 * GHI Endorsement Types
 * Types for the GHI-specific endorsement processing engine
 */

import type { IMemberRecord } from './ghi.types'

export type GHIEndorsementType =
    | 'ADDITION'
    | 'DELETION'
    | 'SI_CHANGE'
    | 'PLAN_CHANGE'
    | 'COVERAGE_CHANGE'
    | 'CORRECTION'

export type GHIEndorsementStatus =
    | 'DRAFT'
    | 'SUBMITTED'
    | 'PENDING_UW'
    | 'APPROVED'
    | 'REJECTED'
    | 'PROCESSED'
    | 'CANCELLED'

export interface IGHIEndorsementRequest {
    endorsementId?: string
    quotationgroupid: string
    quotationid: string
    policyid: string
    endorsementType: GHIEndorsementType
    effectiveDate: string
    status: GHIEndorsementStatus
    members: IGHIEndorsementMember[]
    premiumImpact?: IGHIEndorsementPremiumImpact
    remarks?: string
    submittedBy?: string
    submittedAt?: string
    reviewedBy?: string
    reviewedAt?: string
    processedAt?: string
}

export interface IGHIEndorsementMember {
    serialNo: string
    action: 'ADD' | 'DELETE' | 'MODIFY'
    memberData: Partial<IMemberRecord>
    previousData?: Partial<IMemberRecord>
    validationErrors?: string[]
}

export interface IGHIEndorsementPremiumImpact {
    originalPremium: number
    adjustedPremium: number
    proRataDays: number
    totalDays: number
    debitAmount: number
    creditAmount: number
    netImpact: number
    gstImpact: number
    memberWisePremium: Array<{
        serialNo: string
        action: 'ADD' | 'DELETE'
        proRataPremium: number
    }>
}

export const GHI_ENDORSEMENT_TYPE_LABELS: Record<GHIEndorsementType, string> = {
    ADDITION: 'Member Addition',
    DELETION: 'Member Deletion',
    SI_CHANGE: 'SI Change',
    PLAN_CHANGE: 'Plan Change',
    COVERAGE_CHANGE: 'Coverage Change',
    CORRECTION: 'Detail Correction',
}

export const GHI_ENDORSEMENT_STATUS_LABELS: Record<
    GHIEndorsementStatus,
    string
> = {
    DRAFT: 'Draft',
    SUBMITTED: 'Submitted',
    PENDING_UW: 'Pending UW Review',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    PROCESSED: 'Processed',
    CANCELLED: 'Cancelled',
}

export const GHI_ENDORSEMENT_STATUS_COLORS: Record<
    GHIEndorsementStatus,
    { bg: string; text: string; darkBg: string; darkText: string }
> = {
    DRAFT: {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        darkBg: 'dark:bg-slate-800',
        darkText: 'dark:text-slate-300',
    },
    SUBMITTED: {
        bg: 'bg-blue-100',
        text: 'text-blue-700',
        darkBg: 'dark:bg-blue-900/30',
        darkText: 'dark:text-blue-400',
    },
    PENDING_UW: {
        bg: 'bg-amber-100',
        text: 'text-amber-700',
        darkBg: 'dark:bg-amber-900/30',
        darkText: 'dark:text-amber-400',
    },
    APPROVED: {
        bg: 'bg-emerald-100',
        text: 'text-emerald-700',
        darkBg: 'dark:bg-emerald-900/30',
        darkText: 'dark:text-emerald-400',
    },
    REJECTED: {
        bg: 'bg-rose-100',
        text: 'text-rose-700',
        darkBg: 'dark:bg-rose-900/30',
        darkText: 'dark:text-rose-400',
    },
    PROCESSED: {
        bg: 'bg-green-100',
        text: 'text-green-700',
        darkBg: 'dark:bg-green-900/30',
        darkText: 'dark:text-green-400',
    },
    CANCELLED: {
        bg: 'bg-gray-100',
        text: 'text-gray-700',
        darkBg: 'dark:bg-gray-800',
        darkText: 'dark:text-gray-400',
    },
}
