/**
 * GenerationProgressCard - Inline progress indicator for content generation
 * Shows current generation jobs with progress bars and estimated time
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
    Loader2,
    X,
    CheckCircle2,
    AlertTriangle,
} from 'lucide-react'
import type {
    ContentStudioListItem,
    ContentType,
} from '@/modules/knowledgebot/types'
import { ContentTypeValue } from '@/modules/knowledgebot/types'

interface GenerationProgressCardProps {
    /** Active generation jobs */
    jobs: ContentStudioListItem[]
    /** Callback when dismiss button is clicked (for completed/failed jobs) */
    onDismiss?: (job: ContentStudioListItem) => void
    /** Callback when retry button is clicked (for failed jobs) */
    onRetry?: (job: ContentStudioListItem) => void
    /** Callback when view button is clicked (for completed jobs) */
    onView?: (job: ContentStudioListItem) => void
    /** Whether to show in compact mode (single line) */
    compact?: boolean
    className?: string
}

// Content type icons
const TYPE_ICONS: Record<ContentType, React.ReactNode> = {
    [ContentTypeValue.FLASHCARDS]: <BookOpen className="w-4 h-4" />,
    [ContentTypeValue.FAQ]: <HelpCircle className="w-4 h-4" />,
    [ContentTypeValue.STUDY_GUIDE]: <FileText className="w-4 h-4" />,
    [ContentTypeValue.MIND_MAP]: <BarChart3 className="w-4 h-4" />,
    [ContentTypeValue.TIMELINE]: <Clock className="w-4 h-4" />,
    [ContentTypeValue.DATA_TABLE]: <Table2 className="w-4 h-4" />,
    [ContentTypeValue.REPORT]: <FileBarChart className="w-4 h-4" />,
    [ContentTypeValue.AUDIO_OVERVIEW]: <AudioLines className="w-4 h-4" />,
    [ContentTypeValue.VIDEO_OVERVIEW]: <Video className="w-4 h-4" />,
}

// Gradient colors for progress bars
const PROGRESS_GRADIENTS: Record<string, string> = {
    processing: 'from-blue-500 to-violet-500',
    queued: 'from-amber-400 to-amber-500',
    completed: 'from-emerald-500 to-emerald-600',
    failed: 'from-red-500 to-red-600',
}

// Single job progress component
const JobProgress: React.FC<{
    job: ContentStudioListItem
    onDismiss?: (job: ContentStudioListItem) => void
    onRetry?: (job: ContentStudioListItem) => void
    onView?: (job: ContentStudioListItem) => void
    compact?: boolean
    t: (key: string, fallback: string) => string
}> = ({ job, onDismiss, onRetry, onView, compact, t }) => {
    const icon =
        TYPE_ICONS[job.contenttype] || TYPE_ICONS[ContentTypeValue.FLASHCARDS]
    const isProcessing = job.status === 'processing' || job.status === 'queued'
    const isComplete = job.status === 'completed'
    const isFailed = job.status === 'failed'
    const gradient =
        PROGRESS_GRADIENTS[job.status] || PROGRESS_GRADIENTS.processing

    // Estimate remaining time (rough calculation)
    const estimatedSeconds = useMemo(() => {
        if (!isProcessing || !job.progress) return null
        // Assume average generation takes 30-60 seconds
        const avgTotal = job.contenttype.includes('audio') ? 60 : 30
        const remaining = Math.ceil((avgTotal * (100 - job.progress)) / 100)
        return remaining > 0 ? remaining : null
    }, [isProcessing, job.progress, job.contenttype])

    if (compact) {
        return (
            <div className="flex items-center gap-2 min-w-0">
                <div className="shrink-0 text-primary-600 dark:text-primary-400">
                    {isProcessing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        icon
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                            {job.title || job.contenttype.replace('_', ' ')}
                        </span>
                        {isProcessing && (
                            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                {job.progress || 0}%
                            </span>
                        )}
                        {isComplete && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        )}
                        {isFailed && (
                            <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                    </div>
                </div>
                {(isComplete || isFailed) && onDismiss && (
                    <button
                        onClick={() => onDismiss(job)}
                        aria-label={t('common.dismiss', 'Dismiss')}
                        className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                    >
                        <X className="w-3 h-3" />
                    </button>
                )}
            </div>
        )
    }

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3 shadow-xs">
            <div className="flex items-start gap-3">
                {/* Icon */}
                <div
                    className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${
                        isProcessing
                            ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                            : isComplete
                              ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                              : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                    }`}
                >
                    {isProcessing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        icon
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                        <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                            {job.title || job.contenttype.replace('_', ' ')}
                        </h4>
                        <div className="flex items-center gap-1 shrink-0">
                            {isComplete && onView && (
                                <button
                                    onClick={() => onView(job)}
                                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                                >
                                    {t('common.view', 'View')}
                                </button>
                            )}
                            {isFailed && onRetry && (
                                <button
                                    onClick={() => onRetry(job)}
                                    className="text-xs text-amber-600 dark:text-amber-400 hover:underline"
                                >
                                    {t('common.retry', 'Retry')}
                                </button>
                            )}
                            {(isComplete || isFailed) && onDismiss && (
                                <button
                                    onClick={() => onDismiss(job)}
                                    aria-label={t('common.dismiss', 'Dismiss')}
                                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Progress bar */}
                    {isProcessing && (
                        <div className="mb-1.5">
                            <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                <div
                                    className={`h-full bg-linear-to-r ${gradient} rounded-full transition-all duration-500`}
                                    style={{ width: `${job.progress || 0}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Status text */}
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                            {isProcessing && job.currentstep
                                ? job.currentstep
                                : isComplete
                                  ? t(
                                        'knowledgehub.progress.completed',
                                        'Completed'
                                    )
                                  : isFailed
                                    ? job.errormessage ||
                                      t(
                                          'knowledgehub.progress.failed',
                                          'Failed'
                                      )
                                    : t(
                                          'knowledgehub.progress.queued',
                                          'Queued'
                                      )}
                        </span>
                        {isProcessing && (
                            <span className="text-slate-400 dark:text-slate-500 tabular-nums">
                                {job.progress || 0}%
                                {estimatedSeconds && ` • ~${estimatedSeconds}s`}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export const GenerationProgressCard: React.FC<GenerationProgressCardProps> = ({
    jobs,
    onDismiss,
    onRetry,
    onView,
    compact = false,
    className = '',
}) => {
    const { t } = useTranslation()

    // Filter to only show active jobs (processing/queued) and recent completed/failed
    const activeJobs = useMemo(() => {
        return jobs.filter(
            (job) =>
                job.status === 'processing' ||
                job.status === 'queued' ||
                job.status === 'completed' ||
                job.status === 'failed'
        )
    }, [jobs])

    if (activeJobs.length === 0) {
        return null
    }

    if (compact) {
        // Single line compact view
        const processingCount = activeJobs.filter(
            (j) => j.status === 'processing' || j.status === 'queued'
        ).length
        const completedCount = activeJobs.filter(
            (j) => j.status === 'completed'
        ).length
        const failedCount = activeJobs.filter(
            (j) => j.status === 'failed'
        ).length

        return (
            <div
                className={`flex items-center gap-3 px-3 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 ${className}`}
            >
                <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    {processingCount > 0 && (
                        <span className="flex items-center gap-1">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                            <span>
                                {processingCount}{' '}
                                {t(
                                    'knowledgehub.progress.generating',
                                    'generating'
                                )}
                            </span>
                        </span>
                    )}
                    {completedCount > 0 && (
                        <span className="flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            <span>
                                {completedCount}{' '}
                                {t('knowledgehub.progress.ready', 'ready')}
                            </span>
                        </span>
                    )}
                    {failedCount > 0 && (
                        <span className="flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                            <span>
                                {failedCount}{' '}
                                {t('knowledgehub.progress.failed', 'failed')}
                            </span>
                        </span>
                    )}
                </div>
            </div>
        )
    }

    return (
        <div className={`space-y-2 ${className}`}>
            {activeJobs.map((job) => (
                <JobProgress
                    key={job.id}
                    job={job}
                    onDismiss={onDismiss}
                    onRetry={onRetry}
                    onView={onView}
                    t={t}
                />
            ))}
        </div>
    )
}

export default GenerationProgressCard
