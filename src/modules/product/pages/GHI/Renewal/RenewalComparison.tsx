/**
 * RenewalComparison - Side-by-side current vs proposed comparison
 *
 * Uses policyId from route params. Shows two columns (Current | Proposed)
 * with delta indicators, plus an experience rating summary panel.
 */
import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import {
    ArrowLeft,
    ArrowUpRight,
    ArrowDownRight,
    Equal,
    CheckCircle2,
} from 'lucide-react'
import { SectionLoader } from '@/components/ui/loading'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { getRenewalComparison } from '../services/ghiRenewalService'
import type {
    IRenewalComparison,
    IRenewalComparisonRow,
} from '../services/ghiRenewalService'
import { useExperienceRating } from './hooks/useExperienceRating'
import { ExperienceRatingSummary } from './components/ExperienceRatingSummary'

// ============================================================================
// Component
// ============================================================================

export const RenewalComparison: React.FC = () => {
    const { t } = useTranslation()
    const { policyId } = useParams<{ policyId: string }>()
    const navigate = useNavigate()
    const [isLoading, setIsLoading] = useState(true)
    const [comparison, setComparison] = useState<IRenewalComparison | null>(
        null
    )

    useEffect(() => {
        if (!policyId) return
        let cancelled = false

        async function load() {
            setIsLoading(true)
            try {
                const data = await getRenewalComparison(policyId!)
                if (!cancelled) setComparison(data)
            } catch (error) {
                logger.error(
                    'RenewalComparison',
                    'Failed to load comparison',
                    error
                )
                if (!cancelled)
                    toast.error(
                        t(
                            'ghi.renewal.comparisonError',
                            'Failed to load comparison'
                        )
                    )
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [policyId, t])

    const { rating, isLoading: isRatingLoading } = useExperienceRating({
        claimsData: comparison?.claimsData ?? [],
        currentPremium: comparison?.currentPremium ?? 0,
        memberCount: comparison?.memberCount ?? 0,
    })

    const handleAcceptRenewal = useCallback(() => {
        toast.success(
            t(
                'ghi.renewal.renewalAccepted',
                'Renewal accepted. Redirecting to wizard...'
            )
        )
        logger.info(
            'RenewalComparison',
            `Renewal accepted for policy: ${policyId}`
        )
        navigate('/product/quote/GHI/GMC')
    }, [navigate, policyId, t])

    const handleBack = useCallback(() => {
        navigate('/product/ghi/renewals')
    }, [navigate])

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-6">
                <SectionLoader />
            </div>
        )
    }

    if (!comparison) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-6 text-center">
                <p className="text-gray-500 dark:text-gray-400">
                    {t('ghi.renewal.notFound', 'Policy not found')}
                </p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                            {t('ghi.renewal.comparison', 'Renewal Comparison')}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            {comparison.companyName} &mdash;{' '}
                            {comparison.policyNumber}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleAcceptRenewal}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                >
                    <CheckCircle2 className="h-4 w-4" />
                    {t('ghi.renewal.acceptRenewal', 'Accept Renewal')}
                </button>
            </div>

            {/* Content grid: Comparison table + Experience Rating */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Comparison Table — takes 2 columns */}
                <div className="lg:col-span-2">
                    <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                        {/* Table header */}
                        <div className="grid grid-cols-4 bg-gray-50 dark:bg-slate-900/50 border-b border-gray-200 dark:border-slate-700">
                            <div className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                {t('ghi.renewal.parameter', 'Parameter')}
                            </div>
                            <div className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase text-center">
                                {t('ghi.renewal.currentYear', 'Current Year')}
                            </div>
                            <div className="px-4 py-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase text-center">
                                {t('ghi.renewal.proposed', 'Proposed')}
                            </div>
                            <div className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase text-center">
                                {t('ghi.renewal.change', 'Change')}
                            </div>
                        </div>

                        {/* Table rows */}
                        {comparison.rows.map((row) => (
                            <ComparisonRow key={row.label} row={row} />
                        ))}
                    </div>

                    {/* What-If link */}
                    <div className="mt-4 text-center">
                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    `/product/ghi/renewal/${policyId}/what-if`
                                )
                            }
                            className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                            {t(
                                'ghi.renewal.openWhatIf',
                                'Open What-If Modeler for scenario analysis'
                            )}
                        </button>
                    </div>
                </div>

                {/* Experience Rating Panel — takes 1 column */}
                <div className="lg:col-span-1">
                    <ExperienceRatingSummary
                        rating={rating}
                        isLoading={isRatingLoading}
                    />
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

interface IComparisonRowProps {
    row: IRenewalComparisonRow
}

const ComparisonRow: React.FC<IComparisonRowProps> = ({ row }) => {
    const { t } = useTranslation()
    const deltaIcon =
        row.delta === 'increase' ? (
            <ArrowUpRight className="h-4 w-4 text-red-500" />
        ) : row.delta === 'decrease' ? (
            <ArrowDownRight className="h-4 w-4 text-emerald-500" />
        ) : (
            <Equal className="h-4 w-4 text-gray-400" />
        )

    const deltaLabel = row.deltaPercent
        ? `${row.deltaPercent > 0 ? '+' : ''}${row.deltaPercent}%`
        : row.delta === 'same'
          ? t('ghi.renewal.noChange', 'No change')
          : row.delta === 'increase'
            ? t('ghi.renewal.increased', 'Increased')
            : t('ghi.renewal.decreased', 'Decreased')

    const deltaColor =
        row.delta === 'increase'
            ? 'text-red-600 dark:text-red-400'
            : row.delta === 'decrease'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-gray-500 dark:text-gray-400'

    return (
        <div className="grid grid-cols-4 border-b border-gray-100 dark:border-slate-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-slate-900/30 transition-colors">
            <div className="px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                {row.label}
            </div>
            <div className="px-4 py-3 text-sm text-gray-900 dark:text-white text-center">
                {row.currentValue}
            </div>
            <div className="px-4 py-3 text-sm text-gray-900 dark:text-white text-center font-medium">
                {row.proposedValue}
            </div>
            <div className="px-4 py-3 flex items-center justify-center gap-1.5">
                {deltaIcon}
                <span className={`text-xs font-medium ${deltaColor}`}>
                    {deltaLabel}
                </span>
            </div>
        </div>
    )
}
