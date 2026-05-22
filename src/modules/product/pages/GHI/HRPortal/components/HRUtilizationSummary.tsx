/**
 * HRUtilizationSummary Component
 *
 * Text summary section showing utilization metrics:
 * - % employees who filed claims
 * - % cashless vs reimbursement
 * - Average claim TAT
 * - Remaining SI utilization
 */
import React from 'react'
import { Clock, Shield, Wallet, UserCheck } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'
import type { IClaimsAnalytics } from '../../services/ghiClaimsAnalyticsService'
import { formatPercentage } from '../../utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

interface IHRUtilizationSummaryProps {
    analytics: IClaimsAnalytics
}

interface IMetricItem {
    key: string
    icon: React.ReactNode
    label: string
    value: string
    description: string
}

// ============================================================================
// Component
// ============================================================================

export const HRUtilizationSummary: React.FC<IHRUtilizationSummaryProps> = ({
    analytics,
}) => {
    const { t } = useTranslation()

    const metrics: IMetricItem[] = [
        {
            key: 'claimantPercent',
            icon: <UserCheck className="h-5 w-5 text-blue-500" />,
            label: t(
                'ghi.hrAnalytics.employeesFiledClaims',
                'Employees Filed Claims'
            ),
            value: formatPercentage(analytics.claimantPercent),
            description: t(
                'ghi.hrAnalytics.claimantDescription',
                '{{count}} out of {{total}} unique members have filed at least one claim.',
                {
                    count: analytics.uniqueClaimants,
                    total: analytics.totalLives,
                }
            ),
        },
        {
            key: 'cashlessVsReimb',
            icon: <Shield className="h-5 w-5 text-emerald-500" />,
            label: t(
                'ghi.hrAnalytics.cashlessVsReimbursement',
                'Cashless vs Reimbursement'
            ),
            value: `${formatPercentage(analytics.cashlessPercent)} / ${formatPercentage(analytics.reimbursementPercent)}`,
            description: t(
                'ghi.hrAnalytics.cashlessDescription',
                'Cashless claims account for {{cashless}}% and reimbursement claims for {{reimb}}% of total claims.',
                {
                    cashless: analytics.cashlessPercent.toFixed(1),
                    reimb: analytics.reimbursementPercent.toFixed(1),
                }
            ),
        },
        {
            key: 'avgTAT',
            icon: <Clock className="h-5 w-5 text-amber-500" />,
            label: t('ghi.hrAnalytics.avgClaimTAT', 'Average Claim TAT'),
            value: `${analytics.avgTurnaroundDays} ${t('ghi.hrAnalytics.days', 'days')}`,
            description: t(
                'ghi.hrAnalytics.tatDescription',
                'Average turnaround time from claim submission to settlement is {{days}} days.',
                { days: analytics.avgTurnaroundDays }
            ),
        },
        {
            key: 'remainingSI',
            icon: <Wallet className="h-5 w-5 text-violet-500" />,
            label: t(
                'ghi.hrAnalytics.remainingSIUtilization',
                'Remaining SI Utilization'
            ),
            value: formatAmount(analytics.remainingSI),
            description: t(
                'ghi.hrAnalytics.siDescription',
                'Total SI utilized: {{utilized}}% ({{settled}} settled out of {{total}} total SI).',
                {
                    utilized: analytics.utilizationPercent.toFixed(1),
                    settled: formatAmount(analytics.totalSettledAmount),
                    total: formatAmount(analytics.totalSumInsured),
                }
            ),
        },
    ]

    return (
        <div
            className={
                'rounded-xl border border-slate-200 bg-white p-5 shadow-sm ' +
                'dark:border-slate-700 dark:bg-slate-800'
            }
        >
            <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('ghi.hrAnalytics.utilizationSummary', 'Utilization Summary')}
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {metrics.map((metric) => (
                    <div key={metric.key} className="flex gap-3">
                        <div className="mt-0.5 shrink-0">{metric.icon}</div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {metric.label}
                            </p>
                            <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                                {metric.value}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {metric.description}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
