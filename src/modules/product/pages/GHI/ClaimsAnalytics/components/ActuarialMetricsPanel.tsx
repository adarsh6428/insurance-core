/**
 * ActuarialMetricsPanel
 *
 * Displays all 33 actuarial metrics computed from claims data.
 * Uses Accordion for collapsible sections with detailed breakdowns
 * including loss ratio, IBNR, cashless/reimbursement splits, pre-auth,
 * special claims flags, and manual-only indicators.
 */
import React from 'react'
import {
    TrendingUp,
    Shield,
    AlertTriangle,
    Clock,
    Stethoscope,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { Badge } from '@/components/ui/Badge'
import { formatAmount } from '@/utils/formatters'
import { formatPercentage, formatCurrencyShort } from '../../utils/chartUtils'
import type { IActuarialMetrics } from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IActuarialMetricsPanelProps {
    metrics: IActuarialMetrics
}

// ============================================================================
// Helpers
// ============================================================================

function getLRColor(lr: number | null): string {
    if (lr === null) return 'text-slate-400'
    if (lr < 60) return 'text-emerald-600 dark:text-emerald-400'
    if (lr <= 80) return 'text-amber-600 dark:text-amber-400'
    return 'text-rose-600 dark:text-rose-400'
}

function getLRBadgeVariant(
    lr: number | null
): 'success' | 'warning' | 'danger' | 'default' {
    if (lr === null) return 'default'
    if (lr < 60) return 'success'
    if (lr <= 80) return 'warning'
    return 'danger'
}

const NA = 'N/A'

function fmtNum(val: number | null | undefined): string {
    if (val === null || val === undefined) return NA
    return formatAmount(val)
}

function fmtPct(val: number | null | undefined): string {
    if (val === null || val === undefined) return NA
    return formatPercentage(val)
}

function fmtCount(val: number): string {
    return String(val)
}

// ============================================================================
// Sub-components
// ============================================================================

const MetricRow: React.FC<{
    label: string
    metricKey?: string
    value: string
    className?: string
}> = ({ label, metricKey, value, className }) => (
    <div className="flex items-center justify-between py-1.5">
        {metricKey ? (
            <MetricWithTooltip
                metricKey={metricKey}
                label={label}
                className="text-xs text-slate-500 dark:text-slate-400"
            />
        ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
                {label}
            </span>
        )}
        <span
            className={`text-sm font-semibold ${className || 'text-slate-800 dark:text-slate-200'}`}
        >
            {value}
        </span>
    </div>
)

const SectionHeader: React.FC<{
    icon: React.ReactNode
    title: string
    metricKey?: string
}> = ({ icon, title, metricKey }) => (
    <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
            {icon}
        </div>
        {metricKey ? (
            <MetricWithTooltip
                metricKey={metricKey}
                label={title}
                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
            />
        ) : (
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {title}
            </span>
        )}
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const ActuarialMetricsPanel: React.FC<IActuarialMetricsPanelProps> = ({
    metrics,
}) => {
    const { t } = useTranslation()

    return (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <Accordion defaultOpen={['actuarial']}>
                {({ isOpen, toggle }) => (
                    <AccordionItem
                        id="actuarial"
                        isOpen={isOpen('actuarial')}
                        onToggle={() => toggle('actuarial')}
                        headerClassName="px-4 py-3"
                        bodyClassName="px-4 pb-4"
                        header={
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 text-white flex items-center justify-center">
                                    <TrendingUp className="w-3.5 h-3.5" />
                                </div>
                                <MetricWithTooltip
                                    metricKey="actuarialSummary"
                                    label={t(
                                        'ghi.analytics.actuarialSummary',
                                        'Actuarial Summary'
                                    )}
                                    className="text-sm font-bold text-slate-800 dark:text-slate-100"
                                />
                                {metrics.lrRatio !== null && (
                                    <Badge
                                        variant={getLRBadgeVariant(
                                            metrics.lrRatio
                                        )}
                                        size="xs"
                                    >
                                        LR {fmtPct(metrics.lrRatio)}
                                    </Badge>
                                )}
                            </div>
                        }
                    >
                        <div className="space-y-4 pt-2">
                            {/* Row 1: Loss Ratio + IBNR */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="rounded-lg border border-slate-100 dark:border-slate-700 p-3">
                                    <SectionHeader
                                        icon={
                                            <TrendingUp className="w-3 h-3 text-blue-500" />
                                        }
                                        title="Loss Ratio"
                                        metricKey="lrRatio"
                                    />
                                    <div className="mt-2 space-y-0.5">
                                        <MetricRow
                                            label="LR Ratio"
                                            metricKey="lrRatio"
                                            value={fmtPct(metrics.lrRatio)}
                                            className={getLRColor(
                                                metrics.lrRatio
                                            )}
                                        />
                                        <MetricRow
                                            label="LR with LAG"
                                            metricKey="lrRatioLag"
                                            value={fmtPct(metrics.lrRatioLag)}
                                        />
                                        <MetricRow
                                            label="Paid-to-Claim Ratio"
                                            metricKey="paidToClaimRatio"
                                            value={fmtPct(
                                                metrics.paidToClaimRatio
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="rounded-lg border border-slate-100 dark:border-slate-700 p-3">
                                    <SectionHeader
                                        icon={
                                            <Shield className="w-3 h-3 text-emerald-500" />
                                        }
                                        title="IBNR & Annualized"
                                        metricKey="ibnr"
                                    />
                                    <div className="mt-2 space-y-0.5">
                                        <MetricRow
                                            label="IBNR"
                                            metricKey="ibnr"
                                            value={fmtNum(metrics.ibnr)}
                                        />
                                        <MetricRow
                                            label="Claims + IBNR"
                                            metricKey="claimsWithIBNRAmount"
                                            value={fmtNum(
                                                metrics.claimsWithIBNRAmount
                                            )}
                                        />
                                        <MetricRow
                                            label="Annualized Claims"
                                            metricKey="annualizedClaimsAmount"
                                            value={formatCurrencyShort(
                                                metrics.annualizedClaimsAmount
                                            )}
                                        />
                                        <MetricRow
                                            label="Annualized Count"
                                            metricKey="annualizedClaimsCount"
                                            value={fmtCount(
                                                Math.round(
                                                    metrics.annualizedClaimsCount
                                                )
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Row 2: Claims Split Table */}
                            <div className="rounded-lg border border-slate-100 dark:border-slate-700 p-3">
                                <SectionHeader
                                    icon={
                                        <Stethoscope className="w-3 h-3 text-violet-500" />
                                    }
                                    title="Claims Split"
                                />
                                <div className="mt-2 overflow-x-auto">
                                    <table className="w-full text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-100 dark:border-slate-700">
                                                <th className="py-1.5 text-left font-medium text-slate-500 dark:text-slate-400" />
                                                <th className="py-1.5 text-right font-medium text-slate-500 dark:text-slate-400">
                                                    Paid (Count)
                                                </th>
                                                <th className="py-1.5 text-right font-medium text-slate-500 dark:text-slate-400">
                                                    Paid (Amt)
                                                </th>
                                                <th className="py-1.5 text-right font-medium text-slate-500 dark:text-slate-400">
                                                    OS (Count)
                                                </th>
                                                <th className="py-1.5 text-right font-medium text-slate-500 dark:text-slate-400">
                                                    OS (Amt)
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-slate-800 dark:text-slate-200">
                                            <tr className="border-b border-slate-50 dark:border-slate-700/50">
                                                <td className="py-1.5 font-medium">
                                                    Cashless
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {fmtCount(
                                                        metrics.cashlessPaidCount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {formatCurrencyShort(
                                                        metrics.cashlessPaidAmount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {fmtCount(
                                                        metrics.cashlessOSCount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {formatCurrencyShort(
                                                        metrics.cashlessOSAmount
                                                    )}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-slate-50 dark:border-slate-700/50">
                                                <td className="py-1.5 font-medium">
                                                    Reimb
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {fmtCount(
                                                        metrics.reimbursementPaidCount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {formatCurrencyShort(
                                                        metrics.reimbursementPaidAmount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {fmtCount(
                                                        metrics.reimbursementOSCount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {formatCurrencyShort(
                                                        metrics.reimbursementOSAmount
                                                    )}
                                                </td>
                                            </tr>
                                            <tr className="border-b border-slate-50 dark:border-slate-700/50 font-semibold">
                                                <td className="py-1.5">
                                                    Total
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {fmtCount(
                                                        metrics.totalPaidCount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {formatCurrencyShort(
                                                        metrics.totalPaidAmount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {fmtCount(
                                                        metrics.totalOSCount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {formatCurrencyShort(
                                                        metrics.totalOSAmount
                                                    )}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="py-1.5 font-medium text-slate-500 dark:text-slate-400">
                                                    Reimb Closed
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {fmtCount(
                                                        metrics.reimbursementClosedCount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {formatCurrencyShort(
                                                        metrics.reimbursementClosedAmount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right text-slate-400">
                                                    —
                                                </td>
                                                <td className="py-1.5 text-right text-slate-400">
                                                    —
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Row 3: Special Claims + Pre-Auth */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="rounded-lg border border-slate-100 dark:border-slate-700 p-3">
                                    <SectionHeader
                                        icon={
                                            <AlertTriangle className="w-3 h-3 text-amber-500" />
                                        }
                                        title="Special Claims"
                                    />
                                    <div className="mt-2 space-y-0.5">
                                        <div className="flex items-center justify-between py-1.5">
                                            <MetricWithTooltip
                                                metricKey="deathClaimCount"
                                                label="Death Claims"
                                                className="text-xs text-slate-500 dark:text-slate-400"
                                            />
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-sm font-semibold">
                                                    {fmtCount(
                                                        metrics.deathClaimCount
                                                    )}
                                                </span>
                                                <Badge
                                                    variant={
                                                        metrics.deathClaimCount >
                                                        0
                                                            ? 'warning'
                                                            : 'success'
                                                    }
                                                    size="xs"
                                                >
                                                    {metrics.deathClaimCount > 0
                                                        ? 'Y'
                                                        : 'N'}
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between py-1.5">
                                            <MetricWithTooltip
                                                metricKey="chronicClaimCount"
                                                label="Chronic Claims"
                                                className="text-xs text-slate-500 dark:text-slate-400"
                                            />
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-sm font-semibold">
                                                    {fmtCount(
                                                        metrics.chronicClaimCount
                                                    )}
                                                </span>
                                                <Badge
                                                    variant={
                                                        metrics.chronicClaimCount >
                                                        0
                                                            ? 'warning'
                                                            : 'success'
                                                    }
                                                    size="xs"
                                                >
                                                    {metrics.chronicClaimCount >
                                                    0
                                                        ? 'Y'
                                                        : 'N'}
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between py-1.5">
                                            <MetricWithTooltip
                                                metricKey="rtaClaimCount"
                                                label="RTA Claims"
                                                className="text-xs text-slate-500 dark:text-slate-400"
                                            />
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-sm font-semibold">
                                                    {fmtCount(
                                                        metrics.rtaClaimCount
                                                    )}
                                                </span>
                                                <Badge
                                                    variant={
                                                        metrics.rtaClaimCount >
                                                        0
                                                            ? 'warning'
                                                            : 'success'
                                                    }
                                                    size="xs"
                                                >
                                                    {metrics.rtaClaimCount > 0
                                                        ? 'Y'
                                                        : 'N'}
                                                </Badge>
                                            </div>
                                        </div>
                                        <MetricRow
                                            label="Surgical (% of total)"
                                            metricKey="percentOfSurgicalClaims"
                                            value={fmtPct(
                                                metrics.percentOfSurgicalClaims
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="rounded-lg border border-slate-100 dark:border-slate-700 p-3">
                                    <SectionHeader
                                        icon={
                                            <Clock className="w-3 h-3 text-teal-500" />
                                        }
                                        title="Pre-Auth & Dates"
                                        metricKey="preAuthClaimCount"
                                    />
                                    <div className="mt-2 space-y-0.5">
                                        <MetricRow
                                            label="Pre-Auth Count"
                                            metricKey="preAuthClaimCount"
                                            value={fmtCount(
                                                metrics.preAuthClaimCount
                                            )}
                                        />
                                        <MetricRow
                                            label="Pre-Auth Amount"
                                            value={fmtNum(
                                                metrics.preAuthClaimAmount
                                            )}
                                        />
                                        <MetricRow
                                            label="Last Updated"
                                            value={
                                                metrics.lastClaimUpdatedDate ||
                                                NA
                                            }
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Row 4: Manual-only fields (greyed out) */}
                            <div className="rounded-lg border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                                        Manual Input Required
                                    </span>
                                </div>
                                <div className="space-y-0.5">
                                    <MetricRow
                                        label="Avg Inflation (3yr)"
                                        metricKey="avgInflationThreeYears"
                                        value={
                                            metrics.avgInflationThreeYears !==
                                            null
                                                ? fmtPct(
                                                      metrics.avgInflationThreeYears
                                                  )
                                                : 'N/A — requires multi-year historical data'
                                        }
                                        className="text-slate-400 dark:text-slate-500"
                                    />
                                    <MetricRow
                                        label="RR Availability (3yr)"
                                        metricKey="rrAvailabilityThreeYears"
                                        value={
                                            metrics.rrAvailabilityThreeYears !==
                                            null
                                                ? fmtPct(
                                                      metrics.rrAvailabilityThreeYears
                                                  )
                                                : 'N/A — requires external reserve data'
                                        }
                                        className="text-slate-400 dark:text-slate-500"
                                    />
                                </div>
                            </div>
                        </div>
                    </AccordionItem>
                )}
            </Accordion>
        </div>
    )
}
