/**
 * Motor Policy Detail — Types
 *
 * Tab union and status display config for the policy detail page.
 */
import type { MotorPolicyStatus } from '../types/motor.types'

// ============================================================================
// Tab Type
// ============================================================================

export type PolicyDetailTab =
    | 'overview'
    | 'vehicle'
    | 'coverage'
    | 'premium'
    | 'claims'
    | 'endorsements'
    | 'documents'
    | 'timeline'

// ============================================================================
// Policy Status Config
// ============================================================================

export const MOTOR_POLICY_STATUS_CONFIG: Record<
    MotorPolicyStatus,
    { label: string; color: string }
> = {
    INFORCE: {
        label: 'In Force',
        color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    },
    LAPSED: {
        label: 'Lapsed',
        color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    },
    CANCELLED: {
        label: 'Cancelled',
        color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    },
    EXPIRED: {
        label: 'Expired',
        color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    },
    PENDING_ISSUANCE: {
        label: 'Pending',
        color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
    SUSPENDED: {
        label: 'Suspended',
        color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    },
}
