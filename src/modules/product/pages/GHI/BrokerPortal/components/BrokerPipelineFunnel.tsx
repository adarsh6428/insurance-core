/**
 * BrokerPipelineFunnel Component
 *
 * Visual funnel chart showing 4 pipeline stages with bars
 * displaying count, value, and conversion rates between stages.
 */
import React from 'react'
import { ArrowDown } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IFunnelStage, PipelineStage } from '../hooks/useBrokerPipeline'

// ============================================================================
// Types
// ============================================================================

interface IBrokerPipelineFunnelProps {
    stages: IFunnelStage[]
    onStageClick?: (stage: PipelineStage) => void
}

// ============================================================================
// Stage colors
// ============================================================================

const STAGE_COLORS: Record<
    PipelineStage,
    { bar: string; bg: string; text: string }
> = {
    QUOTE: {
        bar: 'bg-blue-500 dark:bg-blue-400',
        bg: 'bg-blue-50 dark:bg-blue-900/30',
        text: 'text-blue-700 dark:text-blue-400',
    },
    PROPOSAL: {
        bar: 'bg-violet-500 dark:bg-violet-400',
        bg: 'bg-violet-50 dark:bg-violet-900/30',
        text: 'text-violet-700 dark:text-violet-400',
    },
    UNDER_REVIEW: {
        bar: 'bg-amber-500 dark:bg-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/30',
        text: 'text-amber-700 dark:text-amber-400',
    },
    POLICY: {
        bar: 'bg-emerald-500 dark:bg-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-400',
    },
}

// ============================================================================
// Component
// ============================================================================

export const BrokerPipelineFunnel: React.FC<IBrokerPipelineFunnelProps> = ({
    stages,
    onStageClick,
}) => {
    const { t } = useTranslation()

    if (stages.length === 0) return null

    const maxCount = Math.max(...stages.map((s) => s.count), 1)

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('ghi.brokerPortal.conversionFunnel', 'Conversion Funnel')}
            </h3>

            <div className="space-y-2">
                {stages.map((stage, idx) => {
                    const colors = STAGE_COLORS[stage.stage]
                    const widthPercent = Math.max(
                        (stage.count / maxCount) * 100,
                        12
                    )

                    return (
                        <React.Fragment key={stage.stage}>
                            {/* Conversion rate between stages */}
                            {stage.conversionRate !== null && (
                                <div className="flex items-center justify-center gap-1 py-0.5">
                                    <ArrowDown className="h-3 w-3 text-slate-400" />
                                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                        {stage.conversionRate}%
                                    </span>
                                </div>
                            )}

                            {/* Stage bar */}
                            <button
                                type="button"
                                onClick={() => onStageClick?.(stage.stage)}
                                className={
                                    'group flex w-full items-center gap-3 rounded-lg p-2 text-left ' +
                                    'transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                }
                            >
                                {/* Label column */}
                                <div className="w-24 shrink-0">
                                    <p
                                        className={`text-xs font-semibold ${colors.text}`}
                                    >
                                        {stage.label}
                                    </p>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                        {stage.count}{' '}
                                        {t('ghi.brokerPortal.items', 'items')}
                                    </p>
                                </div>

                                {/* Bar */}
                                <div className="flex-1">
                                    <div className="h-8 w-full rounded-md bg-slate-100 dark:bg-slate-700">
                                        <div
                                            className={`flex h-full items-center rounded-md px-3 ${colors.bar} transition-all`}
                                            style={{
                                                width: `${widthPercent}%`,
                                            }}
                                        >
                                            <span className="truncate text-xs font-semibold text-white">
                                                {formatAmount(stage.value)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </button>
                        </React.Fragment>
                    )
                })}
            </div>

            {/* Summary footer */}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-700">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t('ghi.brokerPortal.totalPipeline', 'Total Pipeline')}
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {formatAmount(stages.reduce((sum, s) => sum + s.value, 0))}
                </span>
            </div>
        </div>
    )
}
