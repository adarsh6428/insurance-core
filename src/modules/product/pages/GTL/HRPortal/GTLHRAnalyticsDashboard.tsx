/**
 * GTLHRAnalyticsDashboard Page
 *
 * Death claim analytics with filters, charts, and utilization summary.
 */
import { BarChart3, Filter, RotateCcw } from 'lucide-react'
import React from 'react'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import { HRClaimsCharts } from './components/HRClaimsCharts'
import { HRExportButton } from './components/HRExportButton'
import { HRUtilizationSummary } from './components/HRUtilizationSummary'
import { useHRAnalytics } from './hooks/useHRAnalytics'

// ============================================================================
// Component
// ============================================================================

export const GTLHRAnalyticsDashboard: React.FC = () => {
    const { t } = useTranslation()

    const {
        filteredAnalytics,
        filters,
        setFilters,
        departmentOptions,
        locationOptions,
        isLoading,
        claimsData,
    } = useHRAnalytics()

    const exportData = claimsData.map((c) => ({
        claimId: c.claimId,
        deceasedName: c.deceasedName,
        employeeId: c.employeeId,
        department: c.department,
        claimType: c.claimType,
        status: c.status,
        claimAmount: c.claimAmount,
        settledAmount: c.settledAmount,
        submittedDate: c.submittedDate,
    }))

    const hasFilters = Object.values(filters).some(Boolean)

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL HR Analytics">
            <div className="space-y-5 p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                            <BarChart3 className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {t('gtl.hrAnalytics.title', 'Claims Analytics')}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.hrAnalytics.subtitle',
                                    'Death benefit claims analysis and trends'
                                )}
                            </p>
                        </div>
                    </div>
                    <HRExportButton claimsData={exportData} />
                </div>

                {/* Filters */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <Filter className="h-3.5 w-3.5" />
                            {t('gtl.hrAnalytics.filters', 'Filters')}
                        </div>

                        <select
                            value={filters.department}
                            onChange={(e) =>
                                setFilters({ department: e.target.value })
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                            <option value="">
                                {t(
                                    'gtl.hrAnalytics.allDepartments',
                                    'All Departments'
                                )}
                            </option>
                            {departmentOptions.map((dept) => (
                                <option key={dept} value={dept}>
                                    {dept}
                                </option>
                            ))}
                        </select>

                        <select
                            value={filters.location}
                            onChange={(e) =>
                                setFilters({ location: e.target.value })
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                            <option value="">
                                {t(
                                    'gtl.hrAnalytics.allLocations',
                                    'All Locations'
                                )}
                            </option>
                            {locationOptions.map((loc) => (
                                <option key={loc} value={loc}>
                                    {loc}
                                </option>
                            ))}
                        </select>

                        <select
                            value={filters.claimType}
                            onChange={(e) =>
                                setFilters({ claimType: e.target.value })
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                            <option value="">
                                {t('gtl.hrAnalytics.allTypes', 'All Types')}
                            </option>
                            <option value="DEATH">Death</option>
                            <option value="ADB">Accidental Death</option>
                            <option value="CI">Critical Illness</option>
                            <option value="ATPD">Total Disability</option>
                        </select>

                        {hasFilters && (
                            <Button
                                variant="link"
                                size="sm"
                                onClick={() =>
                                    setFilters({
                                        department: '',
                                        location: '',
                                        claimType: '',
                                        dateFrom: '',
                                        dateTo: '',
                                    })
                                }
                                className="text-xs! text-blue-600! dark:text-blue-400! hover:text-blue-700! dark:hover:text-blue-300!"
                            >
                                <RotateCcw className="h-3 w-3" />
                                {t('common.reset', 'Reset')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Analytics Content */}
                {filteredAnalytics ? (
                    <>
                        <HRUtilizationSummary analytics={filteredAnalytics} />
                        <HRClaimsCharts analytics={filteredAnalytics} />

                        {/* Department breakdown */}
                        {Object.keys(filteredAnalytics.departmentBreakdown)
                            .length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                                <h4 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {t(
                                        'gtl.hrAnalytics.departmentBreakdown',
                                        'Claims by Department'
                                    )}
                                </h4>
                                <div className="space-y-2">
                                    {Object.entries(
                                        filteredAnalytics.departmentBreakdown
                                    )
                                        .sort(([, a], [, b]) => b - a)
                                        .map(([dept, count]) => (
                                            <div
                                                key={dept}
                                                className="flex items-center gap-3"
                                            >
                                                <span className="w-28 shrink-0 text-xs text-slate-600 dark:text-slate-400">
                                                    {dept}
                                                </span>
                                                <div className="flex-1">
                                                    <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                                                        <div
                                                            className="h-full rounded-full bg-blue-500 dark:bg-blue-400"
                                                            style={{
                                                                width: `${filteredAnalytics.totalClaims > 0 ? (count / filteredAnalytics.totalClaims) * 100 : 0}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <span className="w-6 text-right text-xs font-semibold text-slate-900 dark:text-slate-100">
                                                    {count}
                                                </span>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-16 dark:border-slate-600">
                        <BarChart3 className="mb-3 h-8 w-8 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.hrAnalytics.noData',
                                'No claims data available for analysis.'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    )
}
