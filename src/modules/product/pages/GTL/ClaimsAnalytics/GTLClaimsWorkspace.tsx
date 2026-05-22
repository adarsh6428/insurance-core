/**
 * GTLClaimsWorkspace
 *
 * Death claims listing workspace with quick stats, search/filter,
 * and claims table. Entry point for GTL claims management.
 */
import {
    FileText,
    Plus,
    Search,
    Filter,
    ChevronDown,
    ChevronUp,
    AlertCircle,
} from 'lucide-react'
import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { overridable } from '@/lib/overridable'
import { useTranslation } from '@/context/LanguageContext'

import { MOCK_GTL_CLAIMS } from './data/mockClaimsData'
import type { IClaimRow } from './data/mockClaimsData'
import { formatCurrencyShort } from './utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

type ISortField = 'claimedAmount' | 'age' | 'submittedDate' | 'status'

const STATUS_COLORS: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    SETTLED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    APPROVED:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    DENIED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    OUTSTANDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    UNDER_REVIEW:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    INVESTIGATION:
        'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
}

// ============================================================================
// Quick stat card
// ============================================================================

const QuickStat: React.FC<{
    label: string
    value: string | number
    color: string
}> = ({ label, value, color }) => (
    <div
        className={`rounded-lg border-l-4 ${color} bg-white p-3 shadow-sm dark:bg-slate-800`}
    >
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
            {value}
        </p>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const GTLClaimsWorkspace = overridable('GTLClaimsWorkspace', () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [sortField, setSortField] = useState<ISortField>('submittedDate')
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

    // Demo data — will be replaced with API data
    const claims: IClaimRow[] = MOCK_GTL_CLAIMS

    const filteredClaims = useMemo(() => {
        let result = [...claims]
        if (searchQuery) {
            const q = searchQuery.toLowerCase()
            result = result.filter(
                (c) =>
                    c.claimId.toLowerCase().includes(q) ||
                    c.memberName.toLowerCase().includes(q)
            )
        }
        if (statusFilter) {
            result = result.filter((c) => c.status === statusFilter)
        }
        result.sort((a, b) => {
            const aVal = a[sortField]
            const bVal = b[sortField]
            if (aVal < bVal) return sortDir === 'asc' ? -1 : 1
            if (aVal > bVal) return sortDir === 'asc' ? 1 : -1
            return 0
        })
        return result
    }, [claims, searchQuery, statusFilter, sortField, sortDir])

    const handleSort = (field: ISortField) => {
        if (field === sortField) {
            setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        } else {
            setSortField(field)
            setSortDir('desc')
        }
    }

    const totalClaimed = claims.reduce((s, c) => s + c.claimedAmount, 0)
    const paidCount = claims.filter(
        (c) => c.status === 'PAID' || c.status === 'SETTLED'
    ).length
    const pendingCount = claims.filter(
        (c) => c.status === 'OUTSTANDING' || c.status === 'UNDER_REVIEW'
    ).length

    return (
        <ErrorBoundary label="GTL Claims Workspace">
            <div className="min-h-screen bg-gray-50 p-4 dark:bg-slate-900 sm:p-6 lg:p-8">
                {/* Header */}
                <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                            {t(
                                'gtl.claims.workspace.title',
                                'GTL Claims Workspace'
                            )}
                        </h1>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'gtl.claims.workspace.subtitle',
                                'Manage death benefit claims'
                            )}
                        </p>
                    </div>
                    <Button
                        variant="primary"
                        icon={<Plus />}
                        onClick={() => navigate('/product/gtl/claims/new')}
                    >
                        {t('gtl.claims.intimateBtn', 'Intimate Claim')}
                    </Button>
                </div>

                {/* Quick Stats */}
                <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                    <QuickStat
                        label={t('gtl.claims.totalClaims', 'Total Claims')}
                        value={claims.length}
                        color="border-l-blue-500"
                    />
                    <QuickStat
                        label={t('gtl.claims.totalClaimed', 'Total Claimed')}
                        value={formatCurrencyShort(totalClaimed)}
                        color="border-l-amber-500"
                    />
                    <QuickStat
                        label={t('gtl.claims.paid', 'Paid / Settled')}
                        value={paidCount}
                        color="border-l-emerald-500"
                    />
                    <QuickStat
                        label={t('gtl.claims.pending', 'Pending')}
                        value={pendingCount}
                        color="border-l-rose-500"
                    />
                </div>

                {/* Search & Filter */}
                <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder={t(
                                'gtl.claims.searchPlaceholder',
                                'Search by claim ID or member name...'
                            )}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder-slate-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        />
                    </div>
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                            <option value="">
                                {t('gtl.claims.allStatuses', 'All Statuses')}
                            </option>
                            <option value="PAID">Paid</option>
                            <option value="OUTSTANDING">Outstanding</option>
                            <option value="UNDER_REVIEW">Under Review</option>
                            <option value="DENIED">Denied</option>
                            <option value="INVESTIGATION">Investigation</option>
                        </select>
                    </div>
                </div>

                {/* Claims Table or Empty State */}
                {filteredClaims.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80">
                                    <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                        Claim ID
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                        Member
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                        Cause
                                    </th>
                                    <th
                                        className="cursor-pointer px-4 py-3 text-right font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400"
                                        onClick={() =>
                                            handleSort('claimedAmount')
                                        }
                                    >
                                        <span className="inline-flex items-center gap-0.5">
                                            Amount
                                            {sortField === 'claimedAmount' &&
                                                (sortDir === 'asc' ? (
                                                    <ChevronUp className="h-3 w-3" />
                                                ) : (
                                                    <ChevronDown className="h-3 w-3" />
                                                ))}
                                        </span>
                                    </th>
                                    <th
                                        className="cursor-pointer px-4 py-3 text-left font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400"
                                        onClick={() => handleSort('status')}
                                    >
                                        <span className="inline-flex items-center gap-0.5">
                                            Status
                                            {sortField === 'status' &&
                                                (sortDir === 'asc' ? (
                                                    <ChevronUp className="h-3 w-3" />
                                                ) : (
                                                    <ChevronDown className="h-3 w-3" />
                                                ))}
                                        </span>
                                    </th>
                                    <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                        Date
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredClaims.map((claim) => {
                                    const statusClass =
                                        STATUS_COLORS[claim.status] ||
                                        'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                                    return (
                                        <tr
                                            key={claim.claimId}
                                            className="cursor-pointer border-b border-slate-100 hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-700/30"
                                            onClick={() =>
                                                navigate(
                                                    `/product/gtl/claims/${claim.claimId}`
                                                )
                                            }
                                        >
                                            <td className="px-4 py-3 font-medium text-primary-600 dark:text-primary-400">
                                                {claim.claimId}
                                            </td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                                {claim.memberName}
                                            </td>
                                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                                {claim.causeOfDeath}
                                            </td>
                                            <td className="px-4 py-3 text-right font-medium text-slate-800 dark:text-slate-200">
                                                {formatCurrencyShort(
                                                    claim.claimedAmount
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
                                                >
                                                    {claim.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                                {claim.submittedDate}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-16">
                        {claims.length === 0 ? (
                            <>
                                <FileText className="mb-4 h-12 w-12 text-gray-300 dark:text-gray-600" />
                                <h3 className="mb-1 text-base font-semibold text-gray-700 dark:text-gray-300">
                                    {t('gtl.claims.noClaims', 'No Claims')}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {t(
                                        'gtl.claims.noClaimsDesc',
                                        'Death benefit claims will appear here.'
                                    )}
                                </p>
                            </>
                        ) : (
                            <>
                                <AlertCircle className="mb-4 h-12 w-12 text-gray-300 dark:text-gray-600" />
                                <h3 className="mb-1 text-base font-semibold text-gray-700 dark:text-gray-300">
                                    {t(
                                        'gtl.claims.noResults',
                                        'No Matching Claims'
                                    )}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {t(
                                        'gtl.claims.noResultsDesc',
                                        'Try adjusting your search or filters.'
                                    )}
                                </p>
                            </>
                        )}
                    </div>
                )}
            </div>
        </ErrorBoundary>
    )
})
