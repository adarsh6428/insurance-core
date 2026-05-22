/**
 * ExperienceRatingSummary - Panel showing experience rating metrics
 *
 * Displays ICR gauge, claim frequency, avg claim size, suggested loading,
 * and rating factors with impact bars.
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { TrendingUp, TrendingDown, Activity, BarChart3 } from 'lucide-react'
import { formatAmount } from '@/utils/formatters'
import { SectionLoader } from '@/components/ui/loading'
import type { IExperienceRatingOutput } from '../../services/ghiExperienceRatingService'

// ============================================================================
// Types
// ============================================================================

interface IExperienceRatingSummaryProps {
    rating: IExperienceRatingOutput | null
    isLoading: boolean
}

// ============================================================================
// Helpers
// ============================================================================

function getICRColor(icr: number): string {
    if (icr > 100) return 'text-red-600 dark:text-red-400'
    if (icr > 80) return 'text-amber-600 dark:text-amber-400'
    return 'text-emerald-600 dark:text-emerald-400'
}

function getICRBgColor(icr: number): string {
    if (icr > 100) return 'bg-red-500'
    if (icr > 80) return 'bg-amber-500'
    return 'bg-emerald-500'
}

function getImpactColor(impact: number): string {
    if (impact > 10) return 'bg-red-500'
    if (impact > 0) return 'bg-amber-500'
    return 'bg-emerald-500'
}

// ============================================================================
// Component
// ============================================================================

export const ExperienceRatingSummary: React.FC<
    IExperienceRatingSummaryProps
> = ({ rating, isLoading }) => {
    const { t } = useTranslation()

    if (isLoading) {
        return <SectionLoader />
    }

    if (!rating) {
        return (
            <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                {t(
                    'ghi.renewal.noRatingData',
                    'No claims data available for experience rating'
                )}
            </div>
        )
    }

    const icrPercent = Math.min(rating.incurredClaimsRatio, 150)
    const icrWidth = Math.min((icrPercent / 150) * 100, 100)

    return (
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-5">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-500" />
                {t('ghi.renewal.experienceRating', 'Experience Rating')}
            </h3>

            {/* ICR Gauge */}
            <div className="mb-5">
                <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        {t('ghi.renewal.icrLabel', 'Incurred Claims Ratio')}
                    </span>
                    <span
                        className={`text-lg font-bold ${getICRColor(rating.incurredClaimsRatio)}`}
                    >
                        {rating.incurredClaimsRatio}%
                    </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2.5">
                    <div
                        className={`h-2.5 rounded-full transition-all duration-500 ${getICRBgColor(rating.incurredClaimsRatio)}`}
                        style={{ width: `${icrWidth}%` }}
                    />
                </div>
                <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                    <span>0%</span>
                    <span>80%</span>
                    <span>100%</span>
                    <span>150%</span>
                </div>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 mb-5">
                <MetricCard
                    label={t('ghi.renewal.claimFrequency', 'Claim Frequency')}
                    value={`${rating.claimFrequency}%`}
                    icon={<BarChart3 className="h-3.5 w-3.5 text-blue-500" />}
                />
                <MetricCard
                    label={t('ghi.renewal.avgClaimSize', 'Avg Claim Size')}
                    value={formatAmount(rating.averageClaimSize)}
                    icon={<Activity className="h-3.5 w-3.5 text-purple-500" />}
                />
                <MetricCard
                    label={t(
                        'ghi.renewal.suggestedLoading',
                        'Suggested Loading'
                    )}
                    value={`${rating.suggestedLoadingPercent > 0 ? '+' : ''}${rating.suggestedLoadingPercent}%`}
                    icon={
                        rating.suggestedLoadingPercent > 0 ? (
                            <TrendingUp className="h-3.5 w-3.5 text-red-500" />
                        ) : (
                            <TrendingDown className="h-3.5 w-3.5 text-emerald-500" />
                        )
                    }
                />
                <MetricCard
                    label={t(
                        'ghi.renewal.suggestedPremium',
                        'Suggested Premium'
                    )}
                    value={formatAmount(rating.suggestedPremium)}
                    icon={<Activity className="h-3.5 w-3.5 text-indigo-500" />}
                />
            </div>

            {/* Rating Factors */}
            <div>
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    {t('ghi.renewal.ratingFactors', 'Rating Factors')}
                </h4>
                <div className="space-y-2.5">
                    {rating.ratingFactors.map((factor) => (
                        <div key={factor.name}>
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-xs text-gray-600 dark:text-gray-400">
                                    {factor.name}
                                </span>
                                <span
                                    className={`text-xs font-medium ${
                                        factor.impact > 0
                                            ? 'text-red-600 dark:text-red-400'
                                            : 'text-emerald-600 dark:text-emerald-400'
                                    }`}
                                >
                                    {factor.impact > 0 ? '+' : ''}
                                    {factor.impact}%
                                </span>
                            </div>
                            <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-1.5">
                                <div
                                    className={`h-1.5 rounded-full transition-all ${getImpactColor(factor.impact)}`}
                                    style={{
                                        width: `${Math.min(Math.abs(factor.impact) * 3, 100)}%`,
                                    }}
                                />
                            </div>
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                                {factor.description}
                            </p>
                        </div>
                    ))}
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
