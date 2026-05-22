/**
 * ClaimsLargeClaimsTable
 *
 * Table of large claims (above threshold, sorted by SA).
 * Sortable columns: claim amount, member age, cause, settlement status.
 * GTL-specific: shows Sum Assured, cause of death, nominee details.
 */
import { ChevronUp, ChevronDown } from 'lucide-react'
import React, { useState, useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import type { ITransformedClaimsRecord } from '../../services/gtlClaimsAnalyticsService'
import { formatCurrencyShort } from '../utils/chartUtils'

import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsLargeClaimsTableProps {
    claims: ITransformedClaimsRecord[]
}

type ISortField = 'sumAssured' | 'age' | 'claimedAmount' | 'status'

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
    UNDER_REVIEW:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    INVESTIGATION:
        'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
}

// ============================================================================
// Sortable header
// ============================================================================

const SortableHeader: React.FC<{
    label: string
    field: ISortField
    currentSort: ISortField
    direction: 'asc' | 'desc'
    onSort: (field: ISortField) => void
    align?: 'left' | 'right'
}> = ({ label, field, currentSort, direction, onSort, align = 'left' }) => {
    const isActive = currentSort === field
    return (
        <th
            className={`cursor-pointer select-none px-3 py-2.5 font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 ${align === 'right' ? 'text-right' : 'text-left'}`}
            onClick={() => onSort(field)}
        >
            <span className="inline-flex items-center gap-0.5">
                {label}
                {isActive &&
                    (direction === 'asc' ? (
                        <ChevronUp className="h-3 w-3" />
                    ) : (
                        <ChevronDown className="h-3 w-3" />
                    ))}
            </span>
        </th>
    )
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsLargeClaimsTable: React.FC<IClaimsLargeClaimsTableProps> = ({
    claims,
}) => {
    const { t } = useTranslation()
    const [sortField, setSortField] = useState<ISortField>('sumAssured')
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

    const sortedClaims = useMemo(() => {
        const sorted = [...claims]
        sorted.sort((a, b) => {
            let aVal: number | string
            let bVal: number | string
            switch (sortField) {
                case 'sumAssured':
                    aVal = a.sumAssured ?? 0
                    bVal = b.sumAssured ?? 0
                    break
                case 'age':
                    aVal = a.age ?? 0
                    bVal = b.age ?? 0
                    break
                case 'claimedAmount':
                    aVal = a.claimedAmount ?? 0
                    bVal = b.claimedAmount ?? 0
                    break
                case 'status':
                    aVal = a.status ?? ''
                    bVal = b.status ?? ''
                    break
                default:
                    return 0
            }
            if (aVal < bVal) return sortDir === 'asc' ? -1 : 1
            if (aVal > bVal) return sortDir === 'asc' ? 1 : -1
            return 0
        })
        return sorted
    }, [claims, sortField, sortDir])

    const handleSort = (field: ISortField) => {
        if (field === sortField) {
            setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        } else {
            setSortField(field)
            setSortDir('desc')
        }
    }

    if (!claims.length) return null

    return (
        <div className="space-y-3">
            <MetricWithTooltip
                metricKey="largeClaims"
                label={t(
                    'gtl.claimsAnalytics.largeClaims',
                    'Large Claims (Top 10 by SA)'
                )}
                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
            />
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <table className="w-full text-xs">
                    <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80">
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                #
                            </th>
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                Member
                            </th>
                            <SortableHeader
                                label="Age"
                                field="age"
                                currentSort={sortField}
                                direction={sortDir}
                                onSort={handleSort}
                                align="right"
                            />
                            <th className="px-3 py-2.5 text-left font-medium text-slate-500 dark:text-slate-400">
                                Cause
                            </th>
                            <SortableHeader
                                label="Sum Assured"
                                field="sumAssured"
                                currentSort={sortField}
                                direction={sortDir}
                                onSort={handleSort}
                                align="right"
                            />
                            <SortableHeader
                                label="Claimed"
                                field="claimedAmount"
                                currentSort={sortField}
                                direction={sortDir}
                                onSort={handleSort}
                                align="right"
                            />
                            <SortableHeader
                                label="Status"
                                field="status"
                                currentSort={sortField}
                                direction={sortDir}
                                onSort={handleSort}
                            />
                        </tr>
                    </thead>
                    <tbody>
                        {sortedClaims.map((claim, idx) => {
                            const statusClass =
                                STATUS_COLORS[claim.status] ||
                                'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                            return (
                                <tr
                                    key={claim.claimId || idx}
                                    className="border-b border-slate-100 hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-700/30"
                                >
                                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                                        {idx + 1}
                                    </td>
                                    <td
                                        className="max-w-[140px] truncate px-3 py-2 font-medium text-slate-700 dark:text-slate-300"
                                        title={claim.memberName || undefined}
                                    >
                                        {claim.memberName || '-'}
                                    </td>
                                    <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">
                                        {claim.age || '-'}
                                    </td>
                                    <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                                        {claim.causeOfDeath || '-'}
                                    </td>
                                    <td className="px-3 py-2 text-right font-medium text-slate-800 dark:text-slate-200">
                                        {formatCurrencyShort(claim.sumAssured)}
                                    </td>
                                    <td className="px-3 py-2 text-right font-medium text-slate-800 dark:text-slate-200">
                                        {formatCurrencyShort(
                                            claim.claimedAmount
                                        )}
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
