/**
 * BrokerPipeline Page
 *
 * Conversion funnel view: visual funnel chart with 4 stages,
 * count/value at each stage, and a filterable pipeline table.
 */
import React from 'react'
import {
    GitBranch,
    AlertCircle,
    Filter,
    Users,
    IndianRupee,
    Calendar,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { SectionLoader } from '@/components/ui/loading'
import { formatAmount, formatDate } from '@/utils/formatters'

import { useBrokerPipeline, STAGE_LABELS } from './hooks/useBrokerPipeline'

import type { PipelineStage } from './hooks/useBrokerPipeline'
import { BrokerPipelineFunnel } from './components/BrokerPipelineFunnel'

// ============================================================================
// Stage badge config
// ============================================================================

const STAGE_BADGE_CONFIG: Record<PipelineStage, string> = {
    QUOTE: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    PROPOSAL:
        'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
    UNDER_REVIEW:
        'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    POLICY: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
}

// ============================================================================
// Filter options
// ============================================================================

const STAGE_FILTER_OPTION_KEYS: Array<{
    value: PipelineStage | ''
    labelKey: string
    labelFallback: string
}> = [
    {
        value: '',
        labelKey: 'ghi.brokerPortal.allStages',
        labelFallback: 'All Stages',
    },
    {
        value: 'QUOTE',
        labelKey: 'ghi.brokerPortal.stageQuotes',
        labelFallback: 'Quotes',
    },
    {
        value: 'PROPOSAL',
        labelKey: 'ghi.brokerPortal.stageProposals',
        labelFallback: 'Proposals',
    },
    {
        value: 'UNDER_REVIEW',
        labelKey: 'ghi.brokerPortal.stageUnderReview',
        labelFallback: 'Under Review',
    },
    {
        value: 'POLICY',
        labelKey: 'ghi.brokerPortal.stagePolicies',
        labelFallback: 'Policies',
    },
]

// ============================================================================
// Component
// ============================================================================

export const BrokerPipeline: React.FC = () => {
    const { t } = useTranslation()

    const {
        filteredEntries,
        funnelStages,
        stageFilter,
        isLoading,
        error,
        setStageFilter,
    } = useBrokerPipeline()

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    // ---- Empty state ----
    if (funnelStages.length === 0) {
        return (
            <div className="p-6">
                <div className="flex flex-col items-center justify-center py-20">
                    <AlertCircle className="mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
                    <h3 className="mb-1 text-lg font-semibold text-slate-700 dark:text-slate-300">
                        {t('ghi.brokerPortal.noPipeline', 'No Pipeline Data')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.brokerPortal.noPipelineDesc',
                            'Your pipeline data is not yet available.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 p-6">
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
                    {error}
                </div>
            )}

            {/* ---- Header ---- */}
            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                    <GitBranch className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                        {t('ghi.brokerPortal.pipelineTitle', 'Sales Pipeline')}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'ghi.brokerPortal.pipelineSubtitle',
                            'Track your quotations through the conversion funnel'
                        )}
                    </p>
                </div>
            </div>

            {/* ---- Funnel Chart ---- */}
            <BrokerPipelineFunnel
                stages={funnelStages}
                onStageClick={(stage) => setStageFilter(stage)}
            />

            {/* ---- Pipeline Table ---- */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {t(
                            'ghi.brokerPortal.pipelineDetails',
                            'Pipeline Details'
                        )}{' '}
                        ({filteredEntries.length})
                    </h3>

                    {/* Stage filter */}
                    <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4 text-slate-400" />
                        <select
                            value={stageFilter}
                            onChange={(e) =>
                                setStageFilter(
                                    e.target.value as PipelineStage | ''
                                )
                            }
                            className={
                                'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 ' +
                                'focus:border-blue-500 focus:outline-none ' +
                                'dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300'
                            }
                        >
                            {STAGE_FILTER_OPTION_KEYS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {t(opt.labelKey, opt.labelFallback)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {filteredEntries.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-700">
                                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        {t('ghi.brokerPortal.client', 'Client')}
                                    </th>
                                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        {t('ghi.brokerPortal.stage', 'Stage')}
                                    </th>
                                    <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        <div className="flex items-center justify-end gap-1">
                                            <IndianRupee className="h-3 w-3" />
                                            {t(
                                                'ghi.brokerPortal.premium',
                                                'Premium'
                                            )}
                                        </div>
                                    </th>
                                    <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        <div className="flex items-center justify-end gap-1">
                                            <Users className="h-3 w-3" />
                                            {t(
                                                'ghi.brokerPortal.lives',
                                                'Lives'
                                            )}
                                        </div>
                                    </th>
                                    <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        <div className="flex items-center justify-end gap-1">
                                            <Calendar className="h-3 w-3" />
                                            {t(
                                                'ghi.brokerPortal.lastUpdated',
                                                'Last Updated'
                                            )}
                                        </div>
                                    </th>
                                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                                        {t('ghi.brokerPortal.agent', 'Agent')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredEntries.map((entry) => (
                                    <tr
                                        key={entry.entryId}
                                        className="border-b border-slate-100 hover:bg-slate-50 dark:border-slate-700/50 dark:hover:bg-slate-700/30"
                                    >
                                        <td className="px-3 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                                            {entry.clientName}
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STAGE_BADGE_CONFIG[entry.stage]}`}
                                            >
                                                {STAGE_LABELS[entry.stage]}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2.5 text-right text-slate-700 dark:text-slate-300">
                                            {formatAmount(entry.premium)}
                                        </td>
                                        <td className="px-3 py-2.5 text-right text-slate-700 dark:text-slate-300">
                                            {entry.lives}
                                        </td>
                                        <td className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400">
                                            {formatDate(entry.lastUpdated)}
                                        </td>
                                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                                            {entry.agentName}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="py-6 text-center text-sm text-slate-400">
                        {t(
                            'ghi.brokerPortal.noEntries',
                            'No entries found for this stage.'
                        )}
                    </p>
                )}
            </div>
        </div>
    )
}
