/**
 * Financial Instruments Types - Cash Deposits, Bank Guarantees, Credit Lines, Receipts
 * Based on PAS Transaction API Documentation
 */

import type { InstrumentDetails } from './receipt.types'

// ===== Service Request Types for Financial Instruments =====

/** Workflow allowed action */
export interface ServiceRequestAllowedAction {
    wfreqallowedactionid?: number
    wfrequestflowid?: number
    actioncode: string
    actionname: string
}

/** Workflow request master details */
export interface ServiceRequestWorkflowMaster {
    wfrequestid?: number
    refno?: string
    refnotype?: string
    processtypecode?: string
    lob?: string
    sublob?: string
    productid?: number | null
    calcstep?: string
    transactioncode?: string
    requestdetails?: unknown | null
    currentstatecode?: string
    currentroles?: Array<{
        rolecode: string
        userid: string[]
    }>
    status?: string
    lastactioncode?: string
    lastactionbyuserid?: string | null
    lastactionbyrolecode?: string | null
    additionalproperty?: unknown | null
    addeddate?: string
    updateddate?: string | null
    metadata?: Record<string, unknown>
    lastactioncategory?: string | null
}

/** Workflow info for service request */
export interface ServiceRequestWorkflowInfo {
    wfrequestid: number
    wfrequestmaster?: ServiceRequestWorkflowMaster
    wfrequestflow?: unknown[]
    allowedactions?: ServiceRequestAllowedAction[]
}

/** Service request item linked to financial instruments */
export interface LinkedServiceRequest {
    serviceid: string
    transactioncode?: string
    referenceid?: string
    status: string
    effectivedate?: string
    completiondate?: string | null
    wfstatus?: string
    workflowinfo?: ServiceRequestWorkflowInfo[] | null
}

/** Service request info required structure */
export interface ServiceRequestInfoRequired {
    SERVICEDETAILS?: Record<string, never>
    WORKFLOWDETAILS?: {
        WFREQUESTMASTER?: Record<string, never>
        ALLOWEDACTIONS?: Record<string, never>
    }
}

// ===== Common Types =====

export type InstrumentStatus =
    | 'ACTV' // Active
    | 'INACTV' // Inactive
    | 'CLSD' // Closed

/** Terminal statuses - no actions allowed, view-only mode */
export const TERMINAL_STATUSES: InstrumentStatus[] = ['CLSD']

export type AccountType =
    | 'ACD' // Agent Cash Deposit
    | 'CCD' // Customer Cash Deposit
    | 'FCD' // Financier Cash Deposit

export type CustomerType =
    | 'INDI' // Individual
    | 'CORP' // Corporate

/** Sort rule for listing APIs */
export interface SortByRule {
    field: string
    descending: boolean
}

// ===== Cash Deposit Types (Based on API) =====

export interface CashDepositAccountDetails {
    limitamount?: number
    startdate?: string
    enddate?: string
    customerid?: string
    customername?: string
}

export interface CashDepositBlock {
    blockreferenceno: string
    blockamount: number
    blockstatus: 'ACTIVE' | 'RELEASED' | 'UTILIZED'
    blockdate: string
    expirydate?: string
}

export interface FinancialAccountBlock {
    // Primary identifier
    financialaccountamountblockno?: string // Block ID (e.g., BLKRCP000000000000066)
    // Account details
    accounttype: 'ACD' | 'CCD' | 'FCD' | 'BG' | 'CL' | 'RECEIPT'
    accountno: string
    // Block details
    blockamount: number
    blockpercentage?: number // Alternative to amount
    currencycode?: string
    status: 'BLKD' | 'RLSD' | 'UTIL' | 'EXPR' // Blocked, Released, Utilized, Expired
    // Date range
    startdate: string
    enddate?: string
    blockdate?: string // When block was created
    releasedate?: string // When block was released
    // Hierarchical scope (LOB → SubLOB → Product → Policy)
    lob?: string
    sublob?: string
    productid?: string
    policyid?: string
    // Reference and reason
    /**
     * Some APIs return a plain string reference payload in field 'referenceid'
     * (which can itself be a JSON string). Keep it alongside structured 'reference'.
     */
    referenceid?: string | null
    reference?: Record<string, any> // Reference object (policy ID, proposal ID, etc.)
    reason?: string // Block reason
    remarks?: string
    // Metadata
    metadata?: Record<string, any>
    // Audit fields
    createdby?: string
    createdon?: string
    modifiedby?: string
    modifiedon?: string
    // Limit association
    financialaccountlimitno?: string | null // Associated limit
}

// Legacy alias for backward compatibility
export type CashDepositBlockLegacy = CashDepositBlock

/** Limit utilisation type codes */
export type LimitUtilisationType = 'ALIM' | 'TRNS' | 'AGGR'

export interface FinancialAccountLimit {
    // Primary identifier
    financialaccountlimitno?: string
    // Account details
    accounttype?: string
    accountno?: string
    // Limit details
    limitamount?: number
    limitutilisationtype: LimitUtilisationType
    currencycode: string
    status?: InstrumentStatus
    balanceamount?: number
    blockedamount?: number
    // Date range
    startdate: string
    enddate?: string
    // Hierarchical scope (LOB → SubLOB → Product → Policy)
    lob?: string
    sublob?: string
    productid?: number
    policyid?: string
    // Additional fields
    /** JSON-stringified key-value reference map returned by the API (e.g. '{"fleetid":"123"}') */
    referenceid?: string | null
    reference?: Record<string, unknown> | null
    remarks?: string
    // Audit fields
    createdby?: string
    createdon?: string
    modifiedby?: string
    modifiedon?: string
    // UI state tracking properties (runtime only, not persisted)
    _tempId?: string
    _updateId?: string
    _isUpdate?: boolean
    _isPending?: boolean
}

export interface StatementEntry {
    effectivedate: string
    receipttransactiontype: string
    purpose?: string
    accountingtransactiontype: 'CR' | 'DR'
    currencycode?: string
    transactionamount: number
    debitamount?: number | null
    creditamount?: number | null
    balanceamount: number
    referenceid?: string | null
    financialaccountlimitdetails?: any | null
    metadata?: string | null
}

export interface StatementResponse {
    openingbalance: number
    closingbalance: number
    statementtotalcount?: number
    entries: StatementEntry[]
}

export interface CashDeposit {
    // Primary identifier
    cashdepositaccountno: string
    // Account type: ACD, CCD, FCD
    accounttype: AccountType
    // Status: ACTV, INACTV, CLSD
    status: InstrumentStatus
    // Balance
    balanceamount: number
    // Currency
    currencycode: string
    // Account details (via ACCOUNTDETAILS inforequired)
    limitamount?: number
    thresholdamount?: number
    startdate?: string
    enddate?: string
    // Account holder details (via ACCOUNTHOLDERDETAILS inforequired)
    accountholderdetails?: {
        // For ACD (Agent)
        agentid?: string
        agentname?: string
        agentpan?: string
        // For CCD (Customer)
        customerid?: string
        customername?: string
        customertype?: CustomerType
        customerpan?: string
        // For FCD (Financier)
        financierid?: string
        financiername?: string
        financierpan?: string
        // Common
        email?: string
        mobile?: string
        // VAN details (via VAN-DETAILS module access)
        vanifsc?: string
        vanname?: string
        vanbankname?: string
        vanaccountnumber?: string
    }
    // Intermediary Details (via INTERMEDIARYDETAILS inforequired)
    intermediarydetails?: {
        intermediaryid?: string
        intermediaryname?: string
    }
    // RM Details (via RMDETAILS inforequired) - can be array or single object
    rmdetails?:
        | Array<{ rmid: string; rmname: string }>
        | { rmid?: string; rmname?: string }
    // Blocks, Limits, Statement (via respective inforequired)
    blocks?: FinancialAccountBlock[]
    limits?: FinancialAccountLimit[]
    statement?: StatementResponse
    accounting?: import('@/types/accounts.types').AccountingEntry[] // Dynamic accounting entries from GetAccountingBinding API
    accountsentryids?: string[] // Unique entry IDs from GetAccountingBinding API
    // Status History
    statusdetails?: ReceiptStatusDetail[] | Record<string, ReceiptStatusDetail>
    // Approval details
    approvaldetails?: {
        approvedby?: string
        approvedbyrole?: string
        approvedondate?: string
    }
    // Receipts linked to this cash deposit (via RECEIPTS inforequired)
    receipts?: Array<{
        receiptid: string
        receiptstatus?: string
        effectivedate?: string
        cashdepositreceipts?: Array<{
            cashdepositreceiptid: number
            accounttype: string
            cashdepositaccountno: string
            allotedamount: number
            utilizedamount: number
            refundedamount: number
            balanceamount: number
            blockedamount: number
            effectivedate?: string
            currencycode: string
        }>
        servicerequests?: unknown
    }>
    // Running balance per date (from API cdreceiptsrunningbalance)
    cdreceiptsrunningbalance?: Array<{ Date: string; Balance: number }>
    // Service requests linked to this cash deposit
    servicerequests?: LinkedServiceRequest[]
}

export interface CashDepositFilterParams {
    CASHDEPOSITACCOUNTNO?: string
    ACCOUNTTYPE?: AccountType
    STATUS?: InstrumentStatus
    ACCOUNTHOLDERID?: string
    ACCOUNTHOLDERNAME?: string
    intermediaryid?: string
    pan?: string
    FROMDATE?: string
    TODATE?: string
    STARTFROM?: number
    NOOFRECORD?: number
    gensource?: Record<string, string>
    Limit_lob?: string
    Limit_sublob?: string
    Limit_productid?: string
    Limit_policyid?: string
    vanifsc?: string
    vanname?: string
    vanbankname?: string
    vanaccountnumber?: string
}

export interface CashDepositAccountHolderInfoRequired {
    vanifsc?: Record<string, never>
    vanname?: Record<string, never>
    vanbankname?: Record<string, never>
    vanaccountnumber?: Record<string, never>
}

export interface CashDepositInfoRequired {
    ACCOUNTDETAILS?: Record<string, never>
    ACCOUNTHOLDERDETAILS?: CashDepositAccountHolderInfoRequired
    INTERMEDIARYDETAILS?: Record<string, never>
    RMDETAILS?: Record<string, never>
    RECEIPTS?: Record<string, never>
    STATEMENT?: Record<string, never>
    BLOCK?: { BLOCKDETAILS?: Record<string, never> }
    LIMIT?: { LIMITDETAILS?: Record<string, never> }
    ACCOUNTING?: Record<string, never>
    STATUSDETAILS?: Record<string, never>
    APPROVALDETAILS?: Record<string, never>
    SERVICEREQUEST?: ServiceRequestInfoRequired
}

// Limit definition for save requests
export interface SaveAccountLimitDefinition {
    lob?: string
    sublob?: string
    productid?: number
    policyid?: string
    reference?: Record<string, any>
    limitamount?: number
}

// Financial account limit for save requests
export interface SaveFinancialAccountLimit {
    startdate: string
    enddate?: string
    currencycode: string
    limitutilisationtype: string
    limits: SaveAccountLimitDefinition[]
}

export interface SaveCashDepositRequest {
    accounttype: AccountType
    effectivedate: string
    enddate?: string
    currencycode?: string
    limitamount?: number
    thresholdamount?: number
    accountholderdetails: {
        // For ACD
        agentid?: string
        agentname?: string
        agentpan?: string
        // For CCD
        customerid?: string
        customername?: string
        customertype?: CustomerType
        customerpan?: string
        // For FCD
        financierid?: string
        financiername?: string
        financierpan?: string
        // Common
        email?: string
        mobile?: string
    }
    intermediarydetails?: {
        intermediaryid: string
        intermediaryname: string
    }
    rmdetails?: Array<{
        rmid: string
        rmname: string
    }>
    companycode?: string
    approvaldetails?: {
        approvedby?: string
        approvedbyrole?: string
        approvedondate?: string
    }
    // Optional limit configuration - flat array of limit objects
    financialaccountlimit?: FinancialAccountLimit[]
}

// ===== Bank Guarantee Types (Based on API) =====

export interface BankGuaranteeAccountHolderDetails {
    customerid: string
    customername?: string
    customertype?: CustomerType
}

export interface BankGuaranteeBankDetails {
    bankname: string
    bankcode?: string
    branchname?: string
    branchcode?: string
    ifsccode?: string
}

export interface BankGuarantee {
    // Primary identifier
    bankguaranteeno: string
    // Status: ACTV, INACTV, CLSD
    status: InstrumentStatus
    // Currency
    currencycode: string
    // Balance
    balanceamount: number
    // Account details (via ACCOUNTDETAILS inforequired)
    limitamount?: number
    startdate?: string
    enddate?: string
    utilizationamount?: number
    blockedamount?: number
    // Account holder details (via ACCOUNTHOLDERDETAILS inforequired)
    accountholderdetails?: BankGuaranteeAccountHolderDetails
    // Intermediary details (via INTERMEDIARYDETAILS inforequired)
    intermediarydetails?: {
        intermediaryid?: string
        intermediaryname?: string
    }
    // Due amount (computed: limitamount - balanceamount)
    dueamount?: number
    // Payment due date
    paymentduedate?: string
    // Bank details (via BANKDETAILS inforequired)
    bankdetails?: BankGuaranteeBankDetails
    // RM details - can be array or single object
    rmdetails?:
        | Array<{ rmid: string; rmname: string }>
        | { rmid?: string; rmname?: string }
    // Blocks, Limits, Statement
    blocks?: FinancialAccountBlock[]
    limits?: FinancialAccountLimit[]
    statement?: StatementResponse
    accounting?: import('@/types/accounts.types').AccountingEntry[] // Dynamic accounting entries from GetAccountingBinding API
    accountsentryids?: string[] // Unique entry IDs from GetAccountingBinding API
    // Status History
    statusdetails?: ReceiptStatusDetail[] | Record<string, ReceiptStatusDetail>
    // Approval details
    approvaldetails?: {
        approvedby?: string
        approvedbyrole?: string
        approvedondate?: string
    }
    // Service requests linked to this bank guarantee
    servicerequests?: LinkedServiceRequest[]
}

export interface BankGuaranteeFilterParams {
    bankguaranteeno?: string
    CUSTOMERID?: string
    ACCOUNTHOLDERID?: string
    status?: InstrumentStatus
    fromdate?: string
    todate?: string
    STARTFROM?: number
    NOOFRECORD?: number
    gensource?: Record<string, string>
}

export interface BankGuaranteeInfoRequired {
    ACCOUNTDETAILS?: Record<string, never>
    ACCOUNTHOLDERDETAILS?: Record<string, never>
    BANKDETAILS?: Record<string, never>
    RMDETAILS?: Record<string, never>
    INTERMEDIARYDETAILS?: Record<string, never>
    BLOCK?: { BLOCKDETAILS?: Record<string, never> }
    LIMIT?: { LIMITDETAILS?: Record<string, never> }
    STATEMENT?: Record<string, never>
    ACCOUNTING?: Record<string, never>
    STATUSDETAILS?: Record<string, never>
    APPROVALDETAILS?: Record<string, never>
    SERVICEREQUEST?: ServiceRequestInfoRequired
}

export interface SaveBankGuaranteeRequest {
    bankguaranteeno: string
    customertype: CustomerType
    customerid: string
    limitamount: number
    startdate: string
    enddate: string
    paymentduedate: string
    currencycode?: string
    bankdetails: {
        bankname: string
        bankcode?: string
        branchname?: string
        branchcode?: string
        ifsccode?: string
    }
    customerdetails?: {
        customername?: string
        email?: string
        mobile?: string
    }
    rmdetails?: { rmid: string; rmname: string }[]
    approvaldetails?: {
        approvedby?: string
        approvedbyrole?: string
        approvedondate?: string
    }
}

// ===== Credit Line Types (Based on API) =====

export interface CreditLineAccountHolderDetails {
    customerid: string
    customername?: string
    customertype?: CustomerType
}

export interface CreditLineBankDetails {
    bankname?: string
    bankcode?: string
    branchname?: string
    branchcode?: string
    accountnumber?: string
    ifsccode?: string
}

export interface CreditScoreDetails {
    creditscore?: number
    creditrating?: string
    scoringagency?: string
    scoredate?: string
}

export interface CollateralDetails {
    collateraltype?: string
    collateralvalue?: number
    collateraldescription?: string
}

export interface CreditLine {
    // Primary identifier
    creditlineaccountno: string
    // Status: ACTV, INACTV, CLSD
    status: InstrumentStatus
    // Currency
    currencycode: string
    // Balance
    balanceamount: number
    // Account details (via ACCOUNTDETAILS inforequired)
    limitamount?: number
    startdate?: string
    enddate?: string
    paymentduedate?: string
    utilizationamount?: number
    blockedamount?: number
    // Account holder details (via ACCOUNTHOLDERDETAILS inforequired)
    accountholderdetails?: CreditLineAccountHolderDetails
    // Intermediary details (via INTERMEDIARYDETAILS inforequired)
    intermediarydetails?: {
        intermediaryid?: string
        intermediaryname?: string
    }
    // Due amount (computed: limitamount - balanceamount)
    dueamount?: number
    // Bank details
    bankdetails?: CreditLineBankDetails
    // RM details - can be array or single object
    rmdetails?:
        | Array<{ rmid: string; rmname: string }>
        | { rmid?: string; rmname?: string }
    // Credit score details
    creditscoredetails?: CreditScoreDetails
    // Collateral details
    collateraldetails?: CollateralDetails
    // Blocks, Limits, Statement
    blocks?: FinancialAccountBlock[]
    limits?: FinancialAccountLimit[]
    statement?: StatementResponse
    accounting?: import('@/types/accounts.types').AccountingEntry[] // Dynamic accounting entries from GetAccountingBinding API
    accountsentryids?: string[] // Unique entry IDs from GetAccountingBinding API
    // Status History
    statusdetails?: ReceiptStatusDetail[] | Record<string, ReceiptStatusDetail>
    // Approval details
    approvaldetails?: {
        approvedby?: string
        approvedbyrole?: string
        approvedondate?: string
    }
    // Service requests linked to this credit line
    servicerequests?: LinkedServiceRequest[]
}

export interface CreditLineFilterParams {
    CREDITLINEACCOUNTNO?: string
    CUSTOMERID?: string
    ACCOUNTHOLDERID?: string
    CUSTOMERTYPE?: CustomerType
    STATUS?: InstrumentStatus
    FROMDATE?: string
    TODATE?: string
    STARTFROM?: number
    NOOFRECORD?: number
    gensource?: Record<string, string>
}

export interface CreditLineInfoRequired {
    ACCOUNTDETAILS?: Record<string, never>
    ACCOUNTHOLDERDETAILS?: Record<string, never>
    BANKDETAILS?: Record<string, never>
    RMDETAILS?: Record<string, never>
    INTERMEDIARYDETAILS?: Record<string, never>
    CREDITSCOREDETAILS?: Record<string, never>
    COLLATERALDETAILS?: Record<string, never>
    BLOCK?: { BLOCKDETAILS?: Record<string, never> }
    LIMIT?: { LIMITDETAILS?: Record<string, never> }
    STATEMENT?: Record<string, never>
    ACCOUNTING?: Record<string, never>
    STATUSDETAILS?: Record<string, never>
    APPROVALDETAILS?: Record<string, never>
    SERVICEREQUEST?: ServiceRequestInfoRequired
}

export interface SaveCreditLineRequest {
    customertype: CustomerType
    customerid: string
    limitamount: number
    startdate: string
    enddate: string
    paymentduedate: string
    currencycode?: string
    bankdetails?: CreditLineBankDetails
    rmdetails?: { rmid: string; rmname: string }[]
    customerdetails?: {
        customername?: string
    }
    creditscoredetails?: CreditScoreDetails
    collateraldetails?: CollateralDetails
    approvaldetails?: {
        approvedby?: string
        approvedbyrole?: string
        approvedondate?: string
    }
}

// ===== Receipt Types (Based on API) =====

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

/** Terminal receipt statuses - no actions allowed, view-only mode */
export const TERMINAL_RECEIPT_STATUSES: ReceiptStatus[] = ['CNCL', 'BNCD']

export type PaymentInstrument =
    | '' // Not selected
    | 'CASH' // Cash
    | 'CHEQ' // Cheque
    | 'DD' // Demand Draft
    | 'NEFT' // NEFT
    | 'EFTP' // EFT Payment
    | 'PYGT' // Payment Gateway
    | 'CHDP' // Cash Deposit
    | 'BKGT' // Bank Guarantee
    | 'CRLN' // Credit Line

export type PayerType =
    | 'CUST' // Customer
    | 'AGNT' // Agent
    | 'REIN' // Reinsurer
    | 'OTHR' // Other

export type ReceiptPurpose =
    | 'NWBS' // New Business
    | 'RNWL' // Renewal
    | 'ENDR' // Endorsement
    | 'CHDP' // Cash Deposit
    | 'BKGT' // Bank Guarantee
    | 'CRLN' // Credit Line
    | 'REFU' // Refund
    | 'REIN' // Reinstatement

export type ReceiptSource =
    | 'DIRECT' // Direct branch payment
    | 'DIGITAL' // Online/Payment gateway
    | 'IM' // Intermediary (Agent)
    | 'BANK' // Bank payment

export interface ReceiptStatusDetail {
    status?: string
    updatedby: string | null
    updateddate: string
    executionstatus: string
    reason?: string
    sequence?: number
}

export interface ReceiptPayerDetails {
    payerid: string
    payername?: string
    payertype: PayerType
}

export interface ReceiptMapping {
    receiptmappingid: number
    purpose: ReceiptPurpose
    referenceid: string // JSON string like '{"proposalid": "P0000000215"}'
    currencycode: string
    allotedamount: number
    utilizedamount: number
    refundedamount: number
    balanceamount: number
    status?: string
    effectivedate: string
    customerdetails?: string // JSON string
}

// House bank details (where funds are deposited)
export interface ReceiptHouseBankDetails {
    housebankcode?: string
    bankname?: string
    accountnumber?: string
}

// Source details
export interface ReceiptSourceDetails {
    source?: ReceiptSource
    branchcode?: string
    intermediaryid?: string
}

// Approval details
export interface ReceiptApprovalDetails {
    serviceid?: string
    approvers?: Array<{
        wfrequestid?: string
        approvedby?: string
        approvedbyrole?: string
        approvedondate?: string
    }>
}

export interface StampDutyTransaction {
    stampid?: string | null
    transactioncode?: string
    transactiontype?: string
    accountingtype?: string
    currencycode?: string
    transactionamount?: number
    balanceamount?: number
    effectivedate?: string
    referenceid?: Record<string, string>
}

export interface Receipt {
    // Primary identifier
    receiptid: string
    // Status
    receiptstatus: ReceiptStatus
    // Date
    effectivedate: string
    // Instrument type
    instrument?: PaymentInstrument
    // Amounts (via RECEIPTDETAILS inforequired)
    receivedamount?: number
    allotedamount?: number // Previously utilizedamount in Receipt, renamed to allotedamount
    balanceamount?: number
    blockedamount?: number
    refundedamount?: number
    // Flags
    isorphan?: boolean
    // Currency
    currencycode?: string
    // Details (via respective inforequired)
    instrumentdetails?: InstrumentDetails
    customerdetails?: {
        customerid?: string
        customername?: string
    }
    payerdetails?: ReceiptPayerDetails
    housebankdetails?: ReceiptHouseBankDetails
    sourcedetails?: ReceiptSourceDetails
    approvaldetails?: ReceiptApprovalDetails
    receiptmappings?: ReceiptMapping[]
    cashdepositreceipts?: unknown[]
    statement?: StatementResponse
    limits?: unknown[]
    blocks?: FinancialAccountBlock[]
    accounting?: import('@/types/accounts.types').AccountingEntry[] // Dynamic accounting entries from GetAccountingBinding API
    accountsentryids?: string[] // Unique entry IDs from GetAccountingBinding API
    statusdetails?: ReceiptStatusDetail[] | Record<string, ReceiptStatusDetail>
    // Audit details
    auditdetails?: {
        addeddate?: string
        addedby?: string
        updateddate?: string
        updatedby?: string
    }
    // Recon status details (via RECONSTATUSDETAILS inforequired)
    reconstatusdetails?: {
        reconprocessstatus?: string
    }
    // Service requests linked to this receipt
    servicerequests?: LinkedServiceRequest[]
    // Stamp duty transactions linked to this receipt
    stampdutytransactions?: StampDutyTransaction[]
}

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
    STARTFROM?: number
    NOOFRECORD?: number
}

export interface ReceiptInfoRequired {
    RECEIPTDETAILS?: Record<string, never>
    INSTRUMENTDETAILS?: Record<string, never>
    PAYERDETAILS?: Record<string, never>
    CUSTOMERDETAILS?: Record<string, never>
    HOUSEBANKDETAILS?: Record<string, never>
    SOURCEDETAILS?: Record<string, never>
    APPROVALDETAILS?: Record<string, never>
    RECEIPTMAPPING?: { CUSTOMERDETAILS?: Record<string, never> }
    CASHDEPOSITRECEIPTS?: Record<string, never>
    STATEMENT?: Record<string, never>
    LIMIT?: { LIMITDETAILS?: Record<string, never> }
    BLOCK?: {
        BLOCKDETAILS?: Record<string, never>
        STATEMENT?: Record<string, never>
    }
    ACCOUNTING?: Record<string, never>
    STATUSDETAILS?: Record<string, never>
    AUDITDETAILS?: Record<string, never>
    RECONSTATUSDETAILS?: Record<string, never>
    SERVICEREQUEST?: ServiceRequestInfoRequired
    STAMPDUTYTRANSACTION?: Record<string, never>
}

export interface SaveReceiptRequest {
    effectivedate: string
    companycode: string
    receivedamount: number
    instrument: PaymentInstrument
    currencycode?: string
    payerdetails: {
        payerid: string
        payername?: string
        payertype: PayerType
    }
    instrumentdetails?: InstrumentDetails
    sourcedetails: {
        source: ReceiptSource
        branchcode?: string
        intermediaryid?: string
    }
    receipts?: Array<{
        referenceid: Record<string, string>
        amount: number
        purpose: string
        premiumtype?: string
        customerdetails?: {
            customerid?: string
        }
    }>
}

// ===== Limit Request/Response Types =====

export interface CreateLimitRequest {
    accounttype: string
    accountno: string
    startdate?: string
    enddate?: string
    currencycode?: string
    limitutilisationtype?: 'ALIM' | 'TRNS' | 'AGGR' | string
    status?: string
    companycode?: string
    // Flat limit fields
    limitamount?: number
    limitpercentage?: number
    lob?: string
    sublob?: string
    productid?: string | number
    policyid?: string
    remarks?: string
    reference?: Record<string, unknown> | null
}

export interface LimitValidationError {
    field: string
    message: string
    translationKey: string
}

// ===== API Response Types =====

export interface FinancialInstrumentApiResponse<T> {
    statusCode: number
    statusMsg: string
    message: Array<{ key: string; value: string; type?: string }>
    response: T
}

export type GetAllCashDepositsResponse = FinancialInstrumentApiResponse<
    CashDeposit[]
>
export type GetCashDepositResponse = FinancialInstrumentApiResponse<CashDeposit>
export type GetAllBankGuaranteesResponse = FinancialInstrumentApiResponse<
    BankGuarantee[]
>
export type GetBankGuaranteeResponse =
    FinancialInstrumentApiResponse<BankGuarantee>
export type GetAllCreditLinesResponse = FinancialInstrumentApiResponse<
    CreditLine[]
>
export type GetCreditLineResponse = FinancialInstrumentApiResponse<CreditLine>
export type GetAllReceiptsResponse = FinancialInstrumentApiResponse<Receipt[]>
export type GetReceiptResponse = FinancialInstrumentApiResponse<Receipt>
