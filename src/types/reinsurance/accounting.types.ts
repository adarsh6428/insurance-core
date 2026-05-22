/**
 * Reinsurance Accounting Types - Accounting and settlement type definitions
 */
import type {
  RiBaseEntity,
  AccountingStatus,
  SettlementStatus,
  GlEntryStatus,
} from './common.types';

// ============================================================================
// REINSURER ACCOUNT (for Proportional)
// ============================================================================

export interface ReinsurerAccount {
  id: string;
  reinsurerId: string;
  reinsurerName: string;
  brokerId?: string;
  brokerName?: string;
  sharePercentage: number;
  grossPremium: number;
  cededPremium: number;
  commission: number;
  brokerage: number;
  taxes: number;
  claims: number;
  portfolioIn?: number;
  portfolioOut?: number;
  profitCommission?: number;
  netBalance: number;
  currency: string;
}

// ============================================================================
// PROPORTIONAL TREATY ACCOUNTING
// ============================================================================

export interface ProportionalTreatyAccounting extends RiBaseEntity {
  treatyId: string;
  treatyCode: string;
  treatyName: string;
  financialYearId: string;
  financialYear: string;
  accountingPeriodId: string;
  accountingFromDate: string;
  accountingToDate: string;
  status: AccountingStatus;
  grossPremium: number;
  cededPremium: number;
  commission: number;
  brokerage: number;
  taxes: number;
  claims: number;
  portfolioIn: number;
  portfolioOut: number;
  profitCommission: number;
  netBalance: number;
  currency: string;
  reinsurerAccounts: ReinsurerAccount[];
  processedAt?: string;
  appropriatedAt?: string;
}

// ============================================================================
// LAYER ACCOUNT (for Non-Proportional)
// ============================================================================

export interface LayerReinsurerAccount {
  id: string;
  reinsurerId: string;
  reinsurerName: string;
  brokerId?: string;
  brokerName?: string;
  sharePercentage: number;
  depositPremium: number;
  adjustmentPremium: number;
  reinstatementPremium: number;
  claims: number;
  netBalance: number;
  currency: string;
}

export interface LayerAccount {
  id: string;
  layerNumber: number;
  deductible: number;
  coverLimit: number;
  depositPremium: number;
  adjustmentPremium: number;
  reinstatementPremium: number;
  claims: number;
  netBalance: number;
  currency: string;
  reinsurerAccounts: LayerReinsurerAccount[];
}

// ============================================================================
// NON-PROPORTIONAL TREATY ACCOUNTING
// ============================================================================

export interface NonProportionalTreatyAccounting extends RiBaseEntity {
  treatyId: string;
  treatyCode: string;
  treatyName: string;
  financialYearId: string;
  financialYear: string;
  accountingPeriodId: string;
  accountingFromDate: string;
  accountingToDate: string;
  status: AccountingStatus;
  totalDepositPremium: number;
  totalAdjustmentPremium: number;
  totalReinstatementPremium: number;
  totalClaims: number;
  netBalance: number;
  currency: string;
  layerAccounts: LayerAccount[];
  processedAt?: string;
  appropriatedAt?: string;
}

// ============================================================================
// SETTLEMENT
// ============================================================================

export type SettlementType = 'payment' | 'receipt';
export type PartyType = 'reinsurer' | 'broker';
export type PaymentMode = 'cheque' | 'rtgs' | 'neft' | 'wire' | 'draft';

export interface SettlementDetail {
  id: string;
  treatyId: string;
  treatyName: string;
  accountingPeriodId: string;
  periodDescription: string;
  amount: number;
  currency: string;
}

export interface Settlement extends RiBaseEntity {
  settlementNumber: string;
  settlementType: SettlementType;
  partyType: PartyType;
  partyId: string;
  partyName: string;
  financialYearId: string;
  financialYear: string;
  settlementDate: string;
  valueDate: string;
  amount: number;
  currency: string;
  exchangeRate: number;
  localAmount: number;
  localCurrency: string;
  paymentMode: PaymentMode;
  referenceNumber?: string;
  bankAccountId?: string;
  bankName?: string;
  accountNumber?: string;
  status: SettlementStatus;
  remarks?: string;
  settlementDetails: SettlementDetail[];
}

// ============================================================================
// GL ENTRY
// ============================================================================

export type VoucherType = 'JV' | 'PV' | 'RV' | 'CV';

export interface GlLineItem {
  id: string;
  glEntryId: string;
  lineNumber: number;
  accountCode: string;
  accountName: string;
  subAccountCode?: string;
  subAccountName?: string;
  debitAmount: number;
  creditAmount: number;
  currency: string;
  narration?: string;
  reinsurerId?: string;
  reinsurerName?: string;
  brokerId?: string;
  brokerName?: string;
}

export interface GlEntry extends RiBaseEntity {
  voucherNumber: string;
  voucherDate: string;
  voucherType: VoucherType;
  financialYearId: string;
  financialYear: string;
  accountingPeriodId: string;
  description: string;
  referenceNumber?: string;
  referenceDate?: string;
  treatyId?: string;
  treatyName?: string;
  status: GlEntryStatus;
  totalDebit: number;
  totalCredit: number;
  lineItems: GlLineItem[];
  postedAt?: string;
  postedBy?: string;
  reversedAt?: string;
  reversedBy?: string;
  reversalVoucherNumber?: string;
}

// ============================================================================
// PORTFOLIO TRANSFER
// ============================================================================

export type PortfolioTransferType =
  | 'treaty_cancellation'
  | 'treaty_inception'
  | 'share_change'
  | 'withdrawal'
  | 'assumption';

export type PortfolioTransferStatus = 'draft' | 'pending' | 'completed' | 'cancelled';

export interface PortfolioTransferDetail {
  id: string;
  reinsurerId: string;
  reinsurerName: string;
  sharePercentage: number;
  unearnedPremiumReserve: number;
  outstandingLossReserve: number;
  ibnrReserve: number;
  totalAmount: number;
  currency: string;
}

export interface PortfolioTransfer extends RiBaseEntity {
  transferNumber: string;
  transferType: PortfolioTransferType;
  outgoingTreatyId?: string;
  outgoingTreatyName?: string;
  incomingTreatyId?: string;
  incomingTreatyName?: string;
  financialYearId: string;
  financialYear: string;
  effectiveDate: string;
  status: PortfolioTransferStatus;
  unearnedPremiumReserve: number;
  outstandingLossReserve: number;
  ibnrReserve: number;
  totalTransferAmount: number;
  currency: string;
  remarks?: string;
  transferDetails: PortfolioTransferDetail[];
}

// ============================================================================
// MDP BOOKING (Minimum Deposit Premium)
// ============================================================================

export type MdpStatus = 'pending' | 'booked' | 'paid' | 'overdue';

export interface MdpReinsurerBreakdown {
  id: string;
  reinsurerId: string;
  reinsurerName: string;
  sharePercentage: number;
  installmentAmount: number;
  bookedAmount: number;
  paidAmount: number;
  currency: string;
  status: MdpStatus;
}

export interface MdpBooking extends RiBaseEntity {
  treatyId: string;
  treatyCode: string;
  treatyName: string;
  financialYearId: string;
  financialYear: string;
  layerNumber: number;
  installmentNumber: number;
  installmentAmount: number;
  installmentPercentage: number;
  dueDate: string;
  status: MdpStatus;
  bookedDate?: string;
  bookedAmount?: number;
  voucherNumber?: string;
  paidDate?: string;
  paidAmount?: number;
  currency: string;
  reinsurerBreakdown: MdpReinsurerBreakdown[];
}

// ============================================================================
// TREATY PROFIT COMMISSION CALCULATION
// ============================================================================

export type ProfitCommissionStatus = 'draft' | 'calculated' | 'confirmed' | 'paid';

export interface PcReinsurerBreakdown {
  id: string;
  reinsurerId: string;
  reinsurerName: string;
  sharePercentage: number;
  profitCommissionAmount: number;
  currency: string;
}

export interface TreatyProfitCommissionCalculation extends RiBaseEntity {
  treatyId: string;
  treatyCode: string;
  treatyName: string;
  financialYearId: string;
  financialYear: string;
  calculationMethod: string;
  status: ProfitCommissionStatus;
  grossPremium: number;
  netPremium: number;
  claims: number;
  commission: number;
  managementExpense: number;
  portfolioReserve: number;
  lossCarryForward: number;
  profitBeforeCommission: number;
  profitCommissionRate: number;
  profitCommissionAmount: number;
  currency: string;
  reinsurerBreakdown: PcReinsurerBreakdown[];
  calculatedAt?: string;
  calculatedBy?: string;
  confirmedAt?: string;
  confirmedBy?: string;
}

// ============================================================================
// SLIDING SCALE COMMISSION CALCULATION
// ============================================================================

export type SscStatus = 'draft' | 'calculated' | 'confirmed' | 'adjusted';

export interface SscReinsurerBreakdown {
  id: string;
  reinsurerId: string;
  reinsurerName: string;
  sharePercentage: number;
  provisionalCommission: number;
  actualCommission: number;
  adjustment: number;
  currency: string;
}

export interface SlidingScaleCommissionCalculation extends RiBaseEntity {
  treatyId: string;
  treatyCode: string;
  treatyName: string;
  financialYearId: string;
  financialYear: string;
  status: SscStatus;
  earnedPremium: number;
  incurredLoss: number;
  lossRatio: number;
  provisionalCommissionRate: number;
  provisionalCommission: number;
  actualCommissionRate: number;
  actualCommission: number;
  adjustmentAmount: number;
  currency: string;
  reinsurerBreakdown: SscReinsurerBreakdown[];
  calculatedAt?: string;
  calculatedBy?: string;
  confirmedAt?: string;
  confirmedBy?: string;
}

// ============================================================================
// STATEMENT OF ACCOUNT
// ============================================================================

export type StatementStatus = 'draft' | 'sent' | 'confirmed' | 'disputed';

export interface StatementTransaction {
  id: string;
  transactionDate: string;
  transactionType: string;
  description: string;
  referenceNumber?: string;
  debitAmount: number;
  creditAmount: number;
  balance: number;
  currency: string;
}

export interface StatementOfAccount extends RiBaseEntity {
  statementNumber: string;
  partyType: PartyType;
  partyId: string;
  partyName: string;
  financialYearId: string;
  financialYear: string;
  periodFrom: string;
  periodTo: string;
  openingBalance: number;
  totalDebits: number;
  totalCredits: number;
  closingBalance: number;
  currency: string;
  status: StatementStatus;
  transactions: StatementTransaction[];
  generatedAt?: string;
  generatedBy?: string;
  sentAt?: string;
  confirmedAt?: string;
  disputeRemarks?: string;
}

// ============================================================================
// CASH CALL
// ============================================================================

export type CashCallStatus = 'draft' | 'sent' | 'partially_received' | 'received' | 'cancelled';

export interface CashCallRecipient {
  id: string;
  reinsurerId: string;
  reinsurerName: string;
  sharePercentage: number;
  callAmount: number;
  receivedAmount: number;
  currency: string;
  status: CashCallStatus;
  receivedDate?: string;
}

export interface CashCall extends RiBaseEntity {
  cashCallNumber: string;
  treatyId: string;
  treatyName: string;
  claimId?: string;
  claimNumber?: string;
  financialYearId: string;
  financialYear: string;
  callDate: string;
  dueDate: string;
  callAmount: number;
  receivedAmount: number;
  currency: string;
  status: CashCallStatus;
  remarks?: string;
  recipients: CashCallRecipient[];
}

// ============================================================================
// RECEIPT
// ============================================================================

export type ReceiptStatus = 'draft' | 'pending' | 'received' | 'cancelled';
export type ReceiptType = 'premium' | 'claim_recovery' | 'commission_refund' | 'profit_commission' | 'other';

export interface RiReceipt extends RiBaseEntity {
  receiptNumber: string;
  receiptType: ReceiptType;
  partyType: PartyType;
  partyId: string;
  partyName: string;
  treatyId?: string;
  treatyName?: string;
  financialYearId: string;
  financialYear: string;
  receiptDate: string;
  valueDate: string;
  amount: number;
  currency: string;
  exchangeRate: number;
  localAmount: number;
  localCurrency: string;
  paymentMode: PaymentMode;
  referenceNumber?: string;
  bankAccountId?: string;
  bankName?: string;
  status: ReceiptStatus;
  remarks?: string;
}

// ============================================================================
// SECTION-WISE ACCOUNTING
// ============================================================================

export interface SectionAccountingMapping extends RiBaseEntity {
  treatyId: string;
  treatyName: string;
  departmentId: string;
  departmentName: string;
  productId: string;
  productName: string;
  sectionCode: string;
  sectionName: string;
  accountCode: string;
  accountName: string;
  subAccountCode?: string;
  subAccountName?: string;
  isActive: boolean;
}
