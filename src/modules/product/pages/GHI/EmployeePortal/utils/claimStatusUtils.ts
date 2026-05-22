/**
 * Claim status utility functions shared across EmployeePortal claim pages.
 */

const CLAIM_STATUS_CLASS_MAP: Record<string, string> = {
    SUBMITTED:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    UNDER_REVIEW:
        'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    DOCUMENTS_REQUESTED:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    PARTIALLY_APPROVED:
        'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    REJECTED:
        'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
    PAYMENT_INITIATED:
        'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
    SETTLED:
        'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
}

const DEFAULT_CLAIM_STATUS_CLASSES =
    'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'

export function getStatusBadgeClasses(status: string): string {
    return CLAIM_STATUS_CLASS_MAP[status] || DEFAULT_CLAIM_STATUS_CLASSES
}
