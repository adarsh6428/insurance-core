/**
 * ClaimsAnalyticsDashboard
 *
 * Main dashboard layout for GTL Claims Analytics.
 * Sections: Header, Risk Summary, KPIs, Quick Stats, Section Nav,
 * Overview (Trend + Actuarial), Mortality (Age Band + Occupation + COD),
 * Severity, Large Claims, Trends.
 */
import { BarChart3, AlertCircle } from 'lucide-react'
import React, { useState, useCallback } from 'react'
import { useParams } from 'react-router-dom'

import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import { useGTLClaimsAnalytics } from '../hooks/useGTLClaimsAnalytics'

import { ActuarialMetricsPanel } from './ActuarialMetricsPanel'
import { CauseOfDeathChart } from './CauseOfDeathChart'
import { TrendLineChart } from './charts/TrendLineChart'
import { ClaimsAnalyticsFilterBar } from './ClaimsAnalyticsFilterBar'
import type { IClaimsAnalyticsFilters } from './ClaimsAnalyticsFilterBar'
import { ClaimsDemographicsGrid } from './ClaimsDemographicsGrid'
import { ClaimsFinancialOverview } from './ClaimsFinancialOverview'
import { ClaimsKPIRow } from './ClaimsKPIRow'
import { ClaimsLargeClaimsTable } from './ClaimsLargeClaimsTable'
import { ClaimsQuickStats } from './ClaimsQuickStats'
import { ClaimsRiskIndicators } from './ClaimsRiskIndicators'
import { ClaimsRiskSummary } from './ClaimsRiskSummary'
import { ClaimsSectionNav } from './ClaimsSectionNav'
import { MortalityAnalysisPanel } from './MortalityAnalysisPanel'
import { SeverityDistributionChart } from './SeverityDistributionChart'

// ============================================================================
// Types
// ============================================================================

interface IClaimsAnalyticsDashboardProps {
    groupId?: string
}

// ============================================================================
// Component
// ============================================================================

export const ClaimsAnalyticsDashboard: React.FC<
    IClaimsAnalyticsDashboardProps
> = ({ groupId: groupIdProp }) => {
    const { t } = useTranslation()
    const params = useParams<{ groupId: string }>()
    const groupId = groupIdProp || params.groupId

    const { analytics, filteredAnalytics, riskSummary, isLoading } =
        useGTLClaimsAnalytics(groupId)

    const displayResult = filteredAnalytics ?? analytics
    const displayBase = displayResult?.base ?? null

    const [dashFilters, setDashFilters] = useState<IClaimsAnalyticsFilters>({
        department: '',
        causeOfDeath: '',
        claimType: '',
        status: '',
    })

    const handleFilterChange = useCallback(
        (update: Partial<IClaimsAnalyticsFilters>) => {
            setDashFilters((prev) => ({ ...prev, ...update }))
        },
        []
    )

    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    if (!displayBase || displayBase.totalClaims === 0) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'gtl.claimsAnalytics.noData',
                            'No Claims Data Available'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.claimsAnalytics.noDataDescription',
                            'Upload claims data from the History step or UW Review to see analytics here.'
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
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 dark:bg-primary-900/30">
                    <BarChart3 className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {t(
                            'gtl.claimsAnalytics.title',
                            'Death Claims Analytics'
                        )}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.claimsAnalytics.subtitle',
                            'Mortality analysis, actuarial metrics, and risk assessment'
                        )}
                    </p>
                </div>
            </div>

            {/* Risk Summary Banner */}
            {riskSummary && <ClaimsRiskSummary summary={riskSummary} />}

            {/* Hero KPIs (5 cards) */}
            <ClaimsKPIRow analytics={displayBase} />

            {/* Quick Stats Row */}
            <ClaimsQuickStats
                analytics={displayBase}
                actuarial={displayResult?.actuarial ?? null}
            />

            {/* Section Nav (sticky) */}
            <ClaimsSectionNav />

            {/* Filter Bar */}
            <ClaimsAnalyticsFilterBar
                filters={dashFilters}
                onFilterChange={handleFilterChange}
            />

            {/* Risk Indicators */}
            <ClaimsRiskIndicators />

            {/* Financial Overview */}
            <ClaimsFinancialOverview />

            {/* Demographics Grid */}
            <ClaimsDemographicsGrid />

            {/* Section: Overview */}
            <div id="gtl-claims-overview" className="scroll-mt-14 space-y-5">
                {displayResult?.actuarial && (
                    <ActuarialMetricsPanel metrics={displayResult.actuarial} />
                )}
            </div>

            {/* Section: Mortality */}
            <div id="gtl-claims-mortality" className="scroll-mt-14 space-y-5">
                {displayResult?.mortality && (
                    <MortalityAnalysisPanel
                        byAgeBand={displayResult.mortality.byAgeBand}
                        byOccupationClass={
                            displayResult.mortality.byOccupationClass
                        }
                        overallPM={displayResult.mortality.overallPM}
                    />
                )}

                {displayResult?.causeOfDeath && (
                    <CauseOfDeathChart
                        data={displayResult.causeOfDeath}
                        totalClaims={displayBase.totalClaims}
                    />
                )}
            </div>

            {/* Section: Severity */}
            <div id="gtl-claims-severity" className="scroll-mt-14 space-y-5">
                {displayResult?.severity && (
                    <SeverityDistributionChart data={displayResult.severity} />
                )}
            </div>

            {/* Section: Large Claims */}
            <div id="gtl-claims-large" className="scroll-mt-14 space-y-5">
                {displayResult?.largeClaims &&
                    displayResult.largeClaims.length > 0 && (
                        <ClaimsLargeClaimsTable
                            claims={displayResult.largeClaims}
                        />
                    )}
            </div>

            {/* Section: Trends */}
            <div id="gtl-claims-trends" className="scroll-mt-14 space-y-5">
                {displayResult?.monthlyTrend &&
                    displayResult.monthlyTrend.length > 0 && (
                        <TrendLineChart data={displayResult.monthlyTrend} />
                    )}
            </div>
        </div>
    )
}
