/**
 * Accounts Service
 * API functions for General Ledger and Account Transactions
 * All grouping, summaries, and running balances computed in frontend
 */
import { API_ENDPOINTS } from '@/constants/api'
import type {
    GeneralLedgerEntry,
    AccountSummary,
    AccountingGroup,
    AccountTransaction,
    AccountFilterParams,
    AccountingEntry,
    AccountingListFilterParams,
    AccountingListInfoRequired,
} from '@/types/accounts.types'
import { DEFAULT_SORT, type SortByRule } from '@/types/api.types'
import { apiClient } from '@/utils/apiClient'

// ===== API Functions =====

/**
 * Get all accounting entries
 */
export async function getAllAccountingEntries(
    params?: AccountFilterParams,
    sortby: SortByRule[] = DEFAULT_SORT.ACCOUNTING
): Promise<GeneralLedgerEntry[]> {
    try {
        const response = await apiClient.post<
            { response: GeneralLedgerEntry[] } | GeneralLedgerEntry[]
        >(API_ENDPOINTS.ACCOUNTS.GET_ALL, {
            filterparam: params || {},
            inforequired: {
                ACCOUNTINGDETAILS: {},
                COAINFO: {},
                METADATA: {},
            },
            sortby,
        })

        // Handle both array and object response formats
        const entries = Array.isArray(response.data)
            ? response.data
            : response.data?.response

        return entries || []
    } catch (error) {
        console.error('Failed to fetch accounting entries:', error)
        return []
    }
}

/**
 * Get a specific accounting entry by ID
 */
export async function getAccountingEntry(
    accountid: string
): Promise<GeneralLedgerEntry | null> {
    try {
        const response = await apiClient.post<GeneralLedgerEntry>(
            API_ENDPOINTS.ACCOUNTS.GET_BY_ID,
            { accountid }
        )

        return response.data || null
    } catch (error) {
        console.error('Failed to fetch accounting entry:', error)
        return null
    }
}

// ===== Frontend Computation Functions =====

/**
 * Group entries by accountingid
 */
export function groupEntriesByAccountingId(
    entries: GeneralLedgerEntry[]
): AccountingGroup[] {
    const groupMap = new Map<string, GeneralLedgerEntry[]>()

    entries.forEach((entry) => {
        const existing = groupMap.get(entry.accountingid) || []
        existing.push(entry)
        groupMap.set(entry.accountingid, existing)
    })

    const groups: AccountingGroup[] = Array.from(groupMap.entries())
        .map(([accountingid, groupEntries]) => {
            const totaldebit = groupEntries.reduce(
                (sum, e) => sum + e.debitamount,
                0
            )
            const totalcredit = groupEntries.reduce(
                (sum, e) => sum + e.creditamount,
                0
            )

            return {
                accountingid,
                transactiondate: groupEntries[0].transactiondate,
                entries: groupEntries.sort(
                    (a, _b) => (a.transactiontype === 'DR' ? -1 : 1) // Debits first
                ),
                totaldebit,
                totalcredit,
                isbalanced: Math.abs(totaldebit - totalcredit) < 0.01,
            }
        })
        .sort(
            (a, b) =>
                new Date(b.transactiondate).getTime() -
                new Date(a.transactiondate).getTime()
        )

    return groups
}

/**
 * Compute account summaries from entries
 */
export function computeAccountSummaries(
    entries: GeneralLedgerEntry[],
    openingBalances: Record<string, number> = {}
): AccountSummary[] {
    const accountMap = new Map<
        string,
        {
            accountcode: string
            accountname: string
            totaldebit: number
            totalcredit: number
            entriescount: number
        }
    >()

    entries.forEach((entry) => {
        const existing = accountMap.get(entry.accountcode) || {
            accountcode: entry.accountcode,
            accountname: entry.accountname,
            totaldebit: 0,
            totalcredit: 0,
            entriescount: 0,
        }

        existing.totaldebit += entry.debitamount
        existing.totalcredit += entry.creditamount
        existing.entriescount += 1
        accountMap.set(entry.accountcode, existing)
    })

    return Array.from(accountMap.values()).map((account) => {
        const openingbalance = openingBalances[account.accountcode] || 0
        const closingbalance =
            openingbalance + account.totalcredit - account.totaldebit

        return {
            ...account,
            openingbalance,
            closingbalance,
        }
    })
}

/**
 * Compute transactions with running balance for a specific account
 */
export function computeAccountTransactions(
    entries: GeneralLedgerEntry[],
    accountcode: string,
    openingBalance: number = 0
): AccountTransaction[] {
    const filtered = entries
        .filter((e) => e.accountcode === accountcode)
        .sort(
            (a, b) =>
                new Date(a.transactiondate).getTime() -
                new Date(b.transactiondate).getTime()
        )

    let runningBalance = openingBalance

    return filtered.map((entry) => {
        runningBalance = runningBalance + entry.creditamount - entry.debitamount
        return {
            ...entry,
            runningbalance: runningBalance,
        }
    })
}

/**
 * Get unique account codes from entries
 */
export function getUniqueAccounts(
    entries: GeneralLedgerEntry[]
): { code: string; name: string }[] {
    const accountMap = new Map<string, string>()

    entries.forEach((entry) => {
        if (!accountMap.has(entry.accountcode)) {
            accountMap.set(entry.accountcode, entry.accountname)
        }
    })

    return Array.from(accountMap.entries())
        .map(([code, name]) => ({ code, name }))
        .sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Format currency for display
 */
export function formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount)
}

// ===== Accounting Listing API Functions =====

/**
 * Default info required for accounting list view
 */
const ACCOUNTING_LIST_INFO_REQUIRED: AccountingListInfoRequired = {
    ACCOUNTINGDETAILS: {},
    COAINFO: {},
    METADATA: {},
}

/**
 * Get all accounting entries from API
 */
export async function getAllAccountingList(
    filters: AccountingListFilterParams,
    infoRequired: AccountingListInfoRequired = ACCOUNTING_LIST_INFO_REQUIRED,
    sortby: SortByRule[] = DEFAULT_SORT.ACCOUNTING
): Promise<AccountingEntry[]> {
    try {
        const response = await apiClient.post<
            { response: AccountingEntry[] } | AccountingEntry[]
        >(API_ENDPOINTS.ACCOUNTS.GET_ALL, {
            filterparam: filters,
            inforequired: infoRequired,
            sortby,
        })

        // Handle both array and object response formats
        const entries = Array.isArray(response.data)
            ? response.data
            : response.data?.response

        return entries || []
    } catch (error) {
        console.error('Failed to fetch accounting entries:', error)
        return []
    }
}

/**
 * Default info required for accounting detail view
 */
const ACCOUNTING_DETAIL_INFO_REQUIRED: AccountingListInfoRequired = {
    ACCOUNTINGDETAILS: {},
    COAINFO: {},
    METADATA: {},
    AUDITDETAILS: {},
}

/**
 * Get accounting entries by accountsentryid using GetAccountingInfo API
 * Returns all entries for the given accountsentryid (DR/CR pairs)
 */
export async function getAccountingInfoById(
    accountsentryid: string,
    infoRequired: AccountingListInfoRequired = ACCOUNTING_DETAIL_INFO_REQUIRED
): Promise<AccountingEntry[]> {
    try {
        const response = await apiClient.post<
            { response: AccountingEntry[] } | AccountingEntry[]
        >(API_ENDPOINTS.ACCOUNTS.GET_BY_ID, {
            accountsentryid,
            inforequired: infoRequired,
        })

        // Handle both array and object response formats
        const entries = Array.isArray(response.data)
            ? response.data
            : response.data?.response

        return entries || []
    } catch (error) {
        console.error('Failed to fetch accounting info:', error)
        return []
    }
}
