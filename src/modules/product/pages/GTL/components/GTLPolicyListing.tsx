/**
 * GTLPolicyListing
 *
 * Policy listing table for workspace "Policies" tab.
 * Mirrors GTLQuotationListing pattern.
 */
import { Search, FolderOpen } from 'lucide-react'
import React from 'react'

import { SectionLoader } from '@/components/ui'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import { useGTLPolicyListing } from '../hooks/useGTLPolicyListing'
import type { IGTLPolicyItem } from '../hooks/useGTLPolicyListing'

// ============================================================================
// Status Config
// ============================================================================

const POLICY_STATUS_COLORS: Record<string, string> = {
    INFORCE:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    EXPIRED:
        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    CANCELLED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    LAPSED: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    PENDING: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
}

const POLICY_STATUS_LABELS: Record<string, string> = {
    INFORCE: 'In Force',
    EXPIRED: 'Expired',
    CANCELLED: 'Cancelled',
    LAPSED: 'Lapsed',
    PENDING: 'Pending',
}

// ============================================================================
// Component
// ============================================================================

export const GTLPolicyListing: React.FC = () => {
    const { t } = useTranslation()
    const {
        policies,
        searchTerm,
        statusFilter,
        isLoading,
        handlePolicyClick,
        handleSearchChange,
        handleStatusFilterChange,
    } = useGTLPolicyListing()

    return (
        <div>
            {/* Search and Status Filter */}
            <div className="mb-6 flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={handleSearchChange}
                        placeholder={t(
                            'gtl.workspace.searchPolicies',
                            'Search by policy number or company...'
                        )}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400 text-sm transition-colors"
                    />
                </div>
                <select
                    value={statusFilter}
                    onChange={handleStatusFilterChange}
                    className="px-3 py-2 border rounded-lg bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-900 dark:text-gray-100 text-sm transition-colors"
                >
                    <option value="">
                        {t('gtl.workspace.allStatuses', 'All Statuses')}
                    </option>
                    {Object.entries(POLICY_STATUS_LABELS).map(
                        ([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        )
                    )}
                </select>
            </div>

            {/* Table / Loading / Empty */}
            {isLoading ? (
                <SectionLoader />
            ) : policies.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80">
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Policy Number
                                </th>
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Policyholder
                                </th>
                                <th className="px-4 py-3 text-center font-medium text-slate-500 dark:text-slate-400">
                                    Status
                                </th>
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Period
                                </th>
                                <th className="px-4 py-3 text-right font-medium text-slate-500 dark:text-slate-400">
                                    Lives
                                </th>
                                <th className="px-4 py-3 text-right font-medium text-slate-500 dark:text-slate-400">
                                    Premium
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {policies.map((policy) => {
                                const statusClass =
                                    POLICY_STATUS_COLORS[policy.status] ||
                                    POLICY_STATUS_COLORS.PENDING
                                const statusLabel =
                                    POLICY_STATUS_LABELS[policy.status] ||
                                    policy.status
                                return (
                                    <tr
                                        key={policy.policyId}
                                        className="cursor-pointer border-b border-slate-100 hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-700/30"
                                        onClick={() =>
                                            handlePolicyClick(policy)
                                        }
                                    >
                                        <td className="px-4 py-3 font-medium text-primary-600 dark:text-primary-400">
                                            {policy.policyNumber}
                                        </td>
                                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                            {policy.policyholderName}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span
                                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
                                            >
                                                {statusLabel}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 text-xs">
                                            {formatDate(policy.startDate)} -{' '}
                                            {formatDate(policy.endDate)}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                                            {policy.totalLives}
                                        </td>
                                        <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                            {formatCurrency(
                                                policy.totalPremium
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-20">
                    <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4 bg-gray-100 dark:bg-slate-800">
                        <FolderOpen className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
                        {t('gtl.workspace.noPolicies', 'No policies found')}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {t(
                            'gtl.workspace.noPoliciesHint',
                            'Issued GTL policies will appear here.'
                        )}
                    </p>
                </div>
            )}
        </div>
    )
}
