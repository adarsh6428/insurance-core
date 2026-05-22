/**
 * Reinsurance Status Constants
 */
import type { LookupOption } from '@/types/reinsurance';

// ============================================================================
// TREATY STATUS
// ============================================================================

export const TREATY_STATUS = {
  DRAFT: 'draft',
  PENDING_APPROVAL: 'pending_approval',
  APPROVED: 'approved',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
} as const;

export const TREATY_STATUS_OPTIONS: LookupOption[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending_approval', label: 'Pending Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
];

export const TREATY_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  draft: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300' },
  pending_approval: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300' },
  approved: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-300' },
  confirmed: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-300' },
  cancelled: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300' },
  expired: { bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-700 dark:text-gray-300' },
};

// ============================================================================
// CLAIM STATUS
// ============================================================================

export const CLAIM_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  SETTLED: 'settled',
  CLOSED: 'closed',
  REJECTED: 'rejected',
} as const;

export const CLAIM_STATUS_OPTIONS: LookupOption[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'settled', label: 'Settled' },
  { value: 'closed', label: 'Closed' },
  { value: 'rejected', label: 'Rejected' },
];

export const CLAIM_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  open: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-300' },
  in_progress: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300' },
  settled: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-300' },
  closed: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300' },
  rejected: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300' },
};

// ============================================================================
// ACCOUNTING STATUS
// ============================================================================

export const ACCOUNTING_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  APPROPRIATED: 'appropriated',
} as const;

export const ACCOUNTING_STATUS_OPTIONS: LookupOption[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'appropriated', label: 'Appropriated' },
];

export const ACCOUNTING_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  pending: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300' },
  in_progress: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300' },
  completed: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-300' },
  appropriated: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-700 dark:text-blue-300' },
};

// ============================================================================
// SETTLEMENT STATUS
// ============================================================================

export const SETTLEMENT_STATUS = {
  DRAFT: 'draft',
  PENDING: 'pending',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;

export const SETTLEMENT_STATUS_OPTIONS: LookupOption[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const SETTLEMENT_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  draft: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300' },
  pending: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300' },
  completed: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-300' },
  cancelled: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-300' },
};

// ============================================================================
// GL ENTRY STATUS
// ============================================================================

export const GL_ENTRY_STATUS = {
  DRAFT: 'draft',
  POSTED: 'posted',
  REVERSED: 'reversed',
} as const;

export const GL_ENTRY_STATUS_OPTIONS: LookupOption[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'posted', label: 'Posted' },
  { value: 'reversed', label: 'Reversed' },
];

// ============================================================================
// CAT EVENT STATUS
// ============================================================================

export const CAT_EVENT_STATUS = {
  OPEN: 'open',
  CONFIRMED: 'confirmed',
  CLOSED: 'closed',
} as const;

export const CAT_EVENT_STATUS_OPTIONS: LookupOption[] = [
  { value: 'open', label: 'Open' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'closed', label: 'Closed' },
];

// ============================================================================
// PLA / CLA STATUS
// ============================================================================

export const PLA_STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  ACKNOWLEDGED: 'acknowledged',
} as const;

export const PLA_STATUS_OPTIONS: LookupOption[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'acknowledged', label: 'Acknowledged' },
];

export const CLA_STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  RECOVERED: 'recovered',
} as const;

export const CLA_STATUS_OPTIONS: LookupOption[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'recovered', label: 'Recovered' },
];

// ============================================================================
// ACCOUNTING YEAR STATUS
// ============================================================================

export const ACCOUNTING_YEAR_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  CLOSED: 'closed',
} as const;

export const ACCOUNTING_YEAR_STATUS_OPTIONS: LookupOption[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'closed', label: 'Closed' },
];

// ============================================================================
// BORDEREAUX STATUS
// ============================================================================

export const BORDEREAUX_STATUS = {
  DRAFT: 'draft',
  GENERATED: 'generated',
  SENT: 'sent',
  ACKNOWLEDGED: 'acknowledged',
} as const;

export const BORDEREAUX_STATUS_OPTIONS: LookupOption[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'generated', label: 'Generated' },
  { value: 'sent', label: 'Sent' },
  { value: 'acknowledged', label: 'Acknowledged' },
];

// ============================================================================
// ACCOUNTING PERIOD STATUS
// ============================================================================

export const ACCOUNTING_PERIOD_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed',
  LOCKED: 'locked',
} as const;

export const ACCOUNTING_PERIOD_STATUS_OPTIONS: LookupOption[] = [
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
  { value: 'locked', label: 'Locked' },
];
