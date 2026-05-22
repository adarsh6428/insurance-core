/**
 * Analytics Page - Mission Control UX
 *
 * Information Architecture:
 * 1. Header - Status indicator showing data freshness
 * 2. Insight Zone - Metrics above tabs with actionable context
 * 3. Action Zone - Smart suggestions (review failed queries, export)
 * 4. Detail Zone - Tabs with trends, queries, chat history
 */
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
} from 'recharts'
import {
    MessageSquare,
    TrendingUp,
    Clock,
    User,
    ThumbsUp,
    ThumbsDown,
    ChevronDown,
    ChevronUp,
    Loader2,
    RefreshCw,
    Calendar,
    BarChart3,
    Sparkles,
    XCircle,
    Cloud,
} from 'lucide-react'
import { Card, SectionLoader, Breadcrumb, Select } from '@/components/ui'
import { Button } from '@/components/ui/Button'

import { Input } from '@/components/ui/form-inputs/Input'
import { Table, MobileListCard, type Column } from '@/components/ui/Table'
import {
    ErrorBoundary,
    PageHeader,
    InsightGrid,
    type InsightGridItem,
    type SystemStatus,
} from '@/modules/knowledgebot/components'
import { chatService } from '../../services/knowledgeBotService'
import { useStatistics } from '../../hooks'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import type {
    ChatHistoryItem,
    PopularQuery,
    QueryTrend,
    FailedQuery,
} from '../../types'

type TabType = 'popular' | 'history' | 'trends' | 'failed' | 'cloud'

const AnalyticsContent: React.FC = () => {
    const { t } = useTranslation()

    // Tab state
    const [activeTab, setActiveTab] = useState<TabType>('popular')

    // Chat history state
    const [chatHistory, setChatHistory] = useState<ChatHistoryItem[]>([])
    const [loadingHistory, setLoadingHistory] = useState(false)
    const [sessionFilter, setSessionFilter] = useState('')
    const [historyPage, setHistoryPage] = useState(1)

    // Popular queries state
    const [popularQueries, setPopularQueries] = useState<PopularQuery[]>([])
    const [loadingPopular, setLoadingPopular] = useState(false)
    const [queryLimit, setQueryLimit] = useState(20)

    // Expanded items
    const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())

    // Trends state
    const [trends, setTrends] = useState<QueryTrend[]>([])
    const [loadingTrends, setLoadingTrends] = useState(false)

    // Failed queries state
    const [failedQueries, setFailedQueries] = useState<FailedQuery[]>([])
    const [loadingFailed, setLoadingFailed] = useState(false)

    // Statistics
    const {
        data: statistics,
        isLoading: statsLoading,
        refetch: refetchStats,
        dataUpdatedAt,
    } = useStatistics()

    // Data freshness
    const dataFreshness: SystemStatus = useMemo(() => {
        if (statsLoading) return 'loading'
        if (!dataUpdatedAt) return 'degraded'
        const minutesSinceUpdate = (Date.now() - dataUpdatedAt) / 60000
        if (minutesSinceUpdate < 5) return 'healthy'
        if (minutesSinceUpdate < 30) return 'degraded'
        return 'unhealthy'
    }, [statsLoading, dataUpdatedAt])

    const freshnessLabel = useMemo(() => {
        if (statsLoading)
            return t('knowledgehub.analytics.loading', 'Loading...')
        if (!dataUpdatedAt) return t('knowledgehub.analytics.noData', 'No data')
        const minutesSinceUpdate = Math.round(
            (Date.now() - dataUpdatedAt) / 60000
        )
        if (minutesSinceUpdate < 1)
            return t('knowledgehub.analytics.justUpdated', 'Just updated')
        if (minutesSinceUpdate < 60)
            return t(
                'knowledgehub.analytics.updatedMinutes',
                'Updated {{minutes}}m ago',
                { minutes: minutesSinceUpdate }
            )
        return t('knowledgehub.analytics.staleData', 'Data may be stale')
    }, [t, statsLoading, dataUpdatedAt])

    // Insight Cards
    const insights: InsightGridItem[] = useMemo(() => {
        const helpfulRate = (statistics?.helpfulresponserate ?? 0) * 100
        const avgResponse = statistics?.averageresponsetimems ?? 0

        return [
            {
                label: t(
                    'knowledgehub.analytics.totalQueries',
                    'Total Queries'
                ),
                value: statistics?.totalqueries ?? 0,
                subtext: t('knowledgehub.analytics.allTimeQueries', 'All time'),
                icon: <MessageSquare className="w-5 h-5" />,
                trend: {
                    value: 12,
                    label: t('knowledgehub.analytics.thisWeek', 'this week'),
                },
                onClick: () => setActiveTab('trends'),
            },
            {
                label: t('knowledgehub.analytics.helpfulRate', 'Helpful Rate'),
                value: `${Math.round(helpfulRate)}%`,
                subtext:
                    helpfulRate >= 80
                        ? t('knowledgehub.analytics.excellent', 'Excellent')
                        : helpfulRate >= 60
                          ? t('knowledgehub.analytics.good', 'Good')
                          : t(
                                'knowledgehub.analytics.needsImprovement',
                                'Needs improvement'
                            ),
                icon: <Sparkles className="w-5 h-5" />,
                status:
                    helpfulRate >= 80
                        ? 'good'
                        : helpfulRate >= 60
                          ? 'warning'
                          : 'error',
            },
            {
                label: t(
                    'knowledgehub.analytics.failedQueries',
                    'Failed Queries'
                ),
                value: failedQueries.length,
                subtext:
                    failedQueries.length > 0
                        ? t(
                              'knowledgehub.analytics.needsReview',
                              'Needs review'
                          )
                        : t(
                              'knowledgehub.analytics.allSuccessful',
                              'All successful'
                          ),
                icon: <XCircle className="w-5 h-5" />,
                status:
                    failedQueries.length > 5
                        ? 'error'
                        : failedQueries.length > 0
                          ? 'warning'
                          : 'good',
                onClick:
                    failedQueries.length > 0
                        ? () => setActiveTab('failed')
                        : undefined,
            },
            {
                label: t(
                    'knowledgehub.analytics.avgResponseTime',
                    'Avg Response'
                ),
                value: `${Math.round(avgResponse)}ms`,
                subtext:
                    avgResponse < 500
                        ? t('knowledgehub.analytics.fast', 'Fast')
                        : avgResponse < 1000
                          ? t('knowledgehub.analytics.acceptable', 'Acceptable')
                          : t('knowledgehub.analytics.slow', 'Slow'),
                icon: <Clock className="w-5 h-5" />,
                status:
                    avgResponse < 500
                        ? 'good'
                        : avgResponse < 1000
                          ? 'warning'
                          : 'error',
            },
        ]
    }, [t, statistics, failedQueries.length])

    // Load data functions
    const loadPopularQueries = useCallback(async () => {
        setLoadingPopular(true)
        try {
            const queries = await chatService.getPopularQueries(queryLimit)
            setPopularQueries(queries)
        } catch (err) {
            logger.error('Analytics', 'Failed to load popular queries:', err)
            toast.error(
                t(
                    'knowledgehub.analytics.loadFailed',
                    'Failed to load popular queries'
                )
            )
        } finally {
            setLoadingPopular(false)
        }
    }, [queryLimit, t])

    const loadChatHistory = useCallback(async () => {
        setLoadingHistory(true)
        try {
            const history = await chatService.getChatHistory(
                sessionFilter,
                historyPage,
                50
            )
            setChatHistory(history)
        } catch (err) {
            logger.error('Analytics', 'Failed to load chat history:', err)
            toast.error(
                t(
                    'knowledgehub.analytics.loadFailed',
                    'Failed to load chat history'
                )
            )
        } finally {
            setLoadingHistory(false)
        }
    }, [sessionFilter, historyPage, t])

    const loadTrends = useCallback(async () => {
        setLoadingTrends(true)
        try {
            const data = await chatService.getQueryTrends(30)
            setTrends(data)
        } catch (err) {
            logger.error('Analytics', 'Failed to load trends:', err)
            toast.error(
                t(
                    'knowledgehub.analytics.loadFailed',
                    'Failed to load query trends'
                )
            )
        } finally {
            setLoadingTrends(false)
        }
    }, [t])

    const loadFailedQueries = useCallback(async () => {
        setLoadingFailed(true)
        try {
            const data = await chatService.getFailedQueries(50)
            setFailedQueries(data)
        } catch (err) {
            logger.error('Analytics', 'Failed to load failed queries:', err)
            toast.error(
                t(
                    'knowledgehub.analytics.loadFailed',
                    'Failed to load failed queries'
                )
            )
        } finally {
            setLoadingFailed(false)
        }
    }, [t])

    const handleRefresh = useCallback(() => {
        refetchStats()
        if (activeTab === 'popular' || activeTab === 'cloud')
            loadPopularQueries()
        else if (activeTab === 'history') loadChatHistory()
        else if (activeTab === 'trends') loadTrends()
        else if (activeTab === 'failed') loadFailedQueries()
    }, [
        activeTab,
        refetchStats,
        loadPopularQueries,
        loadChatHistory,
        loadTrends,
        loadFailedQueries,
    ])

    // Word cloud data
    const wordCloudItems = useMemo(() => {
        if (popularQueries.length === 0) return []
        const maxCount = Math.max(...popularQueries.map((q) => q.count))
        return popularQueries.map((q) => ({
            text: q.query,
            count: q.count,
            size: Math.max(12, Math.min(36, (q.count / maxCount) * 36)),
        }))
    }, [popularQueries])

    // Format trends for Recharts
    const formattedTrends = useMemo(() => {
        return trends.map((day) => {
            const date = new Date(day.date)
            return {
                date: `${date.getMonth() + 1}/${date.getDate()}`,
                count: day.count,
                fullDate: day.date,
            }
        })
    }, [trends])

    // Initial load
    useEffect(() => {
        loadFailedQueries() // Always load for insight card
    }, [loadFailedQueries])

    useEffect(() => {
        if (activeTab === 'popular' || activeTab === 'cloud') {
            loadPopularQueries()
        } else if (activeTab === 'history') {
            loadChatHistory()
        } else if (activeTab === 'trends') {
            loadTrends()
        } else if (activeTab === 'failed') {
            loadFailedQueries()
        }
    }, [
        activeTab,
        loadPopularQueries,
        loadChatHistory,
        loadTrends,
        loadFailedQueries,
    ])

    const toggleExpanded = useCallback((id: number) => {
        setExpandedIds((prev) => {
            const newSet = new Set(prev)
            if (newSet.has(id)) newSet.delete(id)
            else newSet.add(id)
            return newSet
        })
    }, [])

    const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString()

    const getFeedbackIcon = (feedback?: string) => {
        if (feedback === 'helpful')
            return <ThumbsUp className="w-4 h-4 text-green-500" />
        if (feedback === 'not_helpful')
            return <ThumbsDown className="w-4 h-4 text-red-500" />
        return null
    }

    const tabs = [
        {
            key: 'popular' as TabType,
            icon: TrendingUp,
            label: t(
                'knowledgehub.analytics.popularQueries',
                'Popular Queries'
            ),
        },
        {
            key: 'trends' as TabType,
            icon: BarChart3,
            label: t('knowledgehub.analytics.trends', 'Trends'),
        },
        {
            key: 'failed' as TabType,
            icon: XCircle,
            label: t('knowledgehub.analytics.failedQueries', 'Failed Queries'),
            badge: failedQueries.length > 0 ? failedQueries.length : undefined,
        },
        {
            key: 'cloud' as TabType,
            icon: Cloud,
            label: t('knowledgehub.analytics.queryCloud', 'Query Cloud'),
        },
        {
            key: 'history' as TabType,
            icon: MessageSquare,
            label: t('knowledgehub.analytics.chatHistory', 'Chat History'),
        },
    ]

    return (
        <div className="space-y-6">
            <Breadcrumb className="mb-2" />

            {/* Header with Status */}
            <PageHeader
                title={t('knowledgehub.analytics.title', 'Knowledge Analytics')}
                subtitle={t(
                    'knowledgehub.analytics.description',
                    'Chat history, popular queries, and usage statistics'
                )}
                icon={<BarChart3 className="w-7 h-7 text-white" />}
                gradient="from-rose-600 via-rose-700 to-pink-800"
                status={{ type: dataFreshness, label: freshnessLabel }}
                onRefresh={handleRefresh}
                isRefreshing={
                    statsLoading ||
                    loadingPopular ||
                    loadingTrends ||
                    loadingHistory ||
                    loadingFailed
                }
            />

            {/* Insight Zone */}
            <InsightGrid insights={insights} loading={statsLoading} />

            {/* Tab Navigation */}
            <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 gap-1 flex-wrap">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        className={`inline-flex items-center px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            activeTab === tab.key
                                ? 'bg-white dark:bg-slate-700 text-violet-600 dark:text-violet-400 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                    >
                        <tab.icon className="w-4 h-4 mr-1.5 sm:mr-2" />
                        <span className="hidden sm:inline">{tab.label}</span>
                        <span className="sm:hidden text-xs">{tab.label}</span>
                        {tab.badge && (
                            <span className="ml-1.5 sm:ml-2 px-1.5 py-0.5 text-xs font-bold rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400">
                                {tab.badge}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Popular Queries Tab */}
            {activeTab === 'popular' && (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <Select
                            value={queryLimit.toString()}
                            onChange={(val) => setQueryLimit(Number(val))}
                            options={[
                                {
                                    value: '10',
                                    label: t(
                                        'knowledgehub.analytics.top10',
                                        'Top 10'
                                    ),
                                },
                                {
                                    value: '20',
                                    label: t(
                                        'knowledgehub.analytics.top20',
                                        'Top 20'
                                    ),
                                },
                                {
                                    value: '50',
                                    label: t(
                                        'knowledgehub.analytics.top50',
                                        'Top 50'
                                    ),
                                },
                            ]}
                            size="sm"
                        />
                        <Button
                            onClick={loadPopularQueries}
                            disabled={loadingPopular}
                            variant="outline"
                            size="sm"
                        >
                            {loadingPopular ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <RefreshCw className="w-4 h-4" />
                            )}
                        </Button>
                    </div>

                    {loadingPopular ? (
                        <SectionLoader size="lg" padding="lg" />
                    ) : popularQueries.length === 0 ? (
                        <Card className="p-8 text-center bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                            <BarChart3 className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                                {t(
                                    'knowledgehub.analytics.noQueriesYet',
                                    'No queries yet'
                                )}
                            </h3>
                            <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                                {t(
                                    'knowledgehub.analytics.queriesWillAppear',
                                    'Popular queries will appear here once users start using the chat.'
                                )}
                            </p>
                        </Card>
                    ) : (
                        <Card className="divide-y divide-slate-100 dark:divide-slate-700 overflow-hidden">
                            {popularQueries.map((query, index) => (
                                <div
                                    key={index}
                                    className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                                >
                                    <div className="flex items-center gap-4">
                                        <span
                                            className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-bold ${
                                                index < 3
                                                    ? 'bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300'
                                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                                            }`}
                                        >
                                            {index + 1}
                                        </span>
                                        <span className="text-slate-900 dark:text-slate-100">
                                            {query.query}
                                        </span>
                                    </div>
                                    <span className="px-3 py-1 bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 rounded-full text-sm font-medium">
                                        {query.count}{' '}
                                        {query.count === 1
                                            ? t(
                                                  'knowledgehub.analytics.query',
                                                  'query'
                                              )
                                            : t(
                                                  'knowledgehub.analytics.queries',
                                                  'queries'
                                              )}
                                    </span>
                                </div>
                            ))}
                        </Card>
                    )}
                </div>
            )}

            {/* Trends Tab */}
            {activeTab === 'trends' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-end">
                        <Button
                            onClick={loadTrends}
                            disabled={loadingTrends}
                            variant="outline"
                            size="sm"
                        >
                            {loadingTrends ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <RefreshCw className="w-4 h-4" />
                            )}
                        </Button>
                    </div>
                    {loadingTrends ? (
                        <SectionLoader size="lg" padding="lg" />
                    ) : trends.length === 0 ? (
                        <Card className="p-8 text-center bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                            <BarChart3 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.analytics.noTrends',
                                    'No trend data available yet'
                                )}
                            </p>
                        </Card>
                    ) : (
                        <Card className="p-6 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
                                {t(
                                    'knowledgehub.analytics.dailyVolume',
                                    'Daily Query Volume (Last 30 Days)'
                                )}
                            </h3>
                            <div className="h-72 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart
                                        data={formattedTrends}
                                        margin={{
                                            top: 10,
                                            right: 10,
                                            left: -20,
                                            bottom: 0,
                                        }}
                                    >
                                        <defs>
                                            <linearGradient
                                                id="colorCount"
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >
                                                <stop
                                                    offset="5%"
                                                    stopColor="#8b5cf6"
                                                    stopOpacity={0.3}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="#8b5cf6"
                                                    stopOpacity={0}
                                                />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="currentColor"
                                            className="opacity-10"
                                        />
                                        <XAxis
                                            dataKey="date"
                                            tick={{
                                                fontSize: 10,
                                                fill: 'currentColor',
                                            }}
                                            tickLine={false}
                                            axisLine={false}
                                            interval="preserveStartEnd"
                                            className="text-slate-500"
                                        />
                                        <YAxis
                                            tick={{
                                                fontSize: 10,
                                                fill: 'currentColor',
                                            }}
                                            tickLine={false}
                                            axisLine={false}
                                            className="text-slate-500"
                                        />
                                        <RechartsTooltip
                                            contentStyle={{
                                                backgroundColor:
                                                    'rgba(15, 23, 42, 0.9)',
                                                border: 'none',
                                                borderRadius: '8px',
                                                boxShadow:
                                                    '0 4px 12px rgba(0, 0, 0, 0.3)',
                                            }}
                                            labelStyle={{
                                                color: '#94a3b8',
                                                fontSize: 11,
                                            }}
                                            itemStyle={{
                                                color: '#a78bfa',
                                                fontSize: 12,
                                                fontWeight: 600,
                                            }}
                                            formatter={(value: number) => [
                                                `${value} queries`,
                                                'Volume',
                                            ]}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="count"
                                            stroke="#8b5cf6"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill="url(#colorCount)"
                                            dot={false}
                                            activeDot={{
                                                r: 4,
                                                fill: '#8b5cf6',
                                                strokeWidth: 0,
                                            }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </Card>
                    )}
                </div>
            )}

            {/* Failed Queries Tab */}
            {activeTab === 'failed' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-end">
                        <Button
                            onClick={loadFailedQueries}
                            disabled={loadingFailed}
                            variant="outline"
                            size="sm"
                        >
                            {loadingFailed ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <RefreshCw className="w-4 h-4" />
                            )}
                        </Button>
                    </div>
                    {loadingFailed ? (
                        <SectionLoader size="lg" padding="lg" />
                    ) : failedQueries.length === 0 ? (
                        <Card className="p-8 text-center bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                                <Sparkles className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                                {t(
                                    'knowledgehub.analytics.noFailedQueries',
                                    'No failed queries'
                                )}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.analytics.allQueriesSucceeded',
                                    'All queries returned results successfully.'
                                )}
                            </p>
                        </Card>
                    ) : (
                        <Card
                            padding="none"
                            className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 overflow-hidden"
                        >
                            <Table
                                columns={
                                    [
                                        {
                                            key: 'query',
                                            header: t(
                                                'knowledgehub.analytics.queryLabel',
                                                'Query'
                                            ),
                                            render: (fq: FailedQuery) => (
                                                <span className="text-slate-900 dark:text-slate-100 max-w-[300px] truncate block">
                                                    {fq.query}
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'resultcount',
                                            header: t(
                                                'knowledgehub.analytics.results',
                                                'Results'
                                            ),
                                            render: (fq: FailedQuery) => (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                                                    {fq.resultcount} results
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'timestamp',
                                            header: t(
                                                'knowledgehub.analytics.timestamp',
                                                'Timestamp'
                                            ),
                                            render: (fq: FailedQuery) => (
                                                <span className="text-xs text-slate-500">
                                                    {formatDate(fq.timestamp)}
                                                </span>
                                            ),
                                        },
                                        {
                                            key: 'sessionid',
                                            header: t(
                                                'knowledgehub.analytics.session',
                                                'Session'
                                            ),
                                            render: (fq: FailedQuery) => (
                                                <span className="text-xs text-slate-500 font-mono truncate max-w-[120px] block">
                                                    {fq.sessionid || '-'}
                                                </span>
                                            ),
                                        },
                                    ] as Column<FailedQuery>[]
                                }
                                data={failedQueries}
                                keyField="timestamp"
                                size="sm"
                                variant="default"
                                mobileCardRender={({ item }) => (
                                    <MobileListCard
                                        id={
                                            item.query.length > 40
                                                ? `${item.query.slice(0, 40)}...`
                                                : item.query
                                        }
                                        subtitle={formatDate(item.timestamp)}
                                        statusBadge={
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                                                {item.resultcount} results
                                            </span>
                                        }
                                        infoItems={
                                            item.sessionid
                                                ? [
                                                      {
                                                          label: 'Session',
                                                          value:
                                                              item.sessionid.slice(
                                                                  0,
                                                                  8
                                                              ) + '...',
                                                      },
                                                  ]
                                                : undefined
                                        }
                                    />
                                )}
                            />
                        </Card>
                    )}
                </div>
            )}

            {/* Query Cloud Tab */}
            {activeTab === 'cloud' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-end">
                        <Button
                            onClick={loadPopularQueries}
                            disabled={loadingPopular}
                            variant="outline"
                            size="sm"
                        >
                            {loadingPopular ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <RefreshCw className="w-4 h-4" />
                            )}
                        </Button>
                    </div>
                    {loadingPopular ? (
                        <SectionLoader size="lg" padding="lg" />
                    ) : wordCloudItems.length === 0 ? (
                        <Card className="p-8 text-center bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                            <Cloud className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.analytics.noDataForCloud',
                                    'No query data available for word cloud'
                                )}
                            </p>
                        </Card>
                    ) : (
                        <Card className="p-8 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                            <div className="flex flex-wrap items-center justify-center gap-3 min-h-[200px]">
                                {wordCloudItems.map((item, idx) => {
                                    const colors = [
                                        'text-primary-600 dark:text-primary-400',
                                        'text-emerald-600 dark:text-emerald-400',
                                        'text-violet-600 dark:text-violet-400',
                                        'text-amber-600 dark:text-amber-400',
                                        'text-rose-600 dark:text-rose-400',
                                        'text-sky-600 dark:text-sky-400',
                                    ]
                                    return (
                                        <span
                                            key={idx}
                                            className={`font-medium hover:opacity-70 cursor-default transition-opacity ${colors[idx % colors.length]}`}
                                            style={{
                                                fontSize: `${item.size}px`,
                                            }}
                                            title={`${item.text}: ${item.count} queries`}
                                        >
                                            {item.text}
                                        </span>
                                    )
                                })}
                            </div>
                        </Card>
                    )}
                </div>
            )}

            {/* Chat History Tab */}
            {activeTab === 'history' && (
                <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <Input
                            placeholder={t(
                                'knowledgehub.analytics.filterBySession',
                                'Filter by session ID...'
                            )}
                            value={sessionFilter}
                            onChange={(e) => setSessionFilter(e.target.value)}
                            size="sm"
                            className="w-full sm:w-64"
                        />
                        <Button
                            onClick={loadChatHistory}
                            disabled={loadingHistory}
                            variant="outline"
                            size="sm"
                        >
                            {loadingHistory ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <RefreshCw className="w-4 h-4" />
                            )}
                        </Button>
                    </div>

                    {loadingHistory ? (
                        <SectionLoader size="lg" padding="lg" />
                    ) : chatHistory.length === 0 ? (
                        <Card className="p-8 text-center bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                            <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                                {t(
                                    'knowledgehub.analytics.noChatHistory',
                                    'No chat history'
                                )}
                            </h3>
                            <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                                {t(
                                    'knowledgehub.analytics.chatWillAppear',
                                    'Chat conversations will appear here once users start interacting.'
                                )}
                            </p>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            {chatHistory.map((item) => {
                                const isExpanded = expandedIds.has(item.id)
                                return (
                                    <Card
                                        key={item.id}
                                        className="p-4 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:shadow-lg dark:hover:shadow-slate-900/50 hover:border-primary-200 dark:hover:border-primary-700/50 transition-all cursor-pointer"
                                        onClick={() => toggleExpanded(item.id)}
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                    <User className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                                    <span className="text-sm text-slate-500 dark:text-slate-400 truncate font-mono">
                                                        {item.sessionid}
                                                    </span>
                                                    <span className="text-sm text-slate-300 dark:text-slate-600">
                                                        |
                                                    </span>
                                                    <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                                        {formatDate(
                                                            item.createdat
                                                        )}
                                                    </span>
                                                    {getFeedbackIcon(
                                                        item.feedback
                                                    )}
                                                </div>

                                                <div className="mb-2">
                                                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                        {t(
                                                            'knowledgehub.analytics.queryLabel',
                                                            'Query'
                                                        )}
                                                    </span>
                                                    <p className="text-slate-900 dark:text-slate-100 mt-1">
                                                        {item.query}
                                                    </p>
                                                </div>

                                                {isExpanded && (
                                                    <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                            {t(
                                                                'knowledgehub.analytics.responseLabel',
                                                                'Response'
                                                            )}
                                                        </span>
                                                        <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap mt-2">
                                                            {item.response}
                                                        </p>

                                                        {item.feedbackcomment && (
                                                            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                                                                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                    {t(
                                                                        'knowledgehub.analytics.feedbackComment',
                                                                        'Feedback Comment'
                                                                    )}
                                                                </span>
                                                                <p className="text-slate-600 dark:text-slate-400 mt-2">
                                                                    {
                                                                        item.feedbackcomment
                                                                    }
                                                                </p>
                                                            </div>
                                                        )}

                                                        {item.sourceunitids &&
                                                            item.sourceunitids
                                                                .length > 0 && (
                                                                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                                                                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                                        {t(
                                                                            'knowledgehub.analytics.sourceUnits',
                                                                            'Source Units'
                                                                        )}
                                                                    </span>
                                                                    <div className="flex flex-wrap gap-2 mt-2">
                                                                        {item.sourceunitids.map(
                                                                            (
                                                                                id
                                                                            ) => (
                                                                                <span
                                                                                    key={
                                                                                        id
                                                                                    }
                                                                                    className="px-2.5 py-1 bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 rounded-lg text-xs font-medium"
                                                                                >
                                                                                    #
                                                                                    {
                                                                                        id
                                                                                    }
                                                                                </span>
                                                                            )
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="p-1">
                                                {isExpanded ? (
                                                    <ChevronUp className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                                                ) : (
                                                    <ChevronDown className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                                                )}
                                            </div>
                                        </div>
                                    </Card>
                                )
                            })}

                            {/* Pagination */}
                            <div className="flex items-center justify-center gap-3 pt-6">
                                <Button
                                    onClick={() =>
                                        setHistoryPage((p) =>
                                            Math.max(1, p - 1)
                                        )
                                    }
                                    disabled={historyPage === 1}
                                    variant="outline"
                                    size="sm"
                                >
                                    {t('common.previous', 'Previous')}
                                </Button>
                                <span className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-lg">
                                    {t('common.page', 'Page')} {historyPage}
                                </span>
                                <Button
                                    onClick={() => setHistoryPage((p) => p + 1)}
                                    disabled={chatHistory.length < 50}
                                    variant="outline"
                                    size="sm"
                                >
                                    {t('common.next', 'Next')}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

const AnalyticsPage: React.FC = () => (
    <ErrorBoundary>
        <AnalyticsContent />
    </ErrorBoundary>
)

export default AnalyticsPage
