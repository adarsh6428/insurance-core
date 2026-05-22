export type HealthPolicyDetailTab =
    | 'overview'
    | 'members'
    | 'coverage'
    | 'premium'
    | 'claims'
    | 'endorsements'
    | 'documents'
    | 'timeline'
    | 'accounting'
    | 'receipts'
    | 'payouts'

// Status config for badges
export const HEALTH_POLICY_STATUS_CONFIG = {
    INFORCE: {
        label: 'In Force',
        color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    EXPIRED: {
        label: 'Expired',
        color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
    },
    LAPSED: {
        label: 'Lapsed',
        color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    CANCELLED: {
        label: 'Cancelled',
        color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
    PENDING_ISSUANCE: {
        label: 'Pending Issuance',
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
    FREE_LOOK: {
        label: 'Free Look',
        color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    },
} as const
