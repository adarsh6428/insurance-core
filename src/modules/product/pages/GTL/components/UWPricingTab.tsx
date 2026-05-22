import clsx from 'clsx'
import {
    DollarSign,
    AlertTriangle,
    BarChart3,
    Layers,
    RotateCcw,
    Activity,
    TrendingUp,
    Skull,
    ChevronDown,
    Lock,
} from 'lucide-react'
import React, { useMemo, useState } from 'react'

import { Button, IconButton } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/SectionCard'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import { GTL_PRICING_METHOD_LABELS } from '../constants/gtl'
import type {
    IGTLUWLoadingItem,
    IGTLUWCoverRateGroup,
    IGTLUWMethodPremium,
    IGTLUWBlendingConfig,
    IGTLUWPremiumPipelineStep,
    GTLPricingMethod,
} from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IUWPricingTabProps {
    methodPremiums: IGTLUWMethodPremium[]
    blending: IGTLUWBlendingConfig
    totalLives: number
    onUpdateWeight: (method: GTLPricingMethod, weight: number) => void
    onToggleBlending: (enabled: boolean) => void
    loadings: IGTLUWLoadingItem[]
    onUpdateRate: (rateKey: string, newRate: number) => void
    onUpdateLoadingPremium: (premKeyword: string, newPremium: number) => void
    onResetLoading: (rateKey: string) => void
    onResetAllLoadings: () => void
    coverRateGroups: IGTLUWCoverRateGroup[]
    onUpdateCoverRate: (compositeKey: string, newValue: number) => void
    onResetCoverRate: (compositeKey: string) => void
    onUpdateCoverPremium: (
        coverCode: string,
        premKeyword: string,
        newPremium: number
    ) => void
    premiumPipeline: IGTLUWPremiumPipelineStep[]
    onUpdateMethodPremium: (
        method: GTLPricingMethod,
        newPremium: number
    ) => void
    onUpdateMethodRiskBase: (method: GTLPricingMethod, newValue: number) => void
    addlDiscount: number
    onSetAddlDiscount: (value: number) => void
    portfolioPremExclGST: number
    outputData?: Record<string, Record<string, unknown>>
    totalSA?: number
    businessType?: string
}

// =============================================================================
// Helpers
// =============================================================================

const getOutputScalar = (
    outputData: Record<string, Record<string, unknown>> | undefined,
    key: string,
    fallback: number = 0
): number => {
    if (!outputData) return fallback
    const entry = outputData[key]
    if (!entry) return fallback
    const val = entry['0']
    return typeof val === 'number' ? val : fallback
}

const AGE_BANDS = [
    { key: 'MORTALITY_18_25', label: '18-25' },
    { key: 'MORTALITY_26_35', label: '26-35' },
    { key: 'MORTALITY_36_45', label: '36-45' },
    { key: 'MORTALITY_46_55', label: '46-55' },
    { key: 'MORTALITY_56_60', label: '56-60' },
    { key: 'MORTALITY_61_65', label: '61-65' },
]

interface IPremiumSummaryRow {
    label: string
    rate: number | null
    amount: number
    isBold?: boolean
    isTotal?: boolean
    isSeparator?: boolean
}

const SECTION_HEADERS: Record<string, { label: string; gradient: string }> = {
    cover: {
        label: 'Cover Premiums',
        gradient: 'from-indigo-600 to-indigo-700',
    },
    risk: { label: 'Risk Loadings', gradient: 'from-slate-600 to-slate-700' },
    commercial: {
        label: 'Commercial Loadings',
        gradient: 'from-emerald-600 to-emerald-700',
    },
    adjustment: {
        label: 'Adjustments',
        gradient: 'from-amber-600 to-amber-700',
    },
}

// =============================================================================
// Component
// =============================================================================

export const UWPricingTab: React.FC<IUWPricingTabProps> = ({
    methodPremiums,
    blending,
    totalLives,
    onUpdateWeight,
    onToggleBlending,
    loadings,
    onUpdateRate,
    onUpdateLoadingPremium,
    onResetLoading,
    onResetAllLoadings,
    coverRateGroups,
    onUpdateCoverRate,
    onResetCoverRate,
    onUpdateCoverPremium,
    premiumPipeline,
    onUpdateMethodPremium,
    onUpdateMethodRiskBase,
    addlDiscount,
    onSetAddlDiscount,
    portfolioPremExclGST,
    outputData,
    totalSA: totalSAProp,
    businessType,
}) => {
    const { t } = useTranslation()
    const hasAnyData = methodPremiums.some((m) => m.isAvailable)

    // Extract output data values
    const totalSA = totalSAProp ?? getOutputScalar(outputData, 'TOTAL_SA')
    const baseRatePerMille = getOutputScalar(outputData, 'BASE_RATE_PER_MILLE')
    const gstRate = getOutputScalar(outputData, 'GST_RATE', 0.18)
    const taxAmount = getOutputScalar(outputData, 'TAX_AMOUNT')
    const premiumWithTax = getOutputScalar(outputData, 'PREMIUM_WITH_TAX')
    const avgAge = getOutputScalar(outputData, 'AVG_AGE')
    const fcl = getOutputScalar(outputData, 'FREE_COVER_LIMIT')

    // Experience rating data
    const icr = getOutputScalar(outputData, 'ICR')
    const credibility = getOutputScalar(outputData, 'CREDIBILITY_FACTOR')
    const expectedClaims = getOutputScalar(outputData, 'EXPECTED_CLAIMS')
    const actualClaims = getOutputScalar(outputData, 'ACTUAL_CLAIMS')
    const claimCount = getOutputScalar(outputData, 'CLAIM_COUNT')
    const annualizedPremium = getOutputScalar(outputData, 'ANNUALIZED_PREMIUM')

    const showExperienceRating = icr > 0 || credibility > 0

    // Mortality age band data
    const mortalityBands = useMemo(() => {
        if (!outputData) return []
        return AGE_BANDS.map((band) => ({
            ...band,
            rate: getOutputScalar(outputData, band.key),
        })).filter((b) => b.rate > 0)
    }, [outputData])

    const maxMortalityRate = useMemo(
        () => Math.max(...mortalityBands.map((b) => b.rate), 1),
        [mortalityBands]
    )

    // 4-category loading groups
    const coverLoadings = useMemo(
        () => loadings.filter((l) => l.category === 'cover'),
        [loadings]
    )
    const riskLoadings = useMemo(
        () => loadings.filter((l) => l.category === 'risk'),
        [loadings]
    )
    const commercialLoadings = useMemo(
        () => loadings.filter((l) => l.category === 'commercial'),
        [loadings]
    )
    const adjustmentLoadings = useMemo(
        () => loadings.filter((l) => l.category === 'adjustment'),
        [loadings]
    )

    // Cover rate group lookup by coverCode for expandable detail
    const coverRateGroupMap = useMemo(() => {
        const map = new Map<string, IGTLUWCoverRateGroup>()
        for (const group of coverRateGroups) {
            map.set(group.coverCode, group)
        }
        return map
    }, [coverRateGroups])

    // Count of modified loadings
    const modifiedCount = useMemo(
        () =>
            loadings.filter(
                (l) =>
                    l.modifiedRate !== l.originalRate ||
                    l.modifiedPremium !== l.originalPremium
            ).length,
        [loadings]
    )

    // Premium summary rows (matches Excel "Cell" sheet)
    const premiumSummaryRows = useMemo((): IPremiumSummaryRow[] => {
        if (!outputData && premiumPipeline.length === 0) return []

        const basicPrem = getOutputScalar(outputData, 'BASIC_PREM')
        const reinsurancePrem = getOutputScalar(outputData, 'REINSURANCE_PREM')
        const adminExpensePrem = getOutputScalar(
            outputData,
            'ADMIN_EXPENSE_PREM'
        )
        const brokeragePrem = getOutputScalar(outputData, 'BROKERAGE_PREM')
        const profitMarginPrem = getOutputScalar(
            outputData,
            'PROFIT_MARGIN_PREM'
        )
        const totalBeforeTax = getOutputScalar(
            outputData,
            'TOTAL_PREM_BEFORE_TAX',
            portfolioPremExclGST
        )

        const reinsuranceRate = getOutputScalar(outputData, 'REINSURANCE_RATE')
        const adminExpenseRate = getOutputScalar(
            outputData,
            'ADMIN_EXPENSE_RATE'
        )
        const brokerageRate = getOutputScalar(outputData, 'BROKERAGE_RATE')
        const profitMarginRate = getOutputScalar(
            outputData,
            'PROFIT_MARGIN_RATE'
        )

        const rows: IPremiumSummaryRow[] = []

        if (basicPrem > 0) {
            rows.push({
                label: 'Insurance Cost',
                rate: totalSA > 0 ? basicPrem / totalSA : null,
                amount: basicPrem,
            })
        }
        if (reinsurancePrem > 0) {
            rows.push({
                label: 'Reinsurance Cost',
                rate: reinsuranceRate || null,
                amount: reinsurancePrem,
            })
        }
        if (adminExpensePrem > 0) {
            rows.push({
                label: 'Admin Expense',
                rate: adminExpenseRate || null,
                amount: adminExpensePrem,
            })
        }
        if (brokeragePrem > 0) {
            rows.push({
                label: 'Brokerage / Commission',
                rate: brokerageRate || null,
                amount: brokeragePrem,
            })
        }
        if (profitMarginPrem > 0) {
            rows.push({
                label: 'Profit Margin',
                rate: profitMarginRate || null,
                amount: profitMarginPrem,
            })
        }

        if (rows.length > 0) {
            rows.push({
                label: 'Total (excl. Tax)',
                rate: null,
                amount: totalBeforeTax,
                isBold: true,
                isSeparator: true,
            })
            if (taxAmount > 0) {
                rows.push({
                    label: `+ GST (${(gstRate * 100).toFixed(0)}%)`,
                    rate: null,
                    amount: taxAmount,
                })
            }
            rows.push({
                label: 'Total with Tax',
                rate: null,
                amount: premiumWithTax || totalBeforeTax + taxAmount,
                isTotal: true,
            })
        }

        return rows
    }, [
        outputData,
        portfolioPremExclGST,
        totalSA,
        taxAmount,
        gstRate,
        premiumWithTax,
    ])

    // Pipeline groups
    const pipelineGroups = useMemo(() => {
        if (premiumPipeline.length === 0) return []

        const groups: Array<{
            title: string
            steps: IGTLUWPremiumPipelineStep[]
        }> = []
        let currentGroup: {
            title: string
            steps: IGTLUWPremiumPipelineStep[]
        } | null = null

        for (const step of premiumPipeline) {
            const keyword = step.keyword.toUpperCase()
            let groupTitle = 'PREMIUM'

            if (
                keyword.includes('MORTALITY') ||
                keyword.includes('BASIC') ||
                keyword.includes('BASE')
            ) {
                groupTitle = 'BASE MORTALITY'
            } else if (
                keyword.includes('ADB') ||
                keyword.includes('ATPD') ||
                keyword.includes('CI_') ||
                keyword.includes('TI_') ||
                keyword.includes('WOP') ||
                keyword.includes('SPOUSE') ||
                keyword.includes('CHILD') ||
                keyword.includes('ADDON') ||
                keyword.includes('RIDER')
            ) {
                groupTitle = 'RIDERS'
            } else if (
                keyword.includes('OCCUPATION') ||
                keyword.includes('AGE_LOADING') ||
                keyword.includes('GROUP_SIZE') ||
                keyword.includes('INDUSTRY') ||
                keyword.includes('CLAIMS_EXP') ||
                keyword.includes('FCL')
            ) {
                groupTitle = 'RISK LOADINGS'
            } else if (
                keyword.includes('BROKERAGE') ||
                keyword.includes('REINSURANCE') ||
                keyword.includes('ADMIN') ||
                keyword.includes('PROFIT') ||
                keyword.includes('ADDLOADDISC')
            ) {
                groupTitle = 'COMMERCIALS'
            } else if (
                keyword.includes('FINAL') ||
                keyword.includes('GROSS') ||
                keyword.includes('TAX') ||
                keyword.includes('GST') ||
                keyword.includes('PREMIUM_WITH') ||
                keyword.includes('TOTAL')
            ) {
                groupTitle = 'FINAL'
            }

            if (!currentGroup || currentGroup.title !== groupTitle) {
                currentGroup = { title: groupTitle, steps: [] }
                groups.push(currentGroup)
            }
            currentGroup.steps.push(step)
        }

        return groups
    }, [premiumPipeline])

    if (!hasAnyData && coverRateGroups.length === 0 && loadings.length === 0) {
        return (
            <SectionCard
                icon={AlertTriangle}
                iconColor="text-slate-400 dark:text-slate-500"
                title="Pricing"
            >
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                        <DollarSign className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-sm">
                        {t(
                            'gtl.uw.noPricingData',
                            'No pricing data available. Calculate the premium first to see pricing methods and the premium pipeline.'
                        )}
                    </p>
                </div>
            </SectionCard>
        )
    }

    return (
        <div className="space-y-6">
            {/* Section 1: Premium Summary Card */}
            {premiumSummaryRows.length > 0 && (
                <SectionCard
                    icon={DollarSign}
                    iconColor="text-emerald-600 dark:text-emerald-400"
                    title={t('gtl.uw.premiumSummary', 'Premium Summary')}
                >
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        {/* Summary table */}
                        <div className="lg:col-span-2">
                            <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-emerald-600 to-emerald-700">
                                            <th className="px-4 py-2.5 text-left">
                                                Particulars
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                Rate
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                Amount
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {premiumSummaryRows.map((row, idx) => (
                                            <tr
                                                key={idx}
                                                className={clsx(
                                                    'border-b border-slate-100 dark:border-slate-700/50 last:border-0',
                                                    row.isSeparator &&
                                                        'border-t-2 border-t-slate-300 dark:border-t-slate-600',
                                                    row.isTotal &&
                                                        'bg-emerald-50/50 dark:bg-emerald-900/10'
                                                )}
                                            >
                                                <td
                                                    className={clsx(
                                                        'px-4 py-2.5',
                                                        row.isBold ||
                                                            row.isTotal
                                                            ? 'font-bold text-slate-800 dark:text-slate-200'
                                                            : 'font-medium text-slate-700 dark:text-slate-300'
                                                    )}
                                                >
                                                    {row.label}
                                                </td>
                                                <td className="px-4 py-2.5 text-right tabular-nums text-slate-500 dark:text-slate-400">
                                                    {row.rate !== null
                                                        ? row.rate.toFixed(3)
                                                        : ''}
                                                </td>
                                                <td
                                                    className={clsx(
                                                        'px-4 py-2.5 text-right tabular-nums',
                                                        row.isBold ||
                                                            row.isTotal
                                                            ? 'font-bold text-slate-800 dark:text-slate-200 text-base'
                                                            : 'text-slate-700 dark:text-slate-300'
                                                    )}
                                                >
                                                    {formatCurrency(row.amount)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Group info sidebar */}
                        <div className="space-y-3">
                            <InfoBadge
                                label="Members"
                                value={String(totalLives)}
                            />
                            {totalSA > 0 && (
                                <InfoBadge
                                    label="Total SA"
                                    value={formatCurrency(totalSA)}
                                />
                            )}
                            {fcl > 0 && (
                                <InfoBadge
                                    label="FCL"
                                    value={formatCurrency(fcl)}
                                />
                            )}
                            {avgAge > 0 && (
                                <InfoBadge
                                    label="Avg Age"
                                    value={`${avgAge.toFixed(1)} yrs`}
                                />
                            )}
                            {baseRatePerMille > 0 && (
                                <InfoBadge
                                    label="Base Rate"
                                    value={`${baseRatePerMille.toFixed(2)}\u2030`}
                                />
                            )}
                        </div>
                    </div>
                </SectionCard>
            )}

            {/* Section 2: Mortality by Age Band */}
            {mortalityBands.length > 0 && (
                <SectionCard
                    icon={Skull}
                    iconColor="text-slate-600 dark:text-slate-400"
                    title={t(
                        'gtl.uw.mortalityByAgeBand',
                        'Mortality by Age Band'
                    )}
                >
                    {baseRatePerMille > 0 && (
                        <div className="mb-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700 font-semibold text-slate-700 dark:text-slate-300">
                                Weighted Avg: {baseRatePerMille.toFixed(2)}
                                {'\u2030'}
                            </span>
                            <span>(IALM 2012-14)</span>
                        </div>
                    )}
                    <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                    <th className="px-4 py-2.5 text-left">
                                        Age Band
                                    </th>
                                    <th className="px-4 py-2.5 text-right">
                                        Rate per Mille ({'\u2030'})
                                    </th>
                                    <th className="px-4 py-2.5 text-left w-1/3" />
                                </tr>
                            </thead>
                            <tbody>
                                {mortalityBands.map((band) => {
                                    const barPct =
                                        (band.rate / maxMortalityRate) * 100
                                    return (
                                        <tr
                                            key={band.key}
                                            className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20"
                                        >
                                            <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                                                {band.label}
                                            </td>
                                            <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                                                {band.rate.toFixed(2)}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <div className="w-full h-4 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                                    <div
                                                        className={clsx(
                                                            'h-full rounded-full transition-all',
                                                            band.rate < 3
                                                                ? 'bg-emerald-500'
                                                                : band.rate < 10
                                                                  ? 'bg-amber-500'
                                                                  : 'bg-red-500'
                                                        )}
                                                        style={{
                                                            width: `${Math.min(barPct, 100)}%`,
                                                        }}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </SectionCard>
            )}

            {/* Section 3: Unified Pricing Sheet */}
            {loadings.length > 0 && (
                <SectionCard
                    icon={Layers}
                    iconColor="text-secondary-600 dark:text-secondary-400"
                    title={t('gtl.uw.loadings', 'Pricing Sheet')}
                >
                    {/* Action Bar */}
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            {modifiedCount > 0 && (
                                <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 font-medium">
                                    {modifiedCount} modified
                                </span>
                            )}
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                Rate ↔ Premium auto-synced
                            </span>
                        </div>
                        {modifiedCount > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                icon={<RotateCcw />}
                                onClick={onResetAllLoadings}
                                className="text-xs! text-slate-500! hover:text-slate-700! dark:text-slate-400! dark:hover:text-slate-300!"
                            >
                                Reset All
                            </Button>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-slate-600 to-slate-700">
                                    <th className="px-4 py-2.5 text-left">
                                        Loading
                                    </th>
                                    <th className="px-4 py-2.5 text-right">
                                        Rate %
                                    </th>
                                    <th className="px-4 py-2.5 text-right">
                                        Premium
                                    </th>
                                    <th className="px-4 py-2.5 w-10" />
                                </tr>
                            </thead>
                            <tbody>
                                {/* Cover Premiums group */}
                                {coverLoadings.length > 0 && (
                                    <>
                                        <SectionHeaderRow category="cover" />
                                        {coverLoadings.map((loading) => (
                                            <LoadingRow
                                                key={loading.keyword}
                                                loading={loading}
                                                coverRateGroup={
                                                    loading.coverCode
                                                        ? coverRateGroupMap.get(
                                                              loading.coverCode
                                                          )
                                                        : undefined
                                                }
                                                onUpdateRate={onUpdateRate}
                                                onUpdateLoadingPremium={
                                                    onUpdateLoadingPremium
                                                }
                                                onResetLoading={onResetLoading}
                                                onUpdateCoverRate={
                                                    onUpdateCoverRate
                                                }
                                                onResetCoverRate={
                                                    onResetCoverRate
                                                }
                                            />
                                        ))}
                                    </>
                                )}

                                {/* Risk Loadings group */}
                                {riskLoadings.length > 0 && (
                                    <>
                                        <SectionHeaderRow category="risk" />
                                        {riskLoadings.map((loading) => (
                                            <LoadingRow
                                                key={loading.keyword}
                                                loading={loading}
                                                onUpdateRate={onUpdateRate}
                                                onUpdateLoadingPremium={
                                                    onUpdateLoadingPremium
                                                }
                                                onResetLoading={onResetLoading}
                                            />
                                        ))}
                                    </>
                                )}

                                {/* Commercial Loadings group */}
                                {commercialLoadings.length > 0 && (
                                    <>
                                        <SectionHeaderRow category="commercial" />
                                        {commercialLoadings.map((loading) => (
                                            <LoadingRow
                                                key={loading.keyword}
                                                loading={loading}
                                                onUpdateRate={onUpdateRate}
                                                onUpdateLoadingPremium={
                                                    onUpdateLoadingPremium
                                                }
                                                onResetLoading={onResetLoading}
                                            />
                                        ))}
                                    </>
                                )}

                                {/* Adjustments group */}
                                {(adjustmentLoadings.length > 0 ||
                                    addlDiscount !== 0) && (
                                    <>
                                        <SectionHeaderRow category="adjustment" />
                                        {adjustmentLoadings.map((loading) => (
                                            <LoadingRow
                                                key={loading.keyword}
                                                loading={loading}
                                                onUpdateRate={onUpdateRate}
                                                onUpdateLoadingPremium={
                                                    onUpdateLoadingPremium
                                                }
                                                onResetLoading={onResetLoading}
                                            />
                                        ))}
                                        {/* Additional Discount/Loading as inline row */}
                                        <AdditionalDiscountRow
                                            addlDiscount={addlDiscount}
                                            onSetAddlDiscount={
                                                onSetAddlDiscount
                                            }
                                        />
                                    </>
                                )}
                            </tbody>
                        </table>
                    </div>
                </SectionCard>
            )}

            {/* Section 4: Experience Rating & Credibility (renewal/rollover only) */}
            {showExperienceRating && (
                <SectionCard
                    icon={Activity}
                    iconColor="text-violet-600 dark:text-violet-400"
                    title={t(
                        'gtl.uw.experienceRating',
                        `Experience Rating & Credibility${businessType ? ` (${businessType})` : ''}`
                    )}
                >
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-5">
                        {icr > 0 && (
                            <ExperienceMetric
                                label="Incurred Claim Ratio"
                                value={`${(icr * 100).toFixed(1)}%`}
                                severity={
                                    icr > 0.8
                                        ? 'red'
                                        : icr > 0.6
                                          ? 'amber'
                                          : 'green'
                                }
                            />
                        )}
                        {credibility > 0 && (
                            <ExperienceMetric
                                label="Credibility (Z)"
                                value={credibility.toFixed(3)}
                                severity="blue"
                            />
                        )}
                        {expectedClaims > 0 && (
                            <ExperienceMetric
                                label="Expected Claims"
                                value={String(expectedClaims)}
                                severity="blue"
                            />
                        )}
                        {actualClaims > 0 && (
                            <ExperienceMetric
                                label="Actual Claims"
                                value={String(actualClaims)}
                                severity={
                                    actualClaims > expectedClaims
                                        ? 'red'
                                        : 'green'
                                }
                            />
                        )}
                        {claimCount > 0 && (
                            <ExperienceMetric
                                label="Claim Count"
                                value={String(claimCount)}
                                severity="blue"
                            />
                        )}
                        {annualizedPremium > 0 && (
                            <ExperienceMetric
                                label="Annualized Premium"
                                value={formatCurrency(annualizedPremium)}
                                severity="blue"
                            />
                        )}
                        {totalLives > 0 && actualClaims > 0 && (
                            <ExperienceMetric
                                label="Frequency Rate"
                                value={`${((actualClaims / totalLives) * 1000).toFixed(2)}\u2030`}
                                severity="blue"
                            />
                        )}
                        {actualClaims > 0 &&
                            annualizedPremium > 0 &&
                            icr > 0 && (
                                <ExperienceMetric
                                    label="Severity Rate"
                                    value={formatCurrency(
                                        (annualizedPremium * icr) / actualClaims
                                    )}
                                    severity="blue"
                                />
                            )}
                    </div>

                    {/* A/E Comparison Bar */}
                    {expectedClaims > 0 && actualClaims > 0 && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                                <span>Actual vs Expected Claims</span>
                                <span className="tabular-nums">
                                    {actualClaims} / {expectedClaims} (
                                    {(
                                        (actualClaims / expectedClaims) *
                                        100
                                    ).toFixed(0)}
                                    %)
                                </span>
                            </div>
                            <div className="relative h-6 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                <div
                                    className={clsx(
                                        'h-full rounded-full transition-all',
                                        actualClaims > expectedClaims
                                            ? 'bg-red-500'
                                            : 'bg-emerald-500'
                                    )}
                                    style={{
                                        width: `${Math.min((actualClaims / expectedClaims) * 100, 100)}%`,
                                    }}
                                />
                                {/* Expected marker line */}
                                <div
                                    className="absolute top-0 bottom-0 w-0.5 bg-slate-800 dark:bg-white"
                                    style={{
                                        left: '100%',
                                        transform: 'translateX(-1px)',
                                    }}
                                />
                            </div>
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>0</span>
                                <span>Expected ({expectedClaims})</span>
                            </div>
                        </div>
                    )}
                </SectionCard>
            )}

            {/* Section 5: Pricing Methods */}
            {methodPremiums.filter((m) => m.isAvailable).length > 0 && (
                <SectionCard
                    icon={BarChart3}
                    iconColor="text-primary-600 dark:text-primary-400"
                    title={t('gtl.uw.methodPremiums', 'Pricing Methods')}
                >
                    {/* Blending toggle */}
                    <div className="flex items-center gap-3 mb-4">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={blending.isBlendingEnabled}
                                onChange={(e) =>
                                    onToggleBlending(e.target.checked)
                                }
                                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-800"
                            />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                Enable Method Blending
                            </span>
                        </label>
                        {blending.isBlendingEnabled && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                Blended Premium:{' '}
                                <span className="font-bold tabular-nums">
                                    {formatCurrency(
                                        blending.blendedPremiumExclGST
                                    )}
                                </span>
                            </span>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-primary-600 to-primary-700">
                                    <th className="px-4 py-2.5 text-left">
                                        Method
                                    </th>
                                    <th className="px-4 py-2.5 text-right">
                                        Risk Base
                                    </th>
                                    <th className="px-4 py-2.5 text-right">
                                        Premium (excl GST)
                                    </th>
                                    <th className="px-4 py-2.5 text-right">
                                        Rate per Mille
                                    </th>
                                    <th className="px-4 py-2.5 text-right">
                                        Per Life
                                    </th>
                                    {blending.isBlendingEnabled && (
                                        <th className="px-4 py-2.5 text-right">
                                            Weight %
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {methodPremiums
                                    .filter((m) => m.isAvailable)
                                    .map((m) => (
                                        <tr
                                            key={m.method}
                                            className="border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-700/20"
                                        >
                                            <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                                                {GTL_PRICING_METHOD_LABELS[
                                                    m.method
                                                ] ?? m.label}
                                            </td>
                                            <td className="px-4 py-2.5 text-right">
                                                {m.isRiskEditable ? (
                                                    <input
                                                        type="number"
                                                        step="1000"
                                                        value={Math.round(
                                                            m.riskBase
                                                        )}
                                                        onChange={(e) => {
                                                            const val =
                                                                parseFloat(
                                                                    e.target
                                                                        .value
                                                                )
                                                            if (!isNaN(val))
                                                                onUpdateMethodRiskBase(
                                                                    m.method,
                                                                    val
                                                                )
                                                        }}
                                                        className={clsx(
                                                            'w-28 px-2 py-1 text-xs text-right rounded-lg border transition-all tabular-nums',
                                                            m.riskBase !==
                                                                m.originalRiskBase
                                                                ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300 ring-1 ring-amber-400/30'
                                                                : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                                                            'focus:outline-none focus:ring-2 focus:ring-primary-500/30'
                                                        )}
                                                    />
                                                ) : (
                                                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                                                        {m.riskBase > 0
                                                            ? formatCurrency(
                                                                  m.riskBase
                                                              )
                                                            : '-'}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5 text-right">
                                                {m.isEditable ? (
                                                    <input
                                                        type="number"
                                                        step="100"
                                                        value={Math.round(
                                                            m.premiumExclGST
                                                        )}
                                                        onChange={(e) => {
                                                            const val =
                                                                parseFloat(
                                                                    e.target
                                                                        .value
                                                                )
                                                            if (!isNaN(val))
                                                                onUpdateMethodPremium(
                                                                    m.method,
                                                                    val
                                                                )
                                                        }}
                                                        className="w-28 px-2 py-1 text-xs text-right rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30 tabular-nums"
                                                    />
                                                ) : (
                                                    <span className="text-slate-700 dark:text-slate-300 tabular-nums">
                                                        {formatCurrency(
                                                            m.premiumExclGST
                                                        )}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5 text-right tabular-nums text-slate-500 dark:text-slate-400">
                                                {totalSA > 0
                                                    ? `${((m.premiumExclGST / totalSA) * 1000).toFixed(3)}\u2030`
                                                    : '-'}
                                            </td>
                                            <td className="px-4 py-2.5 text-right text-slate-500 dark:text-slate-400 tabular-nums">
                                                {formatCurrency(m.perLifeCost)}
                                            </td>
                                            {blending.isBlendingEnabled && (
                                                <td className="px-4 py-2.5 text-right">
                                                    <input
                                                        type="number"
                                                        step="5"
                                                        min="0"
                                                        max="100"
                                                        value={
                                                            blending.weights[
                                                                m.method
                                                            ] ?? 0
                                                        }
                                                        onChange={(e) => {
                                                            const val =
                                                                parseFloat(
                                                                    e.target
                                                                        .value
                                                                )
                                                            if (!isNaN(val))
                                                                onUpdateWeight(
                                                                    m.method,
                                                                    val
                                                                )
                                                        }}
                                                        className="w-16 px-2 py-1 text-xs text-right rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30 tabular-nums"
                                                    />
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                {blending.isBlendingEnabled && (
                                    <tr className="bg-primary-50/50 dark:bg-primary-900/10 border-t-2 border-primary-200 dark:border-primary-800">
                                        <td className="px-4 py-2.5 font-bold text-primary-700 dark:text-primary-300">
                                            Blended Premium
                                        </td>
                                        <td className="px-4 py-2.5" />
                                        <td className="px-4 py-2.5 text-right font-bold text-primary-700 dark:text-primary-300 tabular-nums text-base">
                                            {formatCurrency(
                                                blending.blendedPremiumExclGST
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5 text-right tabular-nums text-primary-500 dark:text-primary-400">
                                            {totalSA > 0
                                                ? `${((blending.blendedPremiumExclGST / totalSA) * 1000).toFixed(3)}\u2030`
                                                : '-'}
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-primary-500 dark:text-primary-400 tabular-nums">
                                            {totalLives > 0
                                                ? formatCurrency(
                                                      blending.blendedPremiumExclGST /
                                                          totalLives
                                                  )
                                                : '-'}
                                        </td>
                                        <td className="px-4 py-2.5" />
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </SectionCard>
            )}

            {/* Section 6: Premium Waterfall */}
            {pipelineGroups.length > 0 && (
                <SectionCard
                    icon={TrendingUp}
                    iconColor="text-blue-600 dark:text-blue-400"
                    title={t('gtl.uw.premiumPipeline', 'Premium Waterfall')}
                >
                    <div className="space-y-1 text-sm">
                        {pipelineGroups.map((group) => (
                            <div key={group.title}>
                                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                                    {group.title}
                                </div>
                                {group.steps.map((step) => (
                                    <div
                                        key={step.keyword}
                                        className={clsx(
                                            'flex items-center justify-between px-3 py-2 rounded-lg',
                                            step.isSubtotal &&
                                                'bg-slate-50 dark:bg-slate-800/50 border border-slate-200/40 dark:border-slate-700/40 mt-1'
                                        )}
                                        style={{
                                            paddingLeft: step.indent * 16 + 12,
                                        }}
                                    >
                                        <span
                                            className={clsx(
                                                step.isSubtotal
                                                    ? 'font-bold text-slate-800 dark:text-slate-200'
                                                    : 'font-medium text-slate-600 dark:text-slate-400'
                                            )}
                                        >
                                            {step.label}
                                        </span>
                                        <span
                                            className={clsx(
                                                'tabular-nums',
                                                step.isSubtotal
                                                    ? 'font-bold text-base text-slate-800 dark:text-slate-200'
                                                    : 'font-medium',
                                                !step.isSubtotal &&
                                                    step.amount < 0
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : !step.isSubtotal
                                                      ? 'text-slate-800 dark:text-slate-200'
                                                      : ''
                                            )}
                                        >
                                            {step.amount < 0 && !step.isSubtotal
                                                ? ''
                                                : step.amount > 0 &&
                                                    !step.isSubtotal
                                                  ? '+'
                                                  : ''}
                                            {formatCurrency(step.amount)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}
        </div>
    )
}

// =============================================================================
// Sub-components
// =============================================================================

const InfoBadge: React.FC<{ label: string; value: string }> = ({
    label,
    value,
}) => (
    <div className="flex flex-col p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200/60 dark:border-slate-600/40">
        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {label}
        </span>
        <span className="text-sm font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
            {value}
        </span>
    </div>
)

const SEVERITY_MAP: Record<string, string> = {
    green: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 border-emerald-200/60 dark:bg-emerald-900/20 dark:border-emerald-700/40',
    amber: 'text-amber-600 dark:text-amber-400 bg-amber-50 border-amber-200/60 dark:bg-amber-900/20 dark:border-amber-700/40',
    red: 'text-red-600 dark:text-red-400 bg-red-50 border-red-200/60 dark:bg-red-900/20 dark:border-red-700/40',
    blue: 'text-blue-600 dark:text-blue-400 bg-blue-50 border-blue-200/60 dark:bg-blue-900/20 dark:border-blue-700/40',
}

const ExperienceMetric: React.FC<{
    label: string
    value: string
    severity: string
}> = ({ label, value, severity }) => (
    <div
        className={clsx(
            'rounded-xl border p-3',
            SEVERITY_MAP[severity] ?? SEVERITY_MAP.blue
        )}
    >
        <p className="text-[10px] font-medium opacity-70 mb-0.5">{label}</p>
        <span className="text-lg font-bold tabular-nums">{value}</span>
    </div>
)

/** Colored section header row within the pricing table */
const SectionHeaderRow: React.FC<{ category: string }> = ({ category }) => {
    const header = SECTION_HEADERS[category]
    if (!header) return null
    return (
        <tr>
            <td
                colSpan={4}
                className={clsx(
                    'px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white bg-gradient-to-r',
                    header.gradient
                )}
            >
                {header.label}
            </td>
        </tr>
    )
}

/** Redesigned LoadingRow with ₹/% adornments, "was:" text, amber border, Lock icon, expandable cover detail */
const LoadingRow: React.FC<{
    loading: IGTLUWLoadingItem
    coverRateGroup?: IGTLUWCoverRateGroup
    onUpdateRate: (rateKey: string, newRate: number) => void
    onUpdateLoadingPremium: (premKeyword: string, newPremium: number) => void
    onResetLoading: (rateKey: string) => void
    onUpdateCoverRate?: (compositeKey: string, newValue: number) => void
    onResetCoverRate?: (compositeKey: string) => void
}> = ({
    loading,
    coverRateGroup,
    onUpdateRate,
    onUpdateLoadingPremium,
    onResetLoading,
    onUpdateCoverRate,
    onResetCoverRate,
}) => {
    const [isExpanded, setIsExpanded] = useState(false)
    const isRateModified = loading.modifiedRate !== loading.originalRate
    const isPremiumModified =
        loading.modifiedPremium !== loading.originalPremium
    const isModified = isRateModified || isPremiumModified
    const rateAsPercent = loading.modifiedRate * 100
    const isCover = loading.category === 'cover' && !!coverRateGroup

    return (
        <>
            <tr
                className={clsx(
                    'border-b border-slate-100 dark:border-slate-700/50 last:border-0',
                    'hover:bg-slate-50/50 dark:hover:bg-slate-700/20',
                    isModified &&
                        'border-l-[3px] border-l-amber-400 bg-amber-50/30 dark:bg-amber-900/5'
                )}
            >
                {/* Loading name + expand toggle for covers */}
                <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                        {isCover && (
                            <button
                                type="button"
                                onClick={() => setIsExpanded(!isExpanded)}
                                className="p-0.5 rounded hover:bg-slate-200/60 dark:hover:bg-slate-600/40 transition-colors"
                            >
                                <ChevronDown
                                    className={clsx(
                                        'w-3.5 h-3.5 text-slate-400 transition-transform',
                                        !isExpanded && '-rotate-90'
                                    )}
                                />
                            </button>
                        )}
                        <span>{loading.label}</span>
                    </div>
                </td>

                {/* Rate with % adornment */}
                <td className="px-4 py-2.5 text-right">
                    {loading.isEditable ? (
                        <div>
                            <div
                                className={clsx(
                                    'inline-flex items-center rounded-lg border overflow-hidden transition-all',
                                    isRateModified
                                        ? 'border-amber-400 ring-1 ring-amber-400/30'
                                        : 'border-slate-200 dark:border-slate-600'
                                )}
                            >
                                <input
                                    type="number"
                                    step="0.5"
                                    value={+rateAsPercent.toFixed(2)}
                                    onChange={(e) => {
                                        const val = parseFloat(e.target.value)
                                        if (!isNaN(val))
                                            onUpdateRate(
                                                loading.rateKey,
                                                val / 100
                                            )
                                    }}
                                    className="w-20 px-2 py-1 text-xs text-right border-0 bg-transparent focus:outline-none tabular-nums text-slate-700 dark:text-slate-300"
                                />
                                <span className="px-2 py-1 bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs border-l border-slate-200 dark:border-slate-600">
                                    %
                                </span>
                            </div>
                            {isRateModified && (
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                                    was: {loading.originalRate >= 0 ? '+' : ''}
                                    {(loading.originalRate * 100).toFixed(1)}%
                                </p>
                            )}
                        </div>
                    ) : (
                        <span className="inline-flex items-center gap-1 tabular-nums text-slate-500 dark:text-slate-400">
                            <Lock className="w-3 h-3 text-slate-300 dark:text-slate-600" />
                            {rateAsPercent >= 0 ? '+' : ''}
                            {rateAsPercent.toFixed(1)}%
                        </span>
                    )}
                </td>

                {/* Premium with ₹ adornment */}
                <td className="px-4 py-2.5 text-right">
                    {loading.isEditable ? (
                        <div>
                            <div
                                className={clsx(
                                    'inline-flex items-center rounded-lg border overflow-hidden transition-all',
                                    isPremiumModified
                                        ? 'border-amber-400 ring-1 ring-amber-400/30'
                                        : 'border-slate-200 dark:border-slate-600'
                                )}
                            >
                                <span className="px-2 py-1 bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs border-r border-slate-200 dark:border-slate-600">
                                    ₹
                                </span>
                                <input
                                    type="number"
                                    step="100"
                                    value={Math.round(loading.modifiedPremium)}
                                    onChange={(e) => {
                                        const val = parseFloat(e.target.value)
                                        if (!isNaN(val))
                                            onUpdateLoadingPremium(
                                                loading.premiumKeyword,
                                                val
                                            )
                                    }}
                                    className="w-28 px-2 py-1 text-xs text-right border-0 bg-transparent focus:outline-none tabular-nums text-slate-700 dark:text-slate-300"
                                />
                            </div>
                            {isPremiumModified && (
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                                    was:{' '}
                                    {formatCurrency(loading.originalPremium)}
                                </p>
                            )}
                        </div>
                    ) : (
                        <span className="inline-flex items-center gap-1 tabular-nums text-slate-500 dark:text-slate-400">
                            <Lock className="w-3 h-3 text-slate-300 dark:text-slate-600" />
                            {formatCurrency(loading.modifiedPremium)}
                        </span>
                    )}
                </td>

                {/* Reset button */}
                <td className="px-4 py-2.5 w-10">
                    {loading.isEditable && isModified && (
                        <IconButton
                            icon={<RotateCcw />}
                            variant="ghost"
                            size="sm"
                            onClick={() => onResetLoading(loading.rateKey)}
                            className="text-slate-400! hover:text-slate-600! dark:hover:text-slate-300! hover:bg-slate-100! dark:hover:bg-slate-700!"
                            title="Reset to original"
                        />
                    )}
                </td>
            </tr>

            {/* Expandable cover rate detail */}
            {isCover && isExpanded && coverRateGroup && (
                <tr>
                    <td
                        colSpan={4}
                        className="px-6 py-2 bg-slate-50/50 dark:bg-slate-800/30"
                    >
                        <div className="text-xs">
                            <div className="flex items-center gap-2 mb-1.5 text-slate-500 dark:text-slate-400">
                                <span>
                                    {coverRateGroup.rateShape === 'dimensional'
                                        ? `${coverRateGroup.rateEntries.length} age bands`
                                        : 'Flat rate'}
                                </span>
                            </div>
                            <table className="w-full">
                                <thead>
                                    <tr className="text-[10px] text-slate-400 dark:text-slate-500">
                                        <th className="text-left py-1">
                                            {coverRateGroup.rateShape ===
                                            'dimensional'
                                                ? 'Dimensions'
                                                : 'Rate Keyword'}
                                        </th>
                                        <th className="text-right py-1">
                                            Rate ({'\u2030'})
                                        </th>
                                        <th className="w-8" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {coverRateGroup.rateEntries.map((entry) => {
                                        const isEntryModified =
                                            entry.value !== entry.modifiedValue
                                        return (
                                            <tr
                                                key={entry.compositeKey}
                                                className="border-b border-slate-100/60 dark:border-slate-700/30 last:border-0"
                                            >
                                                <td className="py-1.5 text-slate-600 dark:text-slate-400">
                                                    {coverRateGroup.rateShape ===
                                                    'dimensional'
                                                        ? Object.entries(
                                                              entry.dimensions
                                                          )
                                                              .map(
                                                                  ([k, v]) =>
                                                                      `${k}: ${v}`
                                                              )
                                                              .join(', ')
                                                        : entry.rateKeyword}
                                                </td>
                                                <td className="py-1.5 text-right">
                                                    {entry.isEditable ? (
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={
                                                                entry.modifiedValue
                                                            }
                                                            onChange={(e) => {
                                                                const val =
                                                                    parseFloat(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                if (
                                                                    !isNaN(
                                                                        val
                                                                    ) &&
                                                                    onUpdateCoverRate
                                                                )
                                                                    onUpdateCoverRate(
                                                                        entry.compositeKey,
                                                                        val
                                                                    )
                                                            }}
                                                            className={clsx(
                                                                'w-24 px-2 py-0.5 text-xs text-right rounded border transition-all tabular-nums',
                                                                isEntryModified
                                                                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-500 dark:bg-amber-900/20 dark:text-amber-300'
                                                                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
                                                                'focus:outline-none focus:ring-1 focus:ring-primary-500/30'
                                                            )}
                                                        />
                                                    ) : (
                                                        <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                                                            {entry.modifiedValue.toFixed(
                                                                4
                                                            )}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-1.5 w-8">
                                                    {entry.isEditable &&
                                                        isEntryModified &&
                                                        onResetCoverRate && (
                                                            <IconButton
                                                                icon={
                                                                    <RotateCcw />
                                                                }
                                                                variant="ghost"
                                                                size="xs"
                                                                onClick={() =>
                                                                    onResetCoverRate(
                                                                        entry.compositeKey
                                                                    )
                                                                }
                                                                className="text-slate-400! hover:text-slate-600! dark:hover:text-slate-300! hover:bg-slate-200! dark:hover:bg-slate-600!"
                                                                title="Reset to original"
                                                            />
                                                        )}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </td>
                </tr>
            )}
        </>
    )
}

/** Additional Discount/Loading rendered as a table row in the Adjustments section */
const AdditionalDiscountRow: React.FC<{
    addlDiscount: number
    onSetAddlDiscount: (value: number) => void
}> = ({ addlDiscount, onSetAddlDiscount }) => {
    const isModified = addlDiscount !== 0
    const displayPercent = +(addlDiscount * 100).toFixed(2)

    return (
        <tr
            className={clsx(
                'border-b border-slate-100 dark:border-slate-700/50 last:border-0',
                'hover:bg-slate-50/50 dark:hover:bg-slate-700/20',
                isModified &&
                    'border-l-[3px] border-l-amber-400 bg-amber-50/30 dark:bg-amber-900/5'
            )}
        >
            <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2">
                    <span>Additional Discount/Loading</span>
                    {isModified && (
                        <span
                            className={clsx(
                                'text-[10px] font-medium px-1.5 py-0.5 rounded-full',
                                addlDiscount < 0
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                            )}
                        >
                            {addlDiscount < 0 ? 'Discount' : 'Loading'}
                        </span>
                    )}
                </div>
            </td>
            <td className="px-4 py-2.5 text-right">
                <div
                    className={clsx(
                        'inline-flex items-center rounded-lg border overflow-hidden transition-all',
                        isModified
                            ? addlDiscount < 0
                                ? 'border-emerald-400 ring-1 ring-emerald-400/30'
                                : 'border-amber-400 ring-1 ring-amber-400/30'
                            : 'border-slate-200 dark:border-slate-600'
                    )}
                >
                    <input
                        type="number"
                        step="0.5"
                        value={displayPercent}
                        onChange={(e) => {
                            const val = parseFloat(e.target.value)
                            if (!isNaN(val)) onSetAddlDiscount(val / 100)
                        }}
                        className="w-20 px-2 py-1 text-xs text-right border-0 bg-transparent focus:outline-none tabular-nums text-slate-700 dark:text-slate-300"
                    />
                    <span className="px-2 py-1 bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs border-l border-slate-200 dark:border-slate-600">
                        %
                    </span>
                </div>
            </td>
            <td className="px-4 py-2.5 text-right">
                <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                    —
                </span>
            </td>
            <td className="px-4 py-2.5 w-10">
                {isModified && (
                    <IconButton
                        icon={<RotateCcw />}
                        variant="ghost"
                        size="sm"
                        onClick={() => onSetAddlDiscount(0)}
                        className="text-slate-400! hover:text-slate-600! dark:hover:text-slate-300! hover:bg-slate-100! dark:hover:bg-slate-700!"
                        title="Reset to zero"
                    />
                )}
            </td>
        </tr>
    )
}
