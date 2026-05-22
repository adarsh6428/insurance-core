/**
 * PlanComparisonDrawer - Side-by-side GTL plan comparison in a wide drawer
 *
 * Uses InformationSidebar (2xl size). Compares up to 4 plans.
 * Comparison rows: premium, SA, lives, rate per mille, riders, FCL.
 * Highlights differences and lowest premium.
 * Mirrors GHI PlanComparisonDrawer pattern adapted for GTL domain.
 */
import clsx from 'clsx'
import {
    CheckCircle2,
    XCircle,
    ChevronDown,
    Trophy,
    Shield,
    Users,
    BarChart3,
} from 'lucide-react'
import React, { useState, useMemo } from 'react'

import InformationSidebar from '@/components/ui/InformationSidebar'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import { GTL_RIDER_LABELS, GTL_SA_TYPES } from '../../constants/gtl'
import { useGTLStore } from '../../store/gtlStore'
import type {
    IGTLPlanVariant,
    IGTLPlanComparisonRow,
} from '../../types/gtl.types'

// ============================================================================
// Helpers
// ============================================================================

const SA_TYPE_LABELS: Record<string, string> = {
    [GTL_SA_TYPES.FLAT]: 'Flat',
    [GTL_SA_TYPES.GRADED]: 'Graded',
    [GTL_SA_TYPES.MULTIPLE_OF_SALARY]: 'Salary Multiple',
}

/** Find the plan with lowest finalPremium */
function findLowestPremiumPlanId(plans: IGTLPlanVariant[]): string {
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

/** Build comparison rows from selected plans */
function buildComparisonRows(
    plans: IGTLPlanVariant[]
): IGTLPlanComparisonRow[] {
    const rows: IGTLPlanComparisonRow[] = []

    // Config rows
    const saTypeRow: IGTLPlanComparisonRow = {
        label: 'SA Type',
        category: 'config',
        values: {},
    }
    const livesRow: IGTLPlanComparisonRow = {
        label: 'Total Lives',
        category: 'config',
        values: {},
    }
    const totalSARow: IGTLPlanComparisonRow = {
        label: 'Total SA',
        category: 'config',
        values: {},
    }
    const fclRow: IGTLPlanComparisonRow = {
        label: 'Free Cover Limit',
        category: 'config',
        values: {},
    }
    const coversRow: IGTLPlanComparisonRow = {
        label: 'Enabled Covers',
        category: 'config',
        values: {},
    }

    // Premium rows
    const basePremRow: IGTLPlanComparisonRow = {
        label: 'Base Premium',
        category: 'premium',
        values: {},
    }
    const riderPremRow: IGTLPlanComparisonRow = {
        label: 'Rider Premium',
        category: 'premium',
        values: {},
    }
    const gstRow: IGTLPlanComparisonRow = {
        label: 'GST',
        category: 'premium',
        values: {},
    }
    const totalPremRow: IGTLPlanComparisonRow = {
        label: 'Total Premium',
        category: 'premium',
        values: {},
    }
    const rateRow: IGTLPlanComparisonRow = {
        label: 'Rate per Mille',
        category: 'premium',
        values: {},
    }

    for (const plan of plans) {
        const id = plan.quotationid
        const demo = plan.planDemography || []
        const lives = demo.reduce((sum, r) => sum + r.countOfMembers, 0)
        const totalSA = demo.reduce(
            (sum, r) => sum + r.sumAssured * r.countOfMembers,
            0
        )

        saTypeRow.values[id] = {
            value: plan.saType || GTL_SA_TYPES.FLAT,
            displayValue:
                SA_TYPE_LABELS[plan.saType || GTL_SA_TYPES.FLAT] || 'Flat',
            isDifferent: false,
        }
        livesRow.values[id] = {
            value: lives,
            displayValue: String(lives),
            isDifferent: false,
        }
        totalSARow.values[id] = {
            value: totalSA,
            displayValue: totalSA > 0 ? formatAmount(totalSA) : '-',
            isDifferent: false,
        }
        fclRow.values[id] = {
            value: plan.freeCoverLimit || 0,
            displayValue: plan.freeCoverLimit
                ? formatAmount(plan.freeCoverLimit)
                : '-',
            isDifferent: false,
        }
        coversRow.values[id] = {
            value: plan.enabledCoversCount,
            displayValue: String(plan.enabledCoversCount),
            isDifferent: false,
        }

        const prem = plan.premiumData
        basePremRow.values[id] = {
            value: prem?.basePremium ?? 0,
            displayValue: prem ? formatAmount(prem.basePremium) : '-',
            isDifferent: false,
        }
        riderPremRow.values[id] = {
            value: prem?.totalRiderPremium ?? 0,
            displayValue: prem ? formatAmount(prem.totalRiderPremium) : '-',
            isDifferent: false,
        }
        gstRow.values[id] = {
            value: prem?.gstAmount ?? 0,
            displayValue: prem ? formatAmount(prem.gstAmount) : '-',
            isDifferent: false,
        }
        totalPremRow.values[id] = {
            value: prem?.finalPremium ?? 0,
            displayValue: prem ? formatAmount(prem.finalPremium) : '-',
            isDifferent: false,
        }
        rateRow.values[id] = {
            value: prem?.ratePerMille ?? 0,
            displayValue:
                prem?.ratePerMille !== undefined
                    ? prem.ratePerMille.toFixed(2)
                    : '-',
            isDifferent: false,
        }
    }

    // Mark differences
    const markDifferences = (row: IGTLPlanComparisonRow) => {
        const vals = Object.values(row.values).map((v) => v.displayValue)
        const hasDiff = vals.some((v) => v !== vals[0])
        if (hasDiff) {
            for (const v of Object.values(row.values)) {
                v.isDifferent = true
            }
        }
    }

    const allRows = [
        saTypeRow,
        livesRow,
        totalSARow,
        fclRow,
        coversRow,
        basePremRow,
        riderPremRow,
        gstRow,
        totalPremRow,
        rateRow,
    ]
    for (const row of allRows) {
        markDifferences(row)
    }

    rows.push(
        saTypeRow,
        livesRow,
        totalSARow,
        fclRow,
        coversRow,
        basePremRow,
        riderPremRow,
        gstRow,
        totalPremRow,
        rateRow
    )

    return rows
}

// ============================================================================
// PlanHeaderCard
// ============================================================================

const PlanHeaderCard: React.FC<{
    plan: IGTLPlanVariant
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
                    <Trophy className="w-3.5 h-3.5 text-green-600 dark:text-green-400 flex-shrink-0" />
                )}
            </div>
            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono block mb-2">
                {plan.quotationid}
            </span>
            {plan.premiumData ? (
                <>
                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {formatAmount(plan.premiumData.finalPremium)}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-gray-400 dark:text-gray-500">
                        <span>
                            {t('gtl.wizard.plans.basePremLabel', 'Base')}:{' '}
                            {formatAmount(plan.premiumData.basePremium)}
                        </span>
                        {plan.premiumData.ratePerMille !== undefined && (
                            <>
                                <span className="text-gray-300 dark:text-gray-600">
                                    |
                                </span>
                                <span>
                                    Rate:{' '}
                                    {plan.premiumData.ratePerMille.toFixed(2)}{' '}
                                    &#x2030;
                                </span>
                            </>
                        )}
                    </div>
                </>
            ) : (
                <p className="text-sm text-gray-400 italic">
                    {t('gtl.wizard.plans.notCalculated', 'Not yet calculated')}
                </p>
            )}
        </div>
    )
}

// ============================================================================
// RiderComparisonCard
// ============================================================================

const RiderComparisonCard: React.FC<{
    riderCode: string
    plans: IGTLPlanVariant[]
    isExpanded: boolean
    onToggle: () => void
}> = ({ riderCode, plans, isExpanded, onToggle }) => {
    const riderName = GTL_RIDER_LABELS[riderCode] || riderCode

    const enabledFlags = plans.map(
        (plan) => plan.riderConfigs?.[riderCode]?.enabled ?? false
    )
    const hasDifference = enabledFlags.some((f) => f !== enabledFlags[0])

    return (
        <div
            className={clsx(
                'rounded-lg border transition-all',
                hasDifference
                    ? 'border-amber-200 dark:border-amber-800/40'
                    : 'border-gray-200 dark:border-slate-700'
            )}
        >
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={isExpanded}
                className="flex items-center justify-between w-full px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors"
            >
                <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                        {riderName}
                    </span>
                    <span className="text-[10px] text-gray-400 font-mono">
                        {riderCode}
                    </span>
                    {hasDifference && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                            DIFFERS
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                    {plans.map((plan) => {
                        const enabled =
                            plan.riderConfigs?.[riderCode]?.enabled ?? false
                        return (
                            <span key={plan.quotationid}>
                                {enabled ? (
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

            {isExpanded && (
                <div className="px-3 pb-3 border-t border-gray-100 dark:border-slate-700/50">
                    <div className="mt-2 rounded-lg border border-gray-200 dark:border-slate-700 overflow-x-auto overflow-y-hidden">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                    <th className="px-3 py-1.5 text-left font-medium text-gray-500 dark:text-gray-400 w-[140px]">
                                        Detail
                                    </th>
                                    {plans.map((plan) => (
                                        <th
                                            key={plan.quotationid}
                                            className="px-3 py-1.5 text-left font-semibold text-gray-700 dark:text-gray-300"
                                        >
                                            {plan.planName}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-b border-gray-100 dark:border-slate-800">
                                    <td className="px-3 py-1.5 text-[10px] text-gray-400 uppercase tracking-wider">
                                        Status
                                    </td>
                                    {plans.map((plan) => {
                                        const enabled =
                                            plan.riderConfigs?.[riderCode]
                                                ?.enabled ?? false
                                        return (
                                            <td
                                                key={plan.quotationid}
                                                className="px-3 py-1.5"
                                            >
                                                <span
                                                    className={clsx(
                                                        'text-[10px] font-semibold px-1.5 py-0.5 rounded',
                                                        enabled
                                                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                            : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-gray-400'
                                                    )}
                                                >
                                                    {enabled
                                                        ? 'Enabled'
                                                        : 'Disabled'}
                                                </span>
                                            </td>
                                        )
                                    })}
                                </tr>
                                <tr className="border-b border-gray-100 dark:border-slate-800">
                                    <td className="px-3 py-1.5 text-[10px] text-gray-400 uppercase tracking-wider">
                                        Sum Assured
                                    </td>
                                    {plans.map((plan) => {
                                        const config =
                                            plan.riderConfigs?.[riderCode]
                                        return (
                                            <td
                                                key={plan.quotationid}
                                                className="px-3 py-1.5 text-gray-900 dark:text-gray-100"
                                            >
                                                {config?.sumAssured
                                                    ? formatAmount(
                                                          config.sumAssured
                                                      )
                                                    : '-'}
                                            </td>
                                        )
                                    })}
                                </tr>
                                <tr className="border-b border-gray-100 dark:border-slate-800 last:border-0">
                                    <td className="px-3 py-1.5 text-[10px] text-gray-400 uppercase tracking-wider">
                                        Premium
                                    </td>
                                    {plans.map((plan) => {
                                        const config =
                                            plan.riderConfigs?.[riderCode]
                                        return (
                                            <td
                                                key={plan.quotationid}
                                                className="px-3 py-1.5 text-gray-900 dark:text-gray-100"
                                            >
                                                {config?.premium
                                                    ? formatAmount(
                                                          config.premium
                                                      )
                                                    : '-'}
                                            </td>
                                        )
                                    })}
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}

// ============================================================================
// PlanComparisonDrawer
// ============================================================================

export const PlanComparisonDrawer: React.FC = () => {
    const { t } = useTranslation()
    const {
        planVariants,
        comparisonPlanIds,
        isComparisonOpen,
        setComparisonOpen,
    } = useGTLStore()

    const [expandedRiders, setExpandedRiders] = useState<Set<string>>(new Set())

    const selectedPlans = useMemo(
        () =>
            comparisonPlanIds
                .map((id) => planVariants.find((p) => p.quotationid === id))
                .filter((p): p is IGTLPlanVariant => p !== undefined),
        [comparisonPlanIds, planVariants]
    )

    const lowestPremiumPlanId = useMemo(
        () => findLowestPremiumPlanId(selectedPlans),
        [selectedPlans]
    )

    const comparisonRows = useMemo(
        () => buildComparisonRows(selectedPlans),
        [selectedPlans]
    )

    const configRows = comparisonRows.filter((r) => r.category === 'config')
    const premiumRows = comparisonRows.filter((r) => r.category === 'premium')

    // Collect all unique rider codes across selected plans
    const allRiderCodes = useMemo(() => {
        const codes = new Set<string>()
        for (const plan of selectedPlans) {
            if (plan.riderConfigs) {
                for (const code of Object.keys(plan.riderConfigs)) {
                    codes.add(code)
                }
            }
        }
        return Array.from(codes)
    }, [selectedPlans])

    const toggleRider = (code: string) => {
        setExpandedRiders((prev) => {
            const next = new Set(prev)
            if (next.has(code)) next.delete(code)
            else next.add(code)
            return next
        })
    }

    const handleClose = () => setComparisonOpen(false)

    return (
        <InformationSidebar
            isOpen={isComparisonOpen}
            onClose={handleClose}
            title={t('gtl.wizard.plans.comparePlans', 'Compare Plans')}
            badgeCount={selectedPlans.length}
            subtitle={t(
                'gtl.wizard.plans.compareSubtitle',
                'Side-by-side comparison of selected GTL plan options'
            )}
            size="2xl"
        >
            <div className="p-4">
                {selectedPlans.length < 2 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                        {t(
                            'gtl.wizard.plans.selectAtLeast2',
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

                        {/* Configuration comparison */}
                        {configRows.length > 0 && (
                            <div className="mb-6">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-2">
                                    <Shield className="w-3.5 h-3.5" />
                                    {t(
                                        'gtl.wizard.plans.configComparison',
                                        'Configuration'
                                    )}
                                </h4>
                                <div className="rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                                    <table
                                        className="w-full text-left"
                                        aria-label="Config comparison"
                                    >
                                        <thead>
                                            <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                                <th
                                                    scope="col"
                                                    className="px-4 py-2.5 text-xs font-medium text-gray-500 dark:text-gray-400 w-1/4"
                                                >
                                                    {' '}
                                                </th>
                                                {selectedPlans.map((plan) => (
                                                    <th
                                                        key={plan.quotationid}
                                                        scope="col"
                                                        className="px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-300"
                                                    >
                                                        {plan.planName}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {configRows.map((row) => (
                                                <tr
                                                    key={row.label}
                                                    className="border-b border-gray-100 dark:border-slate-800 last:border-0"
                                                >
                                                    <th
                                                        scope="row"
                                                        className="px-4 py-2.5 text-sm text-left font-normal text-gray-600 dark:text-gray-400"
                                                    >
                                                        {row.label}
                                                    </th>
                                                    {selectedPlans.map(
                                                        (plan) => {
                                                            const cell =
                                                                row.values[
                                                                    plan
                                                                        .quotationid
                                                                ]
                                                            return (
                                                                <td
                                                                    key={
                                                                        plan.quotationid
                                                                    }
                                                                    className={clsx(
                                                                        'px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300',
                                                                        cell?.isDifferent &&
                                                                            'bg-amber-50/50 dark:bg-amber-900/10'
                                                                    )}
                                                                >
                                                                    {cell?.displayValue ||
                                                                        '-'}
                                                                </td>
                                                            )
                                                        }
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Rider comparison */}
                        {allRiderCodes.length > 0 && (
                            <div className="mb-6">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-2">
                                    <Users className="w-3.5 h-3.5" />
                                    {t(
                                        'gtl.wizard.plans.ridersComparison',
                                        'Riders & Add-ons'
                                    )}
                                    <span className="text-gray-400">
                                        ({allRiderCodes.length})
                                    </span>
                                </h4>
                                <div className="space-y-2">
                                    {allRiderCodes.map((code) => (
                                        <RiderComparisonCard
                                            key={code}
                                            riderCode={code}
                                            plans={selectedPlans}
                                            isExpanded={expandedRiders.has(
                                                code
                                            )}
                                            onToggle={() => toggleRider(code)}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Premium comparison table */}
                        {premiumRows.length > 0 && (
                            <div className="mb-4">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3 flex items-center gap-2">
                                    <BarChart3 className="w-3.5 h-3.5" />
                                    {t(
                                        'gtl.wizard.plans.premiumBreakdown',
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
                                                {selectedPlans.map((plan) => (
                                                    <th
                                                        key={plan.quotationid}
                                                        scope="col"
                                                        className="px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-300"
                                                    >
                                                        {plan.planName}
                                                    </th>
                                                ))}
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
                                                                    row.values[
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
            </div>
        </InformationSidebar>
    )
}
