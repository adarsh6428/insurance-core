import React from 'react'
import { AlertCircle, ChevronRight } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'
import { CLAIM_STATUS_LABELS } from '../../types/ghiEmployeePortal.types'

import { getStatusBadgeClasses } from '../utils/claimStatusUtils'

// ============================================================================
// Types
// ============================================================================

interface IClaimEntry {
    claimId: string
    claimType: string
    hospitalName: string
    submittedDate: string
    claimedAmount: number
    status: string
}

interface IClaimHistoryTableProps {
    claims: IClaimEntry[]
    hasFilters: boolean
    onClaimClick: (claimId: string) => void
}

// ============================================================================
// Component
// ============================================================================

export const ClaimHistoryTable: React.FC<IClaimHistoryTableProps> = ({
    claims,
    hasFilters,
    onClaimClick,
}) => {
    const { t } = useTranslation()

    if (claims.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                    {t('ghi.employeePortal.noClaims', 'No Claims Found')}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {hasFilters
                        ? t(
                              'ghi.employeePortal.noClaimsFilter',
                              'No claims match the selected filters.'
                          )
                        : t(
                              'ghi.employeePortal.noClaimsYet',
                              'You have not filed any claims yet.'
                          )}
                </p>
            </div>
        )
    }

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.employeePortal.claimId', 'Claim ID')}
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.employeePortal.type', 'Type')}
                            </th>
                            <th className="hidden px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 sm:table-cell">
                                {t('ghi.employeePortal.hospital', 'Hospital')}
                            </th>
                            <th className="hidden px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 md:table-cell">
                                {t('ghi.employeePortal.date', 'Date')}
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.employeePortal.amount', 'Amount')}
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.employeePortal.status', 'Status')}
                            </th>
                            <th className="w-10 px-2 py-3" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {claims.map((claim) => (
                            <tr
                                key={claim.claimId}
                                onClick={() => onClaimClick(claim.claimId)}
                                className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50"
                            >
                                <td className="px-4 py-3 font-medium text-blue-600 dark:text-blue-400">
                                    {claim.claimId}
                                </td>
                                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                    {claim.claimType === 'CASHLESS'
                                        ? t(
                                              'ghi.claims.type.cashless',
                                              'Cashless'
                                          )
                                        : t(
                                              'ghi.claims.type.reimbShort',
                                              'Reimb.'
                                          )}
                                </td>
                                <td className="hidden max-w-[200px] truncate px-4 py-3 text-slate-600 dark:text-slate-400 sm:table-cell">
                                    {claim.hospitalName}
                                </td>
                                <td className="hidden px-4 py-3 text-slate-600 dark:text-slate-400 md:table-cell">
                                    {formatDate(claim.submittedDate)}
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                                    {formatAmount(claim.claimedAmount)}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <span
                                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeClasses(claim.status)}`}
                                    >
                                        {CLAIM_STATUS_LABELS[claim.status] ||
                                            claim.status}
                                    </span>
                                </td>
                                <td className="px-2 py-3">
                                    <ChevronRight className="h-4 w-4 text-slate-400" />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
