/**
 * FCLReviewPanel -- Free Cover Limit analysis panel for GTL UW Review.
 *
 * Shows FCL threshold, above-FCL member list with excess amounts,
 * medical evidence status tracking, and summary KPIs.
 *
 * GTL-specific: FCL is the maximum SA for which no individual medical
 * evidence is required. Members with SA > FCL need medical underwriting.
 */
import clsx from 'clsx'
import {
    Shield,
    AlertTriangle,
    CheckCircle2,
    Clock,
    XCircle,
    FileSearch,
    Users,
} from 'lucide-react'
import React, { useMemo } from 'react'

import { Badge } from '@/components/ui/Badge'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { IMedicalEvidenceItem } from '../hooks/useUWMedicalEvidence'
import type { IGTLFCLResult } from '../types/gtl.types'

// =============================================================================
// Types
// =============================================================================

interface IFCLReviewPanelProps {
    fclResult: IGTLFCLResult | null
    fclAmount: number
    evidenceItems: IMedicalEvidenceItem[]
    pendingCount: number
    receivedCount: number
    reviewedCount: number
    waivedCount: number
    allReviewed: boolean
    onUpdateStatus?: (
        employeeId: string,
        newStatus: IMedicalEvidenceItem['status'],
        remarks?: string
    ) => void
}

// =============================================================================
// Constants
// =============================================================================

const STATUS_CONFIG: Record<
    string,
    {
        label: string
        variant: 'warning' | 'default' | 'success' | 'danger'
        icon: React.ReactNode
        bgClass: string
    }
> = {
    PENDING: {
        label: 'Pending',
        variant: 'warning',
        icon: <Clock className="w-3.5 h-3.5" />,
        bgClass:
            'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400',
    },
    RECEIVED: {
        label: 'Received',
        variant: 'default',
        icon: <FileSearch className="w-3.5 h-3.5" />,
        bgClass:
            'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
    },
    REVIEWED: {
        label: 'Reviewed',
        variant: 'success',
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
        bgClass:
            'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400',
    },
    WAIVED: {
        label: 'Waived',
        variant: 'danger',
        icon: <XCircle className="w-3.5 h-3.5" />,
        bgClass:
            'bg-slate-50 text-slate-600 dark:bg-slate-700/50 dark:text-slate-400',
    },
}

// =============================================================================
// Component
// =============================================================================

export const FCLReviewPanel: React.FC<IFCLReviewPanelProps> = ({
    fclResult,
    fclAmount,
    evidenceItems,
    pendingCount,
    receivedCount,
    reviewedCount,
    waivedCount,
    allReviewed,
    onUpdateStatus,
}) => {
    const { t } = useTranslation()

    const totalExcessAmount = useMemo(
        () => evidenceItems.reduce((sum, item) => sum + item.excessAmount, 0),
        [evidenceItems]
    )

    if (!fclResult && evidenceItems.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-4">
                    <Shield className="w-7 h-7 text-emerald-500 dark:text-emerald-400" />
                </div>
                <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">
                    {t('gtl.uw.fcl.allWithinFCL', 'All Members Within FCL')}
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm">
                    {t(
                        'gtl.uw.fcl.allWithinFCLDesc',
                        'No members exceed the Free Cover Limit. No medical evidence required.'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-5">
            {/* FCL Threshold Banner */}
            <div className="rounded-xl bg-gradient-to-r from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 border border-primary-200/60 dark:border-primary-700/40 p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/80 dark:bg-slate-800/80 flex items-center justify-center shadow-sm">
                            <Shield className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-primary-800 dark:text-primary-300">
                                {t(
                                    'gtl.uw.fcl.freeCoverLimit',
                                    'Free Cover Limit'
                                )}
                            </h3>
                            <span className="text-xl font-bold text-primary-700 dark:text-primary-400 tabular-nums">
                                {formatCurrency(fclAmount)}
                            </span>
                        </div>
                    </div>
                    {allReviewed ? (
                        <Badge variant="success" size="sm">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            {t('gtl.uw.fcl.allReviewed', 'All Reviewed')}
                        </Badge>
                    ) : (
                        <Badge variant="warning" size="sm">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            {pendingCount}{' '}
                            {t('gtl.uw.fcl.pendingReview', 'pending review')}
                        </Badge>
                    )}
                </div>
            </div>

            {/* KPI Row */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <FCLKPICard
                    label={t('gtl.uw.fcl.totalMembers', 'Total Members')}
                    value={String(fclResult?.totalMembers ?? 0)}
                    icon={<Users className="w-4 h-4 text-slate-500" />}
                />
                <FCLKPICard
                    label={t('gtl.uw.fcl.aboveFCL', 'Above FCL')}
                    value={String(
                        fclResult?.membersAboveFCL ?? evidenceItems.length
                    )}
                    icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
                    highlight
                />
                <FCLKPICard
                    label={t('gtl.uw.fcl.totalExcess', 'Total Excess SA')}
                    value={formatCurrency(totalExcessAmount)}
                    icon={<Shield className="w-4 h-4 text-red-500" />}
                />
                <FCLKPICard
                    label={t('gtl.uw.fcl.reviewed', 'Reviewed')}
                    value={`${reviewedCount + waivedCount}/${evidenceItems.length}`}
                    icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                />
                <FCLKPICard
                    label={t('gtl.uw.fcl.pending', 'Pending')}
                    value={String(pendingCount + receivedCount)}
                    icon={<Clock className="w-4 h-4 text-amber-500" />}
                />
            </div>

            {/* Above-FCL Members Table */}
            <SectionCard
                icon={FileSearch}
                iconColor="text-amber-600 dark:text-amber-400"
                title={t(
                    'gtl.uw.fcl.aboveFCLMembers',
                    'Above-FCL Members & Medical Evidence'
                )}
            >
                <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                    <div className="max-h-[400px] overflow-y-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-700/50 sticky top-0">
                                <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    <th className="py-2.5 px-4 text-left">
                                        {t(
                                            'gtl.uw.fcl.employeeId',
                                            'Employee ID'
                                        )}
                                    </th>
                                    <th className="py-2.5 px-4 text-left">
                                        {t(
                                            'gtl.uw.fcl.memberName',
                                            'Member Name'
                                        )}
                                    </th>
                                    <th className="py-2.5 px-4 text-right">
                                        {t(
                                            'gtl.uw.fcl.sumAssured',
                                            'Sum Assured'
                                        )}
                                    </th>
                                    <th className="py-2.5 px-4 text-right">
                                        {t(
                                            'gtl.uw.fcl.excessAmount',
                                            'Excess Amount'
                                        )}
                                    </th>
                                    <th className="py-2.5 px-4 text-center">
                                        {t(
                                            'gtl.uw.fcl.medicalEvidence',
                                            'Medical Evidence'
                                        )}
                                    </th>
                                    {onUpdateStatus && (
                                        <th className="py-2.5 px-4 text-center">
                                            {t('gtl.uw.fcl.action', 'Action')}
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                {evidenceItems.map((item) => {
                                    const statusCfg =
                                        STATUS_CONFIG[item.status] ||
                                        STATUS_CONFIG.PENDING
                                    return (
                                        <tr
                                            key={item.employeeId}
                                            className="hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors"
                                        >
                                            <td className="py-2.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                                                {item.employeeId}
                                            </td>
                                            <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                                                {item.insuredName}
                                            </td>
                                            <td className="py-2.5 px-4 text-right tabular-nums font-medium text-slate-800 dark:text-slate-200">
                                                {formatCurrency(
                                                    item.sumAssured
                                                )}
                                            </td>
                                            <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-red-600 dark:text-red-400">
                                                {formatCurrency(
                                                    item.excessAmount
                                                )}
                                            </td>
                                            <td className="py-2.5 px-4 text-center">
                                                <span
                                                    className={clsx(
                                                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                                        statusCfg.bgClass
                                                    )}
                                                >
                                                    {statusCfg.icon}
                                                    {statusCfg.label}
                                                </span>
                                            </td>
                                            {onUpdateStatus && (
                                                <td className="py-2.5 px-4 text-center">
                                                    <select
                                                        value={item.status}
                                                        onChange={(e) =>
                                                            onUpdateStatus(
                                                                item.employeeId,
                                                                e.target
                                                                    .value as IMedicalEvidenceItem['status']
                                                            )
                                                        }
                                                        className="text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500"
                                                    >
                                                        <option value="PENDING">
                                                            Pending
                                                        </option>
                                                        <option value="RECEIVED">
                                                            Received
                                                        </option>
                                                        <option value="REVIEWED">
                                                            Reviewed
                                                        </option>
                                                        <option value="WAIVED">
                                                            Waived
                                                        </option>
                                                    </select>
                                                </td>
                                            )}
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </SectionCard>
        </div>
    )
}

// =============================================================================
// FCL KPI Card
// =============================================================================

const FCLKPICard: React.FC<{
    label: string
    value: string
    icon: React.ReactNode
    highlight?: boolean
}> = ({ label, value, icon, highlight = false }) => (
    <div
        className={clsx(
            'rounded-xl border p-3 text-center',
            highlight
                ? 'bg-amber-50/50 border-amber-200/60 dark:bg-amber-900/10 dark:border-amber-700/40'
                : 'bg-white border-slate-200/60 dark:bg-slate-800 dark:border-slate-700/60'
        )}
    >
        <div className="flex items-center justify-center mb-1">{icon}</div>
        <span className="text-lg font-bold text-slate-800 dark:text-slate-200 tabular-nums">
            {value}
        </span>
        <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            {label}
        </p>
    </div>
)
