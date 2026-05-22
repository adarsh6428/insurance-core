/**
 * Metrics Dashboard Page - Real-time system performance monitoring
 * Features: Auto-refresh, animated counters, latency visualization, cache efficiency gauge
 * UI: Neural Atlas design system with distinctive typography, micro-interactions, dark mode
 */
import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery } from '@tanstack/react-query'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import {
    Activity,
    Cpu,
    Database,
    Search,
    MessageSquare,
    Shield,
    RefreshCw,
    Timer,
    Zap,
    BarChart3,
    Clock,
    Layers,
    TrendingUp,
    CircleDot,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Tooltip } from '@/components/ui/Tooltip'
import { Button } from '@/components/ui/Button'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { ErrorBoundary } from '@/modules/knowledgebot/components'
import { knowledgeService } from '../../services/knowledgeBotService'
import type { MetricsSummary, LatencySummary } from '../../types'

// Animated counter hook for dramatic number transitions
const useAnimatedCounter = (target: number, duration = 800) => {
    const [count, setCount] = useState(0)
    const prevTarget = useRef(target)

    useEffect(() => {
        if (target === prevTarget.current && count === target) return

        const start = count
        const diff = target - start
        const startTime = performance.now()

        const animate = (currentTime: number) => {
            const elapsed = currentTime - startTime
            const progress = Math.min(elapsed / duration, 1)
            // Ease out cubic for smooth deceleration
            const eased = 1 - Math.pow(1 - progress, 3)
            setCount(Math.round(start + diff * eased))

            if (progress < 1) requestAnimationFrame(animate)
        }

        requestAnimationFrame(animate)
        prevTarget.current = target
    }, [target, duration, count])

    return count
}

// Format uptime with structured time segments
const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / 86400)
    const h = Math.floor((seconds % 86400) / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return { days: d, hours: h, minutes: m, seconds: s }
}

const COUNTER_CARDS = [
    {
        key: 'embedding_requests_total',
        label: 'knowledgehub.metrics.embeddingRequests',
        fallback: 'Embeddings',
        icon: Cpu,
        color: 'primary',
    },
    {
        key: 'embedding_cache_hits_total',
        label: 'knowledgehub.metrics.cacheHits',
        fallback: 'Cache Hits',
        icon: Database,
        color: 'emerald',
    },
    {
        key: 'embedding_cache_misses_total',
        label: 'knowledgehub.metrics.cacheMisses',
        fallback: 'Cache Misses',
        icon: Database,
        color: 'amber',
    },
    {
        key: 'search_requests_total',
        label: 'knowledgehub.metrics.searchRequests',
        fallback: 'Searches',
        icon: Search,
        color: 'violet',
    },
    {
        key: 'chat_requests_total',
        label: 'knowledgehub.metrics.chatRequests',
        fallback: 'Chat',
        icon: MessageSquare,
        color: 'sky',
    },
    {
        key: 'rate_limit_exceeded_total',
        label: 'knowledgehub.metrics.rateLimits',
        fallback: 'Rate Limits',
        icon: Shield,
        color: 'rose',
    },
    {
        key: 'retry_attempts_total',
        label: 'knowledgehub.metrics.retryAttempts',
        fallback: 'Retries',
        icon: RefreshCw,
        color: 'orange',
    },
    {
        key: 'chunks_created_total',
        label: 'knowledgehub.metrics.chunksCreated',
        fallback: 'Chunks',
        icon: Layers,
        color: 'teal',
    },
] as const

const LATENCY_PANELS = [
    {
        key: 'embedding_latency_ms',
        label: 'knowledgehub.metrics.embeddingLatency',
        fallback: 'Embedding',
        icon: Cpu,
        color: 'primary',
    },
    {
        key: 'search_latency_ms',
        label: 'knowledgehub.metrics.searchLatency',
        fallback: 'Search',
        icon: Search,
        color: 'violet',
    },
    {
        key: 'chat_latency_ms',
        label: 'knowledgehub.metrics.chatLatency',
        fallback: 'Chat',
        icon: MessageSquare,
        color: 'sky',
    },
    {
        key: 'reranking_latency_ms',
        label: 'knowledgehub.metrics.rerankingLatency',
        fallback: 'Re-ranking',
        icon: TrendingUp,
        color: 'emerald',
    },
] as const

// Color palette with refined tones and gradients
const colorMap: Record<
    string,
    {
        bg: string
        light: string
        text: string
        bar: string
        gradient: string
        ring: string
    }
> = {
    primary: {
        bg: 'bg-primary-500',
        light: 'bg-primary-50 dark:bg-primary-950/40',
        text: 'text-primary-600 dark:text-primary-400',
        bar: 'bg-linear-to-r from-primary-400 to-primary-600',
        gradient: 'from-primary-500/10 to-primary-600/5',
        ring: 'ring-primary-200 dark:ring-primary-800/50',
    },
    emerald: {
        bg: 'bg-emerald-500',
        light: 'bg-emerald-50 dark:bg-emerald-950/40',
        text: 'text-emerald-600 dark:text-emerald-400',
        bar: 'bg-linear-to-r from-emerald-400 to-emerald-600',
        gradient: 'from-emerald-500/10 to-emerald-600/5',
        ring: 'ring-emerald-200 dark:ring-emerald-800/50',
    },
    violet: {
        bg: 'bg-violet-500',
        light: 'bg-violet-50 dark:bg-violet-950/40',
        text: 'text-violet-600 dark:text-violet-400',
        bar: 'bg-linear-to-r from-violet-400 to-violet-600',
        gradient: 'from-violet-500/10 to-violet-600/5',
        ring: 'ring-violet-200 dark:ring-violet-800/50',
    },
    amber: {
        bg: 'bg-amber-500',
        light: 'bg-amber-50 dark:bg-amber-950/40',
        text: 'text-amber-600 dark:text-amber-400',
        bar: 'bg-linear-to-r from-amber-400 to-amber-600',
        gradient: 'from-amber-500/10 to-amber-600/5',
        ring: 'ring-amber-200 dark:ring-amber-800/50',
    },
    rose: {
        bg: 'bg-rose-500',
        light: 'bg-rose-50 dark:bg-rose-950/40',
        text: 'text-rose-600 dark:text-rose-400',
        bar: 'bg-linear-to-r from-rose-400 to-rose-600',
        gradient: 'from-rose-500/10 to-rose-600/5',
        ring: 'ring-rose-200 dark:ring-rose-800/50',
    },
    sky: {
        bg: 'bg-sky-500',
        light: 'bg-sky-50 dark:bg-sky-950/40',
        text: 'text-sky-600 dark:text-sky-400',
        bar: 'bg-linear-to-r from-sky-400 to-sky-600',
        gradient: 'from-sky-500/10 to-sky-600/5',
        ring: 'ring-sky-200 dark:ring-sky-800/50',
    },
    orange: {
        bg: 'bg-orange-500',
        light: 'bg-orange-50 dark:bg-orange-950/40',
        text: 'text-orange-600 dark:text-orange-400',
        bar: 'bg-linear-to-r from-orange-400 to-orange-600',
        gradient: 'from-orange-500/10 to-orange-600/5',
        ring: 'ring-orange-200 dark:ring-orange-800/50',
    },
    teal: {
        bg: 'bg-teal-500',
        light: 'bg-teal-50 dark:bg-teal-950/40',
        text: 'text-teal-600 dark:text-teal-400',
        bar: 'bg-linear-to-r from-teal-400 to-teal-600',
        gradient: 'from-teal-500/10 to-teal-600/5',
        ring: 'ring-teal-200 dark:ring-teal-800/50',
    },
}

// Skeleton loader for smooth loading states
const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
    <div
        className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded ${className}`}
    />
)

// Uptime display component with animated segments
const UptimeDisplay: React.FC<{ seconds: number }> = ({ seconds }) => {
    const { t } = useTranslation()
    const time = formatUptime(seconds)

    const TimeSegment: React.FC<{ value: number; label: string }> = ({
        value,
        label,
    }) => (
        <div className="flex flex-col items-center">
            <span className="text-2xl sm:text-3xl font-semibold text-slate-700 dark:text-slate-100 tabular-nums">
                {String(value).padStart(2, '0')}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
                {label}
            </span>
        </div>
    )

    const Separator = () => (
        <span className="text-xl font-light text-slate-300 dark:text-slate-600 mx-1">
            :
        </span>
    )

    return (
        <div className="flex items-center gap-1">
            {time.days > 0 && (
                <>
                    <TimeSegment
                        value={time.days}
                        label={t('common.days', 'd')}
                    />
                    <Separator />
                </>
            )}
            <TimeSegment value={time.hours} label={t('common.hours', 'h')} />
            <Separator />
            <TimeSegment
                value={time.minutes}
                label={t('common.minutes', 'm')}
            />
            <Separator />
            <TimeSegment
                value={time.seconds}
                label={t('common.seconds', 's')}
            />
        </div>
    )
}

// Counter card with animated value
// Generate mock sparkline data for demo (simulated trend)
const generateSparklineData = (
    currentValue: number,
    points: number = 7
): Array<{ value: number }> => {
    // Create a realistic trend that ends at current value
    const data: Array<{ value: number }> = []
    const variance = Math.max(currentValue * 0.3, 10)

    for (let i = 0; i < points - 1; i++) {
        // Generate values with some variance, trending upward
        const progress = i / (points - 1)
        const baseValue = currentValue * (0.5 + progress * 0.5)
        const randomVariance = (Math.random() - 0.5) * variance
        data.push({
            value: Math.max(0, Math.round(baseValue + randomVariance)),
        })
    }
    // Last point is actual current value
    data.push({ value: currentValue })

    return data
}

// Mini sparkline component for counter cards
const MiniSparkline: React.FC<{
    data: Array<{ value: number }>
    color: string
}> = ({ data, color }) => {
    const strokeColor =
        color === 'primary'
            ? '#8b5cf6'
            : color === 'emerald'
              ? '#10b981'
              : color === 'violet'
                ? '#8b5cf6'
                : color === 'amber'
                  ? '#f59e0b'
                  : color === 'rose'
                    ? '#f43f5e'
                    : color === 'sky'
                      ? '#0ea5e9'
                      : color === 'orange'
                        ? '#f97316'
                        : color === 'teal'
                          ? '#14b8a6'
                          : '#8b5cf6'

    return (
        <div className="h-8 w-16">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    data={data}
                    margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                >
                    <defs>
                        <linearGradient
                            id={`sparkGradient-${color}`}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor={strokeColor}
                                stopOpacity={0.3}
                            />
                            <stop
                                offset="100%"
                                stopColor={strokeColor}
                                stopOpacity={0}
                            />
                        </linearGradient>
                    </defs>
                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke={strokeColor}
                        strokeWidth={1.5}
                        fill={`url(#sparkGradient-${color})`}
                        dot={false}
                        isAnimationActive={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    )
}

const CounterCard: React.FC<{
    label: string
    value: number
    icon: React.ElementType
    color: string
    index: number
}> = ({ label, value, icon: Icon, color, index }) => {
    const animatedValue = useAnimatedCounter(value)
    const scheme = colorMap[color]
    const sparklineData = useMemo(() => generateSparklineData(value), [value])

    return (
        <div
            className={`
        group relative overflow-hidden p-4 rounded-xl
        bg-linear-to-br ${scheme.gradient}
        border border-slate-200/60 dark:border-slate-700/60
        hover:border-slate-300 dark:hover:border-slate-600
        hover:shadow-lg hover:shadow-slate-200/50 dark:hover:shadow-slate-900/50
        transition-all duration-300 ease-out
      `}
            style={{ animationDelay: `${index * 50}ms` }}
        >
            {/* Subtle hover glow */}
            <div
                className={`
        absolute inset-0 opacity-0 group-hover:opacity-100
        bg-linear-to-br ${scheme.gradient}
        transition-opacity duration-300
      `}
            />

            <div className="relative flex items-center gap-3">
                <div
                    className={`
          p-2.5 rounded-xl ${scheme.light}
          ring-1 ${scheme.ring}
          group-hover:scale-110 transition-transform duration-300
        `}
                >
                    <Icon className={`w-4 h-4 ${scheme.text}`} />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                        {label}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xl font-semibold text-slate-700 dark:text-slate-100 tabular-nums">
                            {animatedValue.toLocaleString()}
                        </p>
                        <MiniSparkline data={sparklineData} color={color} />
                    </div>
                </div>
            </div>
        </div>
    )
}

// Latency bar with gradient fill and smooth animation
const LatencyBar: React.FC<{
    label: string
    value: number
    max: number
    color: string
    isHighlighted?: boolean
}> = ({ label, value, max, color, isHighlighted }) => {
    const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
    const scheme = colorMap[color]

    return (
        <div className="flex items-center gap-3 group">
            <span
                className={`
        text-xs font-semibold w-8
        ${isHighlighted ? scheme.text : 'text-slate-400 dark:text-slate-500'}
        group-hover:${scheme.text} transition-colors
      `}
            >
                {label}
            </span>
            <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full ${scheme.bar} transition-all duration-700 ease-out`}
                    style={{ width: `${pct}%` }}
                />
            </div>
            <span
                className={`
        text-xs font-mono font-medium w-14 text-right tabular-nums
        ${isHighlighted ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}
      `}
            >
                {value.toLocaleString()}ms
            </span>
        </div>
    )
}

// Cache hit rate gauge with circular visualization
const CacheHitGauge: React.FC<{ rate: number }> = ({ rate }) => {
    const { t } = useTranslation()
    const circumference = 2 * Math.PI * 40
    const strokeDashoffset = circumference - (rate / 100) * circumference

    const getHealthColor = (r: number) => {
        if (r >= 80)
            return {
                stroke: 'stroke-emerald-500',
                text: 'text-emerald-600 dark:text-emerald-400',
                label: t('knowledgehub.metrics.excellent', 'Excellent'),
            }
        if (r >= 60)
            return {
                stroke: 'stroke-amber-500',
                text: 'text-amber-600 dark:text-amber-400',
                label: t('knowledgehub.metrics.good', 'Good'),
            }
        return {
            stroke: 'stroke-rose-500',
            text: 'text-rose-600 dark:text-rose-400',
            label: t('knowledgehub.metrics.needsWork', 'Needs Improvement'),
        }
    }

    const health = getHealthColor(rate)

    return (
        <div className="flex items-center gap-6">
            <div className="relative w-24 h-24">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    {/* Background circle */}
                    <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        className="stroke-slate-200 dark:stroke-slate-700"
                        strokeWidth="8"
                    />
                    {/* Progress circle */}
                    <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        className={`${health.stroke} transition-all duration-1000 ease-out`}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                    />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xl font-semibold text-slate-700 dark:text-slate-100">
                        {rate}%
                    </span>
                </div>
            </div>
            <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    {t('knowledgehub.metrics.cacheHitRate', 'Cache Hit Rate')}
                </p>
                <p className={`text-sm font-semibold ${health.text}`}>
                    {health.label}
                </p>
            </div>
        </div>
    )
}

const MetricsContent: React.FC = () => {
    const { t } = useTranslation()
    const [autoRefresh, setAutoRefresh] = useState(true)

    const {
        data: metrics,
        isLoading,
        isRefetching,
        refetch,
    } = useQuery<MetricsSummary>({
        queryKey: ['knowledgebot-metrics'],
        queryFn: () => knowledgeService.getMetrics() as Promise<MetricsSummary>,
        refetchInterval: autoRefresh ? 30_000 : false,
        staleTime: 10_000,
        refetchOnWindowFocus: true,
        retry: 1,
    })

    const cacheHitRate = useMemo(() => {
        if (!metrics) return 0
        return metrics.derivedMetrics?.['embedding_cache_hit_rate'] ?? 0
    }, [metrics])

    // Skeleton loading state
    if (isLoading) {
        return (
            <div className="space-y-6">
                <Breadcrumb className="mb-2" />
                <Skeleton className="h-32 rounded-2xl" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Skeleton className="h-28 rounded-xl" />
                    <Skeleton className="h-28 rounded-xl" />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 rounded-xl" />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <Breadcrumb className="mb-2" />

            {/* Header with live indicator */}
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-6 shadow-xl">
                {/* Grid pattern overlay */}
                <div
                    className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                    }}
                />

                {/* Gradient orbs */}
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary-500/20 rounded-full blur-3xl" />
                <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-violet-500/20 rounded-full blur-3xl" />

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <div className="p-3 bg-white/5 backdrop-blur-xs rounded-xl ring-1 ring-white/10">
                                <Activity className="w-6 h-6 text-white" />
                            </div>
                            {/* Live pulse indicator */}
                            {autoRefresh && (
                                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                                </span>
                            )}
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold text-white font-display tracking-tight">
                                {t(
                                    'knowledgehub.metrics.title',
                                    'System Metrics'
                                )}
                            </h1>
                            <p className="text-sm text-white/60">
                                {t(
                                    'knowledgehub.metrics.subtitle',
                                    'Real-time performance monitoring'
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Tooltip
                            content={
                                autoRefresh
                                    ? t(
                                          'knowledgehub.metrics.autoRefreshOn',
                                          'Auto-refresh every 30s'
                                      )
                                    : t(
                                          'knowledgehub.metrics.autoRefreshOff',
                                          'Auto-refresh disabled'
                                      )
                            }
                        >
                            <Button
                                variant="glass"
                                size="sm"
                                onClick={() => setAutoRefresh(!autoRefresh)}
                                className={
                                    autoRefresh
                                        ? 'ring-1 ring-emerald-500/50'
                                        : ''
                                }
                                icon={
                                    <CircleDot
                                        className={`w-4 h-4 ${autoRefresh ? 'text-emerald-400' : 'text-slate-400'}`}
                                    />
                                }
                            >
                                {autoRefresh
                                    ? t('common.live', 'Live')
                                    : t('common.paused', 'Paused')}
                            </Button>
                        </Tooltip>
                        <Button
                            variant="glass"
                            size="sm"
                            onClick={() => refetch()}
                            disabled={isRefetching}
                            icon={
                                <RefreshCw
                                    className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`}
                                />
                            }
                        >
                            {t('common.refresh', 'Refresh')}
                        </Button>
                    </div>
                </div>
            </div>

            {!metrics ? (
                <Card className="p-12 text-center bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <Activity className="w-8 h-8 text-slate-400 dark:text-slate-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                        {t(
                            'knowledgehub.metrics.noData',
                            'No metrics available'
                        )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                        {t(
                            'knowledgehub.metrics.noDataDesc',
                            'Metrics will appear once the system starts processing requests.'
                        )}
                    </p>
                </Card>
            ) : (
                <>
                    {/* Uptime + Cache Hit Rate */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Uptime Card */}
                        <Card className="p-5 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl ring-1 ring-slate-200 dark:ring-slate-700">
                                        <Clock className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                                    </div>
                                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                        {t(
                                            'knowledgehub.metrics.uptime',
                                            'System Uptime'
                                        )}
                                    </p>
                                </div>
                            </div>
                            <UptimeDisplay seconds={metrics.uptimeSeconds} />
                        </Card>

                        {/* Cache Hit Rate Card */}
                        <Card className="p-5 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl ring-1 ring-emerald-200 dark:ring-emerald-800/50">
                                    <Zap className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                    {t(
                                        'knowledgehub.metrics.cacheEfficiency',
                                        'Cache Efficiency'
                                    )}
                                </p>
                            </div>
                            <CacheHitGauge rate={cacheHitRate} />
                        </Card>
                    </div>

                    {/* Counter Cards */}
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                {t(
                                    'knowledgehub.metrics.counters',
                                    'Request Counters'
                                )}
                            </h2>
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                {t(
                                    'knowledgehub.metrics.totalRequests',
                                    'Total requests processed'
                                )}
                            </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {COUNTER_CARDS.map((card, index) => (
                                <CounterCard
                                    key={card.key}
                                    label={t(card.label, card.fallback)}
                                    value={metrics.counters?.[card.key] ?? 0}
                                    icon={card.icon}
                                    color={card.color}
                                    index={index}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Latency Panels */}
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <Timer className="w-4 h-4 text-slate-400" />
                            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                {t(
                                    'knowledgehub.metrics.latency',
                                    'Response Latency'
                                )}
                            </h2>
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                {t(
                                    'knowledgehub.metrics.inMilliseconds',
                                    'in milliseconds'
                                )}
                            </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {LATENCY_PANELS.map((panel) => {
                                const latency: LatencySummary | undefined =
                                    metrics.latencies?.[panel.key]
                                const maxVal = latency
                                    ? Math.max(latency.p99, 1)
                                    : 1
                                const scheme = colorMap[panel.color]
                                const Icon = panel.icon

                                return (
                                    <Card
                                        key={panel.key}
                                        className="p-5 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60"
                                    >
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-2.5">
                                                <div
                                                    className={`p-2 ${scheme.light} rounded-lg ring-1 ${scheme.ring}`}
                                                >
                                                    <Icon
                                                        className={`w-4 h-4 ${scheme.text}`}
                                                    />
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                                                        {t(
                                                            panel.label,
                                                            panel.fallback
                                                        )}
                                                    </h3>
                                                    {latency &&
                                                        latency.count > 0 && (
                                                            <p className="text-xs text-slate-400 dark:text-slate-500">
                                                                {latency.count.toLocaleString()}{' '}
                                                                {t(
                                                                    'knowledgehub.metrics.requests',
                                                                    'requests'
                                                                )}
                                                            </p>
                                                        )}
                                                </div>
                                            </div>
                                            {latency && latency.count > 0 && (
                                                <div className="text-right">
                                                    <span
                                                        className={`text-lg font-semibold ${scheme.text}`}
                                                    >
                                                        {latency.avg}
                                                    </span>
                                                    <span className="text-xs text-slate-400 dark:text-slate-500 ml-1">
                                                        {t(
                                                            'knowledgehub.metrics.avgMs',
                                                            'avg ms'
                                                        )}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {latency && latency.count > 0 ? (
                                            <div className="space-y-2.5">
                                                <LatencyBar
                                                    label="p50"
                                                    value={latency.p50}
                                                    max={maxVal}
                                                    color={panel.color}
                                                />
                                                <LatencyBar
                                                    label="p95"
                                                    value={latency.p95}
                                                    max={maxVal}
                                                    color={panel.color}
                                                    isHighlighted
                                                />
                                                <LatencyBar
                                                    label="p99"
                                                    value={latency.p99}
                                                    max={maxVal}
                                                    color={panel.color}
                                                />
                                                <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 dark:border-slate-700/50">
                                                    <div className="flex items-center gap-4">
                                                        <span className="text-xs text-slate-400 dark:text-slate-500">
                                                            <span className="font-medium text-slate-500 dark:text-slate-400">
                                                                Min
                                                            </span>{' '}
                                                            {latency.min}ms
                                                        </span>
                                                        <span className="text-xs text-slate-400 dark:text-slate-500">
                                                            <span className="font-medium text-slate-500 dark:text-slate-400">
                                                                Max
                                                            </span>{' '}
                                                            {latency.max}ms
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="py-6 text-center">
                                                <p className="text-sm text-slate-400 dark:text-slate-500">
                                                    {t(
                                                        'knowledgehub.metrics.noLatencyData',
                                                        'No data collected yet'
                                                    )}
                                                </p>
                                            </div>
                                        )}
                                    </Card>
                                )
                            })}
                        </div>
                    </div>

                    {/* Gauges */}
                    {metrics.gauges &&
                        Object.keys(metrics.gauges).length > 0 && (
                            <div>
                                <div className="flex items-center gap-2 mb-4">
                                    <BarChart3 className="w-4 h-4 text-slate-400" />
                                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        {t(
                                            'knowledgehub.metrics.gauges',
                                            'System Gauges'
                                        )}
                                    </h2>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    {Object.entries(metrics.gauges).map(
                                        ([key, value]) => (
                                            <Card
                                                key={key}
                                                className="p-4 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60"
                                            >
                                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mb-1">
                                                    {key
                                                        .replace(/_/g, ' ')
                                                        .replace(/\b\w/g, (c) =>
                                                            c.toUpperCase()
                                                        )}
                                                </p>
                                                <p className="text-xl font-semibold text-slate-700 dark:text-slate-100 tabular-nums">
                                                    {typeof value === 'number'
                                                        ? value.toLocaleString()
                                                        : String(value)}
                                                </p>
                                            </Card>
                                        )
                                    )}
                                </div>
                            </div>
                        )}

                    {/* Footer with timestamp */}
                    <div className="flex items-center justify-center gap-2 pt-2">
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                            <Clock className="w-3 h-3" />
                            <span>
                                {t(
                                    'knowledgehub.metrics.lastUpdated',
                                    'Last updated'
                                )}
                                :{' '}
                                {new Date(
                                    metrics.timestamp
                                ).toLocaleTimeString()}
                            </span>
                        </div>
                        {autoRefresh && (
                            <>
                                <span className="text-slate-300 dark:text-slate-600">
                                    •
                                </span>
                                <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                    </span>
                                    <span>
                                        {t(
                                            'knowledgehub.metrics.liveUpdates',
                                            'Live updates'
                                        )}
                                    </span>
                                </div>
                            </>
                        )}
                    </div>
                </>
            )}
        </div>
    )
}

export const MetricsPage: React.FC = () => (
    <ErrorBoundary>
        <MetricsContent />
    </ErrorBoundary>
)

export default MetricsPage
