/**
 * GTLClaimHistoryPage
 *
 * Death benefit claim history with status/type filters,
 * claims table, and file new claim action.
 */
import { FileText, Plus, Filter, RotateCcw } from 'lucide-react'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import { ClaimHistoryTable } from './components/ClaimHistoryTable'
import { useClaimHistory } from './hooks/useClaimHistory'

// ============================================================================
// Component
// ============================================================================

export const GTLClaimHistoryPage: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    const { filteredClaims, filters, isLoading, updateFilter, resetFilters } =
        useClaimHistory()

    const hasFilters = !!(filters.status || filters.claimType)

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Claim History">
            <div className="space-y-5 p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-900/30">
                            <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {t('gtl.claims.history', 'Claim History')}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.claims.historySubtitle',
                                    'View and track death benefit claims'
                                )}
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                            navigate('/product/gtl/employee/claims/new')
                        }
                        icon={<Plus className="h-4 w-4" />}
                        className="bg-blue-600! hover:bg-blue-700! dark:bg-blue-500! dark:hover:bg-blue-600!"
                    >
                        {t('gtl.claims.fileClaim', 'File Claim')}
                    </Button>
                </div>

                {/* Filters */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <Filter className="h-3.5 w-3.5" />
                            {t('gtl.claims.filters', 'Filters')}
                        </div>

                        <select
                            value={filters.status}
                            onChange={(e) =>
                                updateFilter('status', e.target.value)
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                            <option value="">
                                {t('gtl.claims.allStatuses', 'All Statuses')}
                            </option>
                            <option value="FILED">
                                {t('gtl.claims.status.filed', 'Filed')}
                            </option>
                            <option value="UNDER_REVIEW">
                                {t(
                                    'gtl.claims.status.underReview',
                                    'Under Review'
                                )}
                            </option>
                            <option value="INVESTIGATION">
                                {t(
                                    'gtl.claims.status.investigation',
                                    'Investigation'
                                )}
                            </option>
                            <option value="APPROVED">
                                {t('gtl.claims.status.approved', 'Approved')}
                            </option>
                            <option value="PAID">
                                {t('gtl.claims.status.paid', 'Paid')}
                            </option>
                            <option value="DENIED">
                                {t('gtl.claims.status.denied', 'Denied')}
                            </option>
                        </select>

                        <select
                            value={filters.claimType}
                            onChange={(e) =>
                                updateFilter('claimType', e.target.value)
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                            <option value="">
                                {t('gtl.claims.allTypes', 'All Types')}
                            </option>
                            <option value="DEATH">
                                {t('gtl.claims.type.death', 'Death')}
                            </option>
                            <option value="ADB">
                                {t('gtl.claims.type.adb', 'Accidental Death')}
                            </option>
                            <option value="CI">
                                {t('gtl.claims.type.ci', 'Critical Illness')}
                            </option>
                            <option value="ATPD">
                                {t('gtl.claims.type.atpd', 'Total Disability')}
                            </option>
                        </select>

                        {hasFilters && (
                            <Button
                                variant="link"
                                size="sm"
                                onClick={resetFilters}
                                icon={<RotateCcw className="h-3 w-3" />}
                                className="text-blue-600! hover:text-blue-700! dark:text-blue-400! dark:hover:text-blue-300!"
                            >
                                {t('gtl.claims.resetFilters', 'Reset')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Claims Table */}
                <ClaimHistoryTable
                    claims={filteredClaims}
                    hasFilters={hasFilters}
                    onClaimClick={(id) =>
                        navigate(`/product/gtl/employee/claims/${id}`)
                    }
                />
            </div>
        </ErrorBoundary>
    )
}
