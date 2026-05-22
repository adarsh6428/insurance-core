/**
 * SIUtilizationPage
 *
 * SI utilization tracker showing summary card, donut chart,
 * per-member utilization table with expandable claim rows.
 */
import React from 'react'
import { useParams } from 'react-router-dom'
import {
    Activity,
    AlertCircle,
    ChevronDown,
    ChevronUp,
    IndianRupee,
    TrendingUp,
    Shield,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { formatAmount, formatDate } from '@/utils/formatters'

import { useSIUtilization } from './hooks/useSIUtilization'
import { SIUtilizationChart } from './components/SIUtilizationChart'
import type { ISIUtilization } from '../types/ghiEmployeePortal.types'

// ============================================================================
// Helpers
// ============================================================================

const pctBadgeClass = (pct: number) =>
    pct >= 75
        ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
        : pct >= 40
          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'

const pctBarClass = (pct: number) =>
    pct >= 75 ? 'bg-rose-500' : pct >= 40 ? 'bg-amber-500' : 'bg-emerald-500'

const StatCard: React.FC<{
    icon: LucideIcon
    iconClass: string
    label: string
    value: string
    valueClass?: string
}> = ({ icon: Icon, iconClass, label, value, valueClass }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center gap-2">
            <Icon className={`h-4 w-4 ${iconClass}`} />
            <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {label}
            </p>
        </div>
        <p
            className={`mt-2 text-lg font-bold ${valueClass || 'text-slate-900 dark:text-slate-100'}`}
        >
            {value}
        </p>
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const SIUtilizationPage: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()
    const { members, summary, isLoading, expandedMemberId, toggleMember } =
        useSIUtilization(groupId)

    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    if (members.length === 0) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.employeePortal.noUtilization',
                            'No Utilization Data'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.noUtilizationDesc',
                            'SI utilization data is not yet available.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-900/30">
                    <Activity className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {t(
                            'ghi.employeePortal.siUtilization',
                            'SI Utilization'
                        )}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.siUtilizationSubtitle',
                            'Track sum insured usage across all members'
                        )}
                    </p>
                </div>
            </div>

            {/* Summary Cards + Chart */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="grid grid-cols-2 gap-3">
                    <StatCard
                        icon={Shield}
                        iconClass="text-blue-600 dark:text-blue-400"
                        label={t('ghi.employeePortal.totalSI', 'Total SI')}
                        value={formatAmount(summary.totalSI)}
                    />
                    <StatCard
                        icon={IndianRupee}
                        iconClass="text-orange-600 dark:text-orange-400"
                        label={t('ghi.employeePortal.claimed', 'Claimed')}
                        value={formatAmount(summary.totalClaimed)}
                        valueClass="text-orange-600 dark:text-orange-400"
                    />
                    <StatCard
                        icon={IndianRupee}
                        iconClass="text-green-600 dark:text-green-400"
                        label={t('ghi.employeePortal.remaining', 'Remaining')}
                        value={formatAmount(summary.totalRemaining)}
                        valueClass="text-green-600 dark:text-green-400"
                    />
                    <StatCard
                        icon={TrendingUp}
                        iconClass="text-violet-600 dark:text-violet-400"
                        label={t(
                            'ghi.employeePortal.utilization',
                            'Utilization'
                        )}
                        value={`${summary.utilizationPercent}%`}
                    />
                </div>
                <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <SIUtilizationChart
                        totalSI={summary.totalSI}
                        claimedAmount={summary.totalClaimed}
                        remainingAmount={summary.totalRemaining}
                        utilizationPercent={summary.utilizationPercent}
                    />
                </div>
            </div>

            {/* Per-Member Table */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="border-b border-slate-100 px-5 py-3 dark:border-slate-700">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.employeePortal.memberWiseUtilization',
                            'Member-Wise Utilization'
                        )}
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50">
                                <th className="px-5 py-2.5 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {t('ghi.employeePortal.member', 'Member')}
                                </th>
                                <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {t(
                                        'ghi.employeePortal.sumInsured',
                                        'Sum Insured'
                                    )}
                                </th>
                                <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {t('ghi.employeePortal.claimed', 'Claimed')}
                                </th>
                                <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {t(
                                        'ghi.employeePortal.remaining',
                                        'Remaining'
                                    )}
                                </th>
                                <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    %
                                </th>
                                <th className="w-10 px-2 py-2.5" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {members.map((member) => (
                                <MemberRow
                                    key={member.memberId}
                                    member={member}
                                    isExpanded={
                                        expandedMemberId === member.memberId
                                    }
                                    onToggle={toggleMember}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Progress bar */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {t(
                            'ghi.employeePortal.overallUtilization',
                            'Overall Utilization'
                        )}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {summary.utilizationPercent}%
                    </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                    <div
                        className={`h-full rounded-full transition-all duration-700 ${pctBarClass(summary.utilizationPercent)}`}
                        style={{
                            width: `${Math.min(summary.utilizationPercent, 100)}%`,
                        }}
                    />
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                    <span>{formatAmount(0)}</span>
                    <span>{formatAmount(summary.totalSI)}</span>
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

const MemberRow: React.FC<{
    member: ISIUtilization
    isExpanded: boolean
    onToggle: (id: string) => void
}> = ({ member, isExpanded, onToggle }) => (
    <React.Fragment>
        <tr
            className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30"
            onClick={() => onToggle(member.memberId)}
        >
            <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                {member.memberName}
            </td>
            <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                {formatAmount(member.totalSI)}
            </td>
            <td className="px-4 py-3 text-right font-medium text-orange-600 dark:text-orange-400">
                {formatAmount(member.claimedAmount)}
            </td>
            <td className="px-4 py-3 text-right font-medium text-green-600 dark:text-green-400">
                {formatAmount(member.remainingSI)}
            </td>
            <td className="px-4 py-3 text-right">
                <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${pctBadgeClass(member.utilizationPercent)}`}
                >
                    {member.utilizationPercent}%
                </span>
            </td>
            <td className="px-2 py-3">
                {member.claims.length > 0 &&
                    (isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                    ))}
            </td>
        </tr>
        {isExpanded && member.claims.length > 0 && (
            <tr>
                <td
                    colSpan={6}
                    className="bg-slate-50 px-5 py-3 dark:bg-slate-800/70"
                >
                    <div className="space-y-2">
                        {member.claims.map((claim) => (
                            <div
                                key={claim.claimId}
                                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2 dark:border-slate-600 dark:bg-slate-700/50"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                        {claim.claimId}
                                    </span>
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        {formatDate(claim.date)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                                        {formatAmount(claim.amount)}
                                    </span>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${claim.status === 'Settled' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'}`}
                                    >
                                        {claim.status}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </td>
            </tr>
        )}
    </React.Fragment>
)
