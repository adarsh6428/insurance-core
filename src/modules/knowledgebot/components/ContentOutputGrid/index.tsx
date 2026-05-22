/**
 * ContentOutputGrid - Visual card grid for displaying generated content
 * Replaces table view with a more engaging card-based layout
 */
import React, { useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    BookOpen,
    HelpCircle,
    FileText,
    BarChart3,
    Clock,
    Table2,
    FileBarChart,
    AudioLines,
    Video,
    Eye,
    Trash2,
    RotateCcw,
    Play,
    Download,
    ChevronRight,
    AlertTriangle,
    CheckCircle2,
    Loader2,
    Timer,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import type {
    ContentStudioListItem,
    ContentType,
} from '@/modules/knowledgebot/types'
import { ContentTypeValue } from '@/modules/knowledgebot/types'

interface ContentOutputGridProps {
    /** List of generated content items */
    items: ContentStudioListItem[]
    /** Whether data is loading */
    isLoading?: boolean
    /** Callback when view button is clicked */
    onView?: (item: ContentStudioListItem) => void
    /** Callback when delete button is clicked */
    onDelete?: (item: ContentStudioListItem) => void
    /** Callback when retry button is clicked */
    onRetry?: (item: ContentStudioListItem) => void
    /** Callback when download button is clicked */
    onDownload?: (item: ContentStudioListItem) => void
    /** Callback when play button is clicked (for audio/video) */
    onPlay?: (item: ContentStudioListItem) => void
    /** Set of item IDs currently being retried */
    retryingIds?: Set<number>
    /** Empty state message */
    emptyMessage?: string
    /** Maximum items to show (for preview mode) */
    maxItems?: number
    className?: string
}

// Content type configuration
const CONTENT_TYPE_CONFIG: Record<
    ContentType,
    {
        icon: React.ReactNode
        color: string
        bgColor: string
    }
> = {
    [ContentTypeValue.FLASHCARDS]: {
        icon: <BookOpen className="w-5 h-5" />,
        color: 'text-violet-600 dark:text-violet-400',
        bgColor: 'bg-violet-100 dark:bg-violet-900/30',
    },
    [ContentTypeValue.FAQ]: {
        icon: <HelpCircle className="w-5 h-5" />,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
    },
    [ContentTypeValue.STUDY_GUIDE]: {
        icon: <FileText className="w-5 h-5" />,
        color: 'text-blue-600 dark:text-blue-400',
        bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    },
    [ContentTypeValue.MIND_MAP]: {
        icon: <BarChart3 className="w-5 h-5" />,
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-100 dark:bg-amber-900/30',
    },
    [ContentTypeValue.TIMELINE]: {
        icon: <Clock className="w-5 h-5" />,
        color: 'text-cyan-600 dark:text-cyan-400',
        bgColor: 'bg-cyan-100 dark:bg-cyan-900/30',
    },
    [ContentTypeValue.DATA_TABLE]: {
        icon: <Table2 className="w-5 h-5" />,
        color: 'text-slate-600 dark:text-slate-400',
        bgColor: 'bg-slate-100 dark:bg-slate-700/50',
    },
    [ContentTypeValue.REPORT]: {
        icon: <FileBarChart className="w-5 h-5" />,
        color: 'text-rose-600 dark:text-rose-400',
        bgColor: 'bg-rose-100 dark:bg-rose-900/30',
    },
    [ContentTypeValue.AUDIO_OVERVIEW]: {
        icon: <AudioLines className="w-5 h-5" />,
        color: 'text-purple-600 dark:text-purple-400',
        bgColor: 'bg-purple-100 dark:bg-purple-900/30',
    },
    [ContentTypeValue.VIDEO_OVERVIEW]: {
        icon: <Video className="w-5 h-5" />,
        color: 'text-pink-600 dark:text-pink-400',
        bgColor: 'bg-pink-100 dark:bg-pink-900/30',
    },
}

// Status configuration
const STATUS_CONFIG: Record<
    string,
    {
        icon: React.ReactNode
        color: string
        bgColor: string
        label: string
    }
> = {
    completed: {
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
        label: 'Completed',
    },
    processing: {
        icon: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
        color: 'text-blue-600 dark:text-blue-400',
        bgColor: 'bg-blue-100 dark:bg-blue-900/30',
        label: 'Processing',
    },
    queued: {
        icon: <Clock className="w-3.5 h-3.5" />,
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-100 dark:bg-amber-900/30',
        label: 'Queued',
    },
    failed: {
        icon: <AlertTriangle className="w-3.5 h-3.5" />,
        color: 'text-red-600 dark:text-red-400',
        bgColor: 'bg-red-100 dark:bg-red-900/30',
        label: 'Failed',
    },
}

// Card component for each content item
const ContentCard: React.FC<{
    item: ContentStudioListItem
    onView?: (item: ContentStudioListItem) => void
    onDelete?: (item: ContentStudioListItem) => void
    onRetry?: (item: ContentStudioListItem) => void
    onDownload?: (item: ContentStudioListItem) => void
    onPlay?: (item: ContentStudioListItem) => void
    retryingIds?: Set<number>
    t: (key: string, fallback: string) => string
}> = ({
    item,
    onView,
    onDelete,
    onRetry,
    onDownload,
    onPlay,
    retryingIds,
    t,
}) => {
    const typeConfig =
        CONTENT_TYPE_CONFIG[item.contenttype] ||
        CONTENT_TYPE_CONFIG[ContentTypeValue.FLASHCARDS]
    const statusConfig = STATUS_CONFIG[item.status] || STATUS_CONFIG.queued
    const isAudioVideo =
        item.contenttype === 'audio_overview' ||
        item.contenttype === 'video_overview'
    const isComplete = item.status === 'completed'
    const isFailed = item.status === 'failed'
    const isProcessing =
        item.status === 'processing' || item.status === 'queued'

    return (
        <div className="group relative bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden hover:shadow-lg hover:border-primary-300 dark:hover:border-primary-700 transition-all duration-200">
            {/* Progress bar for processing items */}
            {isProcessing && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-slate-100 dark:bg-slate-700">
                    <div
                        className="h-full bg-linear-to-r from-blue-500 to-violet-500 transition-all duration-500"
                        style={{ width: `${item.progress || 0}%` }}
                    />
                </div>
            )}

            {/* Card Content */}
            <div className="p-4">
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3 mb-3">
                    {/* Type Icon */}
                    <div
                        className={`shrink-0 w-10 h-10 rounded-xl ${typeConfig.bgColor} ${typeConfig.color} flex items-center justify-center`}
                    >
                        {typeConfig.icon}
                    </div>

                    {/* Status Badge */}
                    <div
                        className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bgColor} ${statusConfig.color}`}
                    >
                        {statusConfig.icon}
                        <span>{statusConfig.label}</span>
                    </div>
                </div>

                {/* Title */}
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate mb-1">
                    {item.title ||
                        `${item.contenttype.replace('_', ' ')} #${item.id}`}
                </h3>

                {/* Meta Info */}
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
                    <span className="capitalize">
                        {item.contenttype.replace('_', ' ')}
                    </span>
                    {item.knowledgeunitcount && (
                        <>
                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                            <span>{item.knowledgeunitcount} units</span>
                        </>
                    )}
                    {item.language && (
                        <>
                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                            <span>{item.language}</span>
                        </>
                    )}
                </div>

                {/* Processing Step */}
                {isProcessing && item.currentstep && (
                    <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 mb-3">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span className="truncate">{item.currentstep}</span>
                    </div>
                )}

                {/* Error Message */}
                {isFailed &&
                    item.errormessage &&
                    (() => {
                        const lower = item.errormessage?.toLowerCase() || ''
                        const isTimeout =
                            lower.includes('timed out') ||
                            lower.includes('timeout') ||
                            lower.includes('stale')
                        return (
                            <div
                                className={`flex items-start gap-1.5 text-xs mb-3 line-clamp-2 ${isTimeout ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}
                            >
                                {isTimeout && (
                                    <Timer className="w-3 h-3 shrink-0 mt-0.5" />
                                )}
                                <span>{item.errormessage}</span>
                            </div>
                        )
                    })()}

                {/* Date */}
                {item.completeddate || item.addeddate ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                        {new Date(
                            item.completeddate || item.addeddate!
                        ).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                        })}
                    </p>
                ) : null}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                {/* Primary Action */}
                {isComplete && (
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={() =>
                            isAudioVideo && onPlay
                                ? onPlay(item)
                                : onView?.(item)
                        }
                        icon={
                            isAudioVideo ? (
                                <Play className="w-4 h-4" />
                            ) : (
                                <Eye className="w-4 h-4" />
                            )
                        }
                        className="text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30"
                    >
                        {isAudioVideo
                            ? t('common.play', 'Play')
                            : t('common.view', 'View')}
                    </Button>
                )}

                {isFailed && onRetry && (
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => onRetry(item)}
                        disabled={retryingIds?.has(item.id)}
                        icon={
                            retryingIds?.has(item.id) ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <RotateCcw className="w-4 h-4" />
                            )
                        }
                        className="text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30"
                    >
                        {retryingIds?.has(item.id)
                            ? t('common.retrying', 'Retrying...')
                            : t('common.retry', 'Retry')}
                    </Button>
                )}

                {isProcessing && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.progress || 0}%
                    </span>
                )}

                {/* Secondary Actions */}
                <div className="flex items-center gap-1">
                    {isComplete && onDownload && (
                        <Tooltip content={t('common.download', 'Download')}>
                            <button
                                onClick={() => onDownload(item)}
                                aria-label={t('common.download', 'Download')}
                                className="p-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            >
                                <Download className="w-4 h-4" />
                            </button>
                        </Tooltip>
                    )}
                    {onDelete && (
                        <Tooltip content={t('common.delete', 'Delete')}>
                            <button
                                onClick={() => onDelete(item)}
                                aria-label={t('common.delete', 'Delete')}
                                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:text-slate-500 dark:hover:text-red-400 dark:hover:bg-red-950/40 rounded-lg transition-all duration-200"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </Tooltip>
                    )}
                </div>
            </div>
        </div>
    )
}

export const ContentOutputGrid: React.FC<ContentOutputGridProps> = ({
    items,
    isLoading = false,
    onView,
    onDelete,
    onRetry,
    onDownload,
    onPlay,
    retryingIds,
    emptyMessage,
    maxItems,
    className = '',
}) => {
    const { t } = useTranslation()

    // Apply max items limit if specified
    const displayItems = useMemo(() => {
        if (maxItems && items.length > maxItems) {
            return items.slice(0, maxItems)
        }
        return items
    }, [items, maxItems])

    const hasMore = maxItems && items.length > maxItems

    if (isLoading) {
        return (
            <div
                className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}
            >
                {[...Array(6)].map((_, i) => (
                    <div
                        key={i}
                        className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 animate-pulse"
                    >
                        <div className="flex items-start justify-between mb-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700" />
                            <div className="w-20 h-5 rounded-full bg-slate-200 dark:bg-slate-700" />
                        </div>
                        <div className="w-3/4 h-4 rounded bg-slate-200 dark:bg-slate-700 mb-2" />
                        <div className="w-1/2 h-3 rounded bg-slate-200 dark:bg-slate-700" />
                    </div>
                ))}
            </div>
        )
    }

    if (items.length === 0) {
        return (
            <div
                className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}
            >
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <FileText className="w-8 h-8 text-slate-400 dark:text-slate-600" />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    {emptyMessage ||
                        t(
                            'knowledgehub.contentGrid.empty',
                            'No generated content yet'
                        )}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    {t(
                        'knowledgehub.contentGrid.emptyHint',
                        'Generate flashcards, FAQs, study guides, and more'
                    )}
                </p>
            </div>
        )
    }

    return (
        <div className={className}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayItems.map((item) => (
                    <ContentCard
                        key={item.id}
                        item={item}
                        onView={onView}
                        onDelete={onDelete}
                        onRetry={onRetry}
                        onDownload={onDownload}
                        onPlay={onPlay}
                        retryingIds={retryingIds}
                        t={t}
                    />
                ))}
            </div>

            {hasMore && (
                <div className="flex justify-center mt-4">
                    <button className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                        {t('common.viewAll', 'View all')} ({items.length})
                        <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                </div>
            )}
        </div>
    )
}

export default ContentOutputGrid
