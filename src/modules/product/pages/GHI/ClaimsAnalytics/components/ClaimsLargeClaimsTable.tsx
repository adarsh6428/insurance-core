/**
 * ClaimsLargeClaimsTable
 *
 * Scrollable table showing the top 10 claims by claimed amount.
 * Columns: #, Claim ID, Insured, Relationship, Diagnosis, Hospital, Claimed, Paid, Status.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyShort } from '../../utils/chartUtils'
import type { ITransformedClaimsRecord } from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsLargeClaimsTableProps {
    claims: ITransformedClaimsRecord[]
}

// ============================================================================
// Status badge
// ============================================================================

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
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsLargeClaimsTable: React.FC<IClaimsLargeClaimsTableProps> = ({
    claims,
}) => {
    const { t } = useTranslation()

    if (!claims.length) return null

    return (
        <div className="space-y-3">
            <MetricWithTooltip
                metricKey="largeClaims"
                label={t(
                    'ghi.claimsAnalytics.largeClaims',
                    'Large Claims (Top 10)'
                )}
                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
            />
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800 overflow-x-auto">
                <table className="w-full text-xs">
                    <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80">
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                #
                            </th>
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                Claim ID
                            </th>
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                Insured
                            </th>
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                Relationship
                            </th>
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                Diagnosis
                            </th>
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                Hospital
                            </th>
                            <th className="px-3 py-2.5 text-right font-medium text-slate-500 dark:text-slate-400">
                                Claimed
                            </th>
                            <th className="px-3 py-2.5 text-right font-medium text-slate-500 dark:text-slate-400">
                                Paid
                            </th>
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                Status
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {claims.map((claim, idx) => {
                            const paid =
                                claim.paidAmount ?? claim.settledAmount ?? 0
                            const statusClass =
                                STATUS_COLORS[claim.status] ||
                                'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                            return (
                                <tr
                                    key={claim.claimId || idx}
                                    className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-700/30"
                                >
                                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                                        {idx + 1}
                                    </td>
                                    <td className="px-3 py-2 font-medium text-slate-700 dark:text-slate-300">
                                        {claim.claimId || '-'}
                                    </td>
                                    <td
                                        className="px-3 py-2 text-slate-700 dark:text-slate-300 max-w-[120px] truncate"
                                        title={claim.memberName || undefined}
                                    >
                                        {claim.memberName || '-'}
                                    </td>
                                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                        {claim.relationship || '-'}
                                    </td>
                                    <td
                                        className="px-3 py-2 text-slate-600 dark:text-slate-400 max-w-[140px] truncate"
                                        title={claim.diagnosis || undefined}
                                    >
                                        {claim.diagnosis || '-'}
                                    </td>
                                    <td
                                        className="px-3 py-2 text-slate-600 dark:text-slate-400 max-w-[120px] truncate"
                                        title={claim.hospitalName || undefined}
                                    >
                                        {claim.hospitalName || '-'}
                                    </td>
                                    <td className="px-3 py-2 text-right font-medium text-slate-800 dark:text-slate-200">
                                        {formatCurrencyShort(
                                            claim.claimedAmount
                                        )}
                                    </td>
                                    <td className="px-3 py-2 text-right font-medium text-slate-800 dark:text-slate-200">
                                        {formatCurrencyShort(paid)}
                                    </td>
                                    <td className="px-3 py-2">
                                        <span
                                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${statusClass}`}
                                        >
                                            {claim.status}
                                        </span>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
