/**
 * Financial Instruments Service - Cash Deposits, Bank Guarantees, Credit Lines, Receipts
 * Based on PAS Transaction API Documentation
 * Note: companycode is automatically added by apiClient interceptor
 */
import { API_ENDPOINTS } from '@/constants/api'
import { DEFAULT_SORT, type SortByRule } from '@/types/api.types'
import type {
    CashDeposit,
    CashDepositFilterParams,
    CashDepositInfoRequired,
    SaveCashDepositRequest,
    BankGuarantee,
    BankGuaranteeFilterParams,
    BankGuaranteeInfoRequired,
    SaveBankGuaranteeRequest,
    CreditLine,
    CreditLineFilterParams,
    CreditLineInfoRequired,
    SaveCreditLineRequest,
    Receipt,
    ReceiptFilterParams,
    ReceiptInfoRequired,
    SaveReceiptRequest,
    InstrumentStatus,
    AccountType,
    ReceiptStatus,
    PaymentInstrument,
    PayerType,
    FinancialInstrumentApiResponse,
    GetAllCashDepositsResponse,
    GetCashDepositResponse,
    GetAllBankGuaranteesResponse,
    GetBankGuaranteeResponse,
    GetAllCreditLinesResponse,
    GetCreditLineResponse,
    GetAllReceiptsResponse,
    GetReceiptResponse,
    StatementEntry,
    StatementResponse,
} from '@/types/financialInstruments.types'
import apiClient from '@/utils/apiClient'

// Re-export for backward compatibility
export type { StatementEntry, StatementResponse }

// ===== Cash Deposit Service =====

export async function getAllCashDeposits(
    filters: CashDepositFilterParams = {},
    infoRequired?: CashDepositInfoRequired,
    sortby: SortByRule[] = DEFAULT_SORT.CASH_DEPOSIT
): Promise<CashDeposit[]> {
    const response = await apiClient.post<GetAllCashDepositsResponse>(
        API_ENDPOINTS.CASH_DEPOSITS.GET_ALL,
        {
            filterparam: filters,
            ...(infoRequired && { inforequired: infoRequired }),
            sortby,
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return []
}

export async function getCashDepositById(
    accountNo: string,
    accountType?: AccountType,
    infoRequired?: CashDepositInfoRequired,
    filterparam?: Record<string, unknown>
): Promise<CashDeposit | null> {
    const response = await apiClient.post<GetCashDepositResponse>(
        API_ENDPOINTS.CASH_DEPOSITS.GET_BY_ID,
        {
            ...(accountType && { accounttype: accountType }),
            cashdepositaccountno: accountNo,
            ...(infoRequired && { inforequired: infoRequired }),
            ...(filterparam && { filterparam }),
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function saveCashDeposit(
    data: SaveCashDepositRequest
): Promise<CashDeposit | null> {
    const response = await apiClient.post<GetCashDepositResponse>(
        API_ENDPOINTS.CASH_DEPOSITS.SAVE,
        data
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function updateCashDeposit(
    accountNo: string,
    accountType: AccountType,
    data: Partial<SaveCashDepositRequest>
): Promise<CashDeposit | null> {
    const response = await apiClient.post<GetCashDepositResponse>(
        API_ENDPOINTS.CASH_DEPOSITS.UPDATE,
        {
            cashdepositaccountno: accountNo,
            accounttype: accountType,
            ...data,
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function updateCashDepositStatus(
    accountNo: string,
    accountType: AccountType,
    status: InstrumentStatus
): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.CASH_DEPOSITS.UPDATE_STATUS, {
        cashdepositaccountno: accountNo,
        accounttype: accountType,
        status: status,
    })
    return response.data.statusCode === 200
}

// ===== Bank Guarantee Service =====

export async function getAllBankGuarantees(
    filters: BankGuaranteeFilterParams = {},
    infoRequired?: BankGuaranteeInfoRequired,
    sortby: SortByRule[] = DEFAULT_SORT.BANK_GUARANTEE
): Promise<BankGuarantee[]> {
    const response = await apiClient.post<GetAllBankGuaranteesResponse>(
        API_ENDPOINTS.BANK_GUARANTEES.GET_ALL,
        {
            filterparam: filters,
            ...(infoRequired && { inforequired: infoRequired }),
            sortby,
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return []
}

export async function getBankGuaranteeById(
    guaranteeNo: string,
    infoRequired?: BankGuaranteeInfoRequired
): Promise<BankGuarantee | null> {
    const response = await apiClient.post<GetBankGuaranteeResponse>(
        API_ENDPOINTS.BANK_GUARANTEES.GET_BY_ID,
        {
            bankguaranteeno: guaranteeNo,
            ...(infoRequired && { inforequired: infoRequired }),
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function saveBankGuarantee(
    data: SaveBankGuaranteeRequest
): Promise<BankGuarantee | null> {
    const response = await apiClient.post<GetBankGuaranteeResponse>(
        API_ENDPOINTS.BANK_GUARANTEES.SAVE,
        data
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function updateBankGuaranteeStatus(
    guaranteeNo: string,
    status: InstrumentStatus
): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.BANK_GUARANTEES.UPDATE_STATUS, {
        bankguaranteeno: guaranteeNo,
        status: status,
    })
    return response.data.statusCode === 200
}

// ===== Credit Line Service =====

export async function getAllCreditLines(
    filters: CreditLineFilterParams = {},
    infoRequired?: CreditLineInfoRequired,
    sortby: SortByRule[] = DEFAULT_SORT.CREDIT_LINE
): Promise<CreditLine[]> {
    const response = await apiClient.post<GetAllCreditLinesResponse>(
        API_ENDPOINTS.CREDIT_LINES.GET_ALL,
        {
            filterparam: filters,
            ...(infoRequired && { inforequired: infoRequired }),
            sortby,
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return []
}

export async function getCreditLineById(
    accountNo: string,
    infoRequired?: CreditLineInfoRequired
): Promise<CreditLine | null> {
    const response = await apiClient.post<GetCreditLineResponse>(
        API_ENDPOINTS.CREDIT_LINES.GET_BY_ID,
        {
            creditlineaccountno: accountNo,
            ...(infoRequired && { inforequired: infoRequired }),
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function saveCreditLine(
    data: SaveCreditLineRequest
): Promise<CreditLine | null> {
    const response = await apiClient.post<GetCreditLineResponse>(
        API_ENDPOINTS.CREDIT_LINES.SAVE,
        data
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function updateCreditLineStatus(
    accountNo: string,
    status: InstrumentStatus
): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.CREDIT_LINES.UPDATE_STATUS, {
        creditlineaccountno: accountNo,
        status: status,
    })
    return response.data.statusCode === 200
}

// ===== Receipt Service =====

export async function getAllReceipts(
    filters: ReceiptFilterParams = {},
    infoRequired?: ReceiptInfoRequired,
    sortby: SortByRule[] = DEFAULT_SORT.RECEIPT
): Promise<Receipt[]> {
    const response = await apiClient.post<GetAllReceiptsResponse>(
        API_ENDPOINTS.RECEIPTS.GET_ALL,
        {
            filterparam: filters,
            ...(infoRequired && { inforequired: infoRequired }),
            sortby,
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return []
}

export async function getReceiptById(
    receiptId: string,
    infoRequired?: ReceiptInfoRequired
): Promise<Receipt | null> {
    const response = await apiClient.post<GetReceiptResponse>(
        API_ENDPOINTS.RECEIPTS.GET_BY_ID,
        {
            receiptid: receiptId,
            ...(infoRequired && { inforequired: infoRequired }),
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function saveReceipt(
    data: SaveReceiptRequest
): Promise<Receipt | null> {
    const response = await apiClient.post<GetReceiptResponse>(
        API_ENDPOINTS.RECEIPTS.SAVE,
        data
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function updateReceipt(
    receiptId: string,
    data: Partial<SaveReceiptRequest>
): Promise<Receipt | null> {
    const response = await apiClient.post<GetReceiptResponse>(
        API_ENDPOINTS.RECEIPTS.UPDATE,
        {
            receiptid: receiptId,
            ...data,
        }
    )
    if (response.data.statusCode === 200 && response.data.response) {
        return response.data.response
    }
    return null
}

export async function updateReceiptStatus(
    receiptId: string,
    status: ReceiptStatus,
    effectiveDate: string,
    options?: {
        reason?: string // Reason code from dropdown (for BNCD, CNCL, REJT)
        remarks?: string // Additional remarks
    }
): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.RECEIPTS.UPDATE_STATUS, {
        receiptids: [receiptId],
        receiptstatus: status,
        effectivedate: effectiveDate,
        statusdetails: options?.reason ? { reason: options.reason } : {},
        param: {},
    })
    return response.data.statusCode === 200
}

export async function mapReceiptToReferences(
    receiptId: string,
    mappings: Array<{
        referenceid: string
        amount: number
        purpose: string
        customerdetails?: { customerid?: string }
    }>
): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.RECEIPTS.MAP_TO_REFERENCES, {
        receiptid: receiptId,
        receipts: mappings,
    })
    return response.data.statusCode === 200
}

export async function unmapReceiptFromReferences(
    receiptId: string,
    mappingIds: number[]
): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.RECEIPTS.UNMAP_FROM_REFERENCES, {
        receiptid: receiptId,
        receiptmappingids: mappingIds,
    })
    return response.data.statusCode === 200
}

/**
 * Unmap receipt mapping by reference - use when allotedamount === balanceamount (full unmap)
 * This reverses the mapping completely, returning the amount to the receipt balance
 */
export async function unmapReceiptMapping(
    receiptId: string,
    references: Array<{ referenceid: Record<string, unknown> }>,
    effectiveDate: string
): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.RECEIPTS.UNMAP_FROM_REFERENCES, {
        receiptid: receiptId,
        references,
        effectivedate: effectiveDate,
        param: {},
    })
    return response.data.statusCode === 200
}

/**
 * Cancel receipt from references - use when allotedamount !== balanceamount (partial utilization)
 * This cancels the mapping and handles any utilized amounts
 */
export async function cancelReceiptFromReferences(
    receiptId: string,
    references: Array<{ referenceid: Record<string, unknown> }>,
    effectiveDate: string
): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.RECEIPTS.CANCEL_FROM_REFERENCES, {
        receiptid: receiptId,
        references,
        effectivedate: effectiveDate,
        param: {},
    })
    return response.data.statusCode === 200
}

/**
 * Utilise receipt mapping amount - for policy purposes (test mode)
 * Marks a portion of the mapped amount as utilized against a reference
 */
export async function utiliseReceiptMappingAmount(params: {
    purpose: string
    effectiveDate: string
    currencyCode: string
    referenceId: Record<string, string>
    receiptId: string
    amount: number
    filterParam?: Record<string, unknown>
}): Promise<boolean> {
    const response = await apiClient.post<
        FinancialInstrumentApiResponse<unknown>
    >(API_ENDPOINTS.RECEIPTS.UTILISE_AMOUNT, {
        purpose: params.purpose,
        effectivedate: params.effectiveDate,
        currencycode: params.currencyCode,
        referenceid: params.referenceId,
        receipts: [
            {
                receiptid: params.receiptId,
                amount: params.amount,
                filterparam: params.filterParam || {},
            },
        ],
        param: {},
    })
    return response.data.statusCode === 200
}

// ===== Statement Fetch with Date Filter =====

export interface StatementDateFilter {
    fromDate?: string
    toDate?: string
}

/**
 * Fetch statement entries for a Cash Deposit account with optional date filter
 */
export async function getCashDepositStatement(
    accountNo: string,
    accountType: AccountType,
    dateFilter?: StatementDateFilter,
    page = 1,
    pageSize = 10
): Promise<StatementResponse> {
    const response = await apiClient.post<GetCashDepositResponse>(
        API_ENDPOINTS.CASH_DEPOSITS.GET_BY_ID,
        {
            accounttype: accountType,
            cashdepositaccountno: accountNo,
            filterparam: {
                STATEMENTSTARTFROM: String((page - 1) * pageSize + 1),
                STATEMENTNOOFRECORD: String(pageSize),
                ...(dateFilter?.fromDate && {
                    STATEMENTFROMDATE: dateFilter.fromDate,
                }),
                ...(dateFilter?.toDate && {
                    STATEMENTTODATE: dateFilter.toDate,
                }),
            },
            inforequired: { STATEMENT: {} },
        }
    )
    if (response.data.statusCode === 200 && response.data.response?.statement) {
        const stmt = response.data.response.statement
        return stmt as StatementResponse
    }
    return { openingbalance: 0, closingbalance: 0, entries: [] }
}

/**
 * Fetch statement entries for a Bank Guarantee with optional date filter
 */
export async function getBankGuaranteeStatement(
    guaranteeNo: string,
    dateFilter?: StatementDateFilter
): Promise<StatementResponse> {
    const response = await apiClient.post<GetBankGuaranteeResponse>(
        API_ENDPOINTS.BANK_GUARANTEES.GET_BY_ID,
        {
            bankguaranteeno: guaranteeNo,
            filterparam: {
                ...(dateFilter?.fromDate && {
                    STATEMENTFROMDATE: dateFilter.fromDate,
                }),
                ...(dateFilter?.toDate && {
                    STATEMENTTODATE: dateFilter.toDate,
                }),
            },
            inforequired: { STATEMENT: {} },
        }
    )
    if (response.data.statusCode === 200 && response.data.response?.statement) {
        const stmt = response.data.response.statement
        return stmt as StatementResponse
    }
    return { openingbalance: 0, closingbalance: 0, entries: [] }
}

/**
 * Fetch statement entries for a Credit Line with optional date filter
 */
export async function getCreditLineStatement(
    accountNo: string,
    dateFilter?: StatementDateFilter
): Promise<StatementResponse> {
    const response = await apiClient.post<GetCreditLineResponse>(
        API_ENDPOINTS.CREDIT_LINES.GET_BY_ID,
        {
            creditlineaccountno: accountNo,
            filterparam: {
                ...(dateFilter?.fromDate && {
                    STATEMENTFROMDATE: dateFilter.fromDate,
                }),
                ...(dateFilter?.toDate && {
                    STATEMENTTODATE: dateFilter.toDate,
                }),
            },
            inforequired: { STATEMENT: {} },
        }
    )
    if (response.data.statusCode === 200 && response.data.response?.statement) {
        const stmt = response.data.response.statement
        return stmt as StatementResponse
    }
    return { openingbalance: 0, closingbalance: 0, entries: [] }
}

// ===== Label Helpers =====

export function getInstrumentStatusLabel(status: InstrumentStatus): string {
    const labels: Record<InstrumentStatus, string> = {
        ACTV: 'Active',
        INACTV: 'Inactive',
        CLSD: 'Closed',
    }
    return labels[status] || status
}

export function getInstrumentStatusColor(status: InstrumentStatus) {
    const colors: Record<
        InstrumentStatus,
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

export function getAccountTypeLabel(type: AccountType): string {
    const labels: Record<AccountType, string> = {
        ACD: 'Agent',
        CCD: 'Customer',
        FCD: 'Financier',
    }
    return labels[type] || type
}

export function getReceiptStatusLabel(status: ReceiptStatus): string {
    const labels: Record<ReceiptStatus, string> = {
        SUBM: 'Submitted',
        ACPT: 'Accepted',
        DEPS: 'Deposited',
        RLSD: 'Realised',
        BNCD: 'Bounced',
        CNCL: 'Cancelled',
        REJT: 'Rejected',
        REIS: 'Reissued',
        REVR: 'Reversed',
    }
    return labels[status] || status
}

export function getReceiptStatusColor(status: ReceiptStatus) {
    const colors: Record<
        ReceiptStatus,
        { bg: string; text: string; darkBg: string; darkText: string }
    > = {
        SUBM: {
            bg: 'bg-blue-100',
            text: 'text-blue-700',
            darkBg: 'dark:bg-blue-900/30',
            darkText: 'dark:text-blue-400',
        },
        ACPT: {
            bg: 'bg-sky-100',
            text: 'text-sky-700',
            darkBg: 'dark:bg-sky-900/30',
            darkText: 'dark:text-sky-400',
        },
        DEPS: {
            bg: 'bg-indigo-100',
            text: 'text-indigo-700',
            darkBg: 'dark:bg-indigo-900/30',
            darkText: 'dark:text-indigo-400',
        },
        RLSD: {
            bg: 'bg-emerald-100',
            text: 'text-emerald-700',
            darkBg: 'dark:bg-emerald-900/30',
            darkText: 'dark:text-emerald-400',
        },
        BNCD: {
            bg: 'bg-rose-100',
            text: 'text-rose-700',
            darkBg: 'dark:bg-rose-900/30',
            darkText: 'dark:text-rose-400',
        },
        CNCL: {
            bg: 'bg-red-100',
            text: 'text-red-700',
            darkBg: 'dark:bg-red-900/30',
            darkText: 'dark:text-red-400',
        },
        REJT: {
            bg: 'bg-red-100',
            text: 'text-red-700',
            darkBg: 'dark:bg-red-900/30',
            darkText: 'dark:text-red-400',
        },
        REIS: {
            bg: 'bg-amber-100',
            text: 'text-amber-700',
            darkBg: 'dark:bg-amber-900/30',
            darkText: 'dark:text-amber-400',
        },
        REVR: {
            bg: 'bg-violet-100',
            text: 'text-violet-700',
            darkBg: 'dark:bg-violet-900/30',
            darkText: 'dark:text-violet-400',
        },
    }
    return colors[status] || colors.SUBM
}

export function getPaymentInstrumentLabel(
    instrument: PaymentInstrument
): string {
    const labels: Partial<Record<PaymentInstrument, string>> = {
        CASH: 'Cash',
        CHEQ: 'Cheque',
        DD: 'Demand Draft',
        NEFT: 'NEFT',
        EFTP: 'EFT Payment',
        PYGT: 'Payment Gateway',
        CHDP: 'Cash Deposit',
        BKGT: 'Bank Guarantee',
        CRLN: 'Credit Line',
    }
    return labels[instrument] || instrument || ''
}

export function getPayerTypeLabel(type: PayerType): string {
    const labels: Record<PayerType, string> = {
        CUST: 'Customer',
        AGNT: 'Agent',
        REIN: 'Reinsurer',
        OTHR: 'Other',
    }
    return labels[type] || type
}

// ===== Financial Account Limit Management =====
// All limit operations (create, update, delete) are in '@modules/banking/services/limitService'
