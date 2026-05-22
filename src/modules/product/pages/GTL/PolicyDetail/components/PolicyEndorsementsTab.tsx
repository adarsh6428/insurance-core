/**
 * PolicyEndorsementsTab
 *
 * Endorsement history table.
 */
import { FileText } from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { IGTLEndorsement } from '../../types/gtl.types'

// ============================================================================
// Status Colors
// ============================================================================

const ENDORSEMENT_STATUS_COLORS: Record<string, string> = {
    APPROVED:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    REJECTED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    DRAFT: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
}

// ============================================================================
// Component
// ============================================================================

interface IPolicyEndorsementsTabProps {
    endorsements: IGTLEndorsement[]
}

export const PolicyEndorsementsTab: React.FC<IPolicyEndorsementsTabProps> = ({
    endorsements,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    if (endorsements.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <FileText className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {t('gtl.policyDetail.noEndorsements', 'No Endorsements')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {t(
                        'gtl.policyDetail.noEndorsementsDesc',
                        'Endorsement history will appear here.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <table className="w-full text-sm">
                <thead>
                    <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                        <th className="py-2.5 px-4 text-left">ID</th>
                        <th className="py-2.5 px-4 text-left">Type</th>
                        <th className="py-2.5 px-4 text-left">
                            Effective Date
                        </th>
                        <th className="py-2.5 px-4 text-center">Status</th>
                        <th className="py-2.5 px-4 text-right">
                            Premium Impact
                        </th>
                        <th className="py-2.5 px-4 text-right">Members</th>
                        <th className="py-2.5 px-4 text-left">Description</th>
                    </tr>
                </thead>
                <tbody>
                    {endorsements.map((end) => {
                        const statusClass =
                            ENDORSEMENT_STATUS_COLORS[end.status] ||
                            ENDORSEMENT_STATUS_COLORS.DRAFT
                        return (
                            <tr
                                key={end.endorsementId}
                                className="cursor-pointer border-b border-slate-100 hover:bg-slate-50/50 dark:border-slate-800 dark:hover:bg-slate-700/30"
                                onClick={() =>
                                    navigate(
                                        `/product/gtl/endorsement/${end.endorsementId}`
                                    )
                                }
                            >
                                <td className="px-4 py-3 font-medium text-primary-600 dark:text-primary-400">
                                    {end.endorsementId}
                                </td>
                                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                    {end.type.replace(/_/g, ' ')}
                                </td>
                                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                    {formatDate(end.effectiveDate)}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <span
                                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass}`}
                                    >
                                        {end.status}
                                    </span>
                                </td>
                                <td
                                    className={`px-4 py-3 text-right tabular-nums font-medium ${end.premiumImpact < 0 ? 'text-emerald-600 dark:text-emerald-400' : end.premiumImpact > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-400'}`}
                                >
                                    {end.premiumImpact === 0
                                        ? '--'
                                        : end.premiumImpact > 0
                                          ? `+${formatCurrency(end.premiumImpact)}`
                                          : `-${formatCurrency(Math.abs(end.premiumImpact))}`}
                                </td>
                                <td className="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                    {end.membersAffected}
                                </td>
                                <td className="px-4 py-3 text-slate-600 dark:text-slate-400 truncate max-w-[200px]">
                                    {end.description}
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    )
}
