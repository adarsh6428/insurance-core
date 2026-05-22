/**
 * Health Insurance Renewal — Constants
 */
import type { RenewalStepKey } from './types'

export const RENEWAL_STEPS: {
    key: RenewalStepKey
    label: string
    description: string
}[] = [
    {
        key: 'policy_summary',
        label: 'Policy Review',
        description: 'Review your current policy and changes',
    },
    {
        key: 'members_review',
        label: 'Members',
        description: 'Review and update insured members',
    },
    {
        key: 'coverage',
        label: 'Coverage & Add-ons',
        description: 'Customize your coverage',
    },
    {
        key: 'premium_review',
        label: 'Premium & Review',
        description: 'Compare premiums and review changes',
    },
    {
        key: 'payment',
        label: 'Payment',
        description: 'Complete renewal payment',
    },
]

export const RENEWAL_STEP_ORDER: RenewalStepKey[] = RENEWAL_STEPS.map(
    (s) => s.key
)

export const PLAN_TIER_OPTIONS: {
    value: string
    label: string
    description: string
}[] = [
    {
        value: 'BASE',
        label: 'Base',
        description: 'Essential coverage at affordable premium',
    },
    {
        value: 'SILVER',
        label: 'Silver',
        description: 'Enhanced coverage with added benefits',
    },
    {
        value: 'GOLD',
        label: 'Gold',
        description: 'Comprehensive coverage for families',
    },
    {
        value: 'PLATINUM',
        label: 'Platinum',
        description: 'Premium coverage with maximum benefits',
    },
]

export const SUM_INSURED_OPTIONS = [
    500000, 750000, 1000000, 1500000, 2000000, 2500000, 5000000,
]
