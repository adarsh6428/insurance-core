/**
 * Reinsurance Common Types - Base interfaces and shared types
 */

// ============================================================================
// BASE ENTITY
// ============================================================================

export interface RiBaseEntity {
    id: string
    createdAt: string
    createdBy: string
    updatedAt: string
    updatedBy: string
}

// ============================================================================
// STATUS TYPES
// ============================================================================

export type RiStatus =
    | 'draft'
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'cancelled'
    | 'active'
    | 'inactive'

export type TreatyStatus =
    | 'ACTV'
    | 'INACTV'
    | 'DRAFT'
    | 'draft'
    | 'pending_approval'
    | 'approved'
    | 'confirmed'
    | 'cancelled'
    | 'expired'

export type ProgramStatus =
    | 'draft'
    | 'pending_approval'
    | 'approved'
    | 'confirmed'
    | 'cancelled'

export type ClaimStatus =
    | 'open'
    | 'in_progress'
    | 'settled'
    | 'closed'
    | 'rejected'

export type SettlementStatus = 'draft' | 'pending' | 'completed' | 'cancelled'

export type AccountingStatus =
    | 'pending'
    | 'in_progress'
    | 'completed'
    | 'appropriated'

export type GlEntryStatus = 'draft' | 'posted' | 'reversed'

export type AccountingPeriodStatus = 'open' | 'closed' | 'locked'

// ============================================================================
// COMMON VALUE TYPES
// ============================================================================

export interface Address {
    addressLine1: string
    addressLine2?: string
    addressLine3?: string
    city: string
    state: string
    country: string
    pinCode: string
}

export interface ContactDetails {
    type: 'primary' | 'secondary' | 'billing' | 'registered'
    contactPerson: string
    designation?: string
    email: string
    phone: string
    fax?: string
    address?: Address
}

export interface BankAccount {
    id: string
    bankName: string
    branchName: string
    accountNumber: string
    accountType: 'savings' | 'current' | 'overdraft'
    ifscCode?: string
    micrCode?: string
    swiftCode?: string
    rtgsCode?: string
    currency: string
    isDefault: boolean
}

export interface EffectivePeriod {
    effectiveFrom: string
    effectiveTo?: string
}

export interface CurrencyAmount {
    amount: number
    currency: string
}

export interface PercentageValue {
    value: number
    min?: number
    max?: number
}

// ============================================================================
// AUDIT & WORKFLOW
// ============================================================================

export type AuditAction =
    | 'created'
    | 'updated'
    | 'deleted'
    | 'approved'
    | 'rejected'
    | 'submitted'
    | 'confirmed'

export interface AuditEntry {
    id: string
    action: AuditAction
    timestamp: string
    userId: string
    userName: string
    changes?: Record<string, { old: unknown; new: unknown }>
    remarks?: string
}

export interface WorkflowInfo {
    submittedAt?: string
    submittedBy?: string
    approvedAt?: string
    approvedBy?: string
    rejectedAt?: string
    rejectedBy?: string
    rejectionReason?: string
    confirmedAt?: string
    confirmedBy?: string
}

// ============================================================================
// PAGINATION & API
// ============================================================================

export interface PaginationRequest {
    page: number
    pageSize: number
    searchTerm?: string
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
    data: T[]
    total: number
    page: number
    pageSize: number
    totalPages: number
}

export interface RiApiResponse<T> {
    statusCode: number
    statusMsg: string
    response: T
}

// ============================================================================
// LOOKUP TYPES
// ============================================================================

export interface LookupOption {
    value: string
    label: string
    active?: boolean
}

export interface TreeLookupOption extends LookupOption {
    children?: TreeLookupOption[]
}

// ============================================================================
// FILTER TYPES
// ============================================================================

export interface DateRangeFilter {
    from?: string
    to?: string
}

export interface AmountRangeFilter {
    min?: number
    max?: number
}

export interface RiListFilters {
    status?: string
    financialYearId?: string
    treatyId?: string
    reinsurerId?: string
    dateRange?: DateRangeFilter
    searchTerm?: string
}
