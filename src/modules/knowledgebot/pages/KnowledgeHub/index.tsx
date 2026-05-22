/**
 * KnowledgeHub Dashboard - Mission Control
 *
 * Information Architecture:
 * 1. Primary Zone - Ask AI (the main action)
 * 2. Status Zone - System health at a glance
 * 3. Insight Zone - Contextual metrics that tell a story
 * 4. Action Zone - Smart suggestions based on state
 * 5. Detail Zone - Progressive disclosure for deep dives
 */
import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
    BookOpen,
    FolderTree,
    Upload,
    MessageSquare,
    TrendingUp,
    Users,
    Clock,
    RefreshCw,
    Brain,
    BarChart3,
    Settings,
    Bell,
    ArrowRight,
    Zap,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Sparkles,
    FileText,
    Mic,
    Video,
    PlusCircle,
    Activity,
    Target,
    Lightbulb,
    Eye,
    CheckCheck,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Tooltip } from '@/components/ui/Tooltip'
import { Button } from '@/components/ui/Button'
import {
    ErrorBoundary,
    QuickAskBar,
    CommandPalette,
    ActivityFeed,
    MobileBottomNav,
    useMobileNav,
    CategoryBreakdown,
} from '@/modules/knowledgebot/components'
import {
    useStatistics,
    useCommandPalette,
    useHealthCheck,
    useCategories,
} from '@/modules/knowledgebot/hooks'
import {
    knowledgeService,
    adminService,
} from '@/modules/knowledgebot/services/knowledgeBotService'
import type { NotificationItem } from '@/modules/knowledgebot/types'
import { encryptForUrl } from '@/hooks/useSecureUrl'

// ============================================================================
// STATUS INDICATOR - Quick system health
// ============================================================================
interface StatusIndicatorProps {
    status: 'healthy' | 'degraded' | 'unhealthy' | 'loading'
    label: string
}

const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status, label }) => {
    const config = {
        healthy: {
            icon: CheckCircle2,
            color: 'text-emerald-500',
            bg: 'bg-emerald-500',
            pulse: false,
        },
        degraded: {
            icon: AlertTriangle,
            color: 'text-amber-500',
            bg: 'bg-amber-500',
            pulse: true,
        },
        unhealthy: {
            icon: XCircle,
            color: 'text-red-500',
            bg: 'bg-red-500',
            pulse: true,
        },
        loading: {
            icon: Activity,
            color: 'text-slate-400',
            bg: 'bg-slate-400',
            pulse: true,
        },
    }
    const { icon: Icon, color, bg, pulse } = config[status]

    return (
        <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
                {pulse && (
                    <span
                        className={`animate-ping absolute inline-flex h-full w-full rounded-full ${bg} opacity-75`}
                    />
                )}
                <span
                    className={`relative inline-flex rounded-full h-2.5 w-2.5 ${bg}`}
                />
            </span>
            <Icon className={`w-4 h-4 ${color}`} />
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {label}
            </span>
        </div>
    )
}

// ============================================================================
// INSIGHT CARD - Metric with context
// ============================================================================
interface InsightCardProps {
    label: string
    value: string | number
    subtext?: string
    icon: React.ReactNode
    trend?: { value: number; label: string }
    status?: 'good' | 'warning' | 'neutral'
    onClick?: () => void
}

const InsightCard: React.FC<InsightCardProps> = ({
    label,
    value,
    subtext,
    icon,
    trend,
    status = 'neutral',
    onClick,
}) => {
    const statusColors = {
        good: 'border-l-emerald-500',
        warning: 'border-l-amber-500',
        neutral: 'border-l-slate-300 dark:border-l-slate-600',
    }

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={!onClick}
            className={`
        group relative w-full text-left p-4 rounded-xl
        bg-white dark:bg-slate-800/70
        border border-slate-200/60 dark:border-slate-700/50
        border-l-4 ${statusColors[status]}
        ${onClick ? 'hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer' : ''}
        transition-all duration-200
      `}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                        {label}
                    </p>
                    <p className="text-2xl font-semibold text-slate-700 dark:text-slate-100 tabular-nums">
                        {typeof value === 'number'
                            ? value.toLocaleString()
                            : value}
                    </p>
                    {subtext && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {subtext}
                        </p>
                    )}
                    {trend && (
                        <div
                            className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend.value >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}
                        >
                            <TrendingUp
                                className={`w-3 h-3 ${trend.value < 0 ? 'rotate-180' : ''}`}
                            />
                            <span>
                                {trend.value >= 0 ? '+' : ''}
                                {trend.value}% {trend.label}
                            </span>
                        </div>
                    )}
                </div>
                <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400">
                    {icon}
                </div>
            </div>
            {onClick && (
                <ArrowRight className="absolute bottom-4 right-4 w-4 h-4 text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
        </button>
    )
}

// ============================================================================
// ACTION CARD - Suggested next steps
// ============================================================================
interface ActionCardProps {
    title: string
    description: string
    icon: React.ReactNode
    iconBg: string
    onClick: () => void
    badge?: string
}

const ActionCard: React.FC<ActionCardProps> = ({
    title,
    description,
    icon,
    iconBg,
    onClick,
    badge,
}) => (
    <button
        type="button"
        onClick={onClick}
        className="group flex items-center gap-4 p-4 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-all duration-200 w-full text-left"
    >
        <div
            className={`p-3 rounded-xl ${iconBg} shadow-xs group-hover:scale-105 transition-transform`}
        >
            {icon}
        </div>
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                    {title}
                </h3>
                {badge && (
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300">
                        {badge}
                    </span>
                )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                {description}
            </p>
        </div>
        <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 group-hover:translate-x-1 transition-all" />
    </button>
)

// ============================================================================
// SOURCE TYPE ICONS
// ============================================================================
const sourceTypeIcon = (type: string) => {
    const icons: Record<string, React.ReactNode> = {
        document: <FileText className="w-4 h-4" />,
        audio: <Mic className="w-4 h-4" />,
        video: <Video className="w-4 h-4" />,
        text: <FileText className="w-4 h-4" />,
    }
    return icons[type?.toLowerCase()] || <FileText className="w-4 h-4" />
}

// ============================================================================
// MAIN DASHBOARD
// ============================================================================
const KnowledgeHubContent: React.FC = () => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { isMobile } = useMobileNav()
    const { isOpen: commandPaletteOpen, close: closeCommandPalette } =
        useCommandPalette()

    // Data fetching
    const {
        data: stats,
        isLoading,
        isError,
        isRefetching,
        refetch,
    } = useStatistics()
    const { data: healthData, isLoading: healthLoading } = useHealthCheck({
        refetchInterval: 60000,
    })
    const { data: categories = [] } = useCategories()
    const categoryNameMap = useMemo(() => {
        const map: Record<string, string> = {}
        categories.forEach((c) => {
            map[c.code] = c.displayname
        })
        return map
    }, [categories])

    const { data: recentUnits = [] } = useQuery({
        queryKey: ['knowledgebot', 'recent-units'],
        queryFn: () =>
            knowledgeService.getKnowledgeUnits(undefined, undefined, 1, 5),
        staleTime: 60_000,
    })

    const queryClient = useQueryClient()
    const { data: notifications = [] } = useQuery({
        queryKey: ['knowledgebot', 'notifications', 'unread'],
        queryFn: () => adminService.getNotifications(true),
        staleTime: 30_000,
    })

    // Notification panel state
    const [isNotifOpen, setIsNotifOpen] = useState(false)
    const notifRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                notifRef.current &&
                !notifRef.current.contains(e.target as Node)
            ) {
                setIsNotifOpen(false)
            }
        }
        if (isNotifOpen)
            document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [isNotifOpen])

    const handleMarkAllRead = useCallback(async () => {
        await adminService.markAllNotificationsRead()
        queryClient.invalidateQueries({
            queryKey: ['knowledgebot', 'notifications', 'unread'],
        })
        setIsNotifOpen(false)
    }, [queryClient])

    const handleMarkRead = useCallback(
        async (notification: NotificationItem) => {
            await adminService.markNotificationRead(notification.id)
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'notifications', 'unread'],
            })
            setIsNotifOpen(false)
            if (
                notification.entitytype === 'knowledgeunit' &&
                notification.categorycode
            ) {
                const queryString = `categorycode=${notification.categorycode}`
                const encrypted = await encryptForUrl(queryString)
                navigate(
                    `/knowledgehub/units?q=${encodeURIComponent(encrypted)}`
                )
            }
        },
        [queryClient, navigate]
    )

    // Computed insights
    const systemStatus = useMemo(() => {
        if (healthLoading) return 'loading'
        if (!healthData) return 'unhealthy'
        return healthData.status as 'healthy' | 'degraded' | 'unhealthy'
    }, [healthData, healthLoading])

    const healthyServices = useMemo(() => {
        if (!healthData?.dependencies) return 0
        return Object.values(healthData.dependencies).filter(
            (d) => (d as { status: string }).status === 'healthy'
        ).length
    }, [healthData])

    const totalServices = healthData?.dependencies
        ? Object.keys(healthData.dependencies).length
        : 0

    const knowledgeCoverage = useMemo(() => {
        if (!stats) return 0
        const verified = stats.totalverified || 0
        const total = stats.totalknowledgeunits || 1
        return Math.round((verified / total) * 100)
    }, [stats])

    const pendingReview = stats?.totalpending ?? 0

    // Smart suggestions based on state
    const smartSuggestions = useMemo(() => {
        const suggestions: ActionCardProps[] = []

        // Always show chat as primary action
        suggestions.push({
            title: t('knowledgehub.actions.askAI', 'Ask AI Assistant'),
            description: t(
                'knowledgehub.actions.askAIDesc',
                'Get instant answers from your knowledge base'
            ),
            icon: <Brain className="w-5 h-5 text-white" />,
            iconBg: 'bg-linear-to-br from-violet-500 to-purple-600',
            onClick: () => navigate('/knowledgehub/chat'),
        })

        // Context-aware suggestions
        if (pendingReview > 0) {
            suggestions.push({
                title: t(
                    'knowledgehub.actions.reviewPending',
                    'Review Pending Content'
                ),
                description: t(
                    'knowledgehub.actions.reviewPendingDesc',
                    '{{count}} items awaiting verification',
                    { count: pendingReview }
                ),
                icon: <Eye className="w-5 h-5 text-white" />,
                iconBg: 'bg-linear-to-br from-amber-500 to-orange-600',
                onClick: () => navigate('/knowledgehub/units?status=pending'),
                badge: String(pendingReview),
            })
        }

        if ((stats?.totalknowledgeunits ?? 0) < 10) {
            suggestions.push({
                title: t('knowledgehub.actions.addContent', 'Add More Content'),
                description: t(
                    'knowledgehub.actions.addContentDesc',
                    'Upload documents, audio, or video'
                ),
                icon: <PlusCircle className="w-5 h-5 text-white" />,
                iconBg: 'bg-linear-to-br from-emerald-500 to-teal-600',
                onClick: () => navigate('/knowledgehub/upload'),
            })
        }

        suggestions.push({
            title: t('knowledgehub.actions.viewAnalytics', 'View Analytics'),
            description: t(
                'knowledgehub.actions.viewAnalyticsDesc',
                'Understand usage patterns and insights'
            ),
            icon: <BarChart3 className="w-5 h-5 text-white" />,
            iconBg: 'bg-linear-to-br from-blue-500 to-indigo-600',
            onClick: () => navigate('/knowledgehub/analytics'),
        })

        return suggestions.slice(0, 4)
    }, [t, navigate, pendingReview, stats?.totalknowledgeunits])

    const handleRefresh = useCallback(() => refetch(), [refetch])

    // Loading skeleton
    if (isLoading) {
        return (
            <div className="space-y-6 animate-pulse">
                <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
                <div className="h-12 bg-slate-200 dark:bg-slate-800 rounded-xl max-w-2xl mx-auto" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div
                            key={i}
                            className="h-32 bg-slate-200 dark:bg-slate-800 rounded-xl"
                        />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div
            className="space-y-6"
            role="main"
            aria-label={t('knowledgehub.title', 'Knowledge Hub Dashboard')}
        >
            {/* ================================================================ */}
            {/* HEADER - Minimal, functional */}
            {/* ================================================================ */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-2xl bg-linear-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/25">
                        <Brain className="w-7 h-7 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            {t('knowledgehub.title', 'Knowledge Hub')}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.subtitle',
                                'AI-powered knowledge management'
                            )}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {/* System Status */}
                    <StatusIndicator
                        status={systemStatus}
                        label={t(
                            `knowledgehub.status.${systemStatus}`,
                            systemStatus === 'healthy'
                                ? 'All systems operational'
                                : systemStatus === 'degraded'
                                  ? 'Partial outage'
                                  : 'System issues'
                        )}
                    />

                    {/* Notifications */}
                    {notifications.length > 0 && (
                        <div className="relative" ref={notifRef}>
                            <Tooltip
                                content={t(
                                    'knowledgehub.notifications',
                                    '{{count}} notifications',
                                    { count: notifications.length }
                                )}
                            >
                                <button
                                    type="button"
                                    onClick={() =>
                                        setIsNotifOpen((prev) => !prev)
                                    }
                                    className="relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                    <Bell className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                                    <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                                        {notifications.length}
                                    </span>
                                </button>
                            </Tooltip>

                            {isNotifOpen && (
                                <div className="absolute right-0 top-full mt-2 w-80 max-h-96 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 flex flex-col overflow-hidden">
                                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                                            {t(
                                                'knowledgehub.notificationsTitle',
                                                'Notifications'
                                            )}
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={handleMarkAllRead}
                                            className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 font-medium"
                                        >
                                            <CheckCheck className="w-3.5 h-3.5" />
                                            {t(
                                                'knowledgehub.markAllRead',
                                                'Mark all read'
                                            )}
                                        </button>
                                    </div>
                                    <div className="overflow-y-auto flex-1">
                                        {notifications.map((n) => (
                                            <button
                                                key={n.id}
                                                type="button"
                                                onClick={() =>
                                                    handleMarkRead(n)
                                                }
                                                className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700/50 last:border-b-0 transition-colors"
                                            >
                                                <div className="flex items-start gap-2">
                                                    <span className="mt-1.5 h-2 w-2 rounded-full bg-violet-500 shrink-0" />
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                            {n.title}
                                                        </p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                                                            {n.message}
                                                        </p>
                                                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                                                            {new Date(
                                                                n.createdat
                                                            ).toLocaleString()}
                                                        </p>
                                                    </div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Refresh */}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefresh}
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

            {/* ================================================================ */}
            {/* PRIMARY ZONE - Ask AI (The main action) */}
            {/* ================================================================ */}
            <section className="relative">
                <div className="absolute inset-0 bg-linear-to-r from-violet-500/10 via-purple-500/10 to-indigo-500/10 dark:from-violet-500/5 dark:via-purple-500/5 dark:to-indigo-500/5 rounded-2xl" />
                <div className="relative p-6 md:p-8">
                    <div className="max-w-2xl mx-auto text-center mb-6">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2 flex items-center justify-center gap-2">
                            <Zap className="w-5 h-5 text-violet-500" />
                            {t(
                                'knowledgehub.askAnything',
                                'Ask anything about your knowledge base'
                            )}
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.askDesc',
                                'Get instant AI-powered answers from {{count}} knowledge units',
                                { count: stats?.totalknowledgeunits ?? 0 }
                            )}
                        </p>
                    </div>
                    <QuickAskBar
                        suggestedQueries={[
                            t(
                                'knowledgehub.suggestions.product',
                                'How do I configure a new product?'
                            ),
                            t(
                                'knowledgehub.suggestions.claims',
                                'What are the claim processing steps?'
                            ),
                            t(
                                'knowledgehub.suggestions.premium',
                                'How does premium calculation work?'
                            ),
                        ]}
                    />
                </div>
            </section>

            {/* ================================================================ */}
            {/* INSIGHT ZONE - Metrics with context */}
            {/* ================================================================ */}
            {isError ? (
                <Card className="p-6 text-center border-red-200 dark:border-red-900/50">
                    <XCircle className="w-8 h-8 text-red-500 mx-auto mb-3" />
                    <p className="text-red-600 dark:text-red-400 font-medium">
                        {t(
                            'knowledgehub.errors.loadFailed',
                            'Failed to load statistics'
                        )}
                    </p>
                    <Button
                        onClick={handleRefresh}
                        variant="outline"
                        size="sm"
                        className="mt-3"
                    >
                        {t('common.tryAgain', 'Try Again')}
                    </Button>
                </Card>
            ) : (
                <section aria-label={t('knowledgehub.metrics', 'Key Metrics')}>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <InsightCard
                            label={t(
                                'knowledgehub.metrics.knowledgeBase',
                                'Knowledge Base'
                            )}
                            value={stats?.totalknowledgeunits ?? 0}
                            subtext={t(
                                'knowledgehub.metrics.knowledgeBaseDesc',
                                '{{categories}} categories',
                                { categories: stats?.totalcategories ?? 0 }
                            )}
                            icon={<BookOpen className="w-5 h-5" />}
                            status={
                                knowledgeCoverage >= 80
                                    ? 'good'
                                    : knowledgeCoverage >= 50
                                      ? 'warning'
                                      : 'neutral'
                            }
                            onClick={() => navigate('/knowledgehub/units')}
                        />
                        <InsightCard
                            label={t(
                                'knowledgehub.metrics.aiPerformance',
                                'AI Performance'
                            )}
                            value={`${stats?.averageresponsetimems ? Math.round(stats.averageresponsetimems) : 0}ms`}
                            subtext={t(
                                'knowledgehub.metrics.avgResponse',
                                'Avg response time'
                            )}
                            icon={<Clock className="w-5 h-5" />}
                            status={
                                (stats?.averageresponsetimems ?? 0) < 500
                                    ? 'good'
                                    : (stats?.averageresponsetimems ?? 0) < 1000
                                      ? 'warning'
                                      : 'neutral'
                            }
                        />
                        <InsightCard
                            label={t(
                                'knowledgehub.metrics.engagement',
                                'Engagement'
                            )}
                            value={stats?.totalqueries ?? 0}
                            subtext={t(
                                'knowledgehub.metrics.totalQueries',
                                'Total queries'
                            )}
                            icon={<MessageSquare className="w-5 h-5" />}
                            trend={{
                                value: 12,
                                label: t(
                                    'knowledgehub.metrics.thisWeek',
                                    'this week'
                                ),
                            }}
                            onClick={() => navigate('/knowledgehub/analytics')}
                        />
                        <InsightCard
                            label={t(
                                'knowledgehub.metrics.satisfaction',
                                'Satisfaction'
                            )}
                            value={`${stats?.helpfulresponserate ? Math.round(stats.helpfulresponserate * 100) : 0}%`}
                            subtext={t(
                                'knowledgehub.metrics.helpfulRate',
                                'Helpful responses'
                            )}
                            icon={<Sparkles className="w-5 h-5" />}
                            status={
                                (stats?.helpfulresponserate ?? 0) >= 0.8
                                    ? 'good'
                                    : (stats?.helpfulresponserate ?? 0) >= 0.5
                                      ? 'warning'
                                      : 'neutral'
                            }
                        />
                    </div>
                </section>
            )}

            {/* ================================================================ */}
            {/* ACTION ZONE - Smart suggestions */}
            {/* ================================================================ */}
            <section
                aria-label={t('knowledgehub.actions', 'Suggested Actions')}
            >
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <Target className="w-4 h-4 text-violet-500" />
                        {t(
                            'knowledgehub.suggestedActions',
                            'Suggested Actions'
                        )}
                    </h2>
                    <button
                        type="button"
                        onClick={() => navigate('/knowledgehub/admin')}
                        className="text-sm text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors flex items-center gap-1"
                    >
                        {t('knowledgehub.allActions', 'All actions')}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                    {smartSuggestions.map((action) => (
                        <ActionCard key={action.title} {...action} />
                    ))}
                </div>
            </section>

            {/* ================================================================ */}
            {/* DETAIL ZONE - Progressive disclosure */}
            {/* ================================================================ */}
            <div className="grid lg:grid-cols-5 gap-6">
                {/* Category Distribution - Takes 3 cols */}
                {stats?.unitsbycategory &&
                    Object.keys(stats.unitsbycategory).length > 0 && (
                        <Card className="lg:col-span-3 p-5">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                    <FolderTree className="w-4 h-4 text-emerald-500" />
                                    {t(
                                        'knowledgehub.categoryDistribution',
                                        'Content Distribution'
                                    )}
                                </h2>
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate('/knowledgehub/categories')
                                    }
                                    className="text-xs text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                                >
                                    {t(
                                        'knowledgehub.manageCategories',
                                        'Manage'
                                    )}
                                </button>
                            </div>
                            <CategoryBreakdown
                                data={stats.unitsbycategory}
                                total={stats.totalknowledgeunits || 1}
                                onCategoryClick={async (cat) => {
                                    const encrypted = await encryptForUrl(
                                        `categorycode=${cat}`
                                    )
                                    navigate(
                                        `/knowledgehub/units?q=${encodeURIComponent(encrypted)}`
                                    )
                                }}
                                nameMap={categoryNameMap}
                            />
                        </Card>
                    )}

                {/* Quick Stats - Takes 2 cols */}
                <div className="lg:col-span-2 space-y-4">
                    {/* System Health Mini */}
                    <Card className="p-4">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                <Activity className="w-4 h-4 text-sky-500" />
                                {t(
                                    'knowledgehub.systemHealth',
                                    'System Health'
                                )}
                            </h3>
                            <span
                                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                    systemStatus === 'healthy'
                                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                                        : systemStatus === 'degraded'
                                          ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
                                          : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'
                                }`}
                            >
                                {healthyServices}/{totalServices}{' '}
                                {t('knowledgehub.servicesOnline', 'online')}
                            </span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-700/50">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                    systemStatus === 'healthy'
                                        ? 'bg-emerald-500'
                                        : systemStatus === 'degraded'
                                          ? 'bg-amber-500'
                                          : 'bg-red-500'
                                }`}
                                style={{
                                    width: `${totalServices > 0 ? (healthyServices / totalServices) * 100 : 0}%`,
                                }}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    '/knowledgehub/admin#system-health-section'
                                )
                            }
                            className="mt-3 text-xs text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors flex items-center gap-1"
                        >
                            {t('knowledgehub.viewDetails', 'View details')}
                            <ArrowRight className="w-3 h-3" />
                        </button>
                    </Card>

                    {/* Chat Sessions */}
                    <Card className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                                <Users className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-2xl font-semibold text-slate-700 dark:text-slate-100 tabular-nums">
                                    {(
                                        stats?.totalchatsessions ?? 0
                                    ).toLocaleString()}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t(
                                        'knowledgehub.totalSessions',
                                        'Total chat sessions'
                                    )}
                                </p>
                            </div>
                        </div>
                    </Card>

                    {/* Quick Links */}
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => navigate('/knowledgehub/upload')}
                            className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-medium text-slate-700 dark:text-slate-300"
                        >
                            <Upload className="w-4 h-4 text-amber-500" />
                            {t('knowledgehub.upload', 'Upload')}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/knowledgehub/admin')}
                            className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-medium text-slate-700 dark:text-slate-300"
                        >
                            <Settings className="w-4 h-4 text-slate-500" />
                            {t('knowledgehub.settings', 'Settings')}
                        </button>
                    </div>
                </div>
            </div>

            {/* ================================================================ */}
            {/* ACTIVITY + RECENT - Bottom row */}
            {/* ================================================================ */}
            <div className="grid md:grid-cols-2 gap-6">
                {/* Activity Feed */}
                <ActivityFeed
                    maxItems={6}
                    pollingInterval={30000}
                    onActivityClick={(activity) => {
                        if (activity.type === 'upload')
                            navigate('/knowledgehub/admin')
                    }}
                />

                {/* Recent Knowledge Units */}
                <Card className="p-5">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                            <Lightbulb className="w-4 h-4 text-violet-500" />
                            {t('knowledgehub.recentContent', 'Recent Content')}
                        </h2>
                        <button
                            type="button"
                            onClick={() => navigate('/knowledgehub/units')}
                            className="text-xs text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                        >
                            {t('knowledgehub.viewAll', 'View all')}
                        </button>
                    </div>

                    {recentUnits.length === 0 ? (
                        <div className="py-8 text-center">
                            <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t('knowledgehub.noContent', 'No content yet')}
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => navigate('/knowledgehub/upload')}
                                icon={<PlusCircle className="w-4 h-4" />}
                                className="mt-3"
                            >
                                {t(
                                    'knowledgehub.addFirst',
                                    'Add your first content'
                                )}
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {recentUnits.slice(0, 5).map((unit) => (
                                <button
                                    key={unit.id}
                                    type="button"
                                    onClick={async () => {
                                        const enc = await encryptForUrl(unit.id)
                                        navigate(
                                            `/knowledgehub/units/${encodeURIComponent(enc)}`
                                        )
                                    }}
                                    className="flex items-center gap-3 p-3 rounded-xl w-full text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
                                >
                                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400">
                                        {sourceTypeIcon(unit.sourcetype)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                                            {unit.title}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {unit.sourcetype} · {unit.status}
                                        </p>
                                    </div>
                                    <ArrowRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </button>
                            ))}
                        </div>
                    )}
                </Card>
            </div>

            {/* Command Palette */}
            <CommandPalette
                isOpen={commandPaletteOpen}
                onClose={closeCommandPalette}
                recentUnits={recentUnits}
            />

            {/* Mobile Bottom Navigation */}
            {isMobile && (
                <MobileBottomNav
                    onUploadClick={() => navigate('/knowledgehub/upload')}
                />
            )}
        </div>
    )
}

export const KnowledgeHub: React.FC = () => (
    <ErrorBoundary>
        <KnowledgeHubContent />
    </ErrorBoundary>
)

export default KnowledgeHub
