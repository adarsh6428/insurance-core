/**
 * GTLBrokerPipeline Page
 *
 * Sales pipeline with funnel visualization, deal cards per stage,
 * and summary statistics.
 */
import { GitBranch, TrendingUp, Users, IndianRupee } from 'lucide-react'
import React from 'react'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import { formatAmount } from '@/utils/formatters'

import { BrokerPipelineFunnel } from './components/BrokerPipelineFunnel'
import { useBrokerPipeline } from './hooks/useBrokerPipeline'

// ============================================================================
// Constants
// ============================================================================

const STAGE_BG: Record<string, string> = {
    PROSPECT:
        'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-700',
    QUOTED: 'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-900/30',
    NEGOTIATION:
        'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/30',
    WON: 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-900/30',
    LOST: 'bg-rose-50 dark:bg-rose-900/10 border-rose-200 dark:border-rose-900/30',
}

// ============================================================================
// Component
// ============================================================================

export const GTLBrokerPipeline: React.FC = () => {
    const { t } = useTranslation()

    const { stages, totalDeals, totalValue, conversionRate, isLoading } =
        useBrokerPipeline()

    // ---- Loading ----
    if (isLoading) {
        return (
            <div className="p-6">
                <SectionLoader size="md" padding="lg" />
            </div>
        )
    }

    return (
        <ErrorBoundary label="GTL Broker Pipeline">
            <div className="space-y-5 p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-900/30">
                        <GitBranch className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {t('gtl.brokerPortal.pipeline', 'Sales Pipeline')}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.brokerPortal.pipelineSubtitle',
                                'Track GTL quotes through the sales process'
                            )}
                        </p>
                    </div>
                </div>

                {/* Summary stats */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.brokerPortal.totalDeals',
                                    'Total Deals'
                                )}
                            </p>
                            <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {totalDeals}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <IndianRupee className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.brokerPortal.totalValue',
                                    'Total Value'
                                )}
                            </p>
                            <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {formatAmount(totalValue)}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        <TrendingUp className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {t(
                                    'gtl.brokerPortal.conversionRate',
                                    'Win Rate'
                                )}
                            </p>
                            <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                {conversionRate}%
                            </p>
                        </div>
                    </div>
                </div>

                {/* Funnel */}
                <BrokerPipelineFunnel stages={stages} totalValue={totalValue} />

                {/* Stage columns */}
                <div className="grid grid-cols-5 gap-3">
                    {stages.map((stage) => (
                        <div
                            key={stage.key}
                            className={`rounded-xl border p-4 ${STAGE_BG[stage.key] || 'border-slate-200 bg-slate-50'}`}
                        >
                            <div className="mb-3 flex items-center justify-between">
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {stage.label}
                                </h3>
                                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                                    {stage.count}
                                </span>
                            </div>

                            {stage.deals.length > 0 ? (
                                <div className="space-y-2">
                                    {stage.deals.map((deal) => (
                                        <div
                                            key={deal.dealId}
                                            className="rounded-lg bg-white p-3 shadow-sm dark:bg-slate-800"
                                        >
                                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                                {deal.companyName}
                                            </p>
                                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                                {deal.totalLives}{' '}
                                                {t(
                                                    'gtl.brokerPortal.lives',
                                                    'lives'
                                                )}{' '}
                                                &middot;{' '}
                                                {formatAmount(
                                                    deal.estimatedPremium
                                                )}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                                    {t('gtl.brokerPortal.noDeals', 'No deals')}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </ErrorBoundary>
    )
}
