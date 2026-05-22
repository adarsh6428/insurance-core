/**
 * ActuarialMetricsPanel
 *
 * Actuarial metrics for GTL: Expected Deaths, Actual Deaths, A/E Ratio,
 * Crude Mortality Rate, EMR, IBNR, and annualized projections.
 * Uses experience rating data from the GTL claims analytics service.
 */
import { TrendingUp, Shield, AlertTriangle, Clock } from 'lucide-react'
import React from 'react'

import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { Badge } from '@/components/ui/Badge'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IGTLActuarialMetrics } from '../../services/gtlClaimsAnalyticsService'
import { formatPercentage, formatCurrencyShort } from '../utils/chartUtils'

import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IActuarialMetricsPanelProps {
    metrics: IGTLActuarialMetrics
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
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-700">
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
                                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 text-white">
                                    <TrendingUp className="h-3.5 w-3.5" />
                                </div>
                                <MetricWithTooltip
                                    metricKey="lrRatio"
                                    label={t(
                                        'gtl.claimsAnalytics.actuarialSummary',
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
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="rounded-lg border border-slate-100 p-3 dark:border-slate-700">
                                    <SectionHeader
                                        icon={
                                            <TrendingUp className="h-3 w-3 text-blue-500" />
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
                                            value={fmtPct(metrics.lrRatioLag)}
                                        />
                                        <MetricRow
                                            label="Paid-to-Claim Ratio"
                                            value={fmtPct(
                                                metrics.paidToClaimRatio
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="rounded-lg border border-slate-100 p-3 dark:border-slate-700">
                                    <SectionHeader
                                        icon={
                                            <Shield className="h-3 w-3 text-emerald-500" />
                                        }
                                        title="IBNR & Annualized"
                                    />
                                    <div className="mt-2 space-y-0.5">
                                        <MetricRow
                                            label="IBNR"
                                            value={fmtNum(metrics.ibnr)}
                                        />
                                        <MetricRow
                                            label="Claims + IBNR"
                                            value={fmtNum(
                                                metrics.claimsWithIBNRAmount
                                            )}
                                        />
                                        <MetricRow
                                            label="Annualized Claims"
                                            value={formatCurrencyShort(
                                                metrics.annualizedClaimsAmount
                                            )}
                                        />
                                        <MetricRow
                                            label="Annualized Count"
                                            value={fmtCount(
                                                Math.round(
                                                    metrics.annualizedClaimsCount
                                                )
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Row 2: Mortality & EMR */}
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="rounded-lg border border-slate-100 p-3 dark:border-slate-700">
                                    <SectionHeader
                                        icon={
                                            <AlertTriangle className="h-3 w-3 text-rose-500" />
                                        }
                                        title="Mortality"
                                        metricKey="mortalityRate"
                                    />
                                    <div className="mt-2 space-y-0.5">
                                        <MetricRow
                                            label="Mortality Rate (per mille)"
                                            metricKey="mortalityRate"
                                            value={
                                                metrics.mortalityRate !== null
                                                    ? `${metrics.mortalityRate.toFixed(2)}`
                                                    : NA
                                            }
                                        />
                                        <MetricRow
                                            label="EMR (A/E Ratio)"
                                            value={
                                                metrics.emr !== null
                                                    ? metrics.emr.toFixed(2)
                                                    : NA
                                            }
                                        />
                                        <MetricRow
                                            label="Death Claims"
                                            value={fmtCount(
                                                metrics.deathClaimCount
                                            )}
                                        />
                                        <MetricRow
                                            label="Accidental Deaths"
                                            value={fmtCount(
                                                metrics.accidentalDeathCount
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="rounded-lg border border-slate-100 p-3 dark:border-slate-700">
                                    <SectionHeader
                                        icon={
                                            <Clock className="h-3 w-3 text-teal-500" />
                                        }
                                        title="Flags & Rates"
                                    />
                                    <div className="mt-2 space-y-0.5">
                                        <MetricRow
                                            label="Investigation Rate"
                                            metricKey="investigationPercent"
                                            value={fmtPct(
                                                metrics.investigationRate
                                            )}
                                        />
                                        <MetricRow
                                            label="Early Claim Rate"
                                            value={fmtPct(
                                                metrics.earlyClaimRate
                                            )}
                                        />
                                        <MetricRow
                                            label="Above FCL Count"
                                            value={fmtCount(
                                                metrics.aboveFCLCount
                                            )}
                                        />
                                        <MetricRow
                                            label="Last Claim Date"
                                            value={
                                                metrics.lastClaimUpdatedDate ||
                                                NA
                                            }
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Row 3: Paid / Outstanding summary */}
                            <div className="rounded-lg border border-slate-100 p-3 dark:border-slate-700">
                                <SectionHeader
                                    icon={
                                        <TrendingUp className="h-3 w-3 text-violet-500" />
                                    }
                                    title="Paid / Outstanding Split"
                                />
                                <div className="mt-2 overflow-x-auto">
                                    <table className="w-full text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-100 dark:border-slate-700">
                                                <th className="py-1.5 text-left font-medium text-slate-500 dark:text-slate-400" />
                                                <th className="py-1.5 text-right font-medium text-slate-500 dark:text-slate-400">
                                                    Count
                                                </th>
                                                <th className="py-1.5 text-right font-medium text-slate-500 dark:text-slate-400">
                                                    Amount
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-slate-800 dark:text-slate-200">
                                            <tr className="border-b border-slate-50 dark:border-slate-700/50">
                                                <td className="py-1.5 font-medium">
                                                    Paid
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
                                            </tr>
                                            <tr className="border-b border-slate-50 dark:border-slate-700/50">
                                                <td className="py-1.5 font-medium">
                                                    Outstanding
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
                                            <tr className="font-semibold">
                                                <td className="py-1.5">
                                                    Total Incurred
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {fmtCount(
                                                        metrics.totalPaidCount +
                                                            metrics.totalOSCount
                                                    )}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {formatCurrencyShort(
                                                        metrics.totalPaidAmount +
                                                            metrics.totalOSAmount
                                                    )}
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </AccordionItem>
                )}
            </Accordion>
        </div>
    )
}
