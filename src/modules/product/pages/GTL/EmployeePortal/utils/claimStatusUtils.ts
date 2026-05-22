/**
 * GTL claim status utility functions shared across EmployeePortal claim pages.
 * Maps death benefit claim statuses to Tailwind badge classes.
 */

const GTL_CLAIM_STATUS_CLASS_MAP: Record<string, string> = {
    FILED: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    UNDER_REVIEW:
        'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    INVESTIGATION:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    PAID: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    DENIED: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
}

const DEFAULT_GTL_CLAIM_STATUS_CLASSES =
    'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'

export function getGTLStatusBadgeClasses(status: string): string {
    return (
        GTL_CLAIM_STATUS_CLASS_MAP[status] || DEFAULT_GTL_CLAIM_STATUS_CLASSES
    )
}

/** Alias for convenience in components */
export const getStatusBadgeClasses = getGTLStatusBadgeClasses

export const GTL_CLAIM_STATUS_LABELS: Record<string, string> = {
    FILED: 'Filed',
    UNDER_REVIEW: 'Under Review',
    INVESTIGATION: 'Investigation',
    APPROVED: 'Approved',
    PAID: 'Paid',
    DENIED: 'Denied',
}

export const GTL_CLAIM_TYPE_LABELS: Record<string, string> = {
    DEATH: 'Death',
    ADB: 'Accidental Death',
    CI: 'Critical Illness',
    ATPD: 'Total Disability',
}
