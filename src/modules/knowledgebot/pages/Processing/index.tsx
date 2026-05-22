/**
 * Processing Queue Page - Mission Control UX
 *
 * Information Architecture:
 * 1. Header - Status indicator showing queue health
 * 2. Insight Zone - InsightCards with contextual subtexts
 * 3. Action Zone - Smart suggestions (retry failed, clear completed)
 * 4. Detail Zone - Table with progress visualization
 */
import React, { useState, useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    ListTodo,
    RotateCcw,
    AlertTriangle,
    FileText,
    ChevronDown,
    ChevronUp,
    Clock,
    CheckCircle2,
    XCircle,
    Loader2,
    Timer,
} from 'lucide-react'
import { Card, SectionLoader, Breadcrumb } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Table, MobileListCard, type Column } from '@/components/ui/Table'
import { DateCell } from '@/components/ui/TableCells'
import {
    ErrorBoundary,
    ConfirmDialog,
    PageHeader,
    InsightGrid,
    type InsightGridItem,
    type SystemStatus,
} from '@/modules/knowledgebot/components'
import { STATUS_COLORS } from '@/modules/knowledgebot/config'
import { knowledgeService } from '../../services/knowledgeBotService'
import { toast } from '@/utils/toast'
import type { ProcessingQueueItem } from '../../types'

type StatusFilter = 'all' | 'queued' | 'processing' | 'completed' | 'failed'

const ProcessingContent: React.FC = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
    const [expandedErrors, setExpandedErrors] = useState<Set<number>>(new Set())
    const [showProcessingNotice, setShowProcessingNotice] = useState(false)
    const [page] = useState(1)
    const pageSize = 50

    const {
        data: items = [],
        isLoading,
        isRefetching,
        refetch,
    } = useQuery({
        queryKey: ['knowledgebot', 'processing-queue', statusFilter, page],
        queryFn: () =>
            knowledgeService.getProcessingQueue(
                statusFilter === 'all' ? undefined : statusFilter,
                page,
                pageSize
            ),
        refetchInterval: 10_000,
    })

    const retryMutation = useMutation({
        mutationFn: (jobId: number) =>
            knowledgeService.retryProcessingJob(jobId),
        onSuccess: () => {
            toast.success(
                t(
                    'knowledgehub.processing.retrySuccess',
                    'Job queued for retry'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'processing-queue'],
            })
            setShowProcessingNotice(true)
        },
        onError: () => {
            toast.error(
                t('knowledgehub.processing.retryFailed', 'Failed to retry job')
            )
        },
    })

    // Stats and computed values
    const stats = useMemo(() => {
        const queued = items.filter((i) => i.status === 'queued').length
        const processing = items.filter((i) => i.status === 'processing').length
        const completed = items.filter((i) => i.status === 'completed').length
        const failed = items.filter((i) => i.status === 'failed').length

        // Calculate average wait time for queued items
        const queuedItems = items.filter(
            (i) => i.status === 'queued' && i.queueddate
        )
        const avgWaitMs =
            queuedItems.length > 0
                ? queuedItems.reduce((sum, item) => {
                      const waitTime =
                          Date.now() - new Date(item.queueddate!).getTime()
                      return sum + waitTime
                  }, 0) / queuedItems.length
                : 0

        // Current processing file
        const currentProcessing = items.find((i) => i.status === 'processing')

        return {
            queued,
            processing,
            completed,
            failed,
            total: items.length,
            avgWaitMs,
            currentFile: currentProcessing?.originalfilename,
        }
    }, [items])

    // Queue health status
    const queueHealth: SystemStatus = useMemo(() => {
        if (stats.failed > 0) return 'degraded'
        if (stats.queued > 10) return 'degraded'
        if (stats.queued > 5) return 'degraded'
        return 'healthy'
    }, [stats.queued, stats.failed])

    const queueHealthLabel = useMemo(() => {
        if (stats.failed > 0)
            return t(
                'knowledgehub.processing.healthFailed',
                '{{count}} failed jobs',
                { count: stats.failed }
            )
        if (stats.queued > 10)
            return t('knowledgehub.processing.healthBacklog', 'High backlog')
        if (stats.queued > 5)
            return t('knowledgehub.processing.healthBusy', 'Queue is busy')
        return t('knowledgehub.processing.healthGood', 'Queue healthy')
    }, [t, stats.queued, stats.failed])

    const isTimeoutError = (msg?: string): boolean => {
        if (!msg) return false
        const lower = msg.toLowerCase()
        return (
            lower.includes('timed out') ||
            lower.includes('timeout') ||
            lower.includes('stale')
        )
    }

    const toggleError = useCallback((id: number) => {
        setExpandedErrors((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    const formatDuration = (ms?: number) => {
        if (!ms) return '-'
        if (ms < 1000) return `${ms}ms`
        if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
        return `${(ms / 60000).toFixed(1)}m`
    }

    const formatFileSize = (bytes?: number) => {
        if (!bytes) return '-'
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / 1048576).toFixed(1)} MB`
    }

    const formatWaitTime = (ms: number) => {
        if (ms < 60000) return `${Math.round(ms / 1000)}s`
        if (ms < 3600000) return `${Math.round(ms / 60000)}m`
        return `${(ms / 3600000).toFixed(1)}h`
    }

    // Insight Cards data
    const insights: InsightGridItem[] = [
        {
            label: t('knowledgehub.processing.queued', 'Queued'),
            value: stats.queued,
            subtext:
                stats.queued > 0
                    ? t(
                          'knowledgehub.processing.avgWait',
                          'Avg wait: {{time}}',
                          { time: formatWaitTime(stats.avgWaitMs) }
                      )
                    : t('knowledgehub.processing.noQueue', 'No queue'),
            icon: <Clock className="w-5 h-5" />,
            status: stats.queued > 5 ? 'warning' : 'neutral',
        },
        {
            label: t('knowledgehub.processing.processing', 'Processing'),
            value: stats.processing,
            subtext: stats.currentFile
                ? t('knowledgehub.processing.current', 'Current: {{file}}', {
                      file:
                          stats.currentFile.slice(0, 20) +
                          (stats.currentFile.length > 20 ? '...' : ''),
                  })
                : t('knowledgehub.processing.idle', 'Idle'),
            icon: (
                <Loader2
                    className={`w-5 h-5 ${stats.processing > 0 ? 'animate-spin' : ''}`}
                />
            ),
            status: stats.processing > 0 ? 'good' : 'neutral',
        },
        {
            label: t('knowledgehub.processing.completedToday', 'Completed'),
            value: stats.completed,
            subtext: t(
                'knowledgehub.processing.totalProcessed',
                'Total processed'
            ),
            icon: <CheckCircle2 className="w-5 h-5" />,
            status: 'good',
        },
        {
            label: t('knowledgehub.processing.failed', 'Failed'),
            value: stats.failed,
            subtext:
                stats.failed > 0
                    ? t(
                          'knowledgehub.processing.needsAttention',
                          'Needs attention'
                      )
                    : t('knowledgehub.processing.noFailures', 'No failures'),
            icon: <XCircle className="w-5 h-5" />,
            status: stats.failed > 0 ? 'error' : 'good',
            onClick:
                stats.failed > 0 ? () => setStatusFilter('failed') : undefined,
        },
    ]

    const filterTabs: { key: StatusFilter; label: string; count: number }[] = [
        { key: 'all', label: t('common.all', 'All'), count: stats.total },
        {
            key: 'queued',
            label: t('knowledgehub.processing.queued', 'Queued'),
            count: stats.queued,
        },
        {
            key: 'processing',
            label: t('knowledgehub.processing.processing', 'Processing'),
            count: stats.processing,
        },
        {
            key: 'completed',
            label: t('knowledgehub.processing.completed', 'Completed'),
            count: stats.completed,
        },
        {
            key: 'failed',
            label: t('knowledgehub.processing.failed', 'Failed'),
            count: stats.failed,
        },
    ]

    return (
        <div className="space-y-6">
            <Breadcrumb className="mb-2" />

            {/* Header with Status */}
            <PageHeader
                title={t('knowledgehub.processing.title', 'Processing Queue')}
                subtitle={t(
                    'knowledgehub.processing.subtitle',
                    'Monitor and manage file processing jobs'
                )}
                icon={<ListTodo className="w-7 h-7 text-white" />}
                gradient="from-orange-600 via-amber-600 to-orange-700"
                status={{ type: queueHealth, label: queueHealthLabel }}
                onRefresh={() => refetch()}
                isRefreshing={isRefetching}
            />

            {/* Insight Zone */}
            <InsightGrid insights={insights} loading={isLoading} />

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl flex-wrap">
                {filterTabs.map((tab) => (
                    <Button
                        key={tab.key}
                        variant={
                            statusFilter === tab.key ? 'secondary' : 'ghost'
                        }
                        size="sm"
                        onClick={() => setStatusFilter(tab.key)}
                        className={
                            statusFilter === tab.key
                                ? 'bg-white! dark:bg-slate-700! shadow-xs'
                                : ''
                        }
                    >
                        {tab.label} ({tab.count})
                    </Button>
                ))}
            </div>

            {/* Detail Zone - Queue Table */}
            <Card
                padding="none"
                className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 overflow-hidden"
            >
                {isLoading ? (
                    <SectionLoader size="lg" padding="lg" />
                ) : items.length === 0 ? (
                    <div className="p-10 text-center">
                        <ListTodo className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.processing.noJobs',
                                'No processing jobs found'
                            )}
                        </p>
                    </div>
                ) : (
                    <Table
                        columns={
                            [
                                {
                                    key: 'id',
                                    header: 'ID',
                                    render: (item: ProcessingQueueItem) => (
                                        <span className="font-mono text-sm font-medium text-primary-600 dark:text-primary-400">
                                            {item.id}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'filename',
                                    header: t(
                                        'knowledgehub.processing.filename',
                                        'Filename'
                                    ),
                                    render: (item: ProcessingQueueItem) => (
                                        <div className="flex items-center gap-2">
                                            <FileText className="w-4 h-4 text-primary-500 dark:text-primary-400 shrink-0" />
                                            <span
                                                className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]"
                                                title={
                                                    item.originalfilename || '-'
                                                }
                                            >
                                                {item.originalfilename || '-'}
                                            </span>
                                        </div>
                                    ),
                                },
                                {
                                    key: 'status',
                                    header: t(
                                        'knowledgehub.processing.status',
                                        'Status'
                                    ),
                                    render: (item: ProcessingQueueItem) => {
                                        const statusCfg =
                                            STATUS_COLORS[item.status] ||
                                            STATUS_COLORS.queued
                                        return (
                                            <span
                                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusCfg.bg} ${statusCfg.color}`}
                                            >
                                                {item.status ===
                                                    'processing' && (
                                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                                )}
                                                {item.status}
                                            </span>
                                        )
                                    },
                                },
                                {
                                    key: 'step',
                                    header: t(
                                        'knowledgehub.processing.step',
                                        'Step'
                                    ),
                                    render: (item: ProcessingQueueItem) => (
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {item.currentstep || '-'}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'progress',
                                    header: t(
                                        'knowledgehub.processing.progress',
                                        'Progress'
                                    ),
                                    render: (item: ProcessingQueueItem) => (
                                        <div className="w-24">
                                            <div className="flex items-center gap-2">
                                                <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${
                                                            item.status ===
                                                            'completed'
                                                                ? 'bg-emerald-500'
                                                                : item.status ===
                                                                    'failed'
                                                                  ? 'bg-red-500'
                                                                  : item.status ===
                                                                      'processing'
                                                                    ? 'bg-blue-500 animate-pulse'
                                                                    : 'bg-slate-400'
                                                        }`}
                                                        style={{
                                                            width: `${item.progress}%`,
                                                        }}
                                                    />
                                                </div>
                                                <span className="text-sm text-slate-500 w-8 text-right">
                                                    {item.progress}%
                                                </span>
                                            </div>
                                        </div>
                                    ),
                                },
                                {
                                    key: 'size',
                                    header: t(
                                        'knowledgehub.processing.size',
                                        'Size'
                                    ),
                                    render: (item: ProcessingQueueItem) => (
                                        <span className="text-sm text-slate-500">
                                            {formatFileSize(item.filesizebytes)}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'created',
                                    header: t(
                                        'knowledgehub.processing.created',
                                        'Created'
                                    ),
                                    render: (item: ProcessingQueueItem) => (
                                        <DateCell
                                            date={item.queueddate}
                                            format="relative"
                                        />
                                    ),
                                },
                                {
                                    key: 'duration',
                                    header: t(
                                        'knowledgehub.processing.duration',
                                        'Duration'
                                    ),
                                    render: (item: ProcessingQueueItem) => {
                                        const ms = item.processingdurationms
                                        const colorClass = !ms
                                            ? 'text-slate-500'
                                            : ms < 10000
                                              ? 'text-emerald-600 dark:text-emerald-400'
                                              : ms < 60000
                                                ? 'text-amber-600 dark:text-amber-400'
                                                : 'text-red-600 dark:text-red-400'
                                        return (
                                            <span
                                                className={`text-sm font-medium ${colorClass}`}
                                            >
                                                {formatDuration(ms)}
                                            </span>
                                        )
                                    },
                                },
                                {
                                    key: 'actions',
                                    header: t('common.actions', 'Actions'),
                                    align: 'right' as const,
                                    render: (item: ProcessingQueueItem) => (
                                        <div className="flex items-center justify-end gap-1">
                                            {item.status === 'failed' && (
                                                <>
                                                    <button
                                                        onClick={() =>
                                                            retryMutation.mutate(
                                                                item.id
                                                            )
                                                        }
                                                        disabled={
                                                            retryMutation.isPending
                                                        }
                                                        aria-label={t(
                                                            'knowledgehub.processing.retry',
                                                            'Retry'
                                                        )}
                                                        className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
                                                    >
                                                        <RotateCcw className="w-4 h-4" />
                                                    </button>
                                                    {item.errormessage && (
                                                        <button
                                                            onClick={() =>
                                                                toggleError(
                                                                    item.id
                                                                )
                                                            }
                                                            aria-label={t(
                                                                'knowledgehub.processing.viewError',
                                                                'View error'
                                                            )}
                                                            className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                                        >
                                                            {expandedErrors.has(
                                                                item.id
                                                            ) ? (
                                                                <ChevronUp className="w-4 h-4" />
                                                            ) : (
                                                                <ChevronDown className="w-4 h-4" />
                                                            )}
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    ),
                                },
                            ] as Column<ProcessingQueueItem>[]
                        }
                        data={items}
                        keyField="id"
                        variant="default"
                        expandedRows={expandedErrors}
                        renderExpandedContent={(item: ProcessingQueueItem) =>
                            item.errormessage ? (
                                <tr>
                                    <td
                                        colSpan={9}
                                        className={`px-4 py-3 ${isTimeoutError(item.errormessage) ? 'bg-amber-50 dark:bg-amber-900/10' : 'bg-red-50 dark:bg-red-900/10'}`}
                                    >
                                        <div className="flex items-start gap-2">
                                            {isTimeoutError(
                                                item.errormessage
                                            ) ? (
                                                <Timer className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                                            ) : (
                                                <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                                            )}
                                            <pre
                                                className={`text-xs whitespace-pre-wrap break-words font-mono ${isTimeoutError(item.errormessage) ? 'text-amber-700 dark:text-amber-300' : 'text-red-700 dark:text-red-300'}`}
                                            >
                                                {item.errormessage}
                                            </pre>
                                        </div>
                                    </td>
                                </tr>
                            ) : null
                        }
                        mobileCardRender={({ item }) => {
                            const statusCfg =
                                STATUS_COLORS[item.status] ||
                                STATUS_COLORS.queued
                            return (
                                <MobileListCard
                                    id={`#${item.id}`}
                                    title={item.originalfilename || '-'}
                                    statusBadge={
                                        <span
                                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusCfg.bg} ${statusCfg.color}`}
                                        >
                                            {item.status === 'processing' && (
                                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                            )}
                                            {item.status}
                                        </span>
                                    }
                                    infoItems={[
                                        {
                                            label: 'Step',
                                            value: item.currentstep || '-',
                                        },
                                        {
                                            label: 'Progress',
                                            value: `${item.progress}%`,
                                        },
                                        {
                                            label: 'Size',
                                            value: formatFileSize(
                                                item.filesizebytes
                                            ),
                                        },
                                    ]}
                                    amount={formatDuration(
                                        item.processingdurationms
                                    )}
                                    actions={
                                        item.status === 'failed' ? (
                                            <button
                                                onClick={() =>
                                                    retryMutation.mutate(
                                                        item.id
                                                    )
                                                }
                                                disabled={
                                                    retryMutation.isPending
                                                }
                                                aria-label={t(
                                                    'knowledgehub.processing.retry',
                                                    'Retry'
                                                )}
                                                className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
                                            >
                                                <RotateCcw className="w-4 h-4" />
                                            </button>
                                        ) : undefined
                                    }
                                />
                            )
                        }}
                    />
                )}
            </Card>

            <ConfirmDialog
                isOpen={showProcessingNotice}
                onClose={() => setShowProcessingNotice(false)}
                onConfirm={() => setShowProcessingNotice(false)}
                title={t(
                    'knowledgehub.processing.queuedTitle',
                    'Job Queued for Processing'
                )}
                description={t(
                    'knowledgehub.processing.queuedDescription',
                    'Your job has been queued and will be processed in the background. You can come back later to check the status on this page.'
                )}
                confirmLabel={t('common.ok', 'OK')}
                variant="info"
            />
        </div>
    )
}

const ProcessingPage: React.FC = () => (
    <ErrorBoundary>
        <ProcessingContent />
    </ErrorBoundary>
)

export default ProcessingPage
