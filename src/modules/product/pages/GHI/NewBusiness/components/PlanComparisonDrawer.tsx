/**
 * PlanComparisonDrawer - Redesigned side-by-side plan comparison in a wide drawer
 *
 * Uses InformationSidebar (2xl size) for the drawer shell. Shows:
 * - Plan header cards with premium summary (supports up to 4 plans)
 * - Coverage comparison cards with hybrid layout:
 *   - Config values in tabular format (columns = plans, rows = fields)
 *   - Limit rules in per-plan blocks (pills, rules table, applicability)
 *   - Coverage premium comparison row
 * - Premium waterfall table
 * - Highlights differences and lowest premium
 *
 * Reused in: PlansManagerStep, GHIGroupDetail, GHIUWReview
 */
import clsx from 'clsx'
import { CheckCircle2, XCircle, ChevronDown, Trophy } from 'lucide-react'
import React, { useState, useMemo } from 'react'

import InformationSidebar from '@/components/ui/InformationSidebar'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import type { IGHIPlanVariant } from '../../types/ghi.types'

import { usePlanComparison } from '../hooks/usePlanComparison'
import type { ICoverageComparisonCard } from '../hooks/usePlanComparison'
import { LimitDisplay } from '../steps/components/CoverageDetailDisplay'
import { formatValue } from '../utils/coverageDetail'

import { TabularComparisonView } from './TabularComparisonView'

type ComparisonViewMode = 'cards' | 'table'

/** Find the plan with lowest finalPremium among those that have premium data */
function findLowestPremiumPlanId(plans: IGHIPlanVariant[]): string {
    const withPremium = plans.filter(
        (p) => p.premiumData && p.premiumData.finalPremium > 0
    )
    if (withPremium.length < 2) return ''
    let lowest = Infinity
    let planId = ''
    for (const plan of withPremium) {
        if (plan.premiumData!.finalPremium < lowest) {
            lowest = plan.premiumData!.finalPremium
            planId = plan.quotationid
        }
    }
    return planId
}

/** Plan header card in the comparison drawer */
const PlanHeaderCard: React.FC<{
    plan: IGHIPlanVariant
    isLowest: boolean
}> = ({ plan, isLowest }) => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'rounded-xl border p-3 flex-1 min-w-0 transition-all',
                isLowest
                    ? 'border-green-300 dark:border-green-700 bg-green-50/50 dark:bg-green-900/10'
                    : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800'
            )}
        >
            <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {plan.planName}
                </span>
                {isLowest && (
                    <Trophy className="w-3.5 h-3.5 text-green-600 dark:text-green-400 shrink-0" />
                )}
            </div>
            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono block mb-2">
                {plan.quotationid}
            </span>
            {plan.premiumData ? (
                <>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {formatCurrency(plan.premiumData.finalPremium)}
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500">
                        {t('ghi.plans.basePremLabel', 'Base')}:{' '}
                        {formatCurrency(plan.premiumData.basePremium)}
                        {' + '}
                        {t('ghi.plans.gstLabel', 'GST')}:{' '}
                        {formatCurrency(plan.premiumData.gstAmount)}
                    </p>
                </>
            ) : (
                <p className="text-sm text-gray-400 italic">
                    {t('ghi.plans.notCalculated', 'Not yet calculated')}
                </p>
            )}
        </div>
    )
}

/** Tabular config comparison: rows = field names, columns = plans */
const ConfigComparisonTable: React.FC<{
    card: ICoverageComparisonCard
    plans: IGHIPlanVariant[]
}> = ({ card, plans }) => {
    const { t } = useTranslation()

    // Collect all unique config keys across plans for this coverage
    const allKeys = useMemo(() => {
        const keySet = new Set<string>()
        for (const plan of plans) {
            const detail = card.planDetails[plan.quotationid]
            if (detail?.values) {
                for (const key of Object.keys(detail.values)) {
                    keySet.add(key)
                }
            }
        }
        return Array.from(keySet)
    }, [card, plans])

    if (allKeys.length === 0) return null

    return (
        <div className="mt-2">
            <h5 className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t('ghi.plans.configuration', 'Configuration')}
            </h5>
            <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-x-auto overflow-y-hidden">
                <table className="w-full text-xs">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                            <th className="px-3 py-1.5 text-left font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap w-[140px]">
                                {t('ghi.plans.field', 'Field')}
                            </th>
                            {plans.map((plan) => (
                                <th
                                    key={plan.quotationid}
                                    className="px-3 py-1.5 text-left font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap"
                                >
                                    {plan.planName}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {allKeys.map((key) => {
                            const values = plans.map((plan) => {
                                const detail =
                                    card.planDetails[plan.quotationid]
                                return detail?.values?.[key]
                            })
                            const formatted = values.map((v) => formatValue(v))
                            const isDifferent = formatted.some(
                                (v) => v !== formatted[0]
                            )

                            return (
                                <tr
                                    key={key}
                                    className="border-b border-gray-100 dark:border-slate-800 last:border-0"
                                >
                                    <td className="px-3 py-1.5 text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider whitespace-nowrap">
                                        {key.replace(/_/g, ' ')}
                                    </td>
                                    {plans.map((plan, idx) => (
                                        <td
                                            key={plan.quotationid}
                                            className={clsx(
                                                'px-3 py-1.5 text-gray-900 dark:text-gray-100',
                                                isDifferent &&
                                                    'bg-amber-50/60 dark:bg-amber-900/15'
                                            )}
                                        >
                                            {formatted[idx]}
                                        </td>
                                    ))}
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

/** Per-plan limit blocks in a grid */
const LimitsComparisonGrid: React.FC<{
    card: ICoverageComparisonCard
    plans: IGHIPlanVariant[]
}> = ({ card, plans }) => {
    const { t } = useTranslation()

    // Check if any plan has limit data
    const hasAnyLimits = plans.some((plan) => {
        const detail = card.planDetails[plan.quotationid]
        return detail?.limits && detail.limits.length > 0
    })

    if (!hasAnyLimits) return null

    return (
        <div className="mt-3">
            <h5 className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                {t('ghi.plans.limitRules', 'Limit Rules')}
            </h5>
            <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${plans.length}, 1fr)` }}
            >
                {plans.map((plan) => {
                    const detail = card.planDetails[plan.quotationid]
                    const limits = detail?.limits ?? []

                    return (
                        <div
                            key={plan.quotationid}
                            className="rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-800/20 p-2 min-w-0"
                        >
                            <p className="text-[10px] font-semibold text-gray-600 dark:text-gray-400 mb-1.5 truncate">
                                {plan.planName}
                            </p>
                            {limits.length > 0 ? (
                                <LimitDisplay
                                    limits={limits}
                                    coverageCode={card.code}
                                />
                            ) : (
                                <p className="text-[10px] text-gray-400 italic">
                                    {t('ghi.plans.noLimits', 'No limits')}
                                </p>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

/** Coverage premium comparison row */
const PremiumComparisonRow: React.FC<{
    card: ICoverageComparisonCard
    plans: IGHIPlanVariant[]
}> = ({ card, plans }) => {
    const { t } = useTranslation()

    const hasPremium = plans.some((plan) => {
        const detail = card.planDetails[plan.quotationid]
        return detail?.premium !== undefined && detail.premium > 0
    })

    if (!hasPremium) return null

    const premiums = plans.map(
        (plan) => card.planDetails[plan.quotationid]?.premium ?? 0
    )
    const isDifferent = premiums.some((v) => v !== premiums[0])

    return (
        <div className="mt-3 pt-2 border-t border-gray-200/60 dark:border-slate-700/50">
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-[140px] shrink-0">
                    {t('ghi.plans.coveragePremium', 'Coverage Premium')}
                </span>
                <div
                    className="flex-1 grid gap-2"
                    style={{
                        gridTemplateColumns: `repeat(${plans.length}, 1fr)`,
                    }}
                >
                    {plans.map((plan, idx) => (
                        <span
                            key={plan.quotationid}
                            className={clsx(
                                'text-xs font-medium text-gray-700 dark:text-gray-300',
                                isDifferent &&
                                    'bg-amber-50/60 dark:bg-amber-900/15 px-2 py-0.5 rounded'
                            )}
                        >
                            {premiums[idx] > 0
                                ? formatCurrency(premiums[idx])
                                : '-'}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    )
}

/** Coverage comparison card with hybrid layout */
const CoverageCard: React.FC<{
    card: ICoverageComparisonCard
    plans: IGHIPlanVariant[]
    isExpanded: boolean
    onToggle: () => void
}> = ({ card, plans, isExpanded, onToggle }) => {
    const { t } = useTranslation()
    return (
        <div
            className={clsx(
                'rounded-lg border transition-all',
                card.hasDifference
                    ? 'border-amber-200 dark:border-amber-800/40'
                    : 'border-gray-200 dark:border-slate-700'
            )}
        >
            {/* Card header */}
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={isExpanded}
                className="flex items-center justify-between w-full px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors"
            >
                <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                        {card.name}
                    </span>
                    <span className="text-[10px] text-gray-400 font-mono">
                        {card.code}
                    </span>
                    {card.hasDifference && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                            {t('ghi.plans.differs', 'DIFFERS')}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                    {/* Quick enabled/disabled badges per plan */}
                    {plans.map((plan) => {
                        const detail = card.planDetails[plan.quotationid]
                        return (
                            <span key={plan.quotationid}>
                                {detail?.enabled ? (
                                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                                ) : (
                                    <XCircle className="w-4 h-4 text-red-400" />
                                )}
                            </span>
                        )
                    })}
                    <ChevronDown
                        className={clsx(
                            'w-4 h-4 text-gray-400 transition-transform',
                            isExpanded && 'rotate-180'
                        )}
                    />
                </div>
            </button>

            {/* Expanded details — hybrid layout */}
            {isExpanded && (
                <div className="px-3 pb-3 border-t border-gray-100 dark:border-slate-700/50">
                    {/* Config values — tabular comparison */}
                    <ConfigComparisonTable card={card} plans={plans} />

                    {/* Limit rules — per-plan blocks */}
                    <LimitsComparisonGrid card={card} plans={plans} />

                    {/* Coverage premium — comparison row */}
                    <PremiumComparisonRow card={card} plans={plans} />
                </div>
            )}
        </div>
    )
}

export const PlanComparisonDrawer: React.FC = () => {
    const { t } = useTranslation()
    const {
        comparisonRows,
        coverageCards,
        selectedPlans,
        isOpen,
        closeComparison,
    } = usePlanComparison()
    const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set())
    const [viewMode, setViewMode] = useState<ComparisonViewMode>('cards')

    const premiumRows = comparisonRows.filter(
        (r) => r.category === 'premium' && !r.coverageCode
    )
    const lowestPremiumPlanId = findLowestPremiumPlanId(selectedPlans)

    const toggleCard = (code: string) => {
        setExpandedCards((prev) => {
            const next = new Set(prev)
            if (next.has(code)) next.delete(code)
            else next.add(code)
            return next
        })
    }

    return (
        <InformationSidebar
            isOpen={isOpen}
            onClose={closeComparison}
            title={t('ghi.plans.comparePlans', 'Compare Plans')}
            badgeCount={selectedPlans.length}
            subtitle={t(
                'ghi.plans.compareSubtitle',
                'Side-by-side comparison of selected plan options'
            )}
            size="2xl"
        >
            <div className="p-4">
                {selectedPlans.length < 2 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                        {t(
                            'ghi.plans.selectAtLeast2',
                            'Select at least 2 plans to compare.'
                        )}
                    </p>
                ) : (
                    <>
                        {/* Plan header cards */}
                        <div className="flex gap-3 mb-6">
                            {selectedPlans.map((plan) => (
                                <PlanHeaderCard
                                    key={plan.quotationid}
                                    plan={plan}
                                    isLowest={
                                        plan.quotationid === lowestPremiumPlanId
                                    }
                                />
                            ))}
                        </div>

                        {/* View mode toggle + section header */}
                        {(coverageCards.length > 0 ||
                            premiumRows.length > 0) && (
                            <div className="flex items-center justify-between mb-3">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    {t('ghi.plans.coverages', 'Coverages')}
                                    {coverageCards.length > 0 && (
                                        <span className="text-gray-400 ml-1">
                                            ({coverageCards.length})
                                        </span>
                                    )}
                                </h4>
                                <div className="inline-flex rounded-lg bg-gray-100 dark:bg-slate-800 p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('cards')}
                                        className={clsx(
                                            'px-3 py-1 text-[11px] font-medium rounded-md transition-all',
                                            viewMode === 'cards'
                                                ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100 shadow-xs'
                                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                        )}
                                    >
                                        {t('ghi.plans.cardView', 'Cards')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('table')}
                                        className={clsx(
                                            'px-3 py-1 text-[11px] font-medium rounded-md transition-all',
                                            viewMode === 'table'
                                                ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100 shadow-xs'
                                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                        )}
                                    >
                                        {t('ghi.plans.tableView', 'Table')}
                                    </button>
                                </div>
                            </div>
                        )}

                        {viewMode === 'table' ? (
                            /* ── Table view: single flat comparison table ── */
                            <TabularComparisonView
                                coverageCards={coverageCards}
                                plans={selectedPlans}
                                premiumRows={premiumRows}
                                lowestPremiumPlanId={lowestPremiumPlanId}
                            />
                        ) : (
                            <>
                                {/* ── Cards view: expandable coverage cards ── */}
                                {coverageCards.length > 0 && (
                                    <div className="mb-6">
                                        <div className="space-y-2">
                                            {coverageCards.map((card) => (
                                                <CoverageCard
                                                    key={card.code}
                                                    card={card}
                                                    plans={selectedPlans}
                                                    isExpanded={expandedCards.has(
                                                        card.code
                                                    )}
                                                    onToggle={() =>
                                                        toggleCard(card.code)
                                                    }
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Premium waterfall (cards view only — table view includes it inline) */}
                                {premiumRows.length > 0 && (
                                    <div className="mb-4">
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
                                            {t(
                                                'ghi.plans.premiumBreakdown',
                                                'Premium Breakdown'
                                            )}
                                        </h4>
                                        <div className="rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                                            <table
                                                className="w-full text-left"
                                                aria-label="Premium breakdown"
                                            >
                                                <thead>
                                                    <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                                        <th
                                                            scope="col"
                                                            className="px-4 py-2.5 text-xs font-medium text-gray-500 dark:text-gray-400 w-1/4"
                                                        >
                                                            {' '}
                                                        </th>
                                                        {selectedPlans.map(
                                                            (plan) => (
                                                                <th
                                                                    key={
                                                                        plan.quotationid
                                                                    }
                                                                    scope="col"
                                                                    className="px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-300"
                                                                >
                                                                    {
                                                                        plan.planName
                                                                    }
                                                                </th>
                                                            )
                                                        )}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {premiumRows.map((row) => {
                                                        const isTotalRow =
                                                            row.label ===
                                                            'Total Premium'
                                                        return (
                                                            <tr
                                                                key={row.label}
                                                                className={clsx(
                                                                    'border-b border-gray-100 dark:border-slate-800 last:border-0',
                                                                    isTotalRow &&
                                                                        'bg-gray-50/50 dark:bg-slate-800/30'
                                                                )}
                                                            >
                                                                <th
                                                                    scope="row"
                                                                    className={clsx(
                                                                        'px-4 py-2.5 text-sm text-left',
                                                                        isTotalRow
                                                                            ? 'font-semibold text-gray-900 dark:text-gray-100'
                                                                            : 'font-normal text-gray-600 dark:text-gray-400'
                                                                    )}
                                                                >
                                                                    {row.label}
                                                                </th>
                                                                {selectedPlans.map(
                                                                    (plan) => {
                                                                        const cell =
                                                                            row
                                                                                .values[
                                                                                plan
                                                                                    .quotationid
                                                                            ]
                                                                        const isLowest =
                                                                            isTotalRow &&
                                                                            plan.quotationid ===
                                                                                lowestPremiumPlanId
                                                                        return (
                                                                            <td
                                                                                key={
                                                                                    plan.quotationid
                                                                                }
                                                                                className={clsx(
                                                                                    'px-4 py-2.5 text-sm',
                                                                                    cell?.isDifferent &&
                                                                                        'bg-amber-50/50 dark:bg-amber-900/10',
                                                                                    isLowest &&
                                                                                        'font-bold text-green-600 dark:text-green-400',
                                                                                    isTotalRow &&
                                                                                        !isLowest &&
                                                                                        'font-semibold text-gray-900 dark:text-gray-100',
                                                                                    !isTotalRow &&
                                                                                        'font-medium text-gray-700 dark:text-gray-300'
                                                                                )}
                                                                            >
                                                                                {cell?.displayValue ||
                                                                                    '-'}
                                                                                {isLowest && (
                                                                                    <Trophy className="w-3 h-3 inline-block ml-1 -mt-0.5" />
                                                                                )}
                                                                            </td>
                                                                        )
                                                                    }
                                                                )}
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}
            </div>
        </InformationSidebar>
    )
}
