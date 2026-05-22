/**
 * TabularComparisonView - Flat spreadsheet-style comparison table
 *
 * Renders all coverage data and premium breakdown in a single scrollable table.
 * Rows = fields (status, config values, limit types, limit values, applicability,
 * premium), grouped by coverage.
 * Columns = plans. Amber highlighting on differing cells. Trophy on lowest premium.
 */
import clsx from 'clsx'
import { CheckCircle2, XCircle, Trophy } from 'lucide-react'
import React from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IGHIPlanVariant,
    IGHIPlanComparisonRow,
} from '../../types/ghi.types'

import type { ICoverageComparisonCard } from '../hooks/usePlanComparison'
import {
    formatValue,
    formatLimitHeader,
    extractLimitRuleKeys,
    buildApplicabilityText,
    buildLimitDisplayEntries,
} from '../utils/coverageDetail'

interface TabularComparisonViewProps {
    coverageCards: ICoverageComparisonCard[]
    plans: IGHIPlanVariant[]
    premiumRows: IGHIPlanComparisonRow[]
    lowestPremiumPlanId: string
}

/** Reusable row: renders a label + diff-highlighted value cells */
const DiffRow: React.FC<{
    label: string
    plans: IGHIPlanVariant[]
    getValue: (planId: string) => string
    labelClassName?: string
    cellClassName?: string
}> = ({ label, plans, getValue, labelClassName, cellClassName }) => {
    const values = plans.map((p) => getValue(p.quotationid))
    const isDiff = values.length > 1 && values.some((v) => v !== values[0])

    return (
        <tr className="border-b border-gray-100 dark:border-slate-800">
            <td
                className={clsx(
                    'px-3 py-1.5 text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider whitespace-nowrap',
                    labelClassName
                )}
            >
                {label}
            </td>
            {plans.map((plan, idx) => (
                <td
                    key={plan.quotationid}
                    className={clsx(
                        'px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100',
                        isDiff && 'bg-amber-50/60 dark:bg-amber-900/15',
                        cellClassName
                    )}
                >
                    {values[idx]}
                </td>
            ))}
        </tr>
    )
}

/** Render a limit value row using structured display entries */
const LimitValueRow: React.FC<{
    header: string
    limKey: string
    displayKeys: string[]
    card: ICoverageComparisonCard
    plans: IGHIPlanVariant[]
}> = ({ header, limKey, displayKeys, card, plans }) => {
    const cellEntries = plans.map((plan) => {
        const detail = card.planDetails[plan.quotationid]
        const allRules = (detail?.limits ?? []).flatMap((l) => l.rules)
        return buildLimitDisplayEntries(allRules, limKey, displayKeys)
    })

    // Serialize entries for diff detection
    const serialized = cellEntries.map((entries) =>
        entries.map((e) => `${e.context}:${e.value}`).join('|')
    )
    const isDiff =
        serialized.length > 1 && serialized.some((v) => v !== serialized[0])

    return (
        <tr className="border-b border-gray-100 dark:border-slate-800">
            <td className="px-3 py-1.5 text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider whitespace-nowrap pl-6">
                {header}
            </td>
            {plans.map((plan, idx) => {
                const entries = cellEntries[idx]
                return (
                    <td
                        key={plan.quotationid}
                        className={clsx(
                            'px-3 py-1.5 text-xs',
                            isDiff && 'bg-amber-50/60 dark:bg-amber-900/15'
                        )}
                    >
                        {entries.length === 0 ? (
                            <span className="text-gray-400">-</span>
                        ) : entries.length === 1 ? (
                            <span className="text-gray-900 dark:text-gray-100">
                                {entries[0].value}
                            </span>
                        ) : (
                            <div className="space-y-0.5">
                                {entries.map((entry, eIdx) =>
                                    entry.context ? (
                                        <div
                                            key={`${plan.quotationid}-${eIdx}`}
                                            className="flex items-baseline gap-1"
                                        >
                                            <span className="text-[9px] text-gray-400 dark:text-gray-500">
                                                {entry.context}:
                                            </span>
                                            <span className="text-gray-900 dark:text-gray-100 font-medium">
                                                {entry.value}
                                            </span>
                                        </div>
                                    ) : (
                                        <div
                                            key={`${plan.quotationid}-${eIdx}`}
                                            className="text-gray-900 dark:text-gray-100"
                                        >
                                            {entry.value}
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </td>
                )
            })}
        </tr>
    )
}

export const TabularComparisonView: React.FC<TabularComparisonViewProps> = ({
    coverageCards,
    plans,
    premiumRows,
    lowestPremiumPlanId,
}) => {
    const { t } = useTranslation()

    return (
        <div className="rounded-xl border border-gray-200 dark:border-slate-700 overflow-x-auto">
            <table
                className="w-full text-left text-xs"
                aria-label="Plan comparison table"
            >
                <thead className="sticky top-0 z-10">
                    <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                        <th className="px-3 py-2.5 font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap min-w-[160px]">
                            {t('ghi.plans.field', 'Field')}
                        </th>
                        {plans.map((plan) => (
                            <th
                                key={plan.quotationid}
                                className="px-3 py-2.5 font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap"
                            >
                                {plan.planName}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {/* ── Coverage sections ── */}
                    {coverageCards.map((card) => {
                        // Collect all config keys across plans
                        const allConfigKeys: string[] = []
                        const keysSeen = new Set<string>()
                        for (const plan of plans) {
                            const detail = card.planDetails[plan.quotationid]
                            if (detail?.values) {
                                for (const key of Object.keys(detail.values)) {
                                    if (!keysSeen.has(key)) {
                                        keysSeen.add(key)
                                        allConfigKeys.push(key)
                                    }
                                }
                            }
                        }

                        // Collect unique limit types from rich data per plan
                        const getLimitTypes = (planId: string): string[] => {
                            const detail = card.planDetails[planId]
                            if (!detail) return []
                            const richTypes =
                                detail.limits?.flatMap((l) => l.limitTypes) ??
                                []
                            if (richTypes.length > 0)
                                return [...new Set(richTypes)]
                            if (detail.limitType) return [detail.limitType]
                            return []
                        }
                        const hasLimitTypes = plans.some(
                            (p) => getLimitTypes(p.quotationid).length > 0
                        )

                        // Extract limit value keys and display keys using shared utility
                        const allRules = plans.flatMap((p) =>
                            (
                                card.planDetails[p.quotationid]?.limits ?? []
                            ).flatMap((l) => l.rules)
                        )
                        const { limKeys: rawLimKeys, displayKeys } =
                            extractLimitRuleKeys(allRules)
                        const limKeys = rawLimKeys.map((k) => ({
                            key: k,
                            header: formatLimitHeader(k, card.code),
                        }))
                        const hasLimitValues = limKeys.length > 0

                        // Check if any plan has applicability data
                        const hasApplicability = plans.some((p) => {
                            const detail = card.planDetails[p.quotationid]
                            return detail?.limits?.some(
                                (l) =>
                                    l.applicability &&
                                    l.applicability.length > 0
                            )
                        })

                        const hasPremium = plans.some((p) => {
                            const d = card.planDetails[p.quotationid]
                            return d?.premium !== undefined && d.premium > 0
                        })

                        return (
                            <React.Fragment key={card.code}>
                                {/* Section header */}
                                <tr className="bg-gray-100/80 dark:bg-slate-800/60 border-y border-gray-200 dark:border-slate-700">
                                    <td
                                        colSpan={plans.length + 1}
                                        className="px-3 py-2"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                                {card.name}
                                            </span>
                                            <span className="text-[10px] text-gray-400 font-mono">
                                                {card.code}
                                            </span>
                                            {card.hasDifference && (
                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                                    {t(
                                                        'ghi.plans.differs',
                                                        'DIFFERS'
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                </tr>

                                {/* Status row */}
                                {(() => {
                                    const enabledStates = plans.map(
                                        (p) =>
                                            card.planDetails[p.quotationid]
                                                ?.enabled
                                    )
                                    const isDiff = enabledStates.some(
                                        (v) => v !== enabledStates[0]
                                    )
                                    return (
                                        <tr className="border-b border-gray-100 dark:border-slate-800">
                                            <td className="px-3 py-1.5 text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                                                {t('common.status', 'Status')}
                                            </td>
                                            {plans.map((plan) => {
                                                const detail =
                                                    card.planDetails[
                                                        plan.quotationid
                                                    ]
                                                return (
                                                    <td
                                                        key={plan.quotationid}
                                                        className={clsx(
                                                            'px-3 py-1.5',
                                                            isDiff &&
                                                                'bg-amber-50/60 dark:bg-amber-900/15'
                                                        )}
                                                    >
                                                        <span className="inline-flex items-center gap-1">
                                                            {detail?.enabled ? (
                                                                <>
                                                                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                                                                    <span className="text-xs font-medium text-green-700 dark:text-green-400">
                                                                        {t(
                                                                            'common.enabled',
                                                                            'Enabled'
                                                                        )}
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <XCircle className="w-3.5 h-3.5 text-red-400" />
                                                                    <span className="text-xs text-red-500 dark:text-red-400">
                                                                        {t(
                                                                            'common.disabled',
                                                                            'Disabled'
                                                                        )}
                                                                    </span>
                                                                </>
                                                            )}
                                                        </span>
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    )
                                })()}

                                {/* Config value rows */}
                                {allConfigKeys.map((key) => (
                                    <DiffRow
                                        key={key}
                                        label={key.replace(/_/g, ' ')}
                                        plans={plans}
                                        getValue={(planId) =>
                                            formatValue(
                                                card.planDetails[planId]
                                                    ?.values?.[key]
                                            )
                                        }
                                    />
                                ))}

                                {/* Limit Types row */}
                                {hasLimitTypes &&
                                    (() => {
                                        const allTypes = plans.map((p) =>
                                            getLimitTypes(p.quotationid)
                                        )
                                        const serialized = allTypes.map((t) =>
                                            t.join(',')
                                        )
                                        const isDiff = serialized.some(
                                            (v) => v !== serialized[0]
                                        )
                                        return (
                                            <tr className="border-b border-gray-100 dark:border-slate-800">
                                                <td className="px-3 py-1.5 text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                                                    {t(
                                                        'ghi.plans.limitTypes',
                                                        'Limits'
                                                    )}
                                                </td>
                                                {plans.map((plan) => {
                                                    const types = getLimitTypes(
                                                        plan.quotationid
                                                    )
                                                    return (
                                                        <td
                                                            key={
                                                                plan.quotationid
                                                            }
                                                            className={clsx(
                                                                'px-3 py-1.5',
                                                                isDiff &&
                                                                    'bg-amber-50/60 dark:bg-amber-900/15'
                                                            )}
                                                        >
                                                            {types.length >
                                                            0 ? (
                                                                <div className="flex flex-wrap gap-1">
                                                                    {types.map(
                                                                        (
                                                                            lt
                                                                        ) => (
                                                                            <span
                                                                                key={
                                                                                    lt
                                                                                }
                                                                                className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium"
                                                                            >
                                                                                {formatLimitHeader(
                                                                                    `LIM_${card.code}_${lt}`,
                                                                                    card.code
                                                                                )}
                                                                            </span>
                                                                        )
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-gray-400">
                                                                    -
                                                                </span>
                                                            )}
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        )
                                    })()}

                                {/* Limit value rows — actual amounts/percentages per LIM_* key */}
                                {hasLimitValues &&
                                    limKeys.map((info) => (
                                        <LimitValueRow
                                            key={info.key}
                                            header={info.header}
                                            limKey={info.key}
                                            displayKeys={displayKeys}
                                            card={card}
                                            plans={plans}
                                        />
                                    ))}

                                {/* Applicability row */}
                                {hasApplicability && (
                                    <DiffRow
                                        label={t(
                                            'ghi.plans.applicability',
                                            'Applicability'
                                        )}
                                        plans={plans}
                                        getValue={(planId) => {
                                            const detail =
                                                card.planDetails[planId]
                                            return buildApplicabilityText(
                                                detail?.limits ?? []
                                            )
                                        }}
                                        labelClassName="pl-6"
                                    />
                                )}

                                {/* Coverage Premium row */}
                                {hasPremium && (
                                    <DiffRow
                                        label={t(
                                            'ghi.plans.premiumLabel',
                                            'Premium'
                                        )}
                                        plans={plans}
                                        getValue={(planId) => {
                                            const p =
                                                card.planDetails[planId]
                                                    ?.premium ?? 0
                                            return p > 0
                                                ? formatCurrency(p)
                                                : '-'
                                        }}
                                        labelClassName="font-semibold"
                                        cellClassName="font-medium"
                                    />
                                )}
                            </React.Fragment>
                        )
                    })}

                    {/* ── Premium Breakdown section ── */}
                    {premiumRows.length > 0 && (
                        <>
                            <tr className="bg-gray-100/80 dark:bg-slate-800/60 border-y border-gray-200 dark:border-slate-700">
                                <td
                                    colSpan={plans.length + 1}
                                    className="px-3 py-2"
                                >
                                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                        {t(
                                            'ghi.plans.premiumBreakdown',
                                            'Premium Breakdown'
                                        )}
                                    </span>
                                </td>
                            </tr>
                            {premiumRows.map((row) => {
                                const isTotalRow = row.label === 'Total Premium'
                                return (
                                    <tr
                                        key={row.label}
                                        className={clsx(
                                            'border-b border-gray-100 dark:border-slate-800 last:border-0',
                                            isTotalRow &&
                                                'bg-gray-50/50 dark:bg-slate-800/30'
                                        )}
                                    >
                                        <td
                                            className={clsx(
                                                'px-3 py-2 text-sm whitespace-nowrap',
                                                isTotalRow
                                                    ? 'font-semibold text-gray-900 dark:text-gray-100'
                                                    : 'text-gray-600 dark:text-gray-400'
                                            )}
                                        >
                                            {row.label}
                                        </td>
                                        {plans.map((plan) => {
                                            const cell =
                                                row.values[plan.quotationid]
                                            const isLowest =
                                                isTotalRow &&
                                                plan.quotationid ===
                                                    lowestPremiumPlanId
                                            return (
                                                <td
                                                    key={plan.quotationid}
                                                    className={clsx(
                                                        'px-3 py-2 text-sm',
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
                                                    {cell?.displayValue || '-'}
                                                    {isLowest && (
                                                        <Trophy className="w-3 h-3 inline-block ml-1 -mt-0.5" />
                                                    )}
                                                </td>
                                            )
                                        })}
                                    </tr>
                                )
                            })}
                        </>
                    )}
                </tbody>
            </table>
        </div>
    )
}
