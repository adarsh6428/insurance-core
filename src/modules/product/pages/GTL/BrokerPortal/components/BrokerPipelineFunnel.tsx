/**
 * BrokerPipelineFunnel Component (GTL)
 *
 * Visual funnel bars showing pipeline stages with
 * deal counts, values, and conversion rates.
 */
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import type { IGTLPipelineStage } from '../hooks/useBrokerPipeline'

// ============================================================================
// Types
// ============================================================================

interface IBrokerPipelineFunnelProps {
    stages: IGTLPipelineStage[]
    totalValue: number
}

// ============================================================================
// Constants
// ============================================================================

const STAGE_COLORS: Record<string, string> = {
    PROSPECT: 'bg-slate-400 dark:bg-slate-500',
    QUOTED: 'bg-blue-500 dark:bg-blue-400',
    NEGOTIATION: 'bg-amber-500 dark:bg-amber-400',
    WON: 'bg-emerald-500 dark:bg-emerald-400',
    LOST: 'bg-rose-500 dark:bg-rose-400',
}

const STAGE_BG: Record<string, string> = {
    PROSPECT: 'bg-slate-50 dark:bg-slate-700/50',
    QUOTED: 'bg-blue-50 dark:bg-blue-900/20',
    NEGOTIATION: 'bg-amber-50 dark:bg-amber-900/20',
    WON: 'bg-emerald-50 dark:bg-emerald-900/20',
    LOST: 'bg-rose-50 dark:bg-rose-900/20',
}

// ============================================================================
// Component
// ============================================================================

export const BrokerPipelineFunnel: React.FC<IBrokerPipelineFunnelProps> = ({
    stages,
    totalValue,
}) => {
    const { t } = useTranslation()
    const maxValue = Math.max(...stages.map((s) => s.totalValue), 1)

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('gtl.brokerPortal.pipelineFunnel', 'Pipeline Funnel')}
            </h3>

            <div className="space-y-3">
                {stages.map((stage) => {
                    const barWidth =
                        totalValue > 0
                            ? Math.max(5, (stage.totalValue / maxValue) * 100)
                            : 0

                    return (
                        <div key={stage.key}>
                            <div className="mb-1 flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                    {stage.label}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {stage.count}{' '}
                                    {t('gtl.brokerPortal.deals', 'deals')}{' '}
                                    &middot; {formatAmount(stage.totalValue)}
                                </span>
                            </div>
                            <div
                                className={`h-6 overflow-hidden rounded-lg ${STAGE_BG[stage.key] || 'bg-slate-50'}`}
                            >
                                <div
                                    className={`h-full rounded-lg transition-all ${STAGE_COLORS[stage.key] || 'bg-slate-400'}`}
                                    style={{ width: `${barWidth}%` }}
                                />
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
