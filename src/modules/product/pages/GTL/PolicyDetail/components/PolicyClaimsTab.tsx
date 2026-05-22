/**
 * PolicyClaimsTab
 *
 * Claims KPI cards + filter bar + claims table.
 * Pattern from GTLClaimsWorkspace + UWClaimsSubTab.
 */
import { Filter } from 'lucide-react'
import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { IClaimsKPI, IPolicyClaim } from '../types'

// ============================================================================
// KPI Card
// ============================================================================

const KPICard: React.FC<{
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
// Status Colors
// ============================================================================

const CLAIM_STATUS_COLORS: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    APPROVED:
        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    DENIED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    UNDER_REVIEW:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    INVESTIGATION:
        'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
    FILED: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
}

// ============================================================================
// Component
// ============================================================================

interface IPolicyClaimsTabProps {
    kpi: IClaimsKPI
    claims: IPolicyClaim[]
    statusFilter: string
    onStatusFilterChange: (val: string) => void
}

export const PolicyClaimsTab: React.FC<IPolicyClaimsTabProps> = ({
    kpi,
    claims,
    statusFilter,
    onStatusFilterChange,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const filtered = useMemo(() => {
        if (!statusFilter) return claims
        return claims.filter((c) => c.status === statusFilter)
    }, [claims, statusFilter])

    return (
        <div className="space-y-4">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <KPICard
                    label={t('gtl.policyDetail.totalClaims', 'Total Claims')}
                    value={kpi.totalClaims}
                    color="border-l-blue-500"
                />
                <KPICard
                    label={t('gtl.policyDetail.settledClaims', 'Settled')}
                    value={kpi.settledClaims}
                    color="border-l-emerald-500"
                />
                <KPICard
                    label={t('gtl.policyDetail.pendingClaims', 'Pending')}
                    value={kpi.pendingClaims}
                    color="border-l-amber-500"
                />
                <KPICard
                    label={t('gtl.policyDetail.avgClaim', 'Avg Claim')}
                    value={formatCurrency(kpi.avgClaimAmount)}
                    color="border-l-violet-500"
                />
            </div>

            {/* Filter */}
            <div className="flex items-center gap-3">
                <div className="relative">
                    <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                        value={statusFilter}
                        onChange={(e) => onStatusFilterChange(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                        <option value="">
                            {t('gtl.policyDetail.allStatuses', 'All Statuses')}
                        </option>
                        <option value="PAID">Paid</option>
                        <option value="UNDER_REVIEW">Under Review</option>
                        <option value="FILED">Filed</option>
                        <option value="DENIED">Denied</option>
                        <option value="INVESTIGATION">Investigation</option>
                    </select>
                </div>
            </div>

            {/* Claims Table */}
            {filtered.length > 0 ? (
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
                                    Type
                                </th>
                                <th className="px-4 py-3 text-right font-medium text-slate-500 dark:text-slate-400">
                                    Amount
                                </th>
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Status
                                </th>
                                <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">
                                    Date
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((claim) => {
                                const statusClass =
                                    CLAIM_STATUS_COLORS[claim.status] ||
                                    CLAIM_STATUS_COLORS.FILED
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
                                            {claim.claimType}
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium text-slate-800 dark:text-slate-200">
                                            {formatCurrency(claim.claimAmount)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
                                            >
                                                {claim.status.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {claim.claimDate}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.policyDetail.noClaims',
                            'No claims match the selected filter.'
                        )}
                    </p>
                </div>
            )}
        </div>
    )
}
