/**
 * Transcriptions Page - Mission Control UX
 *
 * Information Architecture:
 * 1. Header - Status indicator showing transcription health
 * 2. Insight Zone - InsightCards with confidence, duration stats
 * 3. Action Zone - Smart suggestions (retry low confidence, export)
 * 4. Detail Zone - Table with confidence visualization
 */
import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery } from '@tanstack/react-query'
import { logger } from '@/utils/logger'
import {
    AudioLines,
    FileAudio,
    Globe,
    Timer,
    RotateCcw,
    Loader2,
    XCircle,
    BarChart3,
} from 'lucide-react'
import { Card, SectionLoader, Breadcrumb } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Table, MobileListCard, type Column } from '@/components/ui/Table'
import { DateCell } from '@/components/ui/TableCells'
import {
    ErrorBoundary,
    PageHeader,
    InsightGrid,
    ConfirmDialog,
    type InsightGridItem,
    type SystemStatus,
} from '@/modules/knowledgebot/components'
import { STATUS_COLORS } from '@/modules/knowledgebot/config'
import type { TranscriptionListItem } from '../../types'
import {
    transcriptionService,
    knowledgeService,
} from '../../services/knowledgeBotService'
import { toast } from '@/utils/toast'

type StatusFilter = 'all' | 'pending' | 'processing' | 'completed' | 'failed'

const TranscriptionsContent: React.FC = () => {
    const { t } = useTranslation()
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
    const [showProcessingNotice, setShowProcessingNotice] = useState(false)
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())
    const [retryingIds, setRetryingIds] = useState<Set<number>>(new Set())
    const [page] = useState(1)
    const pageSize = 50

    const {
        data: items = [],
        isLoading,
        isRefetching,
        refetch,
    } = useQuery({
        queryKey: ['knowledgebot', 'transcriptions', statusFilter, page],
        queryFn: () =>
            transcriptionService.getTranscriptions(
                page,
                pageSize,
                statusFilter === 'all' ? undefined : statusFilter
            ),
        refetchInterval: 15_000,
    })

    // Stats and computed values
    const stats = useMemo(() => {
        const pending = items.filter((i) => i.status === 'pending').length
        const processing = items.filter((i) => i.status === 'processing').length
        const completed = items.filter((i) => i.status === 'completed').length
        const failed = items.filter((i) => i.status === 'failed').length

        // Calculate average confidence
        const completedItems = items.filter(
            (i) => i.status === 'completed' && i.confidence != null
        )
        const avgConfidence =
            completedItems.length > 0
                ? completedItems.reduce(
                      (sum, item) => sum + (item.confidence || 0),
                      0
                  ) / completedItems.length
                : 0

        // Calculate total duration
        const totalDuration = items
            .filter((i) => i.duration != null)
            .reduce((sum, item) => sum + (item.duration || 0), 0)

        // Low confidence items
        const lowConfidence = items.filter(
            (i) => i.confidence != null && i.confidence < 0.7
        ).length

        return {
            pending,
            processing,
            completed,
            failed,
            total: items.length,
            avgConfidence,
            totalDuration,
            lowConfidence,
        }
    }, [items])

    // Transcription health status
    const transcriptionHealth: SystemStatus = useMemo(() => {
        if (stats.failed > 0) return 'degraded'
        if (stats.lowConfidence > 0) return 'degraded'
        if (stats.pending > 10) return 'degraded'
        return 'healthy'
    }, [stats.failed, stats.lowConfidence, stats.pending])

    const healthLabel = useMemo(() => {
        if (stats.failed > 0)
            return t(
                'knowledgehub.transcriptions.healthFailed',
                '{{count}} failed',
                { count: stats.failed }
            )
        if (stats.lowConfidence > 0)
            return t(
                'knowledgehub.transcriptions.healthLowConf',
                '{{count}} low confidence',
                { count: stats.lowConfidence }
            )
        if (stats.pending > 10)
            return t(
                'knowledgehub.transcriptions.healthBacklog',
                'High backlog'
            )
        return t('knowledgehub.transcriptions.healthGood', 'All good')
    }, [t, stats])

    const toggleRow = (id: number) => {
        setExpandedRows((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }

    const handleRetry = async (id: number, e: React.MouseEvent) => {
        e.stopPropagation()
        setRetryingIds((prev) => new Set(prev).add(id))
        try {
            await knowledgeService.retryProcessingJob(id)
            toast.success(
                t(
                    'knowledgehub.transcriptions.retryQueued',
                    'Retry queued successfully'
                )
            )
            refetch()
            setShowProcessingNotice(true)
        } catch (err) {
            toast.error(
                t(
                    'knowledgehub.transcriptions.retryFailed',
                    'Failed to retry transcription'
                )
            )
            logger.error(
                'Transcriptions',
                'Failed to retry transcription:',
                err
            )
        } finally {
            setRetryingIds((prev) => {
                const next = new Set(prev)
                next.delete(id)
                return next
            })
        }
    }

    const formatDuration = (seconds?: number) => {
        if (!seconds) return '-'
        const m = Math.floor(seconds / 60)
        const s = Math.floor(seconds % 60)
        return m > 0 ? `${m}m ${s}s` : `${s}s`
    }

    const formatTotalDuration = (seconds: number) => {
        const hours = Math.floor(seconds / 3600)
        const mins = Math.floor((seconds % 3600) / 60)
        if (hours > 0) return `${hours}h ${mins}m`
        return `${mins}m`
    }

    const formatDate = (date?: string) => {
        if (!date) return '-'
        return new Date(date).toLocaleString()
    }

    const formatFileSize = (bytes?: number) => {
        if (!bytes) return '-'
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
        return `${(bytes / 1048576).toFixed(1)} MB`
    }

    // Insight Cards data
    const insights: InsightGridItem[] = [
        {
            label: t('knowledgehub.transcriptions.totalJobs', 'Total Jobs'),
            value: stats.total,
            subtext: t('knowledgehub.transcriptions.allTime', 'All time'),
            icon: <AudioLines className="w-5 h-5" />,
            status: 'neutral',
        },
        {
            label: t(
                'knowledgehub.transcriptions.avgConfidence',
                'Avg Confidence'
            ),
            value: `${(stats.avgConfidence * 100).toFixed(0)}%`,
            subtext:
                stats.avgConfidence >= 0.8
                    ? t(
                          'knowledgehub.transcriptions.excellentQuality',
                          'Excellent quality'
                      )
                    : stats.avgConfidence >= 0.6
                      ? t(
                            'knowledgehub.transcriptions.goodQuality',
                            'Good quality'
                        )
                      : t(
                            'knowledgehub.transcriptions.needsReview',
                            'Needs review'
                        ),
            icon: <BarChart3 className="w-5 h-5" />,
            status:
                stats.avgConfidence >= 0.8
                    ? 'good'
                    : stats.avgConfidence >= 0.6
                      ? 'warning'
                      : 'error',
        },
        {
            label: t(
                'knowledgehub.transcriptions.totalDuration',
                'Total Duration'
            ),
            value: formatTotalDuration(stats.totalDuration),
            subtext: t(
                'knowledgehub.transcriptions.audioTranscribed',
                'Audio transcribed'
            ),
            icon: <Timer className="w-5 h-5" />,
            status: 'neutral',
        },
        {
            label: t('knowledgehub.transcriptions.failed', 'Failed'),
            value: stats.failed,
            subtext:
                stats.failed > 0
                    ? t(
                          'knowledgehub.transcriptions.needsAttention',
                          'Needs attention'
                      )
                    : t(
                          'knowledgehub.transcriptions.noFailures',
                          'No failures'
                      ),
            icon: <XCircle className="w-5 h-5" />,
            status: stats.failed > 0 ? 'error' : 'good',
            onClick:
                stats.failed > 0 ? () => setStatusFilter('failed') : undefined,
        },
    ]

    const filterTabs: { key: StatusFilter; label: string; count: number }[] = [
        { key: 'all', label: t('common.all', 'All'), count: stats.total },
        {
            key: 'pending',
            label: t('knowledgehub.transcriptions.pending', 'Pending'),
            count: stats.pending,
        },
        {
            key: 'processing',
            label: t('knowledgehub.transcriptions.processing', 'Processing'),
            count: stats.processing,
        },
        {
            key: 'completed',
            label: t('knowledgehub.transcriptions.completed', 'Completed'),
            count: stats.completed,
        },
        {
            key: 'failed',
            label: t('knowledgehub.transcriptions.failed', 'Failed'),
            count: stats.failed,
        },
    ]

    return (
        <div className="space-y-6">
            <Breadcrumb className="mb-2" />

            {/* Header with Status */}
            <PageHeader
                title={t('knowledgehub.transcriptions.title', 'Transcriptions')}
                subtitle={t(
                    'knowledgehub.transcriptions.subtitle',
                    'Audio and video transcription jobs'
                )}
                icon={<AudioLines className="w-7 h-7 text-white" />}
                gradient="from-violet-500 via-purple-500 to-fuchsia-500"
                status={{ type: transcriptionHealth, label: healthLabel }}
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

            {/* Detail Zone - Transcriptions Table */}
            <Card
                padding="none"
                className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 overflow-hidden"
            >
                {isLoading ? (
                    <SectionLoader size="lg" padding="lg" />
                ) : items.length === 0 ? (
                    <div className="p-10 text-center">
                        <AudioLines className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.transcriptions.noJobs',
                                'No transcription jobs found'
                            )}
                        </p>
                    </div>
                ) : (
                    <Table
                        columns={
                            [
                                {
                                    key: 'filename',
                                    header: t(
                                        'knowledgehub.transcriptions.filename',
                                        'Filename'
                                    ),
                                    render: (item: TranscriptionListItem) => (
                                        <div className="flex items-center gap-2">
                                            <FileAudio className="w-4 h-4 text-primary-500 dark:text-primary-400 shrink-0" />
                                            <span
                                                className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]"
                                                title={item.filename || '-'}
                                            >
                                                {item.filename || '-'}
                                            </span>
                                        </div>
                                    ),
                                },
                                {
                                    key: 'status',
                                    header: t(
                                        'knowledgehub.transcriptions.status',
                                        'Status'
                                    ),
                                    render: (item: TranscriptionListItem) => {
                                        const statusCfg =
                                            STATUS_COLORS[item.status] ||
                                            STATUS_COLORS.pending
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
                                    key: 'language',
                                    header: t(
                                        'knowledgehub.transcriptions.language',
                                        'Language'
                                    ),
                                    render: (item: TranscriptionListItem) =>
                                        item.language ? (
                                            <span className="inline-flex items-center gap-1 text-sm font-medium text-secondary-600 dark:text-secondary-400">
                                                <Globe className="w-3.5 h-3.5" />
                                                {item.language.toUpperCase()}
                                            </span>
                                        ) : (
                                            <span className="text-sm text-slate-400">
                                                -
                                            </span>
                                        ),
                                },
                                {
                                    key: 'duration',
                                    header: t(
                                        'knowledgehub.transcriptions.duration',
                                        'Duration'
                                    ),
                                    render: (item: TranscriptionListItem) => {
                                        if (!item.duration)
                                            return (
                                                <span className="text-sm text-slate-400">
                                                    -
                                                </span>
                                            )
                                        const seconds = item.duration
                                        const colorClass =
                                            seconds < 120
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : seconds < 600
                                                  ? 'text-amber-600 dark:text-amber-400'
                                                  : 'text-red-600 dark:text-red-400'
                                        return (
                                            <span
                                                className={`inline-flex items-center gap-1 text-sm font-medium ${colorClass}`}
                                            >
                                                <Timer className="w-3.5 h-3.5" />
                                                {formatDuration(seconds)}
                                            </span>
                                        )
                                    },
                                },
                                {
                                    key: 'confidence',
                                    header: t(
                                        'knowledgehub.transcriptions.confidence',
                                        'Confidence'
                                    ),
                                    render: (item: TranscriptionListItem) =>
                                        item.confidence != null ? (
                                            <div className="flex items-center gap-2">
                                                <div className="w-16 h-2 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all ${
                                                            item.confidence >=
                                                            0.8
                                                                ? 'bg-emerald-500'
                                                                : item.confidence >=
                                                                    0.5
                                                                  ? 'bg-amber-500'
                                                                  : 'bg-red-500'
                                                        }`}
                                                        style={{
                                                            width: `${(item.confidence * 100).toFixed(0)}%`,
                                                        }}
                                                    />
                                                </div>
                                                <span
                                                    className={`text-sm font-medium ${
                                                        item.confidence >= 0.8
                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                            : item.confidence >=
                                                                0.5
                                                              ? 'text-amber-600 dark:text-amber-400'
                                                              : 'text-red-600 dark:text-red-400'
                                                    }`}
                                                >
                                                    {(
                                                        item.confidence * 100
                                                    ).toFixed(0)}
                                                    %
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="text-sm text-slate-400">
                                                -
                                            </span>
                                        ),
                                },
                                {
                                    key: 'size',
                                    header: t(
                                        'knowledgehub.transcriptions.size',
                                        'Size'
                                    ),
                                    render: (item: TranscriptionListItem) => (
                                        <span className="text-sm text-slate-500">
                                            {formatFileSize(item.filesizebytes)}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'date',
                                    header: t(
                                        'knowledgehub.transcriptions.date',
                                        'Date'
                                    ),
                                    render: (item: TranscriptionListItem) => (
                                        <DateCell
                                            date={
                                                item.completeddate ||
                                                item.queueddate
                                            }
                                            format="relative"
                                        />
                                    ),
                                },
                            ] as Column<TranscriptionListItem>[]
                        }
                        data={items}
                        keyField="id"
                        variant="default"
                        onRowClick={(item) => toggleRow(item.id)}
                        expandedRows={expandedRows}
                        renderExpandedContent={(
                            item: TranscriptionListItem
                        ) => (
                            <tr>
                                <td
                                    colSpan={7}
                                    className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-700"
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                                        <div>
                                            <span className="text-slate-500 dark:text-slate-400 block mb-1">
                                                UID
                                            </span>
                                            <span className="font-mono text-slate-700 dark:text-slate-200">
                                                {item.uid}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500 dark:text-slate-400 block mb-1">
                                                Content Type
                                            </span>
                                            <span className="text-slate-700 dark:text-slate-200">
                                                {item.contenttype || '-'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500 dark:text-slate-400 block mb-1">
                                                Queued
                                            </span>
                                            <span className="text-slate-700 dark:text-slate-200">
                                                {formatDate(item.queueddate)}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-slate-500 dark:text-slate-400 block mb-1">
                                                Processing Time
                                            </span>
                                            <span className="text-slate-700 dark:text-slate-200">
                                                {item.processingdurationms
                                                    ? `${(item.processingdurationms / 1000).toFixed(1)}s`
                                                    : '-'}
                                            </span>
                                        </div>
                                    </div>
                                    {item.status === 'failed' && (
                                        <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-start justify-between gap-3">
                                            <p className="text-xs font-medium text-red-700 dark:text-red-300 flex-1">
                                                {item.errormessage ||
                                                    t(
                                                        'knowledgehub.transcriptions.unknownError',
                                                        'Transcription failed'
                                                    )}
                                            </p>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={(e) =>
                                                    handleRetry(item.id, e)
                                                }
                                                disabled={retryingIds.has(
                                                    item.id
                                                )}
                                                icon={
                                                    retryingIds.has(item.id) ? (
                                                        <Loader2 className="animate-spin" />
                                                    ) : (
                                                        <RotateCcw />
                                                    )
                                                }
                                                className="shrink-0 text-red-600 border-red-300 hover:bg-red-100 dark:text-red-400 dark:border-red-700 dark:hover:bg-red-900/30"
                                            >
                                                {t('common.retry', 'Retry')}
                                            </Button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        )}
                        mobileCardRender={({ item, onClick }) => {
                            const statusCfg =
                                STATUS_COLORS[item.status] ||
                                STATUS_COLORS.pending
                            return (
                                <MobileListCard
                                    id={item.filename || '-'}
                                    onClick={onClick}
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
                                    typeBadge={
                                        item.language ? (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                                <Globe className="w-3 h-3" />
                                                {item.language.toUpperCase()}
                                            </span>
                                        ) : undefined
                                    }
                                    infoItems={[
                                        ...(item.duration
                                            ? [
                                                  {
                                                      label: 'Duration',
                                                      value: formatDuration(
                                                          item.duration
                                                      ),
                                                      icon: (
                                                          <Timer className="w-3 h-3" />
                                                      ),
                                                  },
                                              ]
                                            : []),
                                        {
                                            label: 'Size',
                                            value: formatFileSize(
                                                item.filesizebytes
                                            ),
                                        },
                                    ]}
                                    amount={
                                        item.confidence != null
                                            ? `${(item.confidence * 100).toFixed(0)}%`
                                            : undefined
                                    }
                                    secondaryAmount={formatDate(
                                        item.completeddate || item.queueddate
                                    )}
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
                    'knowledgehub.transcriptions.queuedTitle',
                    'Transcription Queued'
                )}
                description={t(
                    'knowledgehub.transcriptions.queuedDescription',
                    'Your transcription job has been queued and will be processed in the background. You can come back later to check the status on this page.'
                )}
                confirmLabel={t('common.ok', 'OK')}
                variant="info"
            />
        </div>
    )
}

const TranscriptionsPage: React.FC = () => (
    <ErrorBoundary>
        <TranscriptionsContent />
    </ErrorBoundary>
)

export default TranscriptionsPage
