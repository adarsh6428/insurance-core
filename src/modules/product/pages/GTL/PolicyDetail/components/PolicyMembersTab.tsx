/**
 * PolicyMembersTab
 *
 * Member table with search/filter + expandable rows.
 */
import { Search, ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react'
import React, { useMemo } from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { IPolicyMember } from '../types'

import { MemberExpandedRow } from './MemberExpandedRow'

// ============================================================================
// Component
// ============================================================================

interface IPolicyMembersTabProps {
    members: IPolicyMember[]
    searchTerm: string
    onSearchChange: (val: string) => void
    expandedMemberId: string | null
    onToggleExpand: (employeeId: string) => void
}

export const PolicyMembersTab: React.FC<IPolicyMembersTabProps> = ({
    members,
    searchTerm,
    onSearchChange,
    expandedMemberId,
    onToggleExpand,
}) => {
    const { t } = useTranslation()

    const filtered = useMemo(() => {
        if (!searchTerm) return members
        const q = searchTerm.toLowerCase()
        return members.filter(
            (m) =>
                m.employeeId.toLowerCase().includes(q) ||
                m.insuredName.toLowerCase().includes(q) ||
                (m.department && m.department.toLowerCase().includes(q))
        )
    }, [members, searchTerm])

    return (
        <div className="space-y-4">
            {/* Search */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    placeholder={t(
                        'gtl.policyDetail.searchMembers',
                        'Search by name, employee ID, or department...'
                    )}
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder-slate-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                />
            </div>

            {/* Count */}
            <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(
                    'gtl.policyDetail.showingMembers',
                    'Showing {count} of {total} members'
                )
                    .replace('{count}', String(filtered.length))
                    .replace('{total}', String(members.length))}
            </p>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                            <th className="py-2.5 px-3 text-left w-8" />
                            <th className="py-2.5 px-3 text-left">Emp ID</th>
                            <th className="py-2.5 px-3 text-left">Name</th>
                            <th className="py-2.5 px-3 text-center">Age</th>
                            <th className="py-2.5 px-3 text-center">Gender</th>
                            <th className="py-2.5 px-3 text-left">Dept</th>
                            <th className="py-2.5 px-3 text-left">
                                Occupation
                            </th>
                            <th className="py-2.5 px-3 text-right">
                                Sum Assured
                            </th>
                            <th className="py-2.5 px-3 text-center">Riders</th>
                            <th className="py-2.5 px-3 text-center">
                                Nominees
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((member) => {
                            const isExpanded =
                                expandedMemberId === member.employeeId
                            return (
                                <React.Fragment key={member.employeeId}>
                                    <tr
                                        className="border-b border-slate-100 dark:border-slate-700/50 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-700/30"
                                        onClick={() =>
                                            onToggleExpand(member.employeeId)
                                        }
                                    >
                                        <td className="py-2.5 px-3 text-slate-400">
                                            {isExpanded ? (
                                                <ChevronDown className="w-4 h-4" />
                                            ) : (
                                                <ChevronRight className="w-4 h-4" />
                                            )}
                                        </td>
                                        <td className="py-2.5 px-3 font-medium text-primary-600 dark:text-primary-400">
                                            <div className="flex items-center gap-1.5">
                                                {member.employeeId}
                                                {member.isAboveFCL && (
                                                    <AlertTriangle
                                                        className="w-3.5 h-3.5 text-amber-500"
                                                        title="Above FCL"
                                                    />
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-2.5 px-3 font-medium text-slate-700 dark:text-slate-300">
                                            {member.insuredName}
                                        </td>
                                        <td className="py-2.5 px-3 text-center tabular-nums text-slate-600 dark:text-slate-400">
                                            {member.age}
                                        </td>
                                        <td className="py-2.5 px-3 text-center text-slate-600 dark:text-slate-400">
                                            {member.gender === 'MALE'
                                                ? 'M'
                                                : 'F'}
                                        </td>
                                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                                            {member.department || '--'}
                                        </td>
                                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                                            {member.occupationClass || '--'}
                                        </td>
                                        <td className="py-2.5 px-3 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                            {formatCurrency(member.sumAssured)}
                                        </td>
                                        <td className="py-2.5 px-3 text-center tabular-nums text-slate-600 dark:text-slate-400">
                                            {member.riders?.length || 0}
                                        </td>
                                        <td className="py-2.5 px-3 text-center tabular-nums text-slate-600 dark:text-slate-400">
                                            {member.nominees?.length || 0}
                                        </td>
                                    </tr>
                                    {isExpanded && (
                                        <tr>
                                            <td colSpan={10} className="p-0">
                                                <div className="px-4 py-3">
                                                    <MemberExpandedRow
                                                        member={member}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            )
                        })}
                        {filtered.length === 0 && (
                            <tr>
                                <td
                                    colSpan={10}
                                    className="py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                                >
                                    {t(
                                        'gtl.policyDetail.noMembers',
                                        'No members found matching your search.'
                                    )}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
