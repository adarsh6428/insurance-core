import React from 'react'
import { RHFDropdown } from '@/components/ui/form-inputs/rhf'

import { DEMO_CREATE_POLICY } from '../../constants/healthEndorsementCreate.constants'

const PLAN_TIER_ORDER = ['BASE', 'SILVER', 'GOLD', 'PLATINUM'] as const
const PLAN_TIERS = [
    { label: 'Base', value: 'BASE' },
    { label: 'Silver', value: 'SILVER' },
    { label: 'Gold', value: 'GOLD' },
    { label: 'Platinum', value: 'PLATINUM' },
]

const currentTier = DEMO_CREATE_POLICY.planTier
const currentRank = PLAN_TIER_ORDER.indexOf(
    currentTier as (typeof PLAN_TIER_ORDER)[number]
)
const currentLabel =
    PLAN_TIERS.find((t) => t.value === currentTier)?.label ?? 'Gold'

const TIER_BENEFITS: Record<string, string> = {
    BASE: 'Basic coverage with standard room, essential hospitalization, and standard network hospitals.',
    SILVER: 'Semi-private room, outpatient add-on eligibility, and wider hospital network.',
    GOLD: 'Private room, maternity coverage, day-care procedures, and priority TPA assistance.',
    PLATINUM:
        'Enhanced maternity coverage, global coverage, annual health check-up, and priority TPA assistance.',
}

export const PlanUpgradeForm: React.FC = () => {
    const upgradeOptions = PLAN_TIERS.filter((_, i) => i > currentRank)
    return (
        <div className="space-y-4">
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                Current plan:{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {currentLabel}
                </span>
                . Select a higher tier to upgrade.
            </p>
            <RHFDropdown
                name="newPlanTier"
                label="New Plan Tier"
                options={upgradeOptions}
                required
            />
            {upgradeOptions.map((t) => (
                <div
                    key={t.value}
                    className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs text-blue-700 dark:text-blue-400"
                >
                    <span className="font-semibold">{t.label}:</span>{' '}
                    {TIER_BENEFITS[t.value]}
                </div>
            ))}
        </div>
    )
}

export const PlanDowngradeForm: React.FC = () => {
    const downgradeOptions = PLAN_TIERS.filter((_, i) => i < currentRank)
    return (
        <div className="space-y-4">
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
                Current plan:{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {currentLabel}
                </span>
                . Select a lower tier to downgrade. Not allowed during active
                claims.
            </p>
            <RHFDropdown
                name="newPlanTier"
                label="New Plan Tier"
                options={downgradeOptions}
                required
            />
            <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg text-xs text-amber-700 dark:text-amber-400">
                Downgrade may result in loss of certain benefits including room
                category, maternity cover, and sub-limits.
            </div>
        </div>
    )
}
