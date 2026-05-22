/**
 * HRClaimsCharts Component
 *
 * 2x2 chart grid showing claims analytics:
 * - Top left: Claims by Type (DonutChart)
 * - Top right: Claims by Status (DonutChart)
 * - Bottom left: Top 10 Diagnoses (HorizontalBarChart)
 * - Bottom right: Claims by Age Band (VerticalBarChart)
 *
 * Reuses chart components from ClaimsAnalytics.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { DonutChart } from '../../components/charts/DonutChart'
import { HorizontalBarChart } from '../../components/charts/HorizontalBarChart'
import { VerticalBarChart } from '../../components/charts/VerticalBarChart'
import { formatCurrencyShort, assignColors } from '../../utils/chartUtils'
import type { IClaimsAnalytics } from '../../services/ghiClaimsAnalyticsService'

// ============================================================================
// Types
// ============================================================================

interface IHRClaimsChartsProps {
    analytics: IClaimsAnalytics
}

// ============================================================================
// Chart card wrapper
// ============================================================================

const ChartCard: React.FC<{ title: string; children: React.ReactNode }> = ({
    title,
    children,
}) => (
    <div
        className={
            'rounded-xl border border-slate-200 bg-white p-4 shadow-sm ' +
            'dark:border-slate-700 dark:bg-slate-800'
        }
    >
        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
            {title}
        </h3>
        {children}
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const HRClaimsCharts: React.FC<IHRClaimsChartsProps> = ({
    analytics,
}) => {
    const { t } = useTranslation()

    const typeData = assignColors(analytics.claimsByType)
    const statusData = assignColors(analytics.claimsByStatus)
    const diagnosisData = assignColors(analytics.claimsByDiagnosis)
    const ageBandData = assignColors(analytics.claimsByAgeBand)

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Top left: Claims by Type */}
            <ChartCard
                title={t('ghi.hrAnalytics.claimsByType', 'Claims by Type')}
            >
                <DonutChart
                    data={typeData}
                    height={260}
                    valueFormatter={(v) => String(v)}
                    innerRadius={50}
                    outerRadius={85}
                />
            </ChartCard>

            {/* Top right: Claims by Status */}
            <ChartCard
                title={t('ghi.hrAnalytics.claimsByStatus', 'Claims by Status')}
            >
                <DonutChart
                    data={statusData}
                    height={260}
                    valueFormatter={(v) => String(v)}
                    innerRadius={50}
                    outerRadius={85}
                />
            </ChartCard>

            {/* Bottom left: Top 10 Diagnoses */}
            <ChartCard
                title={t('ghi.hrAnalytics.topDiagnoses', 'Top 10 Diagnoses')}
            >
                <HorizontalBarChart
                    data={diagnosisData}
                    height={300}
                    valueFormatter={formatCurrencyShort}
                />
            </ChartCard>

            {/* Bottom right: Claims by Age Band */}
            <ChartCard
                title={t(
                    'ghi.hrAnalytics.claimsByAgeBand',
                    'Claims by Age Band'
                )}
            >
                <VerticalBarChart
                    data={ageBandData}
                    height={300}
                    valueFormatter={formatCurrencyShort}
                />
            </ChartCard>
        </div>
    )
}
