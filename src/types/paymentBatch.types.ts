/**
 * Payment Batch Types
 * Types for the payout payment batch management system
 * After payout approval, batches are created for payment processing
 */

// ============================================================================
// ENUMS & CONSTANTS
// ============================================================================

/** Payment batch status */
export type PaymentBatchStatus =
  | 'SUBMITTED'    // Batch submitted to payment gateway/bank
  | 'PROCESSING'   // Being processed
  | 'CLEARED'      // All payments successful
  | 'PARTIAL'      // Some payments failed
  | 'HOLD'         // On hold for review
  | 'CANCELLED'    // Batch cancelled
  | 'FAILED';      // All payments failed

/** Individual payment status within a batch */
export type PaymentRecordStatus =
  | 'PENDING'      // Awaiting processing
  | 'SUCCESS'      // Payment successful
  | 'FAILED'       // Payment failed
  | 'SUSPENDED'    // Suspended - needs review
  | 'REFUNDED'     // Amount refunded
  | 'HOLD';        // On hold

/** Payment method for batch processing */
export type BatchPaymentMethod =
  | 'BANK_TRANSFER'   // Direct bank transfer
  | 'NEFT'            // NEFT transfer
  | 'RTGS'            // RTGS transfer
  | 'UPI'             // UPI payment
  | 'CHEQUE'          // Cheque payment
  | 'WIRE_TRANSFER'   // Wire transfer
  | 'CREDIT_CARD'     // Credit card
  | 'DEBIT_CARD'      // Debit card
  | 'DD'              // Demand Draft
  | 'CASH';           // Cash payment

/** Payment source/category */
export type PaymentSource =
  | 'CLAIM'           // Claim settlement
  | 'REFUND'          // Premium refund
  | 'SUSPENSE'        // Suspense clearance
  | 'CANCELLATION'    // Policy cancellation
  | 'ENDORSEMENT'     // Negative endorsement
  | 'COMMISSION'      // Agent commission
  | 'REINSURANCE';    // Reinsurance payout

/** Priority level for batch processing */
export type BatchPriority = 'HIGH' | 'MEDIUM' | 'LOW';

/** House bank options */
export type HouseBank =
  | 'ICICI'
  | 'HDFC'
  | 'SBI'
  | 'AXIS'
  | 'KOTAK'
  | 'INDUSIND'
  | 'PNB'
  | 'UNION'
  | 'BOB'
  | 'CANARA';

// ============================================================================
// INTERFACES
// ============================================================================

/** Beneficiary/Receiver details */
export interface BeneficiaryDetails {
  name: string;
  accountNumber?: string;
  bankName?: string;
  branchName?: string;
  ifscCode?: string;
  upiId?: string;
  email?: string;
  phone?: string;
  address?: string;
}

/** Payment record within a batch */
export interface PaymentRecord {
  id: string;
  payoutId: string;           // Reference to original payout
  referenceNumber: string;    // Payment reference number

  // Beneficiary
  beneficiary: BeneficiaryDetails;
  beneficiaryType: 'Customer' | 'Agent' | 'Reinsurer' | 'Vendor' | 'Other';

  // Payment details
  amount: number;
  currency: string;
  source: PaymentSource;

  // Status & dates
  status: PaymentRecordStatus;
  paymentDate?: string;
  processedDate?: string;

  // Transfer details (filled after processing)
  utrNumber?: string;
  transferDate?: string;
  companyTransferAccount?: string;
  proofDocument?: string;

  // Failure details
  failureReason?: string;
  failureCode?: string;
  retryCount: number;
  lastRetryDate?: string;

  // Comments
  comments?: string;

  // Audit
  createdBy: string;
  createdDate: string;
  modifiedBy?: string;
  modifiedDate?: string;
}

/** Payment batch containing multiple payment records */
export interface PaymentBatch {
  id: string;
  batchId: string;            // Display batch ID (e.g., B00501231)

  // Batch configuration
  paymentMethod: BatchPaymentMethod;
  houseBank: HouseBank;
  houseBankAccount: string;
  houseBankAccountName?: string;

  // Amounts
  totalAmount: number;
  currency: string;
  successAmount?: number;
  failedAmount?: number;

  // Record counts
  totalRecords: number;
  successRecords?: number;
  failedRecords?: number;
  pendingRecords?: number;

  // Status & priority
  status: PaymentBatchStatus;
  priority: BatchPriority;

  // Processing details
  createdBy: string;
  createdByName?: string;
  createdDate: string;
  submittedDate?: string;
  processedDate?: string;

  // Bank response
  bankReferenceId?: string;
  bankResponseDate?: string;
  bankResponseMessage?: string;

  // Hold/Cancel details
  holdReason?: string;
  cancelReason?: string;

  // Payment records
  records?: PaymentRecord[];

  // Audit
  modifiedBy?: string;
  modifiedDate?: string;
}

/** Payment batch summary for listing view */
export interface PaymentBatchSummary {
  id: string;
  batchId: string;
  paymentMethod: BatchPaymentMethod;
  houseBank: HouseBank;
  houseBankAccount: string;
  totalAmount: number;
  currency: string;
  totalRecords: number;
  status: PaymentBatchStatus;
  priority: BatchPriority;
  createdBy: string;
  createdByName?: string;
  createdDate: string;
  submittedDate?: string;
}

// ============================================================================
// FILTER & API TYPES
// ============================================================================

/** Filter parameters for batch listing */
export interface PaymentBatchFilters {
  status?: PaymentBatchStatus | 'ALL';
  paymentMethod?: BatchPaymentMethod;
  houseBank?: HouseBank;
  priority?: BatchPriority;
  createdBy?: string;
  dateFrom?: string;
  dateTo?: string;
  searchTerm?: string;
  page?: number;
  pageSize?: number;
}

/** Filter parameters for payment records within a batch */
export interface PaymentRecordFilters {
  status?: PaymentRecordStatus;
  source?: PaymentSource;
  beneficiaryType?: string;
  dateFrom?: string;
  dateTo?: string;
  searchTerm?: string;
}

/** Update payment record payload */
export interface UpdatePaymentRecordPayload {
  utrNumber?: string;
  transferDate?: string;
  companyTransferAccount?: string;
  proofDocument?: string;
  comments?: string;
  status?: PaymentRecordStatus;
}

/** Reinitiate payment payload */
export interface ReinitiatePaymentPayload {
  recordIds: string[];
  comments?: string;
}

/** Batch action payload (hold, cancel, etc.) */
export interface BatchActionPayload {
  batchId: string;
  action: 'HOLD' | 'RELEASE' | 'CANCEL' | 'RETRY_FAILED';
  reason?: string;
  comments?: string;
}

// ============================================================================
// RESPONSE TYPES
// ============================================================================

/** API response for batch list */
export interface PaymentBatchListResponse {
  batches: PaymentBatchSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
}

/** API response for batch detail */
export interface PaymentBatchDetailResponse {
  batch: PaymentBatch;
  records: PaymentRecord[];
}

// ============================================================================
// UI HELPER TYPES
// ============================================================================

/** Tab configuration for batch listing */
export interface BatchTab {
  id: PaymentBatchStatus | 'ALL';
  label: string;
  count?: number;
}

/** Category in batch detail sidebar */
export interface BatchCategory {
  id: string;
  name: string;
  icon: string;
  count: number;
  amount: number;
}
