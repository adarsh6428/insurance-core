/**
 * HRAnalyticsDashboard Page
 *
 * Main HR analytics dashboard for a GHI quotation group.
 * Layout: KPI cards row -> Charts 2x2 grid -> Utilization summary -> Filter bar.
 * Supports filtering, PDF export, and Excel export.
 */
import React from 'react'
import { useParams } from 'react-router-dom'
import { BarChart3, AlertCircle } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'

import { useHRAnalytics } from './hooks/useHRAnalytics'
import { HRKPICards } from './components/HRKPICards'
import { HRClaimsCharts } from './components/HRClaimsCharts'
import { HRUtilizationSummary } from './components/HRUtilizationSummary'
import { HRFilterBar } from './components/HRFilterBar'
import { HRExportButton } from './components/HRExportButton'

// ============================================================================
// Component
// ============================================================================

export const HRAnalyticsDashboard: React.FC = () => {
    const { t } = useTranslation()
    const { groupId } = useParams<{ groupId: string }>()

    const {
        analytics,
        filteredAnalytics,
        filters,
        setFilters,
        filterOptions,
        isLoading,
        claimsData,
    } = useHRAnalytics(groupId)

    // Use filtered data when filters are active, otherwise use full analytics
    const displayAnalytics = filteredAnalytics ?? analytics

    // ---- Loading state ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (!displayAnalytics || displayAnalytics.totalClaims === 0) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.hrAnalytics.noData',
                            'No Claims Data Available'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.hrAnalytics.noDataDescription',
                            'Claims data will appear here once claims are filed against this group.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {/* ---- Header ---- */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 dark:bg-primary-900/30">
                        <BarChart3 className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'ghi.hrAnalytics.title',
                                'HR Analytics Dashboard'
                            )}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'ghi.hrAnalytics.subtitle',
                                'Claims analytics and utilization metrics'
                            )}
                        </p>
                    </div>
                </div>
                <HRExportButton claimsData={claimsData} />
            </div>

            {/* ---- KPI Cards ---- */}
            <HRKPICards analytics={displayAnalytics} />

            {/* ---- Charts Grid ---- */}
            <HRClaimsCharts analytics={displayAnalytics} />

            {/* ---- Utilization Summary ---- */}
            <HRUtilizationSummary analytics={displayAnalytics} />

            {/* ---- Filter Bar ---- */}
            <HRFilterBar
                filters={filters}
                filterOptions={filterOptions}
                onFilterChange={setFilters}
            />
        </div>
    )
}
