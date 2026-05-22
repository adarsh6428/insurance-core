/**
 * ExperienceRatingSummary - GTL experience rating results display
 *
 * Shows ICR percentage with gauge, credibility factor, mortality rate,
 * expected vs actual claims, and recommended rate adjustment.
 */
import {
    TrendingUp,
    TrendingDown,
    Activity,
    BarChart3,
    ShieldCheck,
} from 'lucide-react'
import React from 'react'

import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IGTLExperienceRatingResult } from '../../services/gtlExperienceRatingService'

// ============================================================================
// Types
// ============================================================================

interface IExperienceRatingSummaryProps {
    rating: IGTLExperienceRatingResult | null
    isLoading: boolean
    expectedVsActual?: {
        expectedClaims: number
        actualClaims: number
        variance: number
    } | null
}

// ============================================================================
// Helpers
// ============================================================================

function getICRColor(icr: number): string {
    if (icr > 80) return 'text-red-600 dark:text-red-400'
    if (icr > 50) return 'text-amber-600 dark:text-amber-400'
    return 'text-emerald-600 dark:text-emerald-400'
}

function getICRBgColor(icr: number): string {
    if (icr > 80) return 'bg-red-500'
    if (icr > 50) return 'bg-amber-500'
    return 'bg-emerald-500'
}

// ============================================================================
// Component
// ============================================================================

export const ExperienceRatingSummary: React.FC<
    IExperienceRatingSummaryProps
> = ({ rating, isLoading, expectedVsActual }) => {
    const { t } = useTranslation()

    if (isLoading) {
        return <SectionLoader />
    }

    if (!rating) {
        return (
            <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                {t(
                    'gtl.renewal.noRatingData',
                    'No claims data available for experience rating'
                )}
            </div>
        )
    }

    const icrPercent = Math.min(rating.icr, 150)
    const icrWidth = Math.min((icrPercent / 150) * 100, 100)

    return (
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-5">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-500" />
                {t('gtl.renewal.experienceRating', 'Experience Rating')}
            </h3>

            {/* ICR Gauge */}
            <div className="mb-5">
                <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        {t('gtl.renewal.icrLabel', 'Incurred Claims Ratio')}
                    </span>
                    <span
                        className={`text-lg font-bold ${getICRColor(rating.icr)}`}
                    >
                        {rating.icr}%
                    </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2.5">
                    <div
                        className={`h-2.5 rounded-full transition-all duration-500 ${getICRBgColor(rating.icr)}`}
                        style={{ width: `${icrWidth}%` }}
                    />
                </div>
                <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                    <span>0%</span>
                    <span>50%</span>
                    <span>80%</span>
                    <span>150%</span>
                </div>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 mb-5">
                <MetricCard
                    label={t('gtl.renewal.credibility', 'Credibility Factor')}
                    value={`${(rating.credibilityFactor * 100).toFixed(0)}%`}
                    icon={<ShieldCheck className="h-3.5 w-3.5 text-blue-500" />}
                />
                <MetricCard
                    label={t('gtl.renewal.mortalityRate', 'Mortality Rate')}
                    value={`${rating.mortalityRate} / 1000`}
                    icon={<BarChart3 className="h-3.5 w-3.5 text-purple-500" />}
                />
                <MetricCard
                    label={t('gtl.renewal.claimFrequency', 'Claim Frequency')}
                    value={`${rating.claimFrequency} / 1000`}
                    icon={<Activity className="h-3.5 w-3.5 text-orange-500" />}
                />
                <MetricCard
                    label={t('gtl.renewal.avgClaimSize', 'Avg Claim Size')}
                    value={formatAmount(rating.avgClaimSize)}
                    icon={<Activity className="h-3.5 w-3.5 text-indigo-500" />}
                />
            </div>

            {/* Expected vs Actual Claims */}
            {expectedVsActual && (
                <div className="mb-5 p-3 bg-gray-50 dark:bg-slate-900/50 rounded-lg">
                    <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        {t(
                            'gtl.renewal.expectedVsActual',
                            'Expected vs Actual Claims'
                        )}
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">
                                {t('gtl.renewal.expected', 'Expected')}
                            </span>
                            <p className="font-semibold text-gray-900 dark:text-white">
                                {formatAmount(expectedVsActual.expectedClaims)}
                            </p>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">
                                {t('gtl.renewal.actual', 'Actual')}
                            </span>
                            <p className="font-semibold text-gray-900 dark:text-white">
                                {formatAmount(expectedVsActual.actualClaims)}
                            </p>
                        </div>
                    </div>
                    <div className="mt-2 flex items-center gap-1">
                        {expectedVsActual.variance > 0 ? (
                            <TrendingUp className="h-3.5 w-3.5 text-red-500" />
                        ) : (
                            <TrendingDown className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                        <span
                            className={`text-xs font-medium ${
                                expectedVsActual.variance > 0
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                        >
                            {expectedVsActual.variance > 0 ? '+' : ''}
                            {expectedVsActual.variance}%{' '}
                            {t('gtl.renewal.varianceLabel', 'variance')}
                        </span>
                    </div>
                </div>
            )}

            {/* Recommended Premium */}
            <div className="pt-3 border-t border-gray-100 dark:border-slate-700">
                <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        {t('gtl.renewal.suggestedPremium', 'Suggested Premium')}
                    </span>
                    <span className="text-base font-bold text-gray-900 dark:text-white">
                        {formatAmount(rating.suggestedPremium)}
                    </span>
                </div>
                <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        {t('gtl.renewal.expectedLR', 'Expected Loss Ratio')}
                    </span>
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        {rating.expectedLR}%
                    </span>
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

interface IMetricCardProps {
    label: string
    value: string
    icon: React.ReactNode
}

const MetricCard: React.FC<IMetricCardProps> = ({ label, value, icon }) => (
    <div className="bg-gray-50 dark:bg-slate-900/50 rounded-lg p-3">
        <div className="flex items-center gap-1.5 mb-1">
            {icon}
            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                {label}
            </span>
        </div>
        <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {value}
        </p>
    </div>
)
