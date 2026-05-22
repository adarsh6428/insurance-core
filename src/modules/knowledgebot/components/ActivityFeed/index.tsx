/**
 * ActivityFeed - Real-time activity stream for dashboard
 * Shows recent queries, uploads, verifications, and other activities
 */
import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery } from '@tanstack/react-query'
import {
    MessageSquare,
    Upload,
    CheckCircle2,
    XCircle,
    Search,
    Sparkles,
    Clock,
    User,
    ChevronRight,
    RefreshCw,
    AlertTriangle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { knowledgeService } from '@/modules/knowledgebot/services/knowledgeBotService'
import { formatDistanceToNow } from 'date-fns'

type ActivityType =
    | 'query'
    | 'upload'
    | 'verification'
    | 'generation'
    | 'search'
    | 'error'

interface Activity {
    id: string
    type: ActivityType
    title: string
    description?: string
    timestamp: Date
    user?: string
    status?: 'success' | 'pending' | 'error'
    metadata?: Record<string, unknown>
}

interface ActivityFeedProps {
    /** Maximum number of activities to show */
    maxItems?: number
    /** Whether to show user names */
    showUsers?: boolean
    /** Callback when activity is clicked */
    onActivityClick?: (activity: Activity) => void
    /** Polling interval in milliseconds (0 to disable) */
    pollingInterval?: number
    className?: string
}

// Activity type configuration
const ACTIVITY_CONFIG: Record<
    ActivityType,
    {
        icon: React.ReactNode
        color: string
        bgColor: string
    }
> = {
    query: {
        icon: <MessageSquare className="w-4 h-4" />,
        color: 'text-blue-600 dark:text-blue-400',
        bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    },
    upload: {
        icon: <Upload className="w-4 h-4" />,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    },
    verification: {
        icon: <CheckCircle2 className="w-4 h-4" />,
        color: 'text-violet-600 dark:text-violet-400',
        bgColor: 'bg-violet-100 dark:bg-violet-900/30',
    },
    generation: {
        icon: <Sparkles className="w-4 h-4" />,
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    },
    search: {
        icon: <Search className="w-4 h-4" />,
        color: 'text-cyan-600 dark:text-cyan-400',
        bgColor: 'bg-cyan-100 dark:bg-cyan-900/30',
    },
    error: {
        icon: <AlertTriangle className="w-4 h-4" />,
        color: 'text-red-600 dark:text-red-400',
        bgColor: 'bg-red-100 dark:bg-red-900/30',
    },
}

// Activity item component
const ActivityItem: React.FC<{
    activity: Activity
    showUser?: boolean
    onClick?: (activity: Activity) => void
}> = ({ activity, showUser, onClick }) => {
    const config = ACTIVITY_CONFIG[activity.type] || ACTIVITY_CONFIG.query
    const timeAgo = formatDistanceToNow(new Date(activity.timestamp), {
        addSuffix: true,
    })

    return (
        <button
            onClick={() => onClick?.(activity)}
            disabled={!onClick}
            className={`w-full flex items-start gap-3 p-3 rounded-xl transition-colors text-left ${
                onClick
                    ? 'hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
                    : 'cursor-default'
            }`}
        >
            {/* Icon */}
            <div
                className={`shrink-0 w-8 h-8 rounded-lg ${config.bgColor} ${config.color} flex items-center justify-center`}
            >
                {config.icon}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                        {activity.title}
                    </span>
                    {activity.status === 'pending' && (
                        <span className="shrink-0 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    )}
                    {activity.status === 'error' && (
                        <XCircle className="shrink-0 w-3.5 h-3.5 text-red-500" />
                    )}
                    {activity.status === 'success' && (
                        <CheckCircle2 className="shrink-0 w-3.5 h-3.5 text-emerald-500" />
                    )}
                </div>

                {activity.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {activity.description}
                    </p>
                )}

                <div className="flex items-center gap-2 mt-1 text-2xs text-slate-400 dark:text-slate-500">
                    <Clock className="w-3 h-3" />
                    <span>{timeAgo}</span>
                    {showUser && activity.user && (
                        <>
                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                            <User className="w-3 h-3" />
                            <span>{activity.user}</span>
                        </>
                    )}
                </div>
            </div>

            {/* Arrow */}
            {onClick && (
                <ChevronRight className="shrink-0 w-4 h-4 text-slate-400 dark:text-slate-600" />
            )}
        </button>
    )
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
    maxItems = 10,
    showUsers = false,
    onActivityClick,
    pollingInterval = 30000,
    className = '',
}) => {
    const { t } = useTranslation()

    // Fetch recent activities
    const {
        data: activities = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ['knowledgebot', 'activities', maxItems],
        queryFn: async () => {
            // Fetch processing queue for upload/processing activities
            const processingQueue = await knowledgeService
                .getProcessingQueue(undefined, 1, maxItems)
                .catch(() => [])

            const combinedActivities: Activity[] = []

            // Convert processing queue to activities
            processingQueue.forEach((item) => {
                const isError = item.status === 'failed'
                const isPending =
                    item.status === 'processing' || item.status === 'queued'
                combinedActivities.push({
                    id: `process-${item.id}`,
                    type: isError ? 'error' : 'upload',
                    title: item.originalfilename || 'Document processing',
                    description: item.status,
                    timestamp: new Date(item.queueddate || Date.now()),
                    status: isError
                        ? 'error'
                        : isPending
                          ? 'pending'
                          : 'success',
                })
            })

            // Sort by timestamp (newest first)
            combinedActivities.sort(
                (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
            )

            return combinedActivities.slice(0, maxItems)
        },
        staleTime: 10_000,
        refetchInterval: pollingInterval > 0 ? pollingInterval : false,
    })

    // Group activities by date
    const groupedActivities = useMemo(() => {
        const groups: { label: string; items: Activity[] }[] = []
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        let currentGroup: { label: string; items: Activity[] } | null = null

        activities.forEach((activity) => {
            const activityDate = new Date(activity.timestamp)
            activityDate.setHours(0, 0, 0, 0)

            let label: string
            if (activityDate.getTime() === today.getTime()) {
                label = t('common.today', 'Today')
            } else if (activityDate.getTime() === yesterday.getTime()) {
                label = t('common.yesterday', 'Yesterday')
            } else {
                label = activityDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                })
            }

            if (!currentGroup || currentGroup.label !== label) {
                currentGroup = { label, items: [] }
                groups.push(currentGroup)
            }
            currentGroup.items.push(activity)
        })

        return groups
    }, [activities, t])

    if (isLoading) {
        return (
            <div
                className={`bg-white dark:bg-slate-800/70 rounded-xl border border-slate-200/60 dark:border-slate-700/50 p-5 ${className}`}
            >
                <div className="flex items-center justify-between mb-4">
                    <div className="h-5 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                </div>
                <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-start gap-3 p-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 animate-pulse" />
                            <div className="flex-1">
                                <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                                <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mt-2" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div
            className={`bg-white dark:bg-slate-800/70 rounded-xl border border-slate-200/60 dark:border-slate-700/50 p-5 ${className}`}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-500" />
                    {t('knowledgehub.activity.title', 'Recent Activity')}
                </h3>
                <Tooltip content={t('common.refresh', 'Refresh')}>
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => refetch()}
                        aria-label={t('common.refresh', 'Refresh')}
                        icon={<RefreshCw className="w-3.5 h-3.5" />}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    />
                </Tooltip>
            </div>

            {/* Activity List */}
            {activities.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-3">
                        <Clock className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('knowledgehub.activity.empty', 'No recent activity')}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        {t(
                            'knowledgehub.activity.emptyHint',
                            'Activities will appear here as you use the Knowledge Hub'
                        )}
                    </p>
                </div>
            ) : (
                <div className="space-y-1">
                    {groupedActivities.map((group) => (
                        <div key={group.label}>
                            <div className="py-1.5">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    {group.label}
                                </span>
                            </div>
                            <div className="space-y-1">
                                {group.items.map((activity) => (
                                    <ActivityItem
                                        key={activity.id}
                                        activity={activity}
                                        showUser={showUsers}
                                        onClick={onActivityClick}
                                    />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default ActivityFeed
