/**
 * GTLMemberCensusPage
 *
 * Member census with search, filters, sortable table, and export.
 */
import { Users } from 'lucide-react'
import React from 'react'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import { HRExportButton } from './components/HRExportButton'
import { MemberCensusFilters } from './components/MemberCensusFilters'
import { MemberCensusTable } from './components/MemberCensusTable'
import { useMemberCensus } from './hooks/useMemberCensus'

// ============================================================================
// Component
// ============================================================================

export const GTLMemberCensusPage: React.FC = () => {
    const { t } = useTranslation()

    const {
        filteredMembers,
        filters,
        setFilters,
        summary,
        isLoading,
        departmentOptions,
        page,
        setPage,
        totalPages,
    } = useMemberCensus()

    const hasFilters = !!(
        filters.department ||
        filters.status ||
        filters.occupationClass
    )

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Member Census">
            <div className="space-y-5 p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                            <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {t(
                                    'gtl.hrPortal.memberCensus',
                                    'Member Census'
                                )}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.hrPortal.memberCensusSubtitle',
                                    'View and manage GTL covered members'
                                )}
                            </p>
                        </div>
                    </div>
                    <HRExportButton />
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                        <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                            {t('gtl.hrPortal.total', 'Total')}
                        </p>
                        <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {summary.total}
                        </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                        <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                            {t('gtl.hrPortal.active', 'Active')}
                        </p>
                        <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            {summary.active}
                        </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                        <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                            {t('gtl.hrPortal.inactive', 'Inactive')}
                        </p>
                        <p className="text-lg font-bold text-slate-600 dark:text-slate-400">
                            {summary.inactive}
                        </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                        <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                            {t('gtl.hrPortal.avgAge', 'Avg Age')}
                        </p>
                        <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {summary.avgAge}
                        </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                        <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                            {t('gtl.hrPortal.totalSA', 'Total SA')}
                        </p>
                        <p className="text-lg font-bold text-violet-600 dark:text-violet-400">
                            {formatAmount(summary.totalSumAssured)}
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <MemberCensusFilters
                    filters={filters}
                    onFilterChange={setFilters}
                    departmentOptions={departmentOptions}
                />

                {/* Table */}
                <MemberCensusTable
                    members={filteredMembers}
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    hasFilters={hasFilters || !!filters.search}
                />
            </div>
        </ErrorBoundary>
    )
}
