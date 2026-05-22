/**
 * Health Policy Listing
 * Displays issued health policies with filters and row-level actions.
 */

import { ClipboardEdit, ClipboardList, Eye, Search, Shield } from 'lucide-react'
import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { formatCurrency } from '@/constants/currency'
import { formatDate } from '@/utils/formatters'

import type {
    IHealthPolicySummary,
    HealthPolicyStatus,
    HealthPlanType,
    HealthPlanTier,
} from '../types/health.types'
import { DEMO_HEALTH_POLICIES } from '../data/policyListingDemoData'
import { DEMO_HEALTH_ENDORSEMENTS } from '../Endorsements/constants/endorsement.constants'

// Count endorsements per policy number for badge display
const ENDORSEMENT_COUNT_MAP = DEMO_HEALTH_ENDORSEMENTS.reduce<
    Record<string, number>
>((acc, e) => {
    acc[e.policyNumber] = (acc[e.policyNumber] ?? 0) + 1
    return acc
}, {})

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_BADGE_CLASSES: Record<HealthPolicyStatus, string> = {
    INFORCE:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    EXPIRED:
        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
    LAPSED: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    CANCELLED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    PENDING_ISSUANCE:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    FREE_LOOK:
        'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
}

const STATUS_LABEL: Record<HealthPolicyStatus, string> = {
    INFORCE: 'In Force',
    EXPIRED: 'Expired',
    LAPSED: 'Lapsed',
    CANCELLED: 'Cancelled',
    PENDING_ISSUANCE: 'Pending Issuance',
    FREE_LOOK: 'Free Look',
}

const PLAN_TYPE_LABEL: Record<HealthPlanType, string> = {
    INDIVIDUAL: 'Individual',
    FAMILY_FLOATER: 'Family Floater',
    MULTI_INDIVIDUAL: 'Multi Individual',
}

const PLAN_TIER_LABEL: Record<HealthPlanTier, string> = {
    BASE: 'Base',
    SILVER: 'Silver',
    GOLD: 'Gold',
    PLATINUM: 'Platinum',
}

// ─── Component ────────────────────────────────────────────────────────────────

export const HealthPolicyListing: React.FC = () => {
    const navigate = useNavigate()
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState<HealthPolicyStatus | ''>(
        ''
    )
    const [planTypeFilter, setPlanTypeFilter] = useState<HealthPlanType | ''>(
        ''
    )
    const [planTierFilter, setPlanTierFilter] = useState<HealthPlanTier | ''>(
        ''
    )

    const filtered = useMemo(() => {
        const searchLower = search.toLowerCase()
        return DEMO_HEALTH_POLICIES.filter((policy) => {
            const matchesStatus =
                statusFilter === '' || policy.policyStatus === statusFilter
            const matchesPlanType =
                planTypeFilter === '' || policy.planType === planTypeFilter
            const matchesPlanTier =
                planTierFilter === '' || policy.planTier === planTierFilter
            const matchesSearch =
                search === '' ||
                policy.policyNumber.toLowerCase().includes(searchLower) ||
                policy.policyHolderName.toLowerCase().includes(searchLower) ||
                policy.planName.toLowerCase().includes(searchLower)
            return (
                matchesStatus &&
                matchesPlanType &&
                matchesPlanTier &&
                matchesSearch
            )
        })
    }, [search, statusFilter, planTypeFilter, planTierFilter])

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by policy no., policyholder, or plan…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200
                                   dark:border-slate-700 bg-white dark:bg-slate-800
                                   text-slate-900 dark:text-slate-100
                                   placeholder:text-slate-400 dark:placeholder:text-slate-500
                                   focus:outline-none focus:ring-2 focus:ring-primary-500/30
                                   focus:border-primary-500 transition-colors"
                    />
                </div>
                <select
                    value={statusFilter}
                    onChange={(e) =>
                        setStatusFilter(
                            e.target.value as HealthPolicyStatus | ''
                        )
                    }
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700
                               bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100
                               focus:outline-none focus:ring-2 focus:ring-primary-500/30
                               focus:border-primary-500 transition-colors"
                >
                    <option value="">All Statuses</option>
                    <option value="INFORCE">In Force</option>
                    <option value="EXPIRED">Expired</option>
                    <option value="LAPSED">Lapsed</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="PENDING_ISSUANCE">Pending</option>
                    <option value="FREE_LOOK">Free Look</option>
                </select>
                <select
                    value={planTypeFilter}
                    onChange={(e) =>
                        setPlanTypeFilter(e.target.value as HealthPlanType | '')
                    }
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700
                               bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100
                               focus:outline-none focus:ring-2 focus:ring-primary-500/30
                               focus:border-primary-500 transition-colors"
                >
                    <option value="">All Plan Types</option>
                    <option value="INDIVIDUAL">Individual</option>
                    <option value="FAMILY_FLOATER">Family Floater</option>
                    <option value="MULTI_INDIVIDUAL">Multi Individual</option>
                </select>
                <select
                    value={planTierFilter}
                    onChange={(e) =>
                        setPlanTierFilter(e.target.value as HealthPlanTier | '')
                    }
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700
                               bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100
                               focus:outline-none focus:ring-2 focus:ring-primary-500/30
                               focus:border-primary-500 transition-colors"
                >
                    <option value="">All Tiers</option>
                    <option value="BASE">Base</option>
                    <option value="SILVER">Silver</option>
                    <option value="GOLD">Gold</option>
                    <option value="PLATINUM">Platinum</option>
                </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Policy No.
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Policy Holder
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Plan
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Members
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Sum Insured
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Premium
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Status
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Expiry
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filtered.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={9}
                                    className="px-4 py-16 text-center"
                                >
                                    <div className="flex flex-col items-center gap-2 text-slate-400 dark:text-slate-500">
                                        <Shield className="w-10 h-10" />
                                        <p className="text-sm font-medium">
                                            No policies found
                                        </p>
                                        <p className="text-xs">
                                            Try adjusting your filters or search
                                            query
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            filtered.map((policy) => (
                                <tr
                                    key={policy.policyId}
                                    className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                >
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                                {policy.policyNumber}
                                            </span>
                                            {(ENDORSEMENT_COUNT_MAP[
                                                policy.policyNumber
                                            ] ?? 0) > 0 && (
                                                <span
                                                    className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                                                    title="Endorsements"
                                                >
                                                    <ClipboardList className="w-2.5 h-2.5" />
                                                    {
                                                        ENDORSEMENT_COUNT_MAP[
                                                            policy.policyNumber
                                                        ]
                                                    }
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-sm text-slate-700 dark:text-slate-300">
                                            {policy.policyHolderName}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-sm text-slate-700 dark:text-slate-300">
                                                {policy.planName}
                                            </span>
                                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                                {
                                                    PLAN_TYPE_LABEL[
                                                        policy.planType
                                                    ]
                                                }
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                {policy.memberCount}{' '}
                                                {policy.memberCount === 1
                                                    ? 'Member'
                                                    : 'Members'}
                                            </span>
                                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                                {policy.members}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {policy.sumInsured > 0
                                                ? formatCurrency(
                                                      policy.sumInsured
                                                  )
                                                : '—'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {policy.totalPremium > 0
                                                ? formatCurrency(
                                                      policy.totalPremium
                                                  )
                                                : '—'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE_CLASSES[policy.policyStatus]}`}
                                        >
                                            {STATUS_LABEL[policy.policyStatus]}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {formatDate(policy.policyEndDate)}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-1">
                                            <button
                                                type="button"
                                                title="View Policy"
                                                onClick={() =>
                                                    navigate(
                                                        `/product/health-ins/policy/${policy.policyId}`
                                                    )
                                                }
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-primary-600
                                                           hover:bg-primary-50 dark:hover:bg-primary-900/20
                                                           dark:text-slate-400 dark:hover:text-primary-400
                                                           transition-colors"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </button>
                                            <button
                                                type="button"
                                                title="Endorse Policy"
                                                onClick={() =>
                                                    navigate(
                                                        `/product/health-ins/endorsement/new/${policy.policyId}`
                                                    )
                                                }
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600
                                                           hover:bg-amber-50 dark:hover:bg-amber-900/20
                                                           dark:text-slate-400 dark:hover:text-amber-400
                                                           transition-colors"
                                            >
                                                <ClipboardEdit className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Count */}
            {filtered.length > 0 && (
                <p className="text-xs text-slate-400 dark:text-slate-500 text-right">
                    Showing {filtered.length} of {DEMO_HEALTH_POLICIES.length}{' '}
                    policies
                </p>
            )}
        </div>
    )
}
