/**
 * ClaimsMedicalInsights
 *
 * Side-by-side: Top 10 Diagnoses + Top 10 Hospitals (HorizontalBarCharts)
 * Plus optional Room Type donut.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { HorizontalBarChart } from '../../components/charts/HorizontalBarChart'
import { DonutChart } from '../../components/charts/DonutChart'
import {
    formatCurrencyShort,
    assignColors,
    CHART_COLORS,
} from '../../utils/chartUtils'
import type { IChartDataItem } from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsMedicalInsightsProps {
    claimsByDiagnosis: IChartDataItem[]
    claimsByHospital: IChartDataItem[]
    claimsByRoomType: IChartDataItem[]
}

// ============================================================================
// Chart card wrapper
// ============================================================================

const ChartCard: React.FC<{ title: string; children: React.ReactNode }> = ({
    title,
    children,
}) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
            {title}
        </h3>
        {children}
    </div>
)

// ============================================================================
// Component
// ============================================================================

export const ClaimsMedicalInsights: React.FC<IClaimsMedicalInsightsProps> = ({
    claimsByDiagnosis,
    claimsByHospital,
    claimsByRoomType,
}) => {
    const { t } = useTranslation()

    const diagData = assignColors(claimsByDiagnosis)
    const hospData = claimsByHospital.map((item, idx) => ({
        ...item,
        color: CHART_COLORS[idx % CHART_COLORS.length],
    }))
    const roomData = assignColors(claimsByRoomType)

    return (
        <div className="space-y-4">
            <MetricWithTooltip
                metricKey="medicalInsights"
                label={t(
                    'ghi.claimsAnalytics.medicalInsights',
                    'Medical Insights'
                )}
                className="text-sm font-semibold text-slate-700 dark:text-slate-300"
            />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <ChartCard
                    title={t(
                        'ghi.claimsAnalytics.topDiagnoses',
                        'Top 10 Diagnoses'
                    )}
                >
                    <HorizontalBarChart
                        data={diagData}
                        height={300}
                        valueFormatter={formatCurrencyShort}
                    />
                </ChartCard>
                <ChartCard
                    title={t(
                        'ghi.claimsAnalytics.topHospitals',
                        'Top 10 Hospitals'
                    )}
                >
                    <HorizontalBarChart
                        data={hospData}
                        height={300}
                        valueFormatter={formatCurrencyShort}
                        color={CHART_COLORS[4]}
                    />
                </ChartCard>
            </div>
            {roomData.length > 0 && (
                <ChartCard
                    title={t(
                        'ghi.claimsAnalytics.roomTypeDistribution',
                        'Room Type Distribution'
                    )}
                >
                    <DonutChart
                        data={roomData}
                        height={240}
                        valueFormatter={(v) => String(v)}
                        innerRadius={50}
                        outerRadius={80}
                    />
                </ChartCard>
            )}
        </div>
    )
}
