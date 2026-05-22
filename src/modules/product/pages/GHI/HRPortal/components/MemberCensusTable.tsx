import React from 'react'
import { AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'
import {
    EMPLOYEE_COVERAGE_STATUS_COLORS,
    EMPLOYEE_COVERAGE_STATUS_LABELS,
} from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

interface ICensusMember {
    employeeId: string
    name: string
    relationship: string
    dateOfBirth: string
    age: number
    gender: string
    sumInsured: number
    status: string
}

interface IMemberCensusTableProps {
    members: ICensusMember[]
    page: number
    totalPages: number
    onPageChange: (page: number) => void
}

// ============================================================================
// Component
// ============================================================================

export const MemberCensusTable: React.FC<IMemberCensusTableProps> = ({
    members,
    page,
    totalPages,
    onPageChange,
}) => {
    const { t } = useTranslation()

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-700/50">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.hrPortal.employeeId', 'Employee ID')}
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.hrPortal.name', 'Name')}
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.hrPortal.relationship', 'Relationship')}
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.hrPortal.dob', 'DOB')}
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.hrPortal.age', 'Age')}
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.hrPortal.gender', 'Gender')}
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.hrPortal.si', 'SI')}
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {t('ghi.hrPortal.status', 'Status')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {members.length > 0 ? (
                            members.map((member, idx) => {
                                const statusColors =
                                    EMPLOYEE_COVERAGE_STATUS_COLORS[
                                        member.status
                                    ] || EMPLOYEE_COVERAGE_STATUS_COLORS.ACTIVE
                                return (
                                    <tr
                                        key={`${member.employeeId}-${member.name}-${idx}`}
                                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30"
                                    >
                                        <td className="px-4 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                                            {member.employeeId}
                                        </td>
                                        <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                                            {member.name}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                                {member.relationship}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                            {formatDate(member.dateOfBirth)}
                                        </td>
                                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                            {member.age}
                                        </td>
                                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                                            {member.gender}
                                        </td>
                                        <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                                            {formatAmount(member.sumInsured)}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusColors.bg} ${statusColors.text} ${statusColors.darkBg} ${statusColors.darkText}`}
                                            >
                                                {EMPLOYEE_COVERAGE_STATUS_LABELS[
                                                    member.status
                                                ] || member.status}
                                            </span>
                                        </td>
                                    </tr>
                                )
                            })
                        ) : (
                            <tr>
                                <td colSpan={8} className="py-12 text-center">
                                    <AlertCircle className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'ghi.hrPortal.noMembersFound',
                                            'No members found matching your criteria'
                                        )}
                                    </p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 dark:border-slate-700">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t('ghi.hrPortal.page', 'Page')} {page}{' '}
                        {t('ghi.hrPortal.of', 'of')} {totalPages}
                    </p>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => onPageChange(Math.max(1, page - 1))}
                            disabled={page <= 1}
                            className={
                                'rounded-lg border border-slate-200 p-1.5 text-slate-600 ' +
                                'disabled:opacity-40 disabled:cursor-not-allowed ' +
                                'hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
                            }
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                onPageChange(Math.min(totalPages, page + 1))
                            }
                            disabled={page >= totalPages}
                            className={
                                'rounded-lg border border-slate-200 p-1.5 text-slate-600 ' +
                                'disabled:opacity-40 disabled:cursor-not-allowed ' +
                                'hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700'
                            }
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
