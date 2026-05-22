/**
 * CoverageDetailDisplay - Coverage summary grouped by Base Cover, Riders, Add-ons
 *
 * Shows each coverage with name, status (enabled/disabled), and premium.
 * Calculates total coverage premium.
 */
import clsx from 'clsx'
import { Shield, CheckCircle2, XCircle } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import { GTL_RIDER_CODES, GTL_RIDER_LABELS } from '../../../constants/gtl'
import type {
    IGTLCoverageSectionState,
    IGTLRiderConfig,
} from '../../../types/gtl.types'

interface ICoverageItem {
    code: string
    name: string
    group: 'base' | 'rider' | 'addon'
    enabled: boolean
    premium?: number
}

interface ICoverageDetailDisplayProps {
    coverageSections: Record<string, IGTLCoverageSectionState>
    riderConfigs: Record<string, IGTLRiderConfig>
    basePremium?: number
}

const GROUP_CONFIG: Record<string, { label: string; order: number }> = {
    base: { label: 'Base Cover', order: 0 },
    rider: { label: 'Riders', order: 1 },
    addon: { label: 'Add-ons', order: 2 },
}

const RIDER_CODE_SET = new Set(Object.values(GTL_RIDER_CODES))

export const CoverageDetailDisplay: React.FC<ICoverageDetailDisplayProps> = ({
    coverageSections,
    riderConfigs,
    basePremium,
}) => {
    const { t } = useTranslation()

    const coverageItems = useMemo<ICoverageItem[]>(() => {
        const items: ICoverageItem[] = []

        // Base coverage from coverage sections
        for (const [code, state] of Object.entries(coverageSections)) {
            if (code === GTL_RIDER_CODES.BASE) {
                items.push({
                    code,
                    name: GTL_RIDER_LABELS[code] || code,
                    group: 'base',
                    enabled: state.enabled,
                    premium: basePremium,
                })
            } else if (!RIDER_CODE_SET.has(code)) {
                items.push({
                    code,
                    name: GTL_RIDER_LABELS[code] || code,
                    group: 'addon',
                    enabled: state.enabled,
                })
            }
        }

        // Riders from rider configs
        for (const [code, config] of Object.entries(riderConfigs)) {
            if (code === GTL_RIDER_CODES.BASE) continue
            items.push({
                code,
                name: config.name || GTL_RIDER_LABELS[code] || code,
                group: 'rider',
                enabled: config.enabled,
                premium: config.premium,
            })
        }

        return items
    }, [coverageSections, riderConfigs, basePremium])

    const grouped = useMemo(() => {
        const groups: Record<string, ICoverageItem[]> = {
            base: [],
            rider: [],
            addon: [],
        }
        for (const item of coverageItems) {
            groups[item.group].push(item)
        }
        return Object.entries(groups)
            .filter(([, items]) => items.length > 0)
            .sort(
                ([a], [b]) =>
                    (GROUP_CONFIG[a]?.order ?? 99) -
                    (GROUP_CONFIG[b]?.order ?? 99)
            )
    }, [coverageItems])

    const totalPremium = useMemo(
        () =>
            coverageItems
                .filter((c) => c.enabled)
                .reduce((sum, c) => sum + (c.premium ?? 0), 0),
        [coverageItems]
    )

    const enabledCount = coverageItems.filter((c) => c.enabled).length

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                        {t(
                            'gtl.wizard.plans.coverageSummary',
                            'Coverage Summary'
                        )}
                    </h4>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-100 dark:bg-slate-600 text-primary-700 dark:text-primary-300">
                    {enabledCount} / {coverageItems.length}{' '}
                    {t('gtl.wizard.plans.enabled', 'enabled')}
                </span>
            </div>

            {/* Grouped coverage list */}
            {grouped.map(([group, items]) => (
                <div key={group}>
                    <h5 className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                        {GROUP_CONFIG[group]?.label || group}
                    </h5>
                    <div className="space-y-1.5">
                        {items.map((item) => (
                            <div
                                key={item.code}
                                className={clsx(
                                    'flex items-center justify-between px-3 py-2 rounded-lg border',
                                    item.enabled
                                        ? 'border-green-200 dark:border-green-800/30 bg-green-50/30 dark:bg-green-900/5'
                                        : 'border-gray-200 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-800/30'
                                )}
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    {item.enabled ? (
                                        <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                                    ) : (
                                        <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                                    )}
                                    <span
                                        className={clsx(
                                            'text-sm truncate',
                                            item.enabled
                                                ? 'font-medium text-gray-900 dark:text-gray-100'
                                                : 'text-gray-500 dark:text-gray-400'
                                        )}
                                    >
                                        {item.name}
                                    </span>
                                    <span className="text-[10px] text-gray-400 dark:text-gray-500">
                                        {item.code}
                                    </span>
                                </div>
                                {item.enabled &&
                                    item.premium !== undefined &&
                                    item.premium > 0 && (
                                        <span className="text-xs font-medium text-gray-700 dark:text-gray-300 flex-shrink-0">
                                            {formatAmount(item.premium)}
                                        </span>
                                    )}
                            </div>
                        ))}
                    </div>
                </div>
            ))}

            {/* Total coverage premium */}
            {totalPremium > 0 && (
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-primary-50 dark:bg-primary-900/10 border border-primary-200 dark:border-primary-800/40">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        {t(
                            'gtl.wizard.plans.totalCoveragePremium',
                            'Total Coverage Premium'
                        )}
                    </span>
                    <span className="text-sm font-bold text-primary-700 dark:text-primary-400">
                        {formatAmount(totalPremium)}
                    </span>
                </div>
            )}
        </div>
    )
}
