/**
 * ClaimsFinancialOverview
 *
 * Financial overview section for the Claims Analytics Dashboard.
 * Shows: Claimed vs Approved vs Paid vs Outstanding horizontal bars,
 * plus 3 metric cards: SA Utilization %, Settlement Ratio, Avg Claim-to-SA %.
 */
import { DollarSign } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'

import { MOCK_GTL_CLAIMS, MOCK_GTL_CLAIM_DETAILS } from '../data/mockClaimsData'
import { formatCurrencyShort } from '../utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

interface IFinancialBar {
    label: string
    value: number
    color: string
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsFinancialOverview: React.FC = () => {
    const { t } = useTranslation()

    const metrics = useMemo(() => {
        let totalClaimed = 0
        let totalApproved = 0
        let totalSettled = 0
        let totalOutstanding = 0
        let totalSA = 0

        for (const claim of MOCK_GTL_CLAIMS) {
            totalClaimed += claim.claimedAmount
            const detail = MOCK_GTL_CLAIM_DETAILS[claim.claimId]
            if (detail) {
                totalApproved += detail.financial.approvedAmount
                totalSettled += detail.financial.settledAmount
                totalSA += detail.financial.sumAssured
                if (
                    claim.status === 'OUTSTANDING' ||
                    claim.status === 'UNDER_REVIEW'
                ) {
                    totalOutstanding += detail.financial.claimedAmount
                }
            }
        }

        const paidCount = MOCK_GTL_CLAIMS.filter(
            (c) => c.status === 'PAID'
        ).length
        const settlementRatio =
            MOCK_GTL_CLAIMS.length > 0
                ? (paidCount / MOCK_GTL_CLAIMS.length) * 100
                : 0
        const saUtilization = totalSA > 0 ? (totalClaimed / totalSA) * 100 : 0
        const avgClaimToSA =
            totalSA > 0 && MOCK_GTL_CLAIMS.length > 0
                ? (totalClaimed /
                      MOCK_GTL_CLAIMS.length /
                      (totalSA / MOCK_GTL_CLAIMS.length)) *
                  100
                : 0

        return {
            totalClaimed,
            totalApproved,
            totalSettled,
            totalOutstanding,
            settlementRatio,
            saUtilization,
            avgClaimToSA,
        }
    }, [])

    const bars: IFinancialBar[] = [
        { label: 'Claimed', value: metrics.totalClaimed, color: 'bg-blue-500' },
        {
            label: 'Approved',
            value: metrics.totalApproved,
            color: 'bg-emerald-500',
        },
        {
            label: 'Settled',
            value: metrics.totalSettled,
            color: 'bg-green-500',
        },
        {
            label: 'Outstanding',
            value: metrics.totalOutstanding,
            color: 'bg-amber-500',
        },
    ]

    const maxValue = Math.max(...bars.map((b) => b.value), 1)

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="mb-4 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <DollarSign className="w-5 h-5 text-emerald-500" />
                <h3 className="text-sm font-semibold">
                    {t(
                        'gtl.claimsAnalytics.financialOverview',
                        'Financial Overview'
                    )}
                </h3>
            </div>

            {/* Horizontal bars */}
            <div className="space-y-3 mb-6">
                {bars.map((bar) => (
                    <div key={bar.label} className="flex items-center gap-3">
                        <span className="w-24 text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
                            {bar.label}
                        </span>
                        <div className="flex-1 h-6 bg-slate-100 dark:bg-slate-700 rounded-lg overflow-hidden">
                            <div
                                className={`h-full rounded-lg ${bar.color} flex items-center justify-end pr-2`}
                                style={{
                                    width: `${(bar.value / maxValue) * 100}%`,
                                    minWidth: bar.value > 0 ? '3rem' : '0',
                                }}
                            >
                                {bar.value > 0 && (
                                    <span className="text-[10px] font-bold text-white whitespace-nowrap">
                                        {formatCurrencyShort(bar.value)}
                                    </span>
                                )}
                            </div>
                        </div>
                        <span className="w-16 text-right text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {formatCurrencyShort(bar.value)}
                        </span>
                    </div>
                ))}
            </div>

            {/* 3 metric cards */}
            <div className="grid grid-cols-3 gap-3">
                <MetricBox
                    label={t(
                        'gtl.claimsAnalytics.saUtilization',
                        'SA Utilization'
                    )}
                    value={`${metrics.saUtilization.toFixed(1)}%`}
                />
                <MetricBox
                    label={t(
                        'gtl.claimsAnalytics.settlementRatio',
                        'Settlement Ratio'
                    )}
                    value={`${metrics.settlementRatio.toFixed(1)}%`}
                />
                <MetricBox
                    label={t(
                        'gtl.claimsAnalytics.avgClaimToSA',
                        'Avg Claim/SA'
                    )}
                    value={`${metrics.avgClaimToSA.toFixed(1)}%`}
                />
            </div>
        </div>
    )
}

// ============================================================================
// Sub-component
// ============================================================================

const MetricBox: React.FC<{ label: string; value: string }> = ({
    label,
    value,
}) => (
    <div className="rounded-lg bg-slate-50 dark:bg-slate-700/30 border border-slate-200/60 dark:border-slate-600/40 p-3 text-center">
        <span className="text-xl font-bold text-slate-800 dark:text-slate-200 tabular-nums">
            {value}
        </span>
        <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            {label}
        </p>
    </div>
)
