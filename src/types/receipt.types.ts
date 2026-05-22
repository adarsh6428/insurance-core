/**
 * Receipt Types - Based on PAS Transaction API
 */
import type {
    ReceiptSource,
    StatementResponse,
} from './financialInstruments.types'

// Receipt status codes
export type ReceiptStatus =
    | 'SUBM' // Submitted
    | 'ACPT' // Accepted
    | 'DEPS' // Deposited
    | 'RLSD' // Realised
    | 'BNCD' // Bounced
    | 'CNCL' // Cancelled
    | 'REJT' // Rejected
    | 'REIS' // Reissued
    | 'REVR' // Reversed

// Payment instrument types
export type PaymentInstrument =
    | '' // Not selected
    | 'CASH' // Cash
    | 'CHEQ' // Cheque
    | 'DD' // Demand Draft
    | 'NEFT' // NEFT
    | 'EFTP' // EFTP
    | 'PYGT' // Payment Gateway
    | 'CHDP' // Cash Deposit
    | 'BKGT' // Bank Guarantee
    | 'CRLN' // Credit Line

// Payer types
export type PayerType =
    | 'CUST' // Customer
    | 'AGNT' // Agent
    | 'REIN' // Reinsurer
    | 'OTHR' // Others

// Receipt purpose
export type ReceiptPurpose =
    | 'NWBS' // New Business
    | 'RNWL' // Renewal
    | 'ENDR' // Endorsement
    | 'CHDP' // Cash Deposit
    | 'BKGT' // Bank Guarantee
    | 'CRLN' // Credit Line
    | 'REFU' // Refund
    | 'REIN' // Reinstatement

// ===== SaveReceipt API Request Types (Based on ProductKeyword TR039) =====

// Bank details (shared by CHEQ, DD)
export interface BankDetails {
    accountnumber?: string
    bankname: string // mandatory for CHEQ/DD
    branchname?: string
    ifsccode?: string
    micrno?: string
    depositeddate?: string // Date
    encasheddate?: string // Date
    receiveddate?: string // Date
}

// Cheque details wrapper
export interface ChequeDetailsWrapper {
    chequedate: string
    bankdetails: BankDetails
}

// Demand Draft details wrapper
export interface DemandDraftDetailsWrapper {
    demanddraftdate: string
    bankdetails: BankDetails
}

// Cheque specific details
export interface ChequeDetails {
    chequedate: string // mandatory
    bankdetails: BankDetails
}

// Demand Draft details
export interface DemandDraftDetails {
    demanddraftdate: string // mandatory
    bankdetails: BankDetails
}

// NEFT details
export interface NeftDetails {
    remittancedate: string // mandatory
}

// EFT details (Electronic Fund Transfer - used by EFTP instrument)
export interface EftDetails {
    eftmethod?: string
    transferdate: string
    bankdetails?: BankDetails
}

// Payment gateway details
export interface PaymentGatewayDetails {
    method?: string // legacy field name
    pygtmethod?: string // API field name for payment method (UPI, CARD, NETBANKING, etc.)
    mid: string // mandatory - Merchant ID
    tid?: string // optional - Terminal ID
}

// Cash details
export interface CashDetails {
    denomination?: Record<string, unknown>
}

// Cash Deposit details
export interface CashDepositDetails {
    cashdepositaccountno: string // mandatory
}

// Bank Guarantee details
export interface BankGuaranteeDetails {
    bankguaranteeno: string // mandatory
}

// Credit Line details
export interface CreditLineDetails {
    creditlineaccountno: string // mandatory
}

// Instrument details structure (conditional based on instrument type)
export interface InstrumentDetails {
    instrumentno?: string
    chequedetails?: ChequeDetailsWrapper
    demanddraftdetails?: DemandDraftDetailsWrapper
    neftdetails?: NeftDetails
    eftdetails?: EftDetails
    paymentgatewaydetails?: PaymentGatewayDetails
    cashdetails?: CashDetails
    cashdepositdetails?: CashDepositDetails
    bankguaranteedetails?: BankGuaranteeDetails
    creditlinedetails?: CreditLineDetails
}

// Payer details
export interface PayerDetails {
    payerid: string // mandatory
    payername: string // mandatory
    payertype: PayerType // mandatory
}

// Source details
export interface SourceDetails {
    source: ReceiptSource // mandatory
    branchcode?: string // mandatory if source === 'DIRECT'
    intermediaryid?: string // mandatory if source === 'IM'
}

// Approval details (optional)
export interface ApprovalDetails {
    serviceid: string
    approvers: Array<{
        wfrequestid: string
        approvedby: string
        approvedbyrole: string
        approvedondate: string // Date
    }>
}

// SaveReceipt API Request
export interface SaveReceiptRequest {
    effectivedate: string // Date - mandatory
    receivedamount: number // Decimal - mandatory
    instrument: PaymentInstrument // string - mandatory
    currencycode: string // string - mandatory
    companycode?: string // string - optional
    receiptstatus?: string // string - optional
    customerdetails: Record<string, any> // Object - mandatory (usually empty)
    payerdetails: PayerDetails // Group - mandatory
    instrumentdetails?: InstrumentDetails // Group - conditional
    sourcedetails: SourceDetails // Group - mandatory
    approvaldetails?: ApprovalDetails // Group - optional
    receipts: Array<{
        // Repeater - initially empty
        referenceid: Record<string, string>
        amount: number
        purpose: string
        premiumtype?: string
        customerdetails?: {
            customerid: string
        }
    }>
    param: Record<string, any> // Object - mandatory (usually empty)
}

// Receipt mapping to policy/proposal
export interface ReceiptMapping {
    receiptmappingid?: number
    purpose?: ReceiptPurpose
    referenceid?: string
    currencycode?: string
    allotedamount?: number
    utilizedamount?: number
    refundedamount?: number
    balanceamount?: number
    effectivedate?: string
    customerdetails?: string
}

// Statement types - re-exported from canonical location
export type {
    StatementResponse,
    StatementEntry,
} from './financialInstruments.types'

// House bank details (where funds are deposited)
export interface HouseBankDetails {
    housebankcode?: string
    bankname?: string
    accountnumber?: string
}

// Status history entry
export interface StatusHistoryEntry {
    status?: string
    updateddate: string
    updatedby?: string
    reason?: string
    executionstatus?: string
    sequence?: number
}

// Status details (array format, with backward compatibility for dictionary format)
export type StatusDetails =
    | StatusHistoryEntry[]
    | Record<string, StatusHistoryEntry>

// Main Receipt interface
export interface Receipt {
    receiptid: string
    receiptstatus: ReceiptStatus
    servicestatus?: string
    wfstatus?: string
    effectivedate: string
    instrument?: PaymentInstrument
    receivedamount?: number
    allotedamount?: number
    utilizedamount?: number
    balanceamount?: number
    blockedamount?: number
    refundedamount?: number
    currencycode?: string
    instrumentdetails?: InstrumentDetails
    payerdetails?: PayerDetails
    housebankdetails?: HouseBankDetails
    sourcedetails?: SourceDetails
    approvaldetails?: ApprovalDetails
    statusdetails?: StatusDetails
    receiptmappings?: ReceiptMapping[]
    cashdepositreceipts?: Receipt[]
    statement?: StatementResponse
    limits?: unknown[]
    blocks?: unknown[]
    // Accounting entries from GetAccountingBinding API
    accounting?: import('@/types/accounts.types').AccountingEntry[]
    accountsentryids?: string[] // Unique entry IDs from GetAccountingBinding API
    reconstatusdetails?: {
        reconprocessstatus?: string
    }
    // Audit details
    auditdetails?: {
        addeddate?: string
        addedby?: string
        updateddate?: string
        updatedby?: string
    }
}

// API Request types
export interface ReceiptFilterParams {
    receiptid?: string
    status?: ReceiptStatus
    instrument?: PaymentInstrument
    instrumentno?: string
    payerid?: string
    payertype?: PayerType
    customerid?: string
    purpose?: ReceiptPurpose
    policyid?: string
    proposalid?: string
    endorsementid?: string
    cashdepositaccountno?: string
    processingstage?: 'replenishment' | 'deposit' | 'statusupdate'
    fromdate?: string
    todate?: string
    minbalance?: number
    receiptmappingstatus?: string
    housebankcode?: string
    housebankname?: string
    housebankaccountnumber?: string
    intermediaryid?: string
    STATEMENTFROMDATE?: string
    STATEMENTTODATE?: string
    STARTFROM?: number
    NOOFRECORD?: number
    gensource?: Record<string, string>
    reconprocessstatus?: string
    ReconHandOffStatus?: string
}

export interface ReceiptInfoRequired {
    RECEIPTDETAILS?: Record<string, never>
    INSTRUMENTDETAILS?: Record<string, never>
    PAYERDETAILS?: Record<string, never>
    HOUSEBANKDETAILS?: Record<string, never>
    SOURCEDETAILS?: Record<string, never>
    APPROVALDETAILS?: Record<string, never>
    STATUSDETAILS?: Record<string, never>
    RECEIPTMAPPING?: Record<string, never>
    CUSTOMERDETAILS?: Record<string, never>
    CASHDEPOSITRECEIPTS?: Record<string, never>
    STATEMENT?: Record<string, never>
    LIMIT?: Record<string, never>
    BLOCK?: { BLOCKDETAILS?: Record<string, never> }
    ACCOUNTING?: Record<string, never>
    RECONSTATUSDETAILS?: Record<string, never>
}

export interface SortByRule {
    field: string
    descending: boolean
}

export interface GetAllReceiptsRequest {
    filterparam: ReceiptFilterParams
    inforequired?: ReceiptInfoRequired
    sortby?: SortByRule[]
}

export interface GetReceiptRequest {
    receiptid: string
    filterparam?: ReceiptFilterParams
    inforequired?: ReceiptInfoRequired
}

// API Response types
export interface ReceiptApiResponse<T> {
    statusCode: number
    statusMsg: string
    message: Array<{
        key: string
        value: string
        type?: string
    }>
    response: T
}

export type GetAllReceiptsResponse = ReceiptApiResponse<Receipt[]>
export type GetReceiptResponse = ReceiptApiResponse<Receipt>

// ===== Due References API Types =====

// Reference type for mapping
export type DueReferenceType =
    | 'PROPOSAL'
    | 'POLICY'
    | 'ENDORSEMENT'
    | 'CLAIM'
    | 'BANKGUARANTEE'
    | 'CREDITLINE'
    | 'CASHDEPOSIT'
    | 'NWBS'
    | 'RNWL'
    | 'ENDR'
    | 'CHDP'
    | 'BKGT'
    | 'CRLN'
    | 'REFU'
    | 'REIN'
    | 'ORPH'

// Due reference item (proposal/policy/endorsement with due amount)
export interface DueReference {
    referenceid: string
    referencetype: DueReferenceType | string
    planname?: string
    productname?: string
    customername?: string
    customerid?: string
    dueamount: number
    duedate?: string
    currencycode?: string
    status?: string
    // Additional details
    policyid?: string
    proposalid?: string
    endorsementid?: string
    accountnumber?: string
    cashdepositaccountno?: string
    bankguaranteeid?: string
    creditlineid?: string
    premiumamount?: number
    /** Account limit (for CD/BG/CL) */
    limitamount?: number
    /** Current balance (for CD/BG/CL) */
    balanceamount?: number
}

// Request for GetDueReferencesForReceipt API
export interface GetDueReferencesRequest {
    filterparam: {
        customerid?: string
        agentid?: string
        payerid?: string
        purpose?: ReceiptPurpose | string
    }
    inforequired?: Record<string, Record<string, never>>
    param?: {
        filterparam?: GetDueReferencesRequest['filterparam']
        inforequired?: GetDueReferencesRequest['inforequired']
    }
    companycode?: string
}

// Response from GetDueReferencesForReceipt API
export interface GetDueReferencesResponse {
    statusCode: number
    statusMsg: string
    message: Array<{ key: string; value: string; type?: string }>
    response: {
        proposals?: DueReference[]
        policies?: DueReference[]
        endorsements?: DueReference[]
        claims?: DueReference[]
        bankguarantees?: DueReference[]
        creditlines?: DueReference[]
    }
}

// Receipt mapping entry for MapReceiptToReferences API
export interface ReceiptMappingEntry {
    referenceid: Record<string, string>
    customerdetails: {
        customerid: string
    }
    amount: number
    purpose: string
    premiumtype?: string
}

// Request for MapReceiptToReferences API
export interface MapReceiptReferencesRequest {
    receiptid: string
    receipts: ReceiptMappingEntry[]
    effectivedate: string
    param?: {
        receiptid: string
        receipts: ReceiptMappingEntry[]
        effectivedate: string
    }
}

export type MapReceiptReferencesResponse = ReceiptApiResponse<boolean>

// Allocation entry for form state
export interface AllocationEntry {
    referenceid: string
    referencetype: DueReferenceType | string
    planname?: string
    dueamount: number
    duedate?: string
    status?: string
    allocatedamount: number
    selected: boolean
    customerid?: string
    /** Account limit (for CCD/BG/CL) */
    limitamount?: number
    /** Current balance (for BG/CL to compute available capacity) */
    balanceamount?: number
}

// Flexible type for selected mappings in receipt form (handles both loaded and new mappings)
export interface SelectedMappingEntry {
    referenceid: string | Record<string, string>
    amount: number
    purpose: string
    currencycode?: string
    customerdetails?: { customerid?: string }
    premiumtype?: string
}
