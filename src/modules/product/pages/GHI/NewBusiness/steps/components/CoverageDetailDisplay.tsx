/**
 * CoverageDetailDisplay - Shared React components for rendering coverage details
 *
 * Extracted from PlanDetailPanel for reuse in PlanComparisonDrawer.
 * - KeyValueGrid: renders key-value pairs from a flat data object
 * - LimitDisplay: renders limit rules, limit type pills, and applicability badges
 */
import React from 'react'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import {
    formatValue,
    formatLimitValue,
    formatLimitHeader,
    extractLimitRuleKeys,
    buildApplicabilityEntryText,
} from '../../utils/coverageDetail'
import type { ILimitSummary } from '../../utils/coverageDetail'

/** Render a key-value grid from a flat data object */
export const KeyValueGrid: React.FC<{
    data: Record<string, unknown>
    excludeKeys?: Set<string>
    columns?: 1 | 2
    resolveDisplayValue?: (key: string, value: unknown) => string | null
    resolveLabel?: (key: string) => string | null
}> = ({
    data,
    excludeKeys,
    columns = 2,
    resolveDisplayValue,
    resolveLabel,
}) => {
    const { t } = useTranslation()
    const entries = Object.entries(data).filter(
        ([key, value]) =>
            value !== null &&
            value !== undefined &&
            value !== '' &&
            typeof value !== 'object' &&
            !excludeKeys?.has(key)
    )

    if (entries.length === 0) {
        return (
            <p className="text-sm text-gray-400 italic">
                {t('common.noData', 'No data available')}
            </p>
        )
    }

    return (
        <div
            className={clsx(
                'gap-x-4 gap-y-3',
                columns === 1 ? 'space-y-2' : 'grid grid-cols-2'
            )}
        >
            {entries.map(([key, value]) => {
                const displayValue =
                    resolveDisplayValue?.(key, value) ?? formatValue(value)
                const label = resolveLabel?.(key) ?? key.replace(/_/g, ' ')
                const isBoolean =
                    typeof value === 'string' &&
                    (value === 'Y' || value === 'N')

                return (
                    <div
                        key={key}
                        className="flex flex-col gap-0.5 py-1.5 px-2 rounded-md bg-gray-50/50 dark:bg-slate-800/30"
                    >
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wider font-medium">
                            {label}
                        </span>
                        {isBoolean ? (
                            <span
                                className={clsx(
                                    'text-[11px] font-semibold px-1.5 py-0.5 rounded w-fit',
                                    value === 'Y'
                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                        : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-gray-400'
                                )}
                            >
                                {value === 'Y' ? 'Yes' : 'No'}
                            </span>
                        ) : (
                            <span className="text-sm text-gray-900 dark:text-gray-100 leading-snug">
                                {displayValue}
                            </span>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

/** Render limit details for a coverage */
export const LimitDisplay: React.FC<{
    limits: ILimitSummary[]
    coverageCode: string
}> = ({ limits, coverageCode }) => {
    const { t } = useTranslation()

    if (limits.length === 0) return null

    return (
        <div className="space-y-3 mt-2">
            {limits.map((limit, idx) => {
                if (limit.rules.length === 0 && limit.limitTypes.length === 0)
                    return null

                const { limKeys, displayKeys } = extractLimitRuleKeys(
                    limit.rules
                )

                return (
                    <div key={`limit-${idx}`} className="space-y-2">
                        {limit.limitTypes.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase">
                                    {t('ghi.plans.limitTypes', 'Limits')}:
                                </span>
                                {limit.limitTypes.map((lt) => (
                                    <span
                                        key={lt}
                                        className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium"
                                    >
                                        {formatLimitHeader(
                                            `LIM_${coverageCode}_${lt}`,
                                            coverageCode
                                        )}
                                    </span>
                                ))}
                            </div>
                        )}

                        {limit.rules.length > 0 && (
                            <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-x-auto overflow-y-hidden">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                                            {displayKeys.map((dk) => (
                                                <th
                                                    key={dk}
                                                    className="px-2 py-1.5 text-left font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap"
                                                >
                                                    {dk
                                                        .replace('DISPLAY_', '')
                                                        .replace(/_/g, ' ')
                                                        .replace(/\b\w/g, (c) =>
                                                            c.toUpperCase()
                                                        )}
                                                </th>
                                            ))}
                                            {limKeys.map((lk) => (
                                                <th
                                                    key={lk}
                                                    className="px-2 py-1.5 text-left font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap"
                                                >
                                                    {formatLimitHeader(
                                                        lk,
                                                        coverageCode
                                                    )}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {limit.rules.map((rule, rIdx) => (
                                            <tr
                                                key={`rule-${rIdx}`}
                                                className={clsx(
                                                    'border-b border-gray-100 dark:border-slate-800 last:border-0',
                                                    rIdx % 2 === 1 &&
                                                        'bg-gray-50/50 dark:bg-slate-800/30'
                                                )}
                                            >
                                                {displayKeys.map((dk) => (
                                                    <td
                                                        key={dk}
                                                        className="px-2 py-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap"
                                                    >
                                                        {String(
                                                            rule[dk] ?? '-'
                                                        )}
                                                    </td>
                                                ))}
                                                {limKeys.map((lk) => (
                                                    <td
                                                        key={lk}
                                                        className="px-2 py-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap"
                                                    >
                                                        {formatLimitValue(
                                                            lk,
                                                            rule[lk]
                                                        )}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {limit.applicability &&
                            limit.applicability.length > 0 && (
                                <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-gray-500 dark:text-gray-400">
                                    <span className="font-semibold uppercase">
                                        {t(
                                            'ghi.plans.applicability',
                                            'Applicability'
                                        )}
                                        :
                                    </span>
                                    {limit.applicability.map((app, aIdx) => {
                                        const text =
                                            buildApplicabilityEntryText(app)
                                        if (!text) return null
                                        return (
                                            <span
                                                key={`appl-${aIdx}`}
                                                className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-slate-700"
                                            >
                                                {text}
                                            </span>
                                        )
                                    })}
                                </div>
                            )}
                    </div>
                )
            })}
        </div>
    )
}
