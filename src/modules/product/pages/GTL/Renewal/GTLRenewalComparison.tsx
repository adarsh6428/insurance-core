/**
 * GTLRenewalComparison - Side-by-side current vs proposed comparison
 *
 * Uses policyId from route params. Shows comparison table, claims history,
 * experience rating summary panel, and action buttons.
 */
import {
    ArrowLeft,
    ArrowUpRight,
    ArrowDownRight,
    Equal,
    CheckCircle2,
    Edit3,
    FileText,
    Skull,
} from 'lucide-react'
import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import { Button, IconButton } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount, formatDate } from '@/utils/formatters'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { getRenewalComparison } from '../services/gtlRenewalService'
import type {
    IGTLRenewalComparison,
    IGTLRenewalComparisonRow,
    IClaimRecord,
} from '../services/gtlRenewalService'

import { ExperienceRatingSummary } from './components/ExperienceRatingSummary'
import { useExperienceRating } from './hooks/useExperienceRating'

// ============================================================================
// Component
// ============================================================================

export const GTLRenewalComparison: React.FC = () => {
    const { t } = useTranslation()
    const { policyId } = useParams<{ policyId: string }>()
    const navigate = useNavigate()
    const [isLoading, setIsLoading] = useState(true)
    const [comparison, setComparison] = useState<IGTLRenewalComparison | null>(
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
                    'GTLRenewalComparison',
                    'Failed to load comparison',
                    error
                )
                if (!cancelled)
                    toast.error(
                        t(
                            'gtl.renewal.comparisonError',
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

    const {
        rating,
        isLoading: isRatingLoading,
        expectedVsActual,
    } = useExperienceRating({
        claimsData: comparison?.claimsData ?? [],
        currentPremium: comparison?.currentPremium ?? 0,
        memberCount: comparison?.memberCount ?? 0,
        totalSA: comparison?.totalSA ?? 0,
    })

    const handleAcceptRenewal = useCallback(() => {
        toast.success(
            t(
                'gtl.renewal.renewalAccepted',
                'Renewal accepted. Redirecting to wizard...'
            )
        )
        logger.info(
            'GTLRenewalComparison',
            `Renewal accepted for policy: ${policyId}`
        )
        navigate('/product/quote/LIFE/GTL')
    }, [navigate, policyId, t])

    const handleModify = useCallback(() => {
        navigate(`/product/gtl/renewal/what-if/${policyId}`)
    }, [navigate, policyId])

    const handleBack = useCallback(() => {
        navigate('/product/gtl/renewals')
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
                    {t('gtl.renewal.notFound', 'Policy not found')}
                </p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <IconButton
                        icon={<ArrowLeft />}
                        variant="ghost"
                        onClick={handleBack}
                        className="text-gray-500! hover:text-gray-700! dark:text-gray-400! dark:hover:text-gray-200!"
                    />
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                            {t('gtl.renewal.comparison', 'Renewal Comparison')}
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            {comparison.companyName} &mdash;{' '}
                            {comparison.policyNumber}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<Edit3 />}
                        onClick={handleModify}
                    >
                        {t('gtl.renewal.modify', 'Modify')}
                    </Button>
                    <Button
                        variant="success"
                        size="sm"
                        icon={<CheckCircle2 />}
                        onClick={handleAcceptRenewal}
                    >
                        {t('gtl.renewal.acceptRenewal', 'Accept Renewal')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<FileText />}
                        onClick={handleAcceptRenewal}
                        className="bg-indigo-600! hover:bg-indigo-700!"
                    >
                        {t('gtl.renewal.createQuote', 'Create Quote')}
                    </Button>
                </div>
            </div>

            {/* Content grid: Comparison + Experience Rating */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                {/* Comparison Table — takes 2 columns */}
                <div className="lg:col-span-2">
                    <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                        {/* Table header */}
                        <div className="grid grid-cols-4 bg-gray-50 dark:bg-slate-900/50 border-b border-gray-200 dark:border-slate-700">
                            <div className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                {t('gtl.renewal.parameter', 'Parameter')}
                            </div>
                            <div className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase text-center">
                                {t('gtl.renewal.currentYear', 'Current Year')}
                            </div>
                            <div className="px-4 py-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase text-center">
                                {t('gtl.renewal.proposed', 'Proposed')}
                            </div>
                            <div className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase text-center">
                                {t('gtl.renewal.change', 'Change')}
                            </div>
                        </div>

                        {/* Table rows */}
                        {comparison.rows.map((row) => (
                            <ComparisonRow key={row.label} row={row} />
                        ))}
                    </div>

                    {/* What-If link */}
                    <div className="mt-4 text-center">
                        <Button
                            variant="link"
                            size="sm"
                            onClick={handleModify}
                            className="text-indigo-600! dark:text-indigo-400!"
                        >
                            {t(
                                'gtl.renewal.openWhatIf',
                                'Open What-If Modeler for scenario analysis'
                            )}
                        </Button>
                    </div>
                </div>

                {/* Experience Rating Panel — takes 1 column */}
                <div className="lg:col-span-1">
                    <ExperienceRatingSummary
                        rating={rating}
                        isLoading={isRatingLoading}
                        expectedVsActual={expectedVsActual}
                    />
                </div>
            </div>

            {/* Claims History Table */}
            {comparison.claimsData.length > 0 && (
                <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                    <div className="px-5 py-3 border-b border-gray-200 dark:border-slate-700 flex items-center gap-2">
                        <Skull className="h-4 w-4 text-gray-500" />
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                            {t('gtl.renewal.claimsHistory', 'Claims History')}
                        </h3>
                        <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">
                            {comparison.claimsData.length}{' '}
                            {t('gtl.renewal.claimsLabel', 'claims')}
                        </span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-slate-900/50">
                                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                        {t('gtl.renewal.claimId', 'Claim ID')}
                                    </th>
                                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                        {t('gtl.renewal.claimDate', 'Date')}
                                    </th>
                                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                        {t('gtl.renewal.causeOfDeath', 'Cause')}
                                    </th>
                                    <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'gtl.renewal.claimedAmount',
                                            'Claimed'
                                        )}
                                    </th>
                                    <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                        {t(
                                            'gtl.renewal.settledAmount',
                                            'Settled'
                                        )}
                                    </th>
                                    <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                        {t('gtl.renewal.memberAge', 'Age')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {comparison.claimsData.map((claim) => (
                                    <ClaimRow
                                        key={claim.claimId}
                                        claim={claim}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}

// ============================================================================
// Sub-components
// ============================================================================

interface IComparisonRowProps {
    row: IGTLRenewalComparisonRow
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
          ? t('gtl.renewal.noChange', 'No change')
          : row.delta === 'increase'
            ? t('gtl.renewal.increased', 'Increased')
            : t('gtl.renewal.decreased', 'Decreased')

    const deltaColor =
        row.delta === 'increase'
            ? 'text-red-600 dark:text-red-400'
            : row.delta === 'decrease'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-gray-500 dark:text-gray-400'

    return (
        <ErrorBoundary label="GTL Renewal Comparison">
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
        </ErrorBoundary>
    )
}

interface IClaimRowProps {
    claim: IClaimRecord
}

const ClaimRow: React.FC<IClaimRowProps> = ({ claim }) => (
    <tr className="border-t border-gray-100 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-900/30 transition-colors">
        <td className="px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
            {claim.claimId}
        </td>
        <td className="px-4 py-2.5 text-sm text-gray-600 dark:text-gray-400">
            {formatDate(claim.claimDate)}
        </td>
        <td className="px-4 py-2.5">
            <span
                className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                    claim.causeOfDeath === 'ACCIDENTAL'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                        : claim.causeOfDeath === 'SUICIDE'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-300'
                }`}
            >
                {claim.causeOfDeath}
            </span>
        </td>
        <td className="px-4 py-2.5 text-sm text-gray-900 dark:text-white text-right">
            {formatAmount(claim.claimedAmount)}
        </td>
        <td className="px-4 py-2.5 text-sm text-right">
            <span
                className={
                    claim.settledAmount === 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-gray-900 dark:text-white'
                }
            >
                {claim.settledAmount === 0
                    ? 'Denied'
                    : formatAmount(claim.settledAmount)}
            </span>
        </td>
        <td className="px-4 py-2.5 text-sm text-gray-600 dark:text-gray-400 text-center">
            {claim.memberAge}
        </td>
    </tr>
)
