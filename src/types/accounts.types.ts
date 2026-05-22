/**
 * Accounting Entry Types
 * For General Ledger and Account Transactions
 */

/**
 * API 2: General Ledger Entry
 * Used by Finance > Accounts > General Ledger and Account Transactions pages
 * Source: PAsTransaction/api/GetAccountingEntries (or dummy data)
 */
export interface GeneralLedgerEntry {
    accountingid: string // Transaction group ID
    accountid: string // Individual account entry ID
    accountcode: string // Account code
    accountname: string // Account name
    transactiontype: 'DR' | 'CR' // Debit or Credit
    transactiondate: string // Transaction date
    transactiondetails?: string // Transaction description
    transactionreference?: string // Reference number
    debitamount: number // Debit amount (already computed by backend)
    creditamount: number // Credit amount (already computed by backend)
    referencetype?: string // Reference type (POLI, RCPT, etc.)
    referenceid?: string // Reference ID

    // Business context
    lob?: string // Line of business
    branch?: string // Branch code

    // Metadata
    addeddate?: string
    addedby?: string
    isdeleted?: boolean
}

/**
 * @deprecated Use AccountingEntry directly
 */
export type AccountingBindingEntry = AccountingEntry

// Computed account summary (grouped from entries)
export interface AccountSummary {
    accountcode: string
    accountname: string
    openingbalance: number
    totaldebit: number
    totalcredit: number
    closingbalance: number
    entriescount: number
}

// Grouped entries by accountingid (computed in frontend) - used by General Ledger
export interface AccountingGroup {
    accountingid: string
    transactiondate: string
    entries: GeneralLedgerEntry[]
    totaldebit: number
    totalcredit: number
    isbalanced: boolean
}

// Transaction with running balance (computed in frontend) - used by Account Transactions
export interface AccountTransaction extends GeneralLedgerEntry {
    runningbalance: number
}

// Filter parameters
/** Filter params for GetAllAccountingInfo - keys match API field names */
export interface AccountFilterParams {
    fromdate?: string
    todate?: string
    accountcode?: string
    ledgercode?: string
    transactiontype?: 'CR' | 'DR'
    referencetype?: string
    referenceid?: string
    lob?: string
    branch?: string
    search?: string
}

// Transaction types
export const TRANSACTION_TYPES = {
    CREDIT: 'CR',
    DEBIT: 'DR',
} as const

export type TransactionType =
    (typeof TRANSACTION_TYPES)[keyof typeof TRANSACTION_TYPES]

// ===== Accounting Listing API Types (from PAS Transaction API) =====

/**
 * Reference details embedded in accounting entries
 */
export interface AccountingReferenceDetails {
    receiptid?: string
    cashdepositaccountno?: string
    policyid?: string
    proposalid?: string
    claimid?: string
    endorsementid?: string
    payoutid?: string
    [key: string]: unknown
}

/**
 * Chart of Accounts info
 */
export interface AccountingCOAInfo {
    groupedcoa?: string
    coagroupcode?: string
    componentvalues?: Record<string, string>
    coagroup?: string
    coasubgroup?: string
    coatype?: string
    isactive?: boolean
    [key: string]: unknown
}

/**
 * Metadata attached to accounting entries
 */
export interface AccountingMetadata {
    source?: string
    module?: string
    description?: string
    [key: string]: unknown
}

/**
 * Audit details for tracking
 */
export interface AccountingAuditDetails {
    addeddate?: string
    addedby?: string
    updateddate?: string
    updatedby?: string
}

/**
 * Canonical accounting entry type.
 * Used by both GetAccountingBinding and GetAllAccountingInfo APIs.
 * Both APIs return the same core shape; optional fields may be absent
 * depending on which API was called and what inforequired flags were set.
 */
export interface AccountingEntry {
    accountsentryid: string
    acccode: string
    ledgercode: string
    ledgername: string
    ledgerdate?: string // yyyy-MM-dd
    accountingtransactiontype: 'DR' | 'CR'
    transactioncode?: string
    transactiontypecode?: string
    currencycode: string
    amount: number
    effectivedate?: string
    referencedetails?: AccountingReferenceDetails
    coainfo?: AccountingCOAInfo
    metadata?: AccountingMetadata
    auditdetails?: AccountingAuditDetails

    // Frontend-computed fields (calculated from amount + transactiontype)
    debitamount?: number
    creditamount?: number
}

/**
 * @deprecated Use AccountingEntry directly
 */
export type AccountingListEntry = AccountingEntry

/**
 * Filter parameters for GetAllAccountingInfo API
 */
export interface AccountingListFilterParams {
    accountsentryid?: string
    acccode?: string
    ledgercode?: string
    accountingtransactiontype?: 'DR' | 'CR'
    transactioncode?: string
    transactiontypecode?: string
    referenceid?: string
    fromdate?: string
    todate?: string
    STARTFROM?: number
    NOOFRECORD?: number
}

/**
 * Info required flags for GetAllAccountingInfo API
 */
export interface AccountingListInfoRequired {
    ACCOUNTINGDETAILS?: Record<string, never>
    COAINFO?: Record<string, never>
    METADATA?: Record<string, never>
    AUDITDETAILS?: Record<string, never>
}

/**
 * Request for GetAllAccountingInfo API
 */
export interface GetAllAccountingInfoRequest {
    filterparam: AccountingListFilterParams
    inforequired?: AccountingListInfoRequired
}

/**
 * Request for GetAccountingInfo API (single entry)
 */
export interface GetAccountingInfoRequest {
    accountsentryid: string
    filterparam?: AccountingListFilterParams
    inforequired?: AccountingListInfoRequired
}

/**
 * API Response wrapper
 */
export interface AccountingApiResponse<T> {
    statusCode: number
    statusMsg: string
    message: Array<{
        key: string
        value: string
        type?: string
    }>
    response: T
}

export type GetAllAccountingInfoResponse = AccountingApiResponse<
    AccountingListEntry[]
>
export type GetAccountingInfoResponse =
    AccountingApiResponse<AccountingListEntry>
