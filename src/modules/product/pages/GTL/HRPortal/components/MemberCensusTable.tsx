/**
 * MemberCensusTable Component (GTL)
 *
 * Table displaying GTL member census data with pagination.
 */
import { AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IGTLMemberCensusRow } from '../hooks/useMemberCensus'

// ============================================================================
// Types
// ============================================================================

interface IMemberCensusTableProps {
    members: IGTLMemberCensusRow[]
    page: number
    totalPages: number
    onPageChange: (page: number) => void
    hasFilters: boolean
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CLASSES: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    INACTIVE:
        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
    PENDING:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

// ============================================================================
// Component
// ============================================================================

export const MemberCensusTable: React.FC<IMemberCensusTableProps> = ({
    members,
    page,
    totalPages,
    onPageChange,
    hasFilters,
}) => {
    const { t } = useTranslation()

    if (members.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-16 dark:border-slate-600">
                <AlertCircle className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                <h3 className="mb-1 text-base font-semibold text-slate-700 dark:text-slate-300">
                    {t('gtl.hrPortal.noMembers', 'No Members Found')}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {hasFilters
                        ? t(
                              'gtl.hrPortal.noMembersFilter',
                              'No members match the selected filters.'
                          )
                        : t(
                              'gtl.hrPortal.noMembersDesc',
                              'Member data will be available after policy issuance.'
                          )}
                </p>
            </div>
        )
    }

    return (
        <div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50">
                                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {t('gtl.hrPortal.empId', 'Emp ID')}
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {t('gtl.hrPortal.name', 'Name')}
                                </th>
                                <th className="hidden px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 sm:table-cell">
                                    {t('gtl.hrPortal.department', 'Dept')}
                                </th>
                                <th className="hidden px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 md:table-cell">
                                    {t(
                                        'gtl.hrPortal.designation',
                                        'Designation'
                                    )}
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {t(
                                        'gtl.hrPortal.sumAssured',
                                        'Sum Assured'
                                    )}
                                </th>
                                <th className="hidden px-4 py-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300 sm:table-cell">
                                    {t('gtl.hrPortal.nominees', 'Nominees')}
                                </th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {t('gtl.hrPortal.status', 'Status')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {members.map((member) => (
                                <tr
                                    key={member.employeeId}
                                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50"
                                >
                                    <td className="px-4 py-3 font-medium text-blue-600 dark:text-blue-400">
                                        {member.employeeId}
                                    </td>
                                    <td className="px-4 py-3 text-slate-900 dark:text-slate-100">
                                        {member.name}
                                    </td>
                                    <td className="hidden px-4 py-3 text-slate-600 dark:text-slate-400 sm:table-cell">
                                        {member.department}
                                    </td>
                                    <td className="hidden max-w-[180px] truncate px-4 py-3 text-slate-600 dark:text-slate-400 md:table-cell">
                                        {member.designation}
                                    </td>
                                    <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                                        {formatAmount(member.sumAssured)}
                                    </td>
                                    <td className="hidden px-4 py-3 text-center text-slate-600 dark:text-slate-400 sm:table-cell">
                                        {member.nomineeCount}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span
                                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_CLASSES[member.status] || STATUS_CLASSES.PENDING}`}
                                        >
                                            {member.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="mt-3 flex items-center justify-center gap-2">
                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => onPageChange(page - 1)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-700"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {page} / {totalPages}
                    </span>
                    <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => onPageChange(page + 1)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-600 dark:hover:bg-slate-700"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>
            )}
        </div>
    )
}
