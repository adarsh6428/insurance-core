/**
 * ClaimsAnalyticsDashboard
 *
 * Full standalone claims analytics dashboard with redesigned layout:
 *  Header
 *  Risk Summary Banner
 *  Hero KPIs (4 cards)
 *  Quick Stats Row
 *  Section Nav (sticky pills)
 *  Section: Overview (Trend + Actuarial)
 *  Section: Risk & Medical (Risk Indicators + Demographics + Age Band + Medical)
 *  Section: Financial (Financial Overview + Severity + Cost Control)
 *  Section: Detailed Data (Filters + Export + Large Claims)
 *
 * Used on the standalone /claims-analytics/:groupId route.
 */
import React from 'react'
import { useParams } from 'react-router-dom'
import { BarChart3, AlertCircle } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'

import { useClaimsAnalytics } from '../hooks/useClaimsAnalytics'
import { ClaimsRiskSummary } from './ClaimsRiskSummary'
import { ClaimsKPIRow } from './ClaimsKPIRow'
import { ClaimsQuickStats } from './ClaimsQuickStats'
import { ClaimsSectionNav } from './ClaimsSectionNav'
import { ActuarialMetricsPanel } from './ActuarialMetricsPanel'
import { TrendLineChart } from './charts/TrendLineChart'
import { SeverityDistributionChart } from './SeverityDistributionChart'
import { CostControlPanel } from './CostControlPanel'
import { ClaimsDemographicsGrid } from './ClaimsDemographicsGrid'
import { ClaimsMedicalInsights } from './ClaimsMedicalInsights'
import { ClaimsFinancialOverview } from './ClaimsFinancialOverview'
import { ClaimsRiskIndicators } from './ClaimsRiskIndicators'
import { ClaimsLargeClaimsTable } from './ClaimsLargeClaimsTable'

import { HRFilterBar } from '../../components/ClaimsFilterBar'
import { HRExportButton } from '../../components/ClaimsExportButton'
import { VerticalBarChart } from '../../components/charts/VerticalBarChart'
import { assignColors, formatCurrencyShort } from '../../utils/chartUtils'

// ============================================================================
// Types
// ============================================================================

interface IClaimsAnalyticsDashboardProps {
    groupId?: string
}

// ============================================================================
// Component
// ============================================================================

const ClaimsAnalyticsDashboardContent: React.FC<
    IClaimsAnalyticsDashboardProps
> = ({ groupId: groupIdProp }) => {
    const { t } = useTranslation()
    const params = useParams<{ groupId: string }>()
    const groupId = groupIdProp || params.groupId

    const {
        analytics,
        filteredAnalytics,
        riskSummary,
        filters,
        setFilters,
        filterOptions,
        isLoading,
        claimsData,
    } = useClaimsAnalytics(groupId)

    const displayResult = filteredAnalytics ?? analytics
    const displayBase = displayResult?.base ?? null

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
                            'ghi.claimsAnalytics.noData',
                            'No Claims Data Available'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.claimsAnalytics.noDataDescription',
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
                            'ghi.claimsAnalytics.title',
                            'Claims Analytics Dashboard'
                        )}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.claimsAnalytics.subtitle',
                            'Comprehensive claims analytics with actuarial metrics'
                        )}
                    </p>
                </div>
            </div>

            {/* Risk Summary Banner */}
            {riskSummary && <ClaimsRiskSummary summary={riskSummary} />}

            {/* Hero KPIs (4 cards) */}
            <ClaimsKPIRow
                analytics={displayBase}
                costControl={displayResult?.costControl ?? null}
            />

            {/* Quick Stats Row */}
            <ClaimsQuickStats
                analytics={displayBase}
                costControl={displayResult?.costControl ?? null}
                financials={displayResult?.financials ?? null}
            />

            {/* Section Nav (sticky) */}
            <ClaimsSectionNav />

            {/* Section: Overview */}
            <div id="claims-overview" className="scroll-mt-14 space-y-5">
                {displayResult?.monthlyTrend &&
                    displayResult.monthlyTrend.length > 0 && (
                        <TrendLineChart data={displayResult.monthlyTrend} />
                    )}
                {displayResult?.actuarial && (
                    <ActuarialMetricsPanel metrics={displayResult.actuarial} />
                )}
            </div>

            {/* Section: Risk & Medical */}
            <div id="claims-risk-medical" className="scroll-mt-14 space-y-5">
                {displayResult?.riskIndicators && (
                    <ClaimsRiskIndicators
                        riskIndicators={displayResult.riskIndicators}
                        totalClaims={displayBase.totalClaims}
                    />
                )}

                <ClaimsDemographicsGrid
                    claimsByRelationship={displayBase.claimsByRelationship}
                    claimsByType={displayBase.claimsByType}
                    claimsByGender={displayBase.claimsByGender}
                    claimsByStatus={displayBase.claimsByStatus}
                />

                {/* Age Band Distribution */}
                {displayBase.claimsByAgeBand.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t(
                                'ghi.claimsAnalytics.ageBandDistribution',
                                'Age Band Distribution'
                            )}
                        </h3>
                        <VerticalBarChart
                            data={assignColors(displayBase.claimsByAgeBand)}
                            height={280}
                            valueFormatter={formatCurrencyShort}
                        />
                    </div>
                )}

                <ClaimsMedicalInsights
                    claimsByDiagnosis={displayBase.claimsByDiagnosis}
                    claimsByHospital={displayBase.claimsByHospital}
                    claimsByRoomType={displayBase.claimsByRoomType}
                />
            </div>

            {/* Section: Financial */}
            <div id="claims-financial" className="scroll-mt-14 space-y-5">
                {displayResult?.financials && (
                    <ClaimsFinancialOverview
                        financials={displayResult.financials}
                    />
                )}

                {displayResult?.severityDistribution && (
                    <SeverityDistributionChart
                        data={displayResult.severityDistribution}
                    />
                )}

                {displayResult?.costControl &&
                    displayResult?.repeatClaimants && (
                        <CostControlPanel
                            costControl={displayResult.costControl}
                            repeatClaimants={displayResult.repeatClaimants}
                        />
                    )}
            </div>

            {/* Section: Detailed Data */}
            <div id="claims-detailed-data" className="scroll-mt-14 space-y-5">
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <HRFilterBar
                            filters={filters}
                            filterOptions={filterOptions}
                            onFilterChange={setFilters}
                        />
                    </div>
                    <HRExportButton claimsData={claimsData} />
                </div>

                {displayResult?.largeClaims &&
                    displayResult.largeClaims.length > 0 && (
                        <ClaimsLargeClaimsTable
                            claims={displayResult.largeClaims}
                        />
                    )}
            </div>
        </div>
    )
}

export const ClaimsAnalyticsDashboard: React.FC<
    IClaimsAnalyticsDashboardProps
> = (props) => (
    <ErrorBoundary label="Claims Analytics Dashboard">
        <ClaimsAnalyticsDashboardContent {...props} />
    </ErrorBoundary>
)
