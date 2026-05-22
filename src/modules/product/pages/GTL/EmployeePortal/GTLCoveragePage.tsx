/**
 * GTLCoveragePage
 *
 * Coverage summary showing base term life details, active riders with
 * sum assured amounts, exclusions, and coverage terms.
 */
import {
    Shield,
    IndianRupee,
    Heart,
    AlertCircle,
    Calendar,
    FileText,
} from 'lucide-react'
import React from 'react'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'

import { CoverageBenefitList } from './components/CoverageBenefitList'
import { useCoverageSummary } from './hooks/useCoverageSummary'

// ============================================================================
// Component
// ============================================================================

export const GTLCoveragePage: React.FC = () => {
    const { t } = useTranslation()
    const { coverage, isLoading, error } = useCoverageSummary()

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (!coverage) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'gtl.coverage.notAvailable',
                            'Coverage Not Available'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'gtl.coverage.notAvailableDesc',
                            'Coverage details will appear after policy issuance.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Coverage">
            <div className="space-y-5 p-6">
                {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-900/30">
                        <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t(
                                'gtl.coverage.coverageSummary',
                                'Coverage Summary'
                            )}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.coverage.subtitle',
                                'Your term life coverage details'
                            )}
                        </p>
                    </div>
                </div>

                {/* Base Coverage Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {coverage.planName}
                    </h3>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-700/50">
                            <IndianRupee className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                            <div>
                                <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                    {t(
                                        'gtl.coverage.sumAssured',
                                        'Sum Assured'
                                    )}
                                </p>
                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {formatAmount(coverage.sumAssured)}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-700/50">
                            <Heart className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                            <div>
                                <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                    {t('gtl.coverage.saType', 'SA Type')}
                                </p>
                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {coverage.saType}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-700/50">
                            <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            <div>
                                <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                    {t(
                                        'gtl.coverage.policyPeriod',
                                        'Policy Period'
                                    )}
                                </p>
                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {formatDate(coverage.policyStartDate)} -{' '}
                                    {formatDate(coverage.policyEndDate)}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-700/50">
                            <Shield className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                            <div>
                                <p className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                    {t(
                                        'gtl.coverage.activeRiders',
                                        'Active Riders'
                                    )}
                                </p>
                                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {
                                        coverage.riders.filter((r) => r.enabled)
                                            .length
                                    }
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Riders list */}
                <CoverageBenefitList
                    benefits={coverage.riders}
                    title={t(
                        'gtl.coverage.ridersAndBenefits',
                        'Riders & Benefits'
                    )}
                />

                {/* Exclusions */}
                {coverage.exclusions.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <div className="mb-3 flex items-center gap-2">
                            <FileText className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {t('gtl.coverage.exclusions', 'Exclusions')}
                            </h3>
                        </div>
                        <ul className="space-y-1.5">
                            {coverage.exclusions.map((exclusion, idx) => (
                                <li
                                    key={`excl-${idx}`}
                                    className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400"
                                >
                                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" />
                                    {exclusion}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Coverage Terms */}
                {coverage.coverageTerms.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {t('gtl.coverage.coverageTerms', 'Coverage Terms')}
                        </h3>
                        <ul className="space-y-1.5">
                            {coverage.coverageTerms.map((item, idx) => (
                                <li
                                    key={`term-${idx}`}
                                    className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400"
                                >
                                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-blue-400 dark:bg-blue-500" />
                                    <span>
                                        <span className="font-medium text-slate-700 dark:text-slate-300">
                                            {item.term}:
                                        </span>{' '}
                                        {item.detail}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    )
}
