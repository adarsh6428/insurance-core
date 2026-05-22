/**
 * ClaimsDemographicsGrid
 *
 * 2x2 grid of donut charts: Relationship, Type, Gender, Status.
 * Includes a "By Count" / "By Amount" toggle for the donuts.
 */
import React, { useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { DonutChart } from '../../components/charts/DonutChart'
import { assignColors, formatCurrencyShort } from '../../utils/chartUtils'
import type { IChartDataItem } from '../../services/ghiClaimsAnalyticsService'
import { MetricWithTooltip } from './MetricWithTooltip'

// ============================================================================
// Types
// ============================================================================

interface IClaimsDemographicsGridProps {
    claimsByRelationship: IChartDataItem[]
    claimsByType: IChartDataItem[]
    claimsByGender: IChartDataItem[]
    claimsByStatus: IChartDataItem[]
}

type ViewMode = 'count' | 'amount'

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

export const ClaimsDemographicsGrid: React.FC<IClaimsDemographicsGridProps> = ({
    claimsByRelationship,
    claimsByType,
    claimsByGender,
    claimsByStatus,
}) => {
    const { t } = useTranslation()
    const [viewMode, setViewMode] = useState<ViewMode>('count')

    const prepareData = (items: IChartDataItem[]) => {
        const mapped = items.map((item) => ({
            ...item,
            value:
                viewMode === 'count' ? (item.count ?? item.value) : item.value,
        }))
        return assignColors(mapped)
    }

    const formatter =
        viewMode === 'count' ? (v: number) => String(v) : formatCurrencyShort

    return (
        <div className="space-y-3">
            {/* Toggle */}
            <div className="flex items-center justify-between">
                <MetricWithTooltip
                    metricKey="demographics"
                    label={t(
                        'ghi.claimsAnalytics.demographics',
                        'Demographics'
                    )}
                    className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                />
                <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-700">
                    {(['count', 'amount'] as ViewMode[]).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => setViewMode(mode)}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                                viewMode === mode
                                    ? 'bg-white text-slate-800 shadow-sm dark:bg-slate-600 dark:text-slate-100'
                                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                        >
                            {mode === 'count'
                                ? t('ghi.claimsAnalytics.byCount', 'By Count')
                                : t(
                                      'ghi.claimsAnalytics.byAmount',
                                      'By Amount'
                                  )}
                        </button>
                    ))}
                </div>
            </div>

            {/* 2x2 Grid */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <ChartCard
                    title={t(
                        'ghi.claimsAnalytics.byRelationship',
                        'By Relationship'
                    )}
                >
                    <DonutChart
                        data={prepareData(claimsByRelationship)}
                        height={220}
                        valueFormatter={formatter}
                        innerRadius={45}
                        outerRadius={75}
                    />
                </ChartCard>
                <ChartCard
                    title={t(
                        'ghi.claimsAnalytics.byClaimType',
                        'By Claim Type'
                    )}
                >
                    <DonutChart
                        data={prepareData(claimsByType)}
                        height={220}
                        valueFormatter={formatter}
                        innerRadius={45}
                        outerRadius={75}
                    />
                </ChartCard>
                <ChartCard
                    title={t('ghi.claimsAnalytics.byGender', 'By Gender')}
                >
                    <DonutChart
                        data={prepareData(claimsByGender)}
                        height={220}
                        valueFormatter={formatter}
                        innerRadius={45}
                        outerRadius={75}
                    />
                </ChartCard>
                <ChartCard
                    title={t('ghi.claimsAnalytics.byStatus', 'By Status')}
                >
                    <DonutChart
                        data={prepareData(claimsByStatus)}
                        height={220}
                        valueFormatter={formatter}
                        innerRadius={45}
                        outerRadius={75}
                    />
                </ChartCard>
            </div>
        </div>
    )
}
