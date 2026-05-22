/**
 * Git Analytics Dashboard
 *
 * Redesigned with:
 * - Reuses InsightGrid, InsightCard, SectionHeader, CategoryBreakdown from MissionControl
 * - Full dark mode support (dark: Tailwind classes)
 * - i18n via useTranslation() for all visible text
 * - Premium fintech aesthetic matching the KnowledgeBot design system
 * - No duplicate code — leverages existing shared components
 */
import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    BarChart3,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Clock,
    TrendingUp,
    Layers,
    GitCommit,
    Activity,
    ShieldAlert,
    Eye,
    FolderOpen,
    ChevronDown,
    ChevronUp,
    Search,
} from 'lucide-react'
import {
    InsightGrid,
    SectionHeader,
    CategoryBreakdown,
    type InsightStatus,
} from '../../components/MissionControl'
import type { GitAnalytics } from '../../types'

interface GitAnalyticsDashboardProps {
    analytics: GitAnalytics | null
    isLoading: boolean
}

// ============================================================================
// EMPTY / LOADING STATE
// ============================================================================
const DashboardSkeleton: React.FC = () => {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div
                        key={i}
                        className="p-4 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 border-l-4 border-l-slate-200 dark:border-l-slate-700"
                    >
                        <div className="h-3 w-20 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
                        <div className="h-8 w-16 bg-slate-200 dark:bg-slate-700 rounded mb-1" />
                        <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
                    </div>
                ))}
            </div>
            <div className="h-32 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50" />
        </div>
    )
}

const EmptyState: React.FC = () => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 mb-4">
                <BarChart3
                    size={28}
                    className="text-slate-400 dark:text-slate-500"
                />
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {t('knowledgehub.gitAnalytics.noData', 'No analytics data yet')}
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs text-center">
                {t(
                    'knowledgehub.gitAnalytics.noDataDesc',
                    'Analytics will populate as git commits are processed through the pipeline.'
                )}
            </p>
        </div>
    )
}

// ============================================================================
// ZERO-COVERAGE CATEGORIES PANEL
// ============================================================================
interface ZeroCoveragePanelProps {
    categories: string[]
}

const ZeroCoveragePanel: React.FC<ZeroCoveragePanelProps> = ({
    categories,
}) => {
    const { t } = useTranslation()
    const [expanded, setExpanded] = useState(false)
    const [search, setSearch] = useState('')

    const filtered = useMemo(() => {
        if (!search) return categories
        const term = search.toLowerCase()
        return categories.filter((c) => c.toLowerCase().includes(term))
    }, [categories, search])

    const VISIBLE_COUNT = 8
    const displayItems = expanded ? filtered : filtered.slice(0, VISIBLE_COUNT)
    const hasMore = filtered.length > VISIBLE_COUNT

    if (categories.length === 0) return null

    return (
        <div className="rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 overflow-hidden">
            {/* Header bar */}
            <div className="flex items-center justify-between px-4 py-3 bg-amber-50/60 dark:bg-amber-900/10 border-b border-amber-100 dark:border-amber-900/20">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                        <ShieldAlert
                            size={14}
                            className="text-amber-600 dark:text-amber-400"
                        />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {t(
                                'knowledgehub.gitAnalytics.zeroCoverage',
                                'Categories with No Git Knowledge'
                            )}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.gitAnalytics.zeroCoverageDesc',
                                '{{count}} categories have no knowledge units from git commits',
                                { count: categories.length }
                            )}
                        </p>
                    </div>
                </div>
                <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 tabular-nums">
                    {categories.length}
                </span>
            </div>

            {/* Search (only show when > 8 categories) */}
            {categories.length > VISIBLE_COUNT && (
                <div className="px-4 pt-3">
                    <div className="relative">
                        <Search
                            size={13}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t(
                                'knowledgehub.gitAnalytics.searchCategories',
                                'Search categories...'
                            )}
                            className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 rounded-lg pl-8 pr-3 py-2 focus:ring-1 focus:ring-violet-500 dark:focus:ring-violet-400 focus:border-violet-500 dark:focus:border-violet-400 text-slate-700 dark:text-slate-300 placeholder-slate-400 dark:placeholder-slate-500 transition-colors"
                        />
                    </div>
                </div>
            )}

            {/* Category grid */}
            <div className="p-4">
                {filtered.length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-3">
                        {t(
                            'knowledgehub.gitAnalytics.noMatchingCategories',
                            'No matching categories'
                        )}
                    </p>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                        {displayItems.map((cat) => (
                            <div
                                key={cat}
                                className="group flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700/40 hover:border-amber-200 dark:hover:border-amber-800/50 hover:bg-amber-50/40 dark:hover:bg-amber-900/10 transition-all duration-150"
                            >
                                <FolderOpen
                                    size={12}
                                    className="text-slate-400 dark:text-slate-500 group-hover:text-amber-500 dark:group-hover:text-amber-400 shrink-0 transition-colors"
                                />
                                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                                    {cat}
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {/* Expand / Collapse */}
                {hasMore && !search && (
                    <button
                        type="button"
                        onClick={() => setExpanded(!expanded)}
                        className="flex items-center justify-center gap-1.5 w-full mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                    >
                        {expanded ? (
                            <>
                                {t(
                                    'knowledgehub.gitAnalytics.showLess',
                                    'Show less'
                                )}
                                <ChevronUp size={13} />
                            </>
                        ) : (
                            <>
                                {t(
                                    'knowledgehub.gitAnalytics.showMore',
                                    'Show {{count}} more',
                                    { count: filtered.length - VISIBLE_COUNT }
                                )}
                                <ChevronDown size={13} />
                            </>
                        )}
                    </button>
                )}
            </div>
        </div>
    )
}

// ============================================================================
// PROCESSING EFFICIENCY BAR
// ============================================================================
interface ProcessingBarProps {
    received: number
    processed: number
    skipped: number
}

const ProcessingBar: React.FC<ProcessingBarProps> = ({
    received,
    processed,
    skipped,
}) => {
    const { t } = useTranslation()
    if (received === 0) return null

    const processedPct = (processed / received) * 100
    const skippedPct = (skipped / received) * 100

    return (
        <div className="rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 p-4">
            <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                    {t(
                        'knowledgehub.gitAnalytics.commitProcessing',
                        'Commit Processing'
                    )}
                </h4>
                <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                    {received}{' '}
                    {t(
                        'knowledgehub.gitAnalytics.totalCommits',
                        'total commits'
                    )}
                </span>
            </div>

            {/* Stacked bar */}
            <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-700/50">
                <div
                    className="bg-emerald-500 dark:bg-emerald-400 transition-all duration-500 first:rounded-l-full"
                    style={{ width: `${processedPct}%` }}
                />
                <div
                    className="bg-slate-300 dark:bg-slate-600 transition-all duration-500 last:rounded-r-full"
                    style={{ width: `${skippedPct}%` }}
                />
            </div>

            {/* Legend */}
            <div className="flex items-center gap-5 mt-2.5">
                <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {t('knowledgehub.gitAnalytics.processed', 'Processed')}{' '}
                        ({processed})
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {t('knowledgehub.gitAnalytics.skipped', 'Skipped')} (
                        {skipped})
                    </span>
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// MAIN DASHBOARD
// ============================================================================
export const GitAnalyticsDashboard: React.FC<GitAnalyticsDashboardProps> = ({
    analytics,
    isLoading,
}) => {
    const { t } = useTranslation()

    if (isLoading) return <DashboardSkeleton />
    if (!analytics) return <EmptyState />

    const { pipelinehealth, knowledgequality, teamcoverage } = analytics

    // Determine insight statuses
    const approvalStatus: InsightStatus =
        knowledgequality.approvalrate >= 80
            ? 'good'
            : knowledgequality.approvalrate >= 50
              ? 'warning'
              : 'error'

    const confidenceStatus: InsightStatus =
        knowledgequality.avgconfidencescore >= 0.8
            ? 'good'
            : knowledgequality.avgconfidencescore >= 0.6
              ? 'warning'
              : 'error'

    const staleStatus: InsightStatus =
        knowledgequality.staleunitcount === 0
            ? 'good'
            : knowledgequality.staleunitcount <= 5
              ? 'warning'
              : 'error'

    const errorStatus: InsightStatus =
        pipelinehealth.pipelineerrors === 0
            ? 'good'
            : pipelinehealth.pipelineerrors <= 3
              ? 'warning'
              : 'error'

    // Category coverage total
    const totalCoveredUnits = Object.values(
        teamcoverage.unitsbycategory
    ).reduce((sum, n) => sum + n, 0)

    return (
        <div className="space-y-6">
            {/* ── Pipeline Health ── */}
            <section>
                <SectionHeader
                    icon={<Activity size={15} />}
                    iconColor="text-emerald-500"
                    title={t(
                        'knowledgehub.gitAnalytics.pipelineHealth',
                        'Pipeline Health (This Week)'
                    )}
                />
                <InsightGrid
                    columns={4}
                    insights={[
                        {
                            label: t(
                                'knowledgehub.gitAnalytics.kusCreated',
                                'KUs Created'
                            ),
                            value: pipelinehealth.unitscreatedweekly,
                            icon: <TrendingUp size={16} />,
                            status:
                                pipelinehealth.unitscreatedweekly > 0
                                    ? 'good'
                                    : 'neutral',
                            subtext: t(
                                'knowledgehub.gitAnalytics.thisWeek',
                                'This week'
                            ),
                        },
                        {
                            label: t(
                                'knowledgehub.gitAnalytics.kusUpdated',
                                'KUs Updated'
                            ),
                            value: pipelinehealth.unitsupdatedweekly,
                            icon: <Layers size={16} />,
                            status: 'neutral',
                            subtext: t(
                                'knowledgehub.gitAnalytics.existingEnhanced',
                                'Existing enhanced'
                            ),
                        },
                        {
                            label: t(
                                'knowledgehub.gitAnalytics.rejected',
                                'Rejected'
                            ),
                            value: pipelinehealth.unitsrejectedweekly,
                            icon: <XCircle size={16} />,
                            status:
                                pipelinehealth.unitsrejectedweekly > 5
                                    ? 'error'
                                    : pipelinehealth.unitsrejectedweekly > 0
                                      ? 'warning'
                                      : 'good',
                            subtext: t(
                                'knowledgehub.gitAnalytics.notApproved',
                                'Not approved'
                            ),
                        },
                        {
                            label: t(
                                'knowledgehub.gitAnalytics.breakingChanges',
                                'Breaking Changes'
                            ),
                            value: pipelinehealth.breakingchangesweekly,
                            icon: <AlertTriangle size={16} />,
                            status:
                                pipelinehealth.breakingchangesweekly > 0
                                    ? 'error'
                                    : 'good',
                            subtext:
                                pipelinehealth.breakingchangesweekly > 0
                                    ? t(
                                          'knowledgehub.gitAnalytics.requiresReview',
                                          'Requires review'
                                      )
                                    : t(
                                          'knowledgehub.gitAnalytics.noneDetected',
                                          'None detected'
                                      ),
                        },
                    ]}
                />
            </section>

            {/* ── Commit Processing Bar ── */}
            <ProcessingBar
                received={pipelinehealth.commitsreceivedweekly}
                processed={pipelinehealth.commitsprocessedweekly}
                skipped={pipelinehealth.commitsskippedweekly}
            />

            {/* ── Knowledge Quality ── */}
            <section>
                <SectionHeader
                    icon={<Eye size={15} />}
                    iconColor="text-indigo-500"
                    title={t(
                        'knowledgehub.gitAnalytics.knowledgeQuality',
                        'Knowledge Quality'
                    )}
                />
                <InsightGrid
                    columns={4}
                    insights={[
                        {
                            label: t(
                                'knowledgehub.gitAnalytics.approvalRate',
                                'Approval Rate'
                            ),
                            value: `${knowledgequality.approvalrate.toFixed(0)}%`,
                            icon: <CheckCircle2 size={16} />,
                            status: approvalStatus,
                            subtext:
                                approvalStatus === 'good'
                                    ? t(
                                          'knowledgehub.gitAnalytics.excellent',
                                          'Excellent'
                                      )
                                    : t(
                                          'knowledgehub.gitAnalytics.needsAttention',
                                          'Needs attention'
                                      ),
                        },
                        {
                            label: t(
                                'knowledgehub.gitAnalytics.avgConfidence',
                                'AI Confidence'
                            ),
                            value: `${(knowledgequality.avgconfidencescore * 100).toFixed(0)}%`,
                            icon: <BarChart3 size={16} />,
                            status: confidenceStatus,
                            subtext: t(
                                'knowledgehub.gitAnalytics.avgScore',
                                'Average score'
                            ),
                        },
                        {
                            label: t(
                                'knowledgehub.gitAnalytics.staleUnits',
                                'Stale Units'
                            ),
                            value: knowledgequality.staleunitcount,
                            icon: <Clock size={16} />,
                            status: staleStatus,
                            subtext:
                                knowledgequality.staleunitcount === 0
                                    ? t(
                                          'knowledgehub.gitAnalytics.allFresh',
                                          'All up to date'
                                      )
                                    : t(
                                          'knowledgehub.gitAnalytics.needsRefresh',
                                          'May need refresh'
                                      ),
                        },
                        {
                            label: t(
                                'knowledgehub.gitAnalytics.pipelineErrors',
                                'Pipeline Errors'
                            ),
                            value: pipelinehealth.pipelineerrors,
                            icon: <AlertTriangle size={16} />,
                            status: errorStatus,
                            subtext:
                                pipelinehealth.pipelineerrors === 0
                                    ? t(
                                          'knowledgehub.gitAnalytics.noErrors',
                                          'No errors'
                                      )
                                    : t(
                                          'knowledgehub.gitAnalytics.errorsDetected',
                                          'Errors detected'
                                      ),
                        },
                    ]}
                />
            </section>

            {/* ── Category Coverage ── */}
            <section>
                <SectionHeader
                    icon={<GitCommit size={15} />}
                    iconColor="text-violet-500"
                    title={t(
                        'knowledgehub.gitAnalytics.categoryCoverage',
                        'Category Coverage'
                    )}
                />

                {totalCoveredUnits > 0 ? (
                    <div className="rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 p-4">
                        <CategoryBreakdown
                            data={teamcoverage.unitsbycategory}
                            total={totalCoveredUnits}
                            maxVisible={6}
                        />
                    </div>
                ) : (
                    <div className="rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 p-6 text-center">
                        <FolderOpen
                            size={24}
                            className="mx-auto text-slate-300 dark:text-slate-600 mb-2"
                        />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.gitAnalytics.noCoverage',
                                'No categories have git-sourced knowledge units yet'
                            )}
                        </p>
                    </div>
                )}
            </section>

            {/* ── Zero Coverage Categories ── */}
            <ZeroCoveragePanel
                categories={teamcoverage.categorieswithzerokunits}
            />

            {/* ── Processing Speed ── */}
            {pipelinehealth.avgprocessingtimems > 0 && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-700/40">
                    <Activity
                        size={14}
                        className="text-slate-400 dark:text-slate-500"
                    />
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'knowledgehub.gitAnalytics.avgProcessingTime',
                            'Avg processing time'
                        )}
                        :{' '}
                        <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                            {pipelinehealth.avgprocessingtimems < 1000
                                ? `${pipelinehealth.avgprocessingtimems}ms`
                                : `${(pipelinehealth.avgprocessingtimems / 1000).toFixed(1)}s`}
                        </span>{' '}
                        {t(
                            'knowledgehub.gitAnalytics.perPush',
                            'per push event'
                        )}
                    </span>
                </div>
            )}
        </div>
    )
}
