/**
 * Financial Account Limit Service
 * Handles CRUD operations for multi-limit management across all financial instrument types
 * Note: companycode is automatically added by apiClient interceptor
 */
import { API_ENDPOINTS } from '@/constants/api'
import type {
    FinancialAccountLimit,
    CreateLimitRequest,
    LimitValidationError,
    FinancialInstrumentApiResponse,
} from '@/types/financialInstruments.types'
import apiClient from '@/utils/apiClient'

// ===== Response Types =====

interface GetAllLimitsResponse extends FinancialInstrumentApiResponse<
    FinancialAccountLimit[]
> {}
interface SaveLimitResponse extends FinancialInstrumentApiResponse<FinancialAccountLimit> {}
interface ValidationResponse extends FinancialInstrumentApiResponse<{
    isValid: boolean
    errors?: LimitValidationError[]
}> {}

// ===== Filter Types =====

export interface LimitFilterParams {
    accounttype?: string
    accountno?: string
    limitutilisationtype?: 'ALIM' | 'TRNS' | 'AGGR'
    status?: 'ACTV' | 'INACTV' | 'CLSD'
    lob?: string
    sublob?: string
    productid?: string
    policyid?: string
    startdate?: string
    enddate?: string
}

// ===== Service Functions =====

/**
 * Get all limits for a financial account with optional filters
 */
export async function getAllLimits(
    accountType: string,
    accountNo: string,
    filters?: Omit<LimitFilterParams, 'accounttype' | 'accountno'>
): Promise<FinancialAccountLimit[]> {
    const response = await apiClient.post<GetAllLimitsResponse>(
        API_ENDPOINTS.FINANCIAL_ACCOUNTS.GET_ALL_LIMITS,
        {
            filterparam: {
                accounttype: accountType,
                accountno: accountNo,
                ...filters,
            },
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return []
}

/**
 * Create new limit(s) for a financial account
 * Supports creating multiple limits in a single request
 */
export async function createLimit(
    data: CreateLimitRequest
): Promise<FinancialAccountLimit | null> {
    const response = await apiClient.post<SaveLimitResponse>(
        API_ENDPOINTS.FINANCIAL_ACCOUNTS.SAVE_LIMIT,
        { limits: [data] }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

/**
 * Update an existing limit
 */
export async function updateLimit(
    accountType: string,
    limitNo: string,
    accountNo: string,
    updateData: {
        limitamount?: number
        limitutilisationtype?: 'ALIM' | 'TRNS' | 'AGGR' | string
        currencycode?: string
        status?: 'ACTV' | 'INACTV' | 'CLSD'
        startdate?: string
        enddate?: string
        lob?: string
        sublob?: string
        productid?: string
        policyid?: string
        reference?: Record<string, string>
    }
): Promise<FinancialAccountLimit | null> {
    const response = await apiClient.post<SaveLimitResponse>(
        API_ENDPOINTS.FINANCIAL_ACCOUNTS.UPDATE_LIMIT,
        {
            limits: [
                {
                    financialaccountlimitno: limitNo,
                    accounttype: accountType,
                    accountno: accountNo,
                    ...updateData,
                },
            ],
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

/**
 * Delete a financial account limit
 */
export async function deleteLimit(limitNo: string): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.FINANCIAL_ACCOUNTS.DELETE_LIMIT, {
        financialaccountlimitno: limitNo,
    })
    return response.data.statusCode === 200
}

/**
 * Get limits applicable to a specific transaction context
 * Filters by LOB, SubLOB, Product, Policy hierarchy
 */
export async function getApplicableLimits(
    accountType: string,
    accountNo: string,
    scopeFilters: {
        lob?: string
        sublob?: string
        productid?: string
        policyid?: string
    }
): Promise<FinancialAccountLimit[]> {
    const response = await apiClient.post<GetAllLimitsResponse>(
        API_ENDPOINTS.FINANCIAL_ACCOUNTS.GET_APPLICABLE_LIMITS,
        {
            accounttype: accountType,
            accountno: accountNo,
            ...scopeFilters,
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return []
}

/**
 * Validate a transaction against applicable limits
 * Returns validation result with errors if any
 */
export async function validateTransaction(
    accountType: string,
    accountNo: string,
    transactionData: {
        amount: number
        currencycode: string
        lob?: string
        sublob?: string
        productid?: string
        policyid?: string
    }
): Promise<{
    isValid: boolean
    errors?: LimitValidationError[]
}> {
    const response = await apiClient.post<ValidationResponse>(
        API_ENDPOINTS.FINANCIAL_ACCOUNTS.VALIDATE_TRANSACTION,
        {
            accounttype: accountType,
            accountno: accountNo,
            ...transactionData,
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return {
        isValid: false,
        errors: [
            {
                field: 'general',
                message: 'Validation failed',
                translationKey: 'errors.validationFailed',
            },
        ],
    }
}

// ===== Label Helpers =====

export function getLimitTypeLabel(type: 'ALIM' | 'TRNS' | 'AGGR'): string {
    const labels: Record<'ALIM' | 'TRNS' | 'AGGR', string> = {
        ALIM: 'Allowed Limit',
        TRNS: 'Per-Transaction',
        AGGR: 'Aggregate',
    }
    return labels[type] || type
}

export function getLimitTypeColor(type: 'ALIM' | 'TRNS' | 'AGGR') {
    const colors: Record<
        'ALIM' | 'TRNS' | 'AGGR',
        { bg: string; text: string; darkBg: string; darkText: string }
    > = {
        ALIM: {
            bg: 'bg-blue-100',
            text: 'text-blue-700',
            darkBg: 'dark:bg-blue-900/30',
            darkText: 'dark:text-blue-400',
        },
        TRNS: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900/30',
            darkText: 'dark:text-amber-400',
        },
        AGGR: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
        },
    }
    return colors[type] || colors.ALIM
}

export function getLimitStatusLabel(
    status: 'ACTV' | 'INACTV' | 'CLSD'
): string {
    const labels: Record<'ACTV' | 'INACTV' | 'CLSD', string> = {
        ACTV: 'Active',
        INACTV: 'Inactive',
        CLSD: 'Closed',
    }
    return labels[status] || status
}

export function getLimitStatusColor(status: 'ACTV' | 'INACTV' | 'CLSD') {
    const colors: Record<
        'ACTV' | 'INACTV' | 'CLSD',
        { bg: string; text: string; darkBg: string; darkText: string }
    > = {
        ACTV: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
        },
        INACTV: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900/30',
            darkText: 'dark:text-amber-400',
        },
        CLSD: {
            bg: 'bg-slate-100',
            text: 'text-slate-600',
            darkBg: 'dark:bg-slate-700',
            darkText: 'dark:text-slate-400',
        },
    }
    return colors[status] || colors.INACTV
}
