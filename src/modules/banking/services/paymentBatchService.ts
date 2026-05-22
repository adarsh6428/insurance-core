/**
 * Payment Batch Service
 * Handles API calls for payment batch management
 * Currently uses dummy data - will be replaced with actual API integration
 */

import { getTodayApiFormat, formatApiDate } from '@/constants/date'
import type {
    PaymentBatch,
    PaymentBatchSummary,
    PaymentRecord,
    PaymentBatchFilters,
    PaymentBatchStatus,
    PaymentRecordStatus,
    BatchPaymentMethod,
    HouseBank,
    PaymentSource,
    BatchPriority,
    UpdatePaymentRecordPayload,
    ReinitiatePaymentPayload,
    BatchActionPayload,
    PaymentBatchListResponse,
    PaymentBatchDetailResponse,
} from '@/types/paymentBatch.types'

// ============================================================================
// DUMMY DATA
// ============================================================================

const BENEFICIARIES = [
    {
        name: 'Justin Richards',
        type: 'Customer' as const,
        accountNumber: 'XXXX XXXX 1234',
        bankName: 'HDFC Bank',
        ifscCode: 'HDFC0001234',
    },
    {
        name: 'Emily Thompson',
        type: 'Customer' as const,
        accountNumber: 'XXXX XXXX 5678',
        bankName: 'SBI',
        ifscCode: 'SBIN0005678',
    },
    {
        name: 'Michael Lee',
        type: 'Agent' as const,
        accountNumber: 'XXXX XXXX 9012',
        bankName: 'ICICI Bank',
        ifscCode: 'ICIC0009012',
    },
    {
        name: 'Samantha Green',
        type: 'Customer' as const,
        accountNumber: 'XXXX XXXX 3456',
        bankName: 'Axis Bank',
        ifscCode: 'UTIB0003456',
    },
    {
        name: 'David Smith',
        type: 'Agent' as const,
        accountNumber: 'XXXX XXXX 7890',
        bankName: 'Kotak Bank',
        ifscCode: 'KKBK0007890',
    },
    {
        name: 'Linda Brown',
        type: 'Customer' as const,
        accountNumber: 'XXXX XXXX 2345',
        bankName: 'PNB',
        ifscCode: 'PUNB0002345',
    },
    {
        name: 'Robert Johnson',
        type: 'Reinsurer' as const,
        accountNumber: 'XXXX XXXX 6789',
        bankName: 'Bank of Baroda',
        ifscCode: 'BARB0006789',
    },
    {
        name: 'Jessica White',
        type: 'Customer' as const,
        accountNumber: 'XXXX XXXX 0123',
        bankName: 'Union Bank',
        ifscCode: 'UBIN0000123',
    },
    {
        name: 'Oliver King',
        type: 'Vendor' as const,
        accountNumber: 'XXXX XXXX 4567',
        bankName: 'IndusInd Bank',
        ifscCode: 'INDB0004567',
    },
    {
        name: 'Samantha Green',
        type: 'Customer' as const,
        accountNumber: 'XXXX XXXX 8901',
        bankName: 'Canara Bank',
        ifscCode: 'CNRB0008901',
    },
]

const HOUSE_BANKS: { bank: HouseBank; account: string; name: string }[] = [
    { bank: 'ICICI', account: 'IFSC000543078', name: 'ICICI Bank' },
    { bank: 'HDFC', account: 'IFSC000543089', name: 'HDFC Bank' },
    { bank: 'SBI', account: 'IFSC000543234', name: 'State Bank of India' },
    { bank: 'AXIS', account: 'IFSC000542178', name: 'Axis Bank' },
    { bank: 'KOTAK', account: 'IFSC000543098', name: 'Kotak Mahindra Bank' },
    { bank: 'INDUSIND', account: 'IFSC000543088', name: 'IndusInd Bank' },
    { bank: 'PNB', account: 'IFSC000543301', name: 'Punjab National Bank' },
    { bank: 'UNION', account: 'IFSC000RA3303', name: 'Union Bank' },
]

const PAYMENT_METHODS: BatchPaymentMethod[] = [
    'BANK_TRANSFER',
    'NEFT',
    'RTGS',
    'UPI',
    'WIRE_TRANSFER',
    'CHEQUE',
    'DEBIT_CARD',
    'CREDIT_CARD',
    'CASH',
]

const SOURCES: PaymentSource[] = [
    'CLAIM',
    'REFUND',
    'SUSPENSE',
    'CANCELLATION',
    'ENDORSEMENT',
    'COMMISSION',
    'REINSURANCE',
]

const RECORD_STATUSES: PaymentRecordStatus[] = [
    'PENDING',
    'SUCCESS',
    'FAILED',
    'SUSPENDED',
    'REFUNDED',
    'HOLD',
]

const PRIORITIES: BatchPriority[] = ['HIGH', 'MEDIUM', 'LOW']

// Generate random date in past N days
const randomDate = (daysAgo: number = 30): string => {
    const date = new Date()
    date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo))
    return formatApiDate(date)
}

// Generate random amount
const randomAmount = (min: number = 10000, max: number = 500000): number => {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

// Generate dummy payment records
const generatePaymentRecords = (
    batchId: string,
    count: number
): PaymentRecord[] => {
    return Array.from({ length: count }, (_, i) => {
        const beneficiary =
            BENEFICIARIES[Math.floor(Math.random() * BENEFICIARIES.length)]
        const status =
            RECORD_STATUSES[Math.floor(Math.random() * RECORD_STATUSES.length)]
        const source = SOURCES[Math.floor(Math.random() * SOURCES.length)]
        const amount = randomAmount()
        const paymentDate = randomDate(15)

        return {
            id: `R${batchId}${String(i + 1).padStart(2, '0')}`,
            payoutId: `PO${Date.now()}${i}`,
            referenceNumber: `ROO6012${String(251 + i).padStart(3, '0')}`,
            beneficiary: {
                name: beneficiary.name,
                accountNumber: beneficiary.accountNumber,
                bankName: beneficiary.bankName,
                ifscCode: beneficiary.ifscCode,
            },
            beneficiaryType: beneficiary.type,
            amount,
            currency: 'INR',
            source,
            status,
            paymentDate,
            processedDate: status === 'SUCCESS' ? paymentDate : undefined,
            utrNumber:
                status === 'SUCCESS' ? `UTR${Date.now()}${i}` : undefined,
            transferDate: status === 'SUCCESS' ? paymentDate : undefined,
            failureReason:
                status === 'FAILED'
                    ? 'Insufficient funds'
                    : status === 'SUSPENDED'
                      ? 'Account verification pending'
                      : undefined,
            retryCount: status === 'FAILED' ? Math.floor(Math.random() * 3) : 0,
            comments:
                status === 'SUSPENDED'
                    ? 'Additional comments about the situation come here'
                    : undefined,
            createdBy: 'system',
            createdDate: paymentDate,
        }
    })
}

// Generate dummy batches
const generateDummyBatches = (): PaymentBatchSummary[] => {
    const batches: PaymentBatchSummary[] = []
    const statuses: PaymentBatchStatus[] = [
        'SUBMITTED',
        'CLEARED',
        'PARTIAL',
        'HOLD',
        'CANCELLED',
    ]

    for (let i = 0; i < 40; i++) {
        const houseBank =
            HOUSE_BANKS[Math.floor(Math.random() * HOUSE_BANKS.length)]
        const method =
            PAYMENT_METHODS[Math.floor(Math.random() * PAYMENT_METHODS.length)]
        const status = statuses[Math.floor(Math.random() * statuses.length)]
        const priority =
            PRIORITIES[Math.floor(Math.random() * PRIORITIES.length)]
        const totalRecords = Math.floor(Math.random() * 15) + 3

        batches.push({
            id: `batch_${i + 1}`,
            batchId: `B005012${String(31 + i).padStart(2, '0')}`,
            paymentMethod: method,
            houseBank: houseBank.bank,
            houseBankAccount: houseBank.account,
            totalAmount: randomAmount(50000, 1000000),
            currency: 'INR',
            totalRecords,
            status,
            priority,
            createdBy: 'system',
            createdByName: i % 2 === 0 ? 'System' : 'Manual',
            createdDate: randomDate(30),
            submittedDate: randomDate(25),
        })
    }

    return batches
}

// Store batches in memory for consistent data
const DUMMY_BATCHES: PaymentBatchSummary[] = generateDummyBatches()

// ============================================================================
// LABEL & HELPER FUNCTIONS
// ============================================================================

/** Get batch status label */
export const getBatchStatusLabel = (status: PaymentBatchStatus): string => {
    const labels: Record<PaymentBatchStatus, string> = {
        SUBMITTED: 'Submitted',
        PROCESSING: 'Processing',
        CLEARED: 'Cleared',
        PARTIAL: 'Partially Cleared',
        HOLD: 'On Hold',
        CANCELLED: 'Cancelled',
        FAILED: 'Failed',
    }
    return labels[status] || status
}

/** Get batch status color */
export const getBatchStatusColor = (
    status: PaymentBatchStatus
): 'info' | 'success' | 'warning' | 'error' | 'default' => {
    const colors: Record<
        PaymentBatchStatus,
        'info' | 'success' | 'warning' | 'error' | 'default'
    > = {
        SUBMITTED: 'info',
        PROCESSING: 'info',
        CLEARED: 'success',
        PARTIAL: 'warning',
        HOLD: 'warning',
        CANCELLED: 'default',
        FAILED: 'error',
    }
    return colors[status] || 'default'
}

/** Map batch status to StatusBadge status prop */
export const getPaymentBatchStatus = (status: PaymentBatchStatus): string => {
    const statusMap: Record<PaymentBatchStatus, string> = {
        SUBMITTED: 'submitted',
        PROCESSING: 'processing',
        CLEARED: 'completed',
        PARTIAL: 'pending_documents',
        HOLD: 'under_review',
        CANCELLED: 'cancelled',
        FAILED: 'failed',
    }
    return statusMap[status] || 'draft'
}

/** Map record status to StatusBadge status prop */
export const getPaymentRecordStatus = (status: PaymentRecordStatus): string => {
    const statusMap: Record<PaymentRecordStatus, string> = {
        PENDING: 'pending_payment',
        SUCCESS: 'completed',
        FAILED: 'failed',
        SUSPENDED: 'under_review',
        REFUNDED: 'approved',
        HOLD: 'under_review',
    }
    return statusMap[status] || 'draft'
}

/** Get record status label */
export const getRecordStatusLabel = (status: PaymentRecordStatus): string => {
    const labels: Record<PaymentRecordStatus, string> = {
        PENDING: 'Pending',
        SUCCESS: 'Success',
        FAILED: 'Failed',
        SUSPENDED: 'Suspended',
        REFUNDED: 'Refunded',
        HOLD: 'On Hold',
    }
    return labels[status] || status
}

/** Get record status color */
export const getRecordStatusColor = (
    status: PaymentRecordStatus
): 'info' | 'success' | 'warning' | 'error' | 'default' => {
    const colors: Record<
        PaymentRecordStatus,
        'info' | 'success' | 'warning' | 'error' | 'default'
    > = {
        PENDING: 'info',
        SUCCESS: 'success',
        FAILED: 'error',
        SUSPENDED: 'warning',
        REFUNDED: 'default',
        HOLD: 'warning',
    }
    return colors[status] || 'default'
}

/** Get payment method label */
export const getPaymentMethodLabel = (
    method: BatchPaymentMethod | string
): string => {
    const labels: Record<string, string> = {
        BANK_TRANSFER: 'Bank Transfer',
        NEFT: 'NEFT',
        RTGS: 'RTGS',
        UPI: 'UPI',
        CHEQUE: 'Cheque',
        WIRE_TRANSFER: 'Wire Transfer',
        CREDIT_CARD: 'Credit Card',
        DEBIT_CARD: 'Debit Card',
        DD: 'Demand Draft',
        CASH: 'Cash',
    }
    return labels[method] || method
}

/** Get source label */
export const getSourceLabel = (source: PaymentSource): string => {
    const labels: Record<PaymentSource, string> = {
        CLAIM: 'Claim',
        REFUND: 'Refund',
        SUSPENSE: 'Suspense',
        CANCELLATION: 'Cancellation',
        ENDORSEMENT: 'Endorsement',
        COMMISSION: 'Commission',
        REINSURANCE: 'Reinsurance',
    }
    return labels[source] || source
}

/** Get priority label */
export const getPriorityLabel = (priority: BatchPriority): string => {
    const labels: Record<BatchPriority, string> = {
        HIGH: 'High',
        MEDIUM: 'Medium',
        LOW: 'Low',
    }
    return labels[priority] || priority
}

/** Get house bank name */
export const getHouseBankName = (bank: HouseBank): string => {
    const names: Record<HouseBank, string> = {
        ICICI: 'ICICI Bank',
        HDFC: 'HDFC Bank',
        SBI: 'State Bank of India',
        AXIS: 'Axis Bank',
        KOTAK: 'Kotak Mahindra Bank',
        INDUSIND: 'IndusInd Bank',
        PNB: 'Punjab National Bank',
        UNION: 'Union Bank',
        BOB: 'Bank of Baroda',
        CANARA: 'Canara Bank',
    }
    return names[bank] || bank
}

// ============================================================================
// API FUNCTIONS (Dummy Implementation)
// ============================================================================

/**
 * Get all payment batches with optional filters
 */
export const getAllPaymentBatches = async (
    filters?: PaymentBatchFilters
): Promise<PaymentBatchListResponse> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    let filteredBatches = [...DUMMY_BATCHES]

    // Apply filters
    if (filters?.status && filters.status !== 'ALL') {
        filteredBatches = filteredBatches.filter(
            (b) => b.status === filters.status
        )
    }
    if (filters?.paymentMethod) {
        filteredBatches = filteredBatches.filter(
            (b) => b.paymentMethod === filters.paymentMethod
        )
    }
    if (filters?.houseBank) {
        filteredBatches = filteredBatches.filter(
            (b) => b.houseBank === filters.houseBank
        )
    }
    if (filters?.priority) {
        filteredBatches = filteredBatches.filter(
            (b) => b.priority === filters.priority
        )
    }
    if (filters?.searchTerm) {
        const term = filters.searchTerm.toLowerCase()
        filteredBatches = filteredBatches.filter(
            (b) =>
                b.batchId.toLowerCase().includes(term) ||
                b.houseBankAccount.toLowerCase().includes(term)
        )
    }

    // Pagination
    const page = filters?.page || 1
    const pageSize = filters?.pageSize || 10
    const startIndex = (page - 1) * pageSize
    const paginatedBatches = filteredBatches.slice(
        startIndex,
        startIndex + pageSize
    )

    return {
        batches: paginatedBatches,
        totalCount: filteredBatches.length,
        page,
        pageSize,
    }
}

/**
 * Get payment batch by ID with all records
 */
export const getPaymentBatchById = async (
    batchId: string
): Promise<PaymentBatchDetailResponse | null> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300))

    const batchSummary = DUMMY_BATCHES.find(
        (b) => b.id === batchId || b.batchId === batchId
    )
    if (!batchSummary) return null

    const records = generatePaymentRecords(
        batchSummary.batchId,
        batchSummary.totalRecords
    )

    // Calculate success/failed counts
    const successRecords = records.filter((r) => r.status === 'SUCCESS').length
    const failedRecords = records.filter((r) => r.status === 'FAILED').length
    const pendingRecords = records.filter((r) => r.status === 'PENDING').length
    const successAmount = records
        .filter((r) => r.status === 'SUCCESS')
        .reduce((sum, r) => sum + r.amount, 0)
    const failedAmount = records
        .filter((r) => r.status === 'FAILED')
        .reduce((sum, r) => sum + r.amount, 0)

    const batch: PaymentBatch = {
        ...batchSummary,
        houseBankAccountName: getHouseBankName(batchSummary.houseBank),
        totalRecords: records.length,
        successRecords,
        failedRecords,
        pendingRecords,
        successAmount,
        failedAmount,
        records,
    }

    return {
        batch,
        records,
    }
}

/**
 * Get batches by status (for tabs)
 */
export const getBatchesByStatus = async (
    status: PaymentBatchStatus | 'ALL'
): Promise<PaymentBatchSummary[]> => {
    await new Promise((resolve) => setTimeout(resolve, 300))

    if (status === 'ALL') return DUMMY_BATCHES
    return DUMMY_BATCHES.filter((b) => b.status === status)
}

/**
 * Get batch counts by status (for tab badges)
 */
export const getBatchStatusCounts = async (): Promise<
    Record<PaymentBatchStatus | 'ALL', number>
> => {
    await new Promise((resolve) => setTimeout(resolve, 200))

    const counts: Record<PaymentBatchStatus | 'ALL', number> = {
        ALL: DUMMY_BATCHES.length,
        SUBMITTED: DUMMY_BATCHES.filter((b) => b.status === 'SUBMITTED').length,
        PROCESSING: DUMMY_BATCHES.filter((b) => b.status === 'PROCESSING')
            .length,
        CLEARED: DUMMY_BATCHES.filter((b) => b.status === 'CLEARED').length,
        PARTIAL: DUMMY_BATCHES.filter((b) => b.status === 'PARTIAL').length,
        HOLD: DUMMY_BATCHES.filter((b) => b.status === 'HOLD').length,
        CANCELLED: DUMMY_BATCHES.filter((b) => b.status === 'CANCELLED').length,
        FAILED: DUMMY_BATCHES.filter((b) => b.status === 'FAILED').length,
    }

    return counts
}

/**
 * Update payment record
 */
export const updatePaymentRecord = async (
    recordId: string,
    payload: UpdatePaymentRecordPayload
): Promise<PaymentRecord | null> => {
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Return mock updated record
    return {
        id: recordId,
        payoutId: 'PO123',
        referenceNumber: 'REF123',
        beneficiary: {
            name: 'Test User',
            accountNumber: 'XXXX1234',
            bankName: 'Test Bank',
            ifscCode: 'TEST0001234',
        },
        beneficiaryType: 'Customer',
        amount: 50000,
        currency: 'INR',
        source: 'CLAIM',
        status: payload.status || 'SUCCESS',
        paymentDate: getTodayApiFormat(),
        utrNumber: payload.utrNumber,
        transferDate: payload.transferDate,
        companyTransferAccount: payload.companyTransferAccount,
        proofDocument: payload.proofDocument,
        comments: payload.comments,
        retryCount: 0,
        createdBy: 'system',
        createdDate: getTodayApiFormat(),
        modifiedBy: 'current_user',
        modifiedDate: new Date().toISOString(),
    }
}

/**
 * Reinitiate failed payments
 */
export const reinitiatePayments = async (
    payload: ReinitiatePaymentPayload
): Promise<{ success: boolean; message: string }> => {
    await new Promise((resolve) => setTimeout(resolve, 500))

    return {
        success: true,
        message: `${payload.recordIds.length} payment(s) have been queued for retry`,
    }
}

/**
 * Perform batch action (hold, release, cancel, retry failed)
 */
export const performBatchAction = async (
    payload: BatchActionPayload
): Promise<{ success: boolean; message: string }> => {
    await new Promise((resolve) => setTimeout(resolve, 500))

    const messages: Record<string, string> = {
        HOLD: 'Batch has been put on hold',
        RELEASE: 'Batch has been released from hold',
        CANCEL: 'Batch has been cancelled',
        RETRY_FAILED: 'Failed payments have been queued for retry',
    }

    return {
        success: true,
        message: messages[payload.action] || 'Action completed successfully',
    }
}

/**
 * Export batch to file (CSV/Excel)
 */
export const exportBatch = async (
    batchId: string,
    format: 'csv' | 'excel'
): Promise<Blob> => {
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Mock export - in real implementation, this would generate actual file
    const content = `Batch ID,Payment Method,House Bank,Total Amount,Records,Status\n${batchId},NEFT,ICICI,500000,10,SUBMITTED`
    return new Blob([content], {
        type: format === 'csv' ? 'text/csv' : 'application/vnd.ms-excel',
    })
}

/**
 * Get filter options for dropdowns
 */
export const getFilterOptions = () => ({
    paymentMethods: PAYMENT_METHODS.map((m) => ({
        value: m,
        label: getPaymentMethodLabel(m),
    })),
    houseBanks: HOUSE_BANKS.map((b) => ({
        value: b.bank,
        label: getHouseBankName(b.bank),
    })),
    priorities: PRIORITIES.map((p) => ({
        value: p,
        label: getPriorityLabel(p),
    })),
    statuses: (
        [
            'SUBMITTED',
            'CLEARED',
            'PARTIAL',
            'HOLD',
            'CANCELLED',
        ] as PaymentBatchStatus[]
    ).map((s) => ({
        value: s,
        label: getBatchStatusLabel(s),
    })),
    sources: SOURCES.map((s) => ({ value: s, label: getSourceLabel(s) })),
    recordStatuses: RECORD_STATUSES.map((s) => ({
        value: s,
        label: getRecordStatusLabel(s),
    })),
})
