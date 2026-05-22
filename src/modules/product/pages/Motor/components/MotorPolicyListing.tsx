/**
 * Motor Policy Listing
 * Displays issued motor policies with filters and row-level actions.
 */

import { ClipboardEdit, Eye, RefreshCw, Search, Shield } from 'lucide-react'
import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { formatCurrency } from '@/constants/currency'
import { formatDate } from '@/utils/formatters'
import { PATHS } from '@/routes/paths'

import type {
    IMotorPolicySummary,
    MotorCoverageType,
    MotorPolicyStatus,
} from '../types/motor.types'
import { DEMO_POLICIES } from '../data/policyListingDemoData'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_BADGE_CLASSES: Record<MotorPolicyStatus, string> = {
    INFORCE:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    EXPIRED:
        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
    LAPSED: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    CANCELLED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    PENDING_ISSUANCE:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    SUSPENDED:
        'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
}

const STATUS_LABEL: Record<MotorPolicyStatus, string> = {
    INFORCE: 'In Force',
    EXPIRED: 'Expired',
    LAPSED: 'Lapsed',
    CANCELLED: 'Cancelled',
    PENDING_ISSUANCE: 'Pending Issuance',
    SUSPENDED: 'Suspended',
}

const COVERAGE_LABEL: Record<MotorCoverageType, string> = {
    PACKAGE: 'Comprehensive (Package)',
    BUNDLED: 'Bundled',
    LIABILITY: 'Third Party Only',
    SAOD: 'Standalone OD',
}

// ─── Component ────────────────────────────────────────────────────────────────

export const MotorPolicyListing: React.FC = () => {
    const navigate = useNavigate()
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState<MotorPolicyStatus | ''>('')
    const [coverageFilter, setCoverageFilter] = useState<
        MotorCoverageType | ''
    >('')

    const filtered = useMemo(() => {
        const searchLower = search.toLowerCase()
        return DEMO_POLICIES.filter((policy) => {
            const matchesStatus =
                statusFilter === '' || policy.policyStatus === statusFilter
            const matchesCoverage =
                coverageFilter === '' || policy.coverageType === coverageFilter
            const matchesSearch =
                search === '' ||
                policy.policyNumber.toLowerCase().includes(searchLower) ||
                policy.registrationNumber.toLowerCase().includes(searchLower) ||
                policy.policyHolderName.toLowerCase().includes(searchLower) ||
                `${policy.make} ${policy.model}`
                    .toLowerCase()
                    .includes(searchLower)
            return matchesStatus && matchesCoverage && matchesSearch
        })
    }, [search, statusFilter, coverageFilter])

    const canRenew = (policy: IMotorPolicySummary) =>
        policy.policyStatus === 'EXPIRED' || policy.renewalDue

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by policy no., reg. no., or policyholder…"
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
                            e.target.value as MotorPolicyStatus | ''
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
                    <option value="PENDING_ISSUANCE">Pending Issuance</option>
                </select>
                <select
                    value={coverageFilter}
                    onChange={(e) =>
                        setCoverageFilter(
                            e.target.value as MotorCoverageType | ''
                        )
                    }
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700
                               bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100
                               focus:outline-none focus:ring-2 focus:ring-primary-500/30
                               focus:border-primary-500 transition-colors"
                >
                    <option value="">All Coverage Types</option>
                    <option value="PACKAGE">Comprehensive (Package)</option>
                    <option value="BUNDLED">Bundled</option>
                    <option value="LIABILITY">Third Party Only</option>
                    <option value="SAOD">Standalone OD</option>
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
                                Vehicle
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Policy Holder
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                Coverage
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                                IDV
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
                                    colSpan={8}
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
                                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                            {policy.policyNumber}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-col gap-1">
                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 w-fit">
                                                {policy.registrationNumber}
                                            </span>
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                {policy.make} {policy.model}{' '}
                                                {policy.variant} ({policy.year})
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-sm text-slate-700 dark:text-slate-300">
                                            {policy.policyHolderName}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {
                                                COVERAGE_LABEL[
                                                    policy.coverageType
                                                ]
                                            }
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {policy.idv > 0
                                                ? formatCurrency(policy.idv)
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
                                                        `/product/motor/policy/${policy.policyId}`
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
                                                        `/product/motor/policy/${policy.policyId}/endorse`
                                                    )
                                                }
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600
                                                           hover:bg-amber-50 dark:hover:bg-amber-900/20
                                                           dark:text-slate-400 dark:hover:text-amber-400
                                                           transition-colors"
                                            >
                                                <ClipboardEdit className="w-4 h-4" />
                                            </button>
                                            {canRenew(policy) && (
                                                <button
                                                    type="button"
                                                    title="Renew Policy"
                                                    onClick={() =>
                                                        navigate(
                                                            `${PATHS.PRODUCT.MOTOR_RENEWAL_WIZARD}?policyId=${policy.policyId}&vehicleReg=${encodeURIComponent(policy.registrationNumber)}`
                                                        )
                                                    }
                                                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600
                                                               hover:bg-emerald-50 dark:hover:bg-emerald-900/20
                                                               dark:text-slate-400 dark:hover:text-emerald-400
                                                               transition-colors"
                                                >
                                                    <RefreshCw className="w-4 h-4" />
                                                </button>
                                            )}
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
                    Showing {filtered.length} of {DEMO_POLICIES.length} policies
                </p>
            )}
        </div>
    )
}
