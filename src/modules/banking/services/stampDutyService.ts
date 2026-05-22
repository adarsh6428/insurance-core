/**
 * Stamp Duty Service - PAS Transaction API integration
 * Handles all stamp duty-related API calls
 */
import { API_ENDPOINTS } from '@/constants/api'
import { isDateBefore, isDateAfter } from '@/constants/date'
import type { AccountingEntry } from '@/types/accounts.types'
import { DEFAULT_SORT, type SortByRule } from '@/types/api.types'
import { apiClient } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

// ===== Type Definitions =====

// Raw API response structure for stamp duty statement
export interface StampDutyStatementEntryRaw {
    transactioncode?: string
    transactiontype: string
    accountingtype: 'CR' | 'DR'
    currencycode?: string
    transactionamount: number
    balanceamount: number
    effectivedate: string
    referenceid?: unknown | null
}

// Mapped structure compatible with StatementTab component
export interface StampDutyStatementEntry {
    effectivedate: string
    receipttransactiontype: string
    purpose?: string
    accountingtransactiontype: 'CR' | 'DR'
    currencycode?: string
    transactionamount: number
    debitamount?: number
    creditamount?: number
    balanceamount: number
    referenceid?: string
    metadata?: string
}

/**
 * Map raw API statement entry to format expected by StatementTab
 */
export function mapStampDutyStatement(
    raw: StampDutyStatementEntryRaw
): StampDutyStatementEntry {
    const isCredit = raw.accountingtype === 'CR'
    return {
        effectivedate: raw.effectivedate,
        receipttransactiontype: raw.transactiontype,
        purpose: raw.transactioncode || undefined,
        accountingtransactiontype: raw.accountingtype,
        currencycode: raw.currencycode,
        transactionamount: raw.transactionamount,
        debitamount: isCredit ? undefined : Math.abs(raw.transactionamount),
        creditamount: isCredit ? Math.abs(raw.transactionamount) : undefined,
        balanceamount: raw.balanceamount,
        referenceid: raw.referenceid
            ? JSON.stringify(raw.referenceid)
            : undefined,
        metadata: undefined,
    }
}

export interface StampDutySelectionCriteria {
    transactiontypecode?: string
    [key: string]: unknown
}

export interface StampDutyRecord {
    stampid: string
    stampamount: number
    balanceamount: number
    utilizedamount: number
    stampdutydate: string
    validfrom: string
    validtill: string
    currencycode?: string
    thresholdamount?: number
    metadata?: {
        defaceno?: string
        certificateno?: string
    }
    lob?: string
    sublob?: string
    productid?: string
    policyid?: string
    endorsementid?: string
    statement?: {
        openingbalance: number
        closingbalance: number
        entries: StampDutyStatementEntryRaw[]
    }
    accounting?: AccountingEntry[]
    selectioncriteria?:
        | StampDutySelectionCriteria
        | StampDutySelectionCriteria[]
    stampselectioncriteria?:
        | StampDutySelectionCriteria
        | StampDutySelectionCriteria[]
    accountsentryids?: string[]
    addeddate?: string
    addedby?: string
    modifieddate?: string
    modifiedby?: string
}

export interface StampDutyFilterParams {
    stampid?: string
    lob?: string
    sublob?: string
    productid?: string
    policyid?: string
    fromdate?: string
    todate?: string
    status?: 'ACTIVE' | 'EXPIRED' | 'PENDING'
    STARTFROM?: number
    NOOFRECORD?: number
    gensource?: Record<string, string>
}

export interface StampDutyInfoRequired {
    STAMPDUTYDETAILS?: Record<string, unknown>
    STATEMENT?: Record<string, unknown>
    ACCOUNTING?: Record<string, unknown>
    STAMPSELECTIONCRITERIA?: Record<string, unknown>
}

interface GetAllStampDutyRequest {
    filterparam: StampDutyFilterParams
    inforequired: StampDutyInfoRequired
    sortby?: SortByRule[]
}

interface GetStampDutyRequest {
    stampid: string
    inforequired: StampDutyInfoRequired
}

interface ApiResponse<T> {
    statusCode: number
    statusMessage?: string
    response?: T
}

// ===== Default Info Required =====

const DEFAULT_LIST_INFO: StampDutyInfoRequired = {
    STAMPDUTYDETAILS: {},
}

const DEFAULT_DETAIL_INFO: StampDutyInfoRequired = {
    STAMPDUTYDETAILS: {},
    STATEMENT: {},
    ACCOUNTING: {},
    STAMPSELECTIONCRITERIA: {},
}

// ===== Service Functions =====

/**
 * Get all stamp duty records with filtering and pagination
 */
export async function getAllStampDuty(
    filters: StampDutyFilterParams,
    infoRequired: StampDutyInfoRequired = DEFAULT_LIST_INFO,
    sortby: SortByRule[] = DEFAULT_SORT.STAMP_DUTY
): Promise<StampDutyRecord[]> {
    const request: GetAllStampDutyRequest = {
        filterparam: filters,
        inforequired: infoRequired,
        sortby,
    }

    try {
        const response = await apiClient.post<ApiResponse<StampDutyRecord[]>>(
            API_ENDPOINTS.STAMP_DUTY.GET_ALL,
            request
        )

        if (response.data.statusCode === 200 && response.data.response) {
            return response.data.response
        }

        return []
    } catch (error) {
        logger.error('StampDuty', 'Failed to fetch stamp duty records', error)
        return []
    }
}

/**
 * Get single stamp duty record by ID
 */
export async function getStampDutyById(
    stampId: string,
    infoRequired: StampDutyInfoRequired = DEFAULT_DETAIL_INFO
): Promise<StampDutyRecord | null> {
    const request: GetStampDutyRequest = {
        stampid: stampId,
        inforequired: infoRequired,
    }

    try {
        const response = await apiClient.post<ApiResponse<StampDutyRecord>>(
            API_ENDPOINTS.STAMP_DUTY.GET_BY_ID,
            request
        )

        if (response.data.statusCode === 200 && response.data.response) {
            return response.data.response
        }

        return null
    } catch (error) {
        logger.error('StampDuty', 'Failed to fetch stamp duty record', error)
        return null
    }
}

/** Date filter for statement */
export interface StatementDateFilter {
    fromDate?: string
    toDate?: string
}

/**
 * Get stamp duty statement with optional date filter
 */
export async function getStampDutyStatement(
    stampId: string,
    dateFilter?: StatementDateFilter
): Promise<StampDutyRecord['statement']> {
    const request: GetStampDutyRequest = {
        stampid: stampId,
        ...(dateFilter?.fromDate || dateFilter?.toDate
            ? {
                  filterparam: {
                      ...(dateFilter.fromDate && {
                          STATEMENTFROMDATE: dateFilter.fromDate,
                      }),
                      ...(dateFilter.toDate && {
                          STATEMENTTODATE: dateFilter.toDate,
                      }),
                  },
              }
            : {}),
        inforequired: { STATEMENT: {} },
    }

    try {
        const response = await apiClient.post<ApiResponse<StampDutyRecord>>(
            API_ENDPOINTS.STAMP_DUTY.GET_BY_ID,
            request
        )

        if (
            response.data.statusCode === 200 &&
            response.data.response?.statement
        ) {
            return response.data.response.statement
        }

        return { openingbalance: 0, closingbalance: 0, entries: [] }
    } catch (error) {
        logger.error('StampDuty', 'Failed to fetch stamp duty statement', error)
        return { openingbalance: 0, closingbalance: 0, entries: [] }
    }
}

/**
 * Calculate status based on validity dates
 */
export function calculateStampDutyStatus(
    validfrom?: string,
    validtill?: string
): 'ACTIVE' | 'EXPIRED' | 'PENDING' {
    if (!validfrom || !validtill) {
        return 'ACTIVE' // Default if no validity dates
    }

    const today = new Date()

    if (isDateBefore(today, validfrom)) {
        return 'PENDING'
    } else if (isDateAfter(today, validtill)) {
        return 'EXPIRED'
    } else {
        return 'ACTIVE'
    }
}

/**
 * Get status label
 */
export function getStampDutyStatusLabel(
    status: 'ACTIVE' | 'EXPIRED' | 'PENDING'
): string {
    const labels: Record<string, string> = {
        ACTIVE: 'Active',
        EXPIRED: 'Expired',
        PENDING: 'Pending',
    }
    return labels[status] || status
}

/**
 * Get status colors for badges
 */
export function getStampDutyStatusColor(status: string): {
    bg: string
    text: string
    darkBg: string
    darkText: string
} {
    const colors: Record<
        string,
        { bg: string; text: string; darkBg: string; darkText: string }
    > = {
        ACTIVE: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
        },
        EXPIRED: {
            bg: 'bg-red-100',
            text: 'text-red-700',
            darkBg: 'dark:bg-red-900/30',
            darkText: 'dark:text-red-400',
        },
        PENDING: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900/30',
            darkText: 'dark:text-amber-400',
        },
    }
    return colors[status] || colors.ACTIVE
}
