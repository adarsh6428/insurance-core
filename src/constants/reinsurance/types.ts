/**
 * Reinsurance Type Constants - Dropdown options for type fields
 */
import type { LookupOption } from '@/types/reinsurance';

// ============================================================================
// BUSINESS & REINSURANCE TYPES
// ============================================================================

export const BUSINESS_TYPE_OPTIONS: LookupOption[] = [
  { value: 'domestic', label: 'Domestic' },
  { value: 'foreign', label: 'Foreign' },
];

export const REINSURANCE_TYPE_OPTIONS: LookupOption[] = [
  { value: 'inward', label: 'Inward' },
  { value: 'outward', label: 'Outward' },
];

export const REINSURANCE_METHOD_OPTIONS: LookupOption[] = [
  { value: 'runoff', label: 'Run-Off' },
  { value: 'cutoff', label: 'Clean Cut' },
];

// ============================================================================
// TREATY TYPES
// ============================================================================

export const TREATY_TYPE_OPTIONS: LookupOption[] = [
  { value: 'proportional', label: 'Proportional' },
  { value: 'non_proportional', label: 'Non-Proportional' },
];

export const PROPORTIONAL_TREATY_TYPE_OPTIONS: LookupOption[] = [
  { value: 'obligatory', label: 'Obligatory' },
  { value: 'quota_share', label: 'Quota Share' },
  { value: 'surplus', label: 'Surplus' },
  { value: 'market_surplus', label: 'Market Surplus' },
  { value: 'igt', label: 'Inter-Group Transfer (IGT)' },
  { value: 'pool', label: 'Pool' },
  { value: 'gross_retention', label: 'Gross Retention' },
  { value: 'fac_obligatory', label: 'Fac-Obligatory' },
];

export const NON_PROPORTIONAL_TREATY_TYPE_OPTIONS: LookupOption[] = [
  { value: 'risk_xl', label: 'Risk XL' },
  { value: 'catastrophe_xl', label: 'Catastrophe XL' },
  { value: 'risk_cum_catastrophe', label: 'Risk-cum-Catastrophe' },
  { value: 'umbrella', label: 'Umbrella' },
  { value: 'aad_cover', label: 'AAD Cover' },
  { value: 'stop_loss', label: 'Stop Loss' },
];

// ============================================================================
// ACCOUNTING TYPES
// ============================================================================

export const ACCOUNTING_SYSTEM_OPTIONS: LookupOption[] = [
  { value: 'clean_cut', label: 'Clean Cut' },
  { value: 'run_off', label: 'Run Off' },
  { value: 'portfolio_in_out', label: 'Portfolio In/Out' },
];

export const ACCOUNTING_BASIS_OPTIONS: LookupOption[] = [
  { value: 'risk_attachment', label: 'Risk Attachment' },
  { value: 'loss_occurring', label: 'Loss Occurring' },
  { value: 'claims_made', label: 'Claims Made' },
];

export const ACCOUNTING_PERIOD_TYPE_OPTIONS: LookupOption[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half_yearly', label: 'Half-Yearly' },
  { value: 'annual', label: 'Annual' },
];

// ============================================================================
// COMMISSION TYPES
// ============================================================================

export const COMMISSION_TYPE_OPTIONS: LookupOption[] = [
  { value: 'fixed', label: 'Fixed' },
  { value: 'sliding', label: 'Sliding Scale' },
  { value: 'provisional', label: 'Provisional' },
];

export const PROFIT_COMMISSION_METHOD_OPTIONS: LookupOption[] = [
  { value: 'flat_rate', label: 'Flat Rate' },
  { value: 'sliding_scale', label: 'Sliding Scale' },
  { value: 'three_year_average', label: 'Three Year Average' },
  { value: 'one_third_system', label: 'One Third System' },
];

// ============================================================================
// CESSION TYPES
// ============================================================================

export const CESSION_TYPE_OPTIONS: LookupOption[] = [
  { value: 'quota_share', label: 'Quota Share' },
  { value: 'first_surplus', label: 'First Surplus' },
  { value: 'second_surplus', label: 'Second Surplus' },
  { value: 'market_surplus', label: 'Market Surplus' },
  { value: 'fac_obligatory', label: 'Fac-Obligatory' },
  { value: 'facultative', label: 'Facultative' },
];

export const CESSION_BASIS_OPTIONS: LookupOption[] = [
  { value: 'si', label: 'Sum Insured (SI)' },
  { value: 'pml', label: 'PML' },
  { value: 'amount', label: 'Fixed Amount' },
];

export const RETENTION_TYPE_OPTIONS: LookupOption[] = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'amount', label: 'Fixed Amount' },
  { value: 'graded', label: 'Graded' },
];

// ============================================================================
// REINSURER / BROKER TYPES
// ============================================================================

export const REINSURER_TYPE_OPTIONS: LookupOption[] = [
  { value: 'IR', label: 'Indian Reinsurer' },
  { value: 'FRB', label: 'Foreign Reinsurance Branch' },
  { value: 'IIO', label: 'International Insurance Organisation' },
  { value: 'CBR', label: 'Cross Border Reinsurer' },
  { value: 'LLO', label: "Lloyd's of London" },
  { value: 'NLO', label: "Non-Lloyd's Reinsurer" },
]

export const REINSURER_SUBTYPE_OPTIONS: LookupOption[] = [
  { value: 'professional', label: 'Professional Reinsurer' },
  { value: 'captive', label: 'Captive Reinsurer' },
  { value: 'pool', label: 'Pool' },
];

export const ORGANIZATION_TYPE_OPTIONS: LookupOption[] = [
  { value: 'private', label: 'Private' },
  { value: 'public', label: 'Public' },
  { value: 'government', label: 'Government' },
  { value: 'mutual', label: 'Mutual' },
];

export const REINSURER_INVOLVEMENT_OPTIONS: LookupOption[] = [
  { value: 'treaty', label: 'Treaty' },
  { value: 'facultative', label: 'Facultative' },
  { value: 'retrocession', label: 'Retrocession' },
];

export const BROKER_TYPE_OPTIONS: LookupOption[] = [
  { value: 'direct', label: 'Direct' },
  { value: 'lloyd', label: "Lloyd's" },
  { value: 'intermediary', label: 'Intermediary' },
];

// ============================================================================
// XL TYPES
// ============================================================================

export const XL_TYPE_OPTIONS: LookupOption[] = [
  { value: 'risk', label: 'Risk XL' },
  { value: 'catastrophe', label: 'Catastrophe XL' },
  { value: 'risk_cum_catastrophe', label: 'Risk-cum-Catastrophe' },
  { value: 'stop_loss', label: 'Stop Loss' },
];

export const REINSTATEMENT_TYPE_OPTIONS: LookupOption[] = [
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
  { value: 'pro_rata', label: 'Pro-Rata' },
];

// ============================================================================
// COINSURANCE TYPES
// ============================================================================

export const COINSURANCE_CLAUSE_OPTIONS: LookupOption[] = [
  { value: 'none', label: 'None' },
  { value: 'flat', label: 'Flat Rate' },
  { value: 'slab_based', label: 'Slab-Based' },
];

// ============================================================================
// CLAIM TYPES
// ============================================================================

export const CAT_EVENT_TYPE_OPTIONS: LookupOption[] = [
  { value: 'earthquake', label: 'Earthquake' },
  { value: 'flood', label: 'Flood' },
  { value: 'cyclone', label: 'Cyclone' },
  { value: 'terrorism', label: 'Terrorism' },
  { value: 'riot', label: 'Riot' },
  { value: 'other', label: 'Other' },
];

export const ARRANGEMENT_TYPE_OPTIONS: LookupOption[] = [
  { value: 'quota_share', label: 'Quota Share' },
  { value: 'surplus', label: 'Surplus' },
  { value: 'xl', label: 'Excess of Loss' },
  { value: 'facultative', label: 'Facultative' },
];

// ============================================================================
// SETTLEMENT / PAYMENT TYPES
// ============================================================================

export const SETTLEMENT_TYPE_OPTIONS: LookupOption[] = [
  { value: 'payment', label: 'Payment' },
  { value: 'receipt', label: 'Receipt' },
];

export const PARTY_TYPE_OPTIONS: LookupOption[] = [
  { value: 'reinsurer', label: 'Reinsurer' },
  { value: 'broker', label: 'Broker' },
];

export const PAYMENT_MODE_OPTIONS: LookupOption[] = [
  { value: 'cheque', label: 'Cheque' },
  { value: 'rtgs', label: 'RTGS' },
  { value: 'neft', label: 'NEFT' },
  { value: 'wire', label: 'Wire Transfer' },
  { value: 'draft', label: 'Demand Draft' },
];

export const VOUCHER_TYPE_OPTIONS: LookupOption[] = [
  { value: 'JV', label: 'Journal Voucher' },
  { value: 'PV', label: 'Payment Voucher' },
  { value: 'RV', label: 'Receipt Voucher' },
  { value: 'CV', label: 'Contra Voucher' },
];

export const RECEIPT_TYPE_OPTIONS: LookupOption[] = [
  { value: 'premium', label: 'Premium' },
  { value: 'claim_recovery', label: 'Claim Recovery' },
  { value: 'commission_refund', label: 'Commission Refund' },
  { value: 'profit_commission', label: 'Profit Commission' },
  { value: 'other', label: 'Other' },
];

// ============================================================================
// PORTFOLIO TRANSFER TYPES
// ============================================================================

export const PORTFOLIO_TRANSFER_TYPE_OPTIONS: LookupOption[] = [
  { value: 'treaty_cancellation', label: 'Treaty Cancellation' },
  { value: 'treaty_inception', label: 'Treaty Inception' },
  { value: 'share_change', label: 'Share Change' },
  { value: 'withdrawal', label: 'Withdrawal' },
  { value: 'assumption', label: 'Assumption' },
];

// ============================================================================
// BORDEREAUX TYPES
// ============================================================================

export const BORDEREAUX_TYPE_OPTIONS: LookupOption[] = [
  { value: 'premium', label: 'Premium Bordereaux' },
  { value: 'claim', label: 'Claim Bordereaux' },
  { value: 'paid_claim', label: 'Paid Claim Bordereaux' },
  { value: 'outstanding', label: 'Outstanding Bordereaux' },
];

// ============================================================================
// TERRITORY / RISK TYPES
// ============================================================================

export const RISK_SEVERITY_OPTIONS: LookupOption[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'extreme', label: 'Extreme' },
];

export const RISK_CATEGORY_OPTIONS: LookupOption[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'earthquake_prone', label: 'Earthquake Prone' },
  { value: 'flood_prone', label: 'Flood Prone' },
  { value: 'cyclone_prone', label: 'Cyclone Prone' },
  { value: 'high_risk', label: 'High Risk' },
];

export const RISK_LEVEL_OPTIONS: LookupOption[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'very_high', label: 'Very High' },
];

// ============================================================================
// ECONOMIC / STABILITY TYPES
// ============================================================================

export const ECONOMIC_STATUS_OPTIONS: LookupOption[] = [
  { value: 'developed', label: 'Developed' },
  { value: 'developing', label: 'Developing' },
  { value: 'emerging', label: 'Emerging' },
];

export const CURRENCY_STABILITY_OPTIONS: LookupOption[] = [
  { value: 'stable', label: 'Stable' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'volatile', label: 'Volatile' },
];

export const POLITICAL_STABILITY_OPTIONS: LookupOption[] = [
  { value: 'stable', label: 'Stable' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'unstable', label: 'Unstable' },
];

// ============================================================================
// BANK / ACCOUNT TYPES
// ============================================================================

export const ACCOUNT_TYPE_OPTIONS: LookupOption[] = [
  { value: 'savings', label: 'Savings' },
  { value: 'current', label: 'Current' },
  { value: 'overdraft', label: 'Overdraft' },
];

export const CONTACT_TYPE_OPTIONS: LookupOption[] = [
  { value: 'primary', label: 'Primary' },
  { value: 'secondary', label: 'Secondary' },
  { value: 'billing', label: 'Billing' },
  { value: 'registered', label: 'Registered' },
];

export const EXCHANGE_RATE_TYPE_OPTIONS: LookupOption[] = [
  { value: 'buying', label: 'Buying' },
  { value: 'selling', label: 'Selling' },
  { value: 'mid', label: 'Mid Rate' },
];

// ============================================================================
// RI LIMIT TYPES
// ============================================================================

export const RI_LIMIT_TYPE_OPTIONS: LookupOption[] = [
  { value: 'automatic', label: 'Automatic' },
  { value: 'facultative', label: 'Facultative' },
];
