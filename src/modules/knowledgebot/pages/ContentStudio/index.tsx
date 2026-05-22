/**
 * Content Studio Page - Generate consumable content from knowledge units
 * Features: Content type selection, knowledge unit picker, job tracking, content viewers
 * UI: Premium fintech aesthetic with dark mode, theme colors, i18n support
 */
import React, { useState, useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    Sparkles,
    RefreshCw,
    Trash2,
    AlertTriangle,
    Plus,
    X,
    Eye,
    ChevronDown,
    ChevronUp,
    RotateCcw,
    Search,
    LayoutGrid,
    List,
    Layers,
    TrendingUp,
    Clock,
    Zap,
    FileText,
    BookOpen,
    HelpCircle,
    Loader2,
} from 'lucide-react'
import { Card, SectionLoader, Tooltip, Breadcrumb } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/form-inputs/Input'
import { Table, MobileListCard, type Column } from '@/components/ui/Table'
import { DateCell } from '@/components/ui/TableCells'
import {
    ErrorBoundary,
    ConfirmDialog,
    ContentOutputGrid,
    GenerationProgressCard,
    PageHeader,
    InsightGrid,
    SmartActions,
    type InsightGridItem,
    type ActionCardProps,
    type SystemStatus,
} from '@/modules/knowledgebot/components'
import { STATUS_COLORS } from '@/modules/knowledgebot/config'
import {
    contentStudioService,
    knowledgeService,
} from '../../services/knowledgeBotService'
import { toast } from '@/utils/toast'

// Content Studio components
import { ContentViewerModal } from './components/Viewers'
import {
    ContentTypeSelector,
    AudioVideoSettings,
    KnowledgeUnitPicker,
} from './components/Generate'
import {
    CONTENT_TYPE_ICONS,
    CONTENT_TYPE_COLORS,
    DEFAULT_LANGUAGE,
    DEFAULT_VOICE,
    getDefaultVoicePair,
} from './constants/contentTypeConfig'

import type {
    ContentStudioListItem,
    ContentType,
    KnowledgeUnit,
    GenerateContentRequest,
} from '../../types'

type StatusFilter = 'all' | 'queued' | 'processing' | 'completed' | 'failed'
type ViewMode = 'grid' | 'table'

// ============================================================================
// Main Component
// ============================================================================

const ContentStudioContent: React.FC = () => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
    const [viewMode, setViewMode] = useState<ViewMode>('grid')
    const [searchQuery, setSearchQuery] = useState('')
    const [expandedErrors, setExpandedErrors] = useState<Set<number>>(new Set())
    const [showGenerateModal, setShowGenerateModal] = useState(false)
    const [selectedContentType, setSelectedContentType] =
        useState<ContentType | null>(null)
    const [selectedContentTypes, setSelectedContentTypes] = useState<
        ContentType[]
    >([])
    const [batchMode, setBatchMode] = useState(false)
    const [selectedUnits, setSelectedUnits] = useState<KnowledgeUnit[]>([])
    const [generateTitle, setGenerateTitle] = useState('')
    const [selectedLanguage, setSelectedLanguage] = useState(DEFAULT_LANGUAGE)
    const [selectedVoice, setSelectedVoice] = useState(DEFAULT_VOICE)
    const [selectedVoiceB, setSelectedVoiceB] = useState(
        getDefaultVoicePair(DEFAULT_LANGUAGE).hostB
    )
    const [page] = useState(1)
    const pageSize = 20
    const [showProcessingNotice, setShowProcessingNotice] = useState(false)
    const [retryingIds, setRetryingIds] = useState<Set<number>>(new Set())

    // Content viewer state
    const [viewingItemId, setViewingItemId] = useState<number | null>(null)

    // Fetch content types from backend
    const { data: contentTypes = [] } = useQuery({
        queryKey: ['knowledgebot', 'content-types'],
        queryFn: () => contentStudioService.getContentTypes(),
        staleTime: 5 * 60 * 1000,
    })

    // Fetch outputs list with smart polling
    const {
        data: outputs = [],
        isLoading,
        isRefetching,
        refetch,
    } = useQuery({
        queryKey: [
            'knowledgebot',
            'content-studio',
            'outputs',
            statusFilter,
            page,
        ],
        queryFn: () =>
            contentStudioService.getOutputs(
                undefined,
                statusFilter === 'all' ? undefined : statusFilter,
                page,
                pageSize
            ),
        refetchInterval: (query) => {
            const data = query.state.data
            const hasActiveJobs = data?.some(
                (item) =>
                    item.status === 'queued' || item.status === 'processing'
            )
            return hasActiveJobs ? 5_000 : 60_000
        },
    })

    // Fetch status counts
    const { data: statusCounts = {} } = useQuery({
        queryKey: ['knowledgebot', 'content-studio', 'status-counts'],
        queryFn: () => contentStudioService.getStatusCounts(),
        refetchInterval: 30_000,
    })

    // Fetch knowledge units for picker
    const { data: knowledgeUnits = [], isLoading: isLoadingUnits } = useQuery({
        queryKey: ['knowledgebot', 'knowledge-units-picker'],
        queryFn: () =>
            knowledgeService.getKnowledgeUnits(undefined, undefined, 1, 100),
        enabled: showGenerateModal,
    })

    // Fetch single output for viewing
    const { data: viewingOutput, isLoading: isLoadingViewOutput } = useQuery({
        queryKey: ['knowledgebot', 'content-studio', 'output', viewingItemId],
        queryFn: () => contentStudioService.getOutputById(viewingItemId!),
        enabled: viewingItemId !== null,
    })

    // Generate content mutation
    const generateMutation = useMutation({
        mutationFn: (request: GenerateContentRequest) =>
            contentStudioService.generateContent(request),
        onSuccess: () => {
            toast.success(
                t(
                    'knowledgehub.contentStudio.generateSuccess',
                    'Content generation job created'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'content-studio'],
            })
            resetGenerateForm()
            setShowProcessingNotice(true)
        },
        onError: () => {
            toast.error(
                t(
                    'knowledgehub.contentStudio.generateFailed',
                    'Failed to create content generation job'
                )
            )
        },
    })

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id: number) => contentStudioService.deleteOutput(id),
        onSuccess: () => {
            toast.success(
                t('knowledgehub.contentStudio.deleteSuccess', 'Content deleted')
            )
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'content-studio'],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'knowledgehub.contentStudio.deleteFailed',
                    'Failed to delete content'
                )
            )
        },
    })

    // Retry failed content mutation with optimistic update
    const retryMutation = useMutation({
        mutationFn: (id: number) => contentStudioService.retryOutput(id),
        onMutate: (id) => {
            setRetryingIds((prev) => new Set(prev).add(id))
            // Optimistic: update item status to 'queued' so it shows in progress card
            const queryKey = [
                'knowledgebot',
                'content-studio',
                'outputs',
                statusFilter,
                page,
            ]
            const previous =
                queryClient.getQueryData<ContentStudioListItem[]>(queryKey)
            if (previous) {
                queryClient.setQueryData(
                    queryKey,
                    previous.map((item) =>
                        item.id === id
                            ? {
                                  ...item,
                                  status: 'queued' as const,
                                  progress: 0,
                              }
                            : item
                    )
                )
            }
            return { previous, queryKey }
        },
        onSuccess: (_data, id) => {
            toast.success(
                t(
                    'knowledgehub.contentStudio.retrySuccess',
                    'Content generation requeued'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'content-studio'],
            })
            setShowProcessingNotice(true)
            setRetryingIds((prev) => {
                const next = new Set(prev)
                next.delete(id)
                return next
            })
        },
        onError: (_err, id, context) => {
            toast.error(
                t(
                    'knowledgehub.contentStudio.retryFailed',
                    'Failed to retry content generation'
                )
            )
            // Rollback optimistic update
            if (context?.previous && context.queryKey) {
                queryClient.setQueryData(context.queryKey, context.previous)
            }
            setRetryingIds((prev) => {
                const next = new Set(prev)
                next.delete(id)
                return next
            })
        },
    })

    const stats = useMemo(
        () => ({
            queued: statusCounts['queued'] || 0,
            processing: statusCounts['processing'] || 0,
            completed: statusCounts['completed'] || 0,
            failed: statusCounts['failed'] || 0,
            total: Object.values(statusCounts).reduce((a, b) => a + b, 0),
        }),
        [statusCounts]
    )

    // System status for header
    const systemStatus: SystemStatus = useMemo(() => {
        if (stats.failed > 0 && stats.failed > stats.completed * 0.1)
            return 'degraded'
        if (stats.processing > 0 || stats.queued > 0) return 'loading'
        return 'healthy'
    }, [stats])

    const statusLabel = useMemo(() => {
        if (stats.processing > 0)
            return t(
                'knowledgehub.contentStudio.generatingStatus',
                '{{count}} generating',
                { count: stats.processing }
            )
        if (stats.queued > 0)
            return t(
                'knowledgehub.contentStudio.queuedStatus',
                '{{count}} queued',
                { count: stats.queued }
            )
        if (stats.failed > 0)
            return t(
                'knowledgehub.contentStudio.hasFailures',
                '{{count}} failed',
                { count: stats.failed }
            )
        return t('knowledgehub.contentStudio.readyStatus', 'Ready')
    }, [t, stats])

    // Most popular content type
    const mostPopularType = useMemo(() => {
        const typeCounts: Record<string, number> = {}
        outputs.forEach((item) => {
            if (item.status === 'completed') {
                typeCounts[item.contenttype] =
                    (typeCounts[item.contenttype] || 0) + 1
            }
        })
        const sorted = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])
        return sorted.length > 0 ? sorted[0][0].replace('_', ' ') : '-'
    }, [outputs])

    // Insight Grid
    const insights: InsightGridItem[] = useMemo(
        () => [
            {
                label: t(
                    'knowledgehub.contentStudio.totalGenerated',
                    'Total Generated'
                ),
                value: stats.completed,
                subtext:
                    stats.total > 0
                        ? t(
                              'knowledgehub.contentStudio.totalJobs',
                              '{{count}} total jobs',
                              { count: stats.total }
                          )
                        : '',
                icon: <Sparkles className="w-5 h-5" />,
                status: stats.completed > 0 ? 'good' : 'neutral',
            },
            {
                label: t('knowledgehub.contentStudio.inQueue', 'In Queue'),
                value: stats.queued + stats.processing,
                subtext:
                    stats.processing > 0
                        ? t(
                              'knowledgehub.contentStudio.processingNow',
                              '{{count}} processing',
                              { count: stats.processing }
                          )
                        : t(
                              'knowledgehub.contentStudio.noActive',
                              'No active jobs'
                          ),
                icon: <Clock className="w-5 h-5" />,
                status: stats.processing > 0 ? 'warning' : 'neutral',
            },
            {
                label: t(
                    'knowledgehub.contentStudio.mostPopular',
                    'Most Popular'
                ),
                value: mostPopularType,
                subtext: t(
                    'knowledgehub.contentStudio.contentType',
                    'Content type'
                ),
                icon: <TrendingUp className="w-5 h-5" />,
                status: 'neutral',
            },
            {
                label: t('knowledgehub.contentStudio.failedJobs', 'Failed'),
                value: stats.failed,
                subtext:
                    stats.failed > 0
                        ? t(
                              'knowledgehub.contentStudio.needsAttention',
                              'Needs attention'
                          )
                        : t('knowledgehub.contentStudio.allGood', 'All good'),
                icon: <AlertTriangle className="w-5 h-5" />,
                status: stats.failed > 0 ? 'error' : 'good',
            },
        ],
        [t, stats, mostPopularType]
    )

    // Smart Actions
    const smartActions: ActionCardProps[] = useMemo(() => {
        const actions: ActionCardProps[] = []

        // Quick Overview template
        actions.push({
            title: t(
                'knowledgehub.contentStudio.quickOverviewAction',
                'Quick Overview'
            ),
            description: t(
                'knowledgehub.contentStudio.quickOverviewDesc',
                'Generate FAQ + Study Guide'
            ),
            icon: <Zap className="w-5 h-5 text-white" />,
            iconBg: 'bg-linear-to-br from-emerald-500 to-teal-600',
            onClick: () => {
                setBatchMode(true)
                setSelectedContentTypes(['faq', 'study_guide'])
                setSelectedContentType(null)
                setShowGenerateModal(true)
            },
        })

        // Learning Pack template
        actions.push({
            title: t(
                'knowledgehub.contentStudio.learningPackAction',
                'Learning Pack'
            ),
            description: t(
                'knowledgehub.contentStudio.learningPackDesc',
                'Flashcards + Study Guide'
            ),
            icon: <BookOpen className="w-5 h-5 text-white" />,
            iconBg: 'bg-linear-to-br from-amber-500 to-orange-600',
            onClick: () => {
                setBatchMode(true)
                setSelectedContentTypes(['flashcards', 'study_guide'])
                setSelectedContentType(null)
                setShowGenerateModal(true)
            },
        })

        // Deep Dive template
        actions.push({
            title: t('knowledgehub.contentStudio.deepDiveAction', 'Deep Dive'),
            description: t(
                'knowledgehub.contentStudio.deepDiveDesc',
                'Report + Mind Map'
            ),
            icon: <FileText className="w-5 h-5 text-white" />,
            iconBg: 'bg-linear-to-br from-violet-500 to-purple-600',
            onClick: () => {
                setBatchMode(true)
                setSelectedContentTypes(['report', 'mind_map'])
                setSelectedContentType(null)
                setShowGenerateModal(true)
            },
        })

        // FAQ Generator
        actions.push({
            title: t(
                'knowledgehub.contentStudio.faqGenerator',
                'FAQ Generator'
            ),
            description: t(
                'knowledgehub.contentStudio.faqDesc',
                'Auto-generate FAQs'
            ),
            icon: <HelpCircle className="w-5 h-5 text-white" />,
            iconBg: 'bg-linear-to-br from-sky-500 to-blue-600',
            onClick: () => {
                setSelectedContentType('faq')
                setShowGenerateModal(true)
            },
        })

        return actions
    }, [t, stats.failed])

    // Filter outputs by search query
    const filteredOutputs = useMemo(() => {
        if (!searchQuery.trim()) return outputs
        const query = searchQuery.toLowerCase()
        return outputs.filter(
            (item) =>
                item.title?.toLowerCase().includes(query) ||
                item.contenttype?.toLowerCase().includes(query) ||
                item.status?.toLowerCase().includes(query)
        )
    }, [outputs, searchQuery])

    // Active jobs for progress card (queued or processing)
    const activeJobs = useMemo(() => {
        return outputs.filter(
            (item) => item.status === 'queued' || item.status === 'processing'
        )
    }, [outputs])

    const toggleError = useCallback((id: number) => {
        setExpandedErrors((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    const resetGenerateForm = () => {
        setShowGenerateModal(false)
        setSelectedContentType(null)
        setSelectedContentTypes([])
        setBatchMode(false)
        setSelectedUnits([])
        setGenerateTitle('')
        setSelectedLanguage(DEFAULT_LANGUAGE)
        setSelectedVoice(DEFAULT_VOICE)
    }

    const toggleContentType = (type: ContentType) => {
        setSelectedContentTypes((prev) =>
            prev.includes(type)
                ? prev.filter((t) => t !== type)
                : [...prev, type]
        )
    }

    const handleGenerate = async () => {
        if (selectedUnits.length === 0) return

        const typesToGenerate = batchMode
            ? selectedContentTypes
            : selectedContentType
              ? [selectedContentType]
              : []
        if (typesToGenerate.length === 0) return

        // Batch mode: create multiple jobs sequentially
        for (const contentType of typesToGenerate) {
            const isAudioVideo =
                contentType === 'audio_overview' ||
                contentType === 'video_overview'
            await generateMutation.mutateAsync({
                knowledgeunitids: selectedUnits.map((u) => u.id),
                contenttype: contentType,
                title:
                    generateTitle ||
                    `${contentType} - ${new Date().toLocaleDateString()}`,
                ...(isAudioVideo && {
                    config: {
                        language: selectedLanguage,
                        voice: selectedVoice,
                        voiceB: selectedVoiceB,
                    },
                }),
            })
        }

        if (typesToGenerate.length > 1) {
            toast.success(
                t(
                    'knowledgehub.contentStudio.batchGenerateSuccess',
                    '{{count}} content generation jobs created',
                    { count: typesToGenerate.length }
                )
            )
        }
        resetGenerateForm()
    }

    const toggleUnitSelection = (unit: KnowledgeUnit) => {
        setSelectedUnits((prev) =>
            prev.find((u) => u.id === unit.id)
                ? prev.filter((u) => u.id !== unit.id)
                : [...prev, unit]
        )
    }

    const handleViewContent = (id: number) => {
        setViewingItemId(id)
    }

    const filterTabs: { key: StatusFilter; label: string; count: number }[] = [
        { key: 'all', label: t('common.all', 'All'), count: stats.total },
        {
            key: 'queued',
            label: t('knowledgehub.contentStudio.queued', 'Queued'),
            count: stats.queued,
        },
        {
            key: 'processing',
            label: t('knowledgehub.contentStudio.processing', 'Processing'),
            count: stats.processing,
        },
        {
            key: 'completed',
            label: t('knowledgehub.contentStudio.completed', 'Completed'),
            count: stats.completed,
        },
        {
            key: 'failed',
            label: t('knowledgehub.contentStudio.failed', 'Failed'),
            count: stats.failed,
        },
    ]

    const isAudioVideoType = batchMode
        ? selectedContentTypes.some(
              (t) => t === 'audio_overview' || t === 'video_overview'
          )
        : selectedContentType === 'audio_overview' ||
          selectedContentType === 'video_overview'

    const canGenerate = batchMode
        ? selectedContentTypes.length > 0 && selectedUnits.length > 0
        : selectedContentType && selectedUnits.length > 0

    return (
        <div className="space-y-6">
            <Breadcrumb className="mb-2" />

            {/* Header with Status */}
            <PageHeader
                title={t('knowledgehub.contentStudio.title', 'Content Studio')}
                subtitle={t(
                    'knowledgehub.contentStudio.subtitle',
                    'Generate flashcards, study guides, FAQs, and more'
                )}
                icon={<Sparkles className="w-7 h-7 text-white" />}
                gradient="from-violet-600 via-purple-600 to-fuchsia-700"
                status={{ type: systemStatus, label: statusLabel }}
                actions={
                    <div className="flex items-center gap-2">
                        <Button
                            variant="glass"
                            size="sm"
                            onClick={() => refetch()}
                            disabled={isRefetching}
                            icon={
                                <RefreshCw
                                    className={
                                        isRefetching ? 'animate-spin' : ''
                                    }
                                />
                            }
                        >
                            {t('common.refresh', 'Refresh')}
                        </Button>
                        <Button
                            variant="glass"
                            size="sm"
                            onClick={() => setShowGenerateModal(true)}
                            icon={<Plus />}
                            className="bg-white/20 hover:bg-white/30 text-white"
                        >
                            {t(
                                'knowledgehub.contentStudio.generate',
                                'Generate'
                            )}
                        </Button>
                    </div>
                }
            />

            {/* Insight Zone */}
            <InsightGrid insights={insights} columns={4} />

            {/* Smart Actions - Quick Templates */}
            <SmartActions
                actions={smartActions}
                title={t(
                    'knowledgehub.contentStudio.quickTemplates',
                    'Quick Templates'
                )}
            />

            {/* Content Type Cards - Collapsible */}
            <Card className="p-4 bg-white dark:bg-slate-800/50 border-slate-200/60 dark:border-slate-700/60">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-violet-500" />
                        {t(
                            'knowledgehub.contentStudio.allContentTypes',
                            'All Content Types'
                        )}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {contentTypes.filter((ct) => ct.isenabled).length}{' '}
                        {t('knowledgehub.contentStudio.available', 'available')}
                    </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-9 gap-2 sm:gap-3">
                    {contentTypes
                        .filter((ct) => ct.isenabled)
                        .map((ct) => {
                            const colors =
                                CONTENT_TYPE_COLORS[ct.type] ||
                                CONTENT_TYPE_COLORS.flashcards
                            return (
                                <button
                                    key={ct.type}
                                    onClick={() => {
                                        setSelectedContentType(ct.type)
                                        setShowGenerateModal(true)
                                    }}
                                    className={`p-3 rounded-xl ${colors.bg} border border-transparent hover:border-current hover:shadow-md transition-all group`}
                                >
                                    <div
                                        className={`${colors.text} mb-2 flex justify-center`}
                                    >
                                        {CONTENT_TYPE_ICONS[ct.type]}
                                    </div>
                                    <p
                                        className={`text-xs font-medium ${colors.text} text-center truncate`}
                                    >
                                        {ct.name}
                                    </p>
                                </button>
                            )
                        })}
                </div>
            </Card>

            {/* Filter Tabs + Search + View Toggle */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl flex-wrap">
                        {filterTabs.map((tab) => (
                            <Button
                                key={tab.key}
                                variant={
                                    statusFilter === tab.key
                                        ? 'secondary'
                                        : 'ghost'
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
                    <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder={t(
                                'knowledgehub.contentStudio.searchPlaceholder',
                                'Search by title, type...'
                            )}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-transparent w-full"
                        />
                    </div>
                </div>
                {/* View Toggle */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    <button
                        onClick={() => setViewMode('grid')}
                        className={`p-2 rounded-md transition-colors ${
                            viewMode === 'grid'
                                ? 'bg-white dark:bg-slate-700 shadow-xs text-primary-600 dark:text-primary-400'
                                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                        title={t(
                            'knowledgehub.contentStudio.gridView',
                            'Grid View'
                        )}
                    >
                        <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setViewMode('table')}
                        className={`p-2 rounded-md transition-colors ${
                            viewMode === 'table'
                                ? 'bg-white dark:bg-slate-700 shadow-xs text-primary-600 dark:text-primary-400'
                                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                        title={t(
                            'knowledgehub.contentStudio.tableView',
                            'Table View'
                        )}
                    >
                        <List className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Active Generation Progress */}
            {activeJobs.length > 0 && (
                <GenerationProgressCard
                    jobs={activeJobs}
                    onView={(job) => handleViewContent(job.id)}
                    onRetry={(job) => retryMutation.mutate(job.id)}
                    className="max-w-2xl"
                />
            )}

            {/* Outputs Grid/Table */}
            {viewMode === 'grid' ? (
                <ContentOutputGrid
                    items={filteredOutputs}
                    isLoading={isLoading}
                    onView={(item) => handleViewContent(item.id)}
                    onDelete={(item) => deleteMutation.mutate(item.id)}
                    onRetry={(item) => retryMutation.mutate(item.id)}
                    retryingIds={retryingIds}
                    emptyMessage={t(
                        'knowledgehub.contentStudio.noOutputs',
                        'No generated content yet. Click Generate to create content.'
                    )}
                />
            ) : (
                <Card
                    padding="none"
                    className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 overflow-hidden"
                >
                    {isLoading ? (
                        <SectionLoader size="lg" padding="lg" />
                    ) : filteredOutputs.length === 0 ? (
                        <div className="p-10 text-center">
                            <Sparkles className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.contentStudio.noOutputs',
                                    'No generated content yet. Click Generate to create content.'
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
                                        render: (
                                            item: ContentStudioListItem
                                        ) => (
                                            <span className="font-mono text-sm font-medium text-primary-600 dark:text-primary-400">
                                                {item.id}
                                            </span>
                                        ),
                                    },
                                    {
                                        key: 'type',
                                        header: t(
                                            'knowledgehub.contentStudio.type',
                                            'Type'
                                        ),
                                        render: (
                                            item: ContentStudioListItem
                                        ) => {
                                            const colors =
                                                CONTENT_TYPE_COLORS[
                                                    item.contenttype
                                                ] ||
                                                CONTENT_TYPE_COLORS.flashcards
                                            return (
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={colors.text}
                                                    >
                                                        {
                                                            CONTENT_TYPE_ICONS[
                                                                item.contenttype
                                                            ]
                                                        }
                                                    </span>
                                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200 capitalize">
                                                        {item.contenttype.replace(
                                                            '_',
                                                            ' '
                                                        )}
                                                    </span>
                                                </div>
                                            )
                                        },
                                    },
                                    {
                                        key: 'title',
                                        header: t(
                                            'knowledgehub.contentStudio.titleCol',
                                            'Title'
                                        ),
                                        render: (
                                            item: ContentStudioListItem
                                        ) => (
                                            <span
                                                className="text-sm text-slate-700 dark:text-slate-200 truncate max-w-[200px]"
                                                title={item.title}
                                            >
                                                {item.title || '-'}
                                            </span>
                                        ),
                                    },
                                    {
                                        key: 'units',
                                        header: t(
                                            'knowledgehub.contentStudio.units',
                                            'Units'
                                        ),
                                        render: (
                                            item: ContentStudioListItem
                                        ) => (
                                            <span className="text-sm text-slate-500">
                                                {item.knowledgeunitcount}
                                            </span>
                                        ),
                                    },
                                    {
                                        key: 'status',
                                        header: t(
                                            'knowledgehub.contentStudio.status',
                                            'Status'
                                        ),
                                        render: (
                                            item: ContentStudioListItem
                                        ) => {
                                            const statusCfg =
                                                STATUS_COLORS[item.status] ||
                                                STATUS_COLORS.queued
                                            return (
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusCfg.bg} ${statusCfg.color}`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                    {item.language && (
                                                        <span className="px-1.5 py-0.5 text-2xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full font-medium">
                                                            {item.language.toUpperCase()}
                                                        </span>
                                                    )}
                                                </div>
                                            )
                                        },
                                    },
                                    {
                                        key: 'progress',
                                        header: t(
                                            'knowledgehub.contentStudio.progress',
                                            'Progress'
                                        ),
                                        render: (
                                            item: ContentStudioListItem
                                        ) => (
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
                                                                      : 'bg-purple-500'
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
                                        key: 'created',
                                        header: t(
                                            'knowledgehub.contentStudio.created',
                                            'Created'
                                        ),
                                        render: (
                                            item: ContentStudioListItem
                                        ) => (
                                            <DateCell
                                                date={item.addeddate}
                                                format="relative"
                                            />
                                        ),
                                    },
                                    {
                                        key: 'actions',
                                        header: t('common.actions', 'Actions'),
                                        align: 'right' as const,
                                        render: (
                                            item: ContentStudioListItem
                                        ) => (
                                            <div className="flex items-center justify-end gap-1">
                                                {item.status ===
                                                    'completed' && (
                                                    <Tooltip
                                                        content={t(
                                                            'common.view',
                                                            'View'
                                                        )}
                                                    >
                                                        <button
                                                            onClick={() =>
                                                                handleViewContent(
                                                                    item.id
                                                                )
                                                            }
                                                            className="p-1.5 text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                    </Tooltip>
                                                )}
                                                {item.status === 'failed' && (
                                                    <Tooltip
                                                        content={
                                                            retryingIds.has(
                                                                item.id
                                                            )
                                                                ? t(
                                                                      'common.retrying',
                                                                      'Retrying...'
                                                                  )
                                                                : t(
                                                                      'knowledgehub.contentStudio.retry',
                                                                      'Retry'
                                                                  )
                                                        }
                                                    >
                                                        <button
                                                            onClick={() =>
                                                                retryMutation.mutate(
                                                                    item.id
                                                                )
                                                            }
                                                            disabled={retryingIds.has(
                                                                item.id
                                                            )}
                                                            className="p-1.5 text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
                                                        >
                                                            {retryingIds.has(
                                                                item.id
                                                            ) ? (
                                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                            ) : (
                                                                <RotateCcw className="w-4 h-4" />
                                                            )}
                                                        </button>
                                                    </Tooltip>
                                                )}
                                                {item.status === 'failed' &&
                                                    item.errormessage && (
                                                        <Tooltip
                                                            content={t(
                                                                'knowledgehub.contentStudio.showError',
                                                                'Show Error'
                                                            )}
                                                        >
                                                            <button
                                                                onClick={() =>
                                                                    toggleError(
                                                                        item.id
                                                                    )
                                                                }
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
                                                        </Tooltip>
                                                    )}
                                                <Tooltip
                                                    content={t(
                                                        'common.delete',
                                                        'Delete'
                                                    )}
                                                >
                                                    <button
                                                        onClick={() =>
                                                            deleteMutation.mutate(
                                                                item.id
                                                            )
                                                        }
                                                        disabled={
                                                            deleteMutation.isPending
                                                        }
                                                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:text-slate-500 dark:hover:text-red-400 dark:hover:bg-red-950/40 rounded-lg transition-all duration-200 disabled:opacity-50"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </Tooltip>
                                            </div>
                                        ),
                                    },
                                ] as Column<ContentStudioListItem>[]
                            }
                            data={filteredOutputs}
                            keyField="id"
                            variant="default"
                            expandedRows={expandedErrors}
                            renderExpandedContent={(
                                item: ContentStudioListItem
                            ) =>
                                item.errormessage ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="px-4 py-3 bg-red-50 dark:bg-red-900/10"
                                        >
                                            <div className="flex items-start gap-2">
                                                <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                                                <pre className="text-xs text-red-700 dark:text-red-300 whitespace-pre-wrap break-words font-mono">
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
                                        title={
                                            item.title ||
                                            item.contenttype.replace('_', ' ')
                                        }
                                        statusBadge={
                                            <span
                                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusCfg.bg} ${statusCfg.color}`}
                                            >
                                                {item.status}
                                            </span>
                                        }
                                        infoItems={[
                                            {
                                                label: 'Type',
                                                value: item.contenttype.replace(
                                                    '_',
                                                    ' '
                                                ),
                                            },
                                            {
                                                label: 'Progress',
                                                value: `${item.progress}%`,
                                            },
                                            {
                                                label: 'Units',
                                                value: String(
                                                    item.knowledgeunitcount
                                                ),
                                            },
                                        ]}
                                        secondaryAmount={
                                            item.addeddate
                                                ? new Date(
                                                      item.addeddate
                                                  ).toLocaleDateString()
                                                : '-'
                                        }
                                        actions={
                                            <div className="flex items-center gap-1">
                                                {item.status ===
                                                    'completed' && (
                                                    <button
                                                        onClick={() =>
                                                            handleViewContent(
                                                                item.id
                                                            )
                                                        }
                                                        className="p-1.5 text-slate-500 hover:text-primary-600 rounded-lg transition-colors"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                )}
                                                {item.status === 'failed' && (
                                                    <button
                                                        onClick={() =>
                                                            retryMutation.mutate(
                                                                item.id
                                                            )
                                                        }
                                                        disabled={retryingIds.has(
                                                            item.id
                                                        )}
                                                        className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg transition-colors disabled:opacity-50"
                                                    >
                                                        {retryingIds.has(
                                                            item.id
                                                        ) ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <RotateCcw className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() =>
                                                        deleteMutation.mutate(
                                                            item.id
                                                        )
                                                    }
                                                    disabled={
                                                        deleteMutation.isPending
                                                    }
                                                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:text-slate-500 dark:hover:text-red-400 dark:hover:bg-red-950/40 rounded-lg transition-all duration-200 disabled:opacity-50"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        }
                                    />
                                )
                            }}
                        />
                    )}
                </Card>
            )}

            {/* Generate Modal */}
            <Modal
                isOpen={showGenerateModal}
                onClose={resetGenerateForm}
                size="xl"
                showCloseButton={false}
                customHeader={
                    <div className="relative overflow-hidden rounded-xl p-3 bg-linear-to-br from-purple-500 to-purple-600">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                        <div className="relative flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-lg">
                                    <Sparkles className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h4 className="font-display text-base font-semibold text-white">
                                        {t(
                                            'knowledgehub.contentStudio.generateTitle',
                                            'Generate Content'
                                        )}
                                    </h4>
                                    <p className="text-xs text-white/80">
                                        {t(
                                            'knowledgehub.contentStudio.generateSubtitle',
                                            'Create content from knowledge units'
                                        )}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={resetGenerateForm}
                                className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                            >
                                <X className="w-4 h-4 text-white" />
                            </button>
                        </div>
                    </div>
                }
                footer={
                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={resetGenerateForm}
                            disabled={generateMutation.isPending}
                            className="px-5 py-2 border border-slate-300 dark:border-slate-600 rounded-full text-gray-700 dark:text-gray-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 text-sm"
                        >
                            {t('common.cancel', 'Cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={handleGenerate}
                            disabled={
                                !canGenerate || generateMutation.isPending
                            }
                            className="px-5 py-2 bg-linear-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white rounded-full font-medium transition-all duration-200 hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                        >
                            {generateMutation.isPending ? (
                                <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : batchMode ? (
                                <Layers className="w-4 h-4" />
                            ) : (
                                <Sparkles className="w-4 h-4" />
                            )}
                            {generateMutation.isPending
                                ? t('common.generating', 'Generating...')
                                : batchMode && selectedContentTypes.length > 1
                                  ? t(
                                        'knowledgehub.contentStudio.generateBatch',
                                        'Generate {{count}}',
                                        { count: selectedContentTypes.length }
                                    )
                                  : t(
                                        'knowledgehub.contentStudio.generate',
                                        'Generate'
                                    )}
                        </button>
                    </div>
                }
            >
                <div className="space-y-4">
                    {/* Mode Toggle & Quick Templates */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                                {t(
                                    'knowledgehub.contentStudio.quickTemplates',
                                    'Quick Templates'
                                )}
                            </label>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setBatchMode(!batchMode)
                                if (!batchMode) {
                                    // Switching to batch mode - copy single selection to array
                                    if (selectedContentType) {
                                        setSelectedContentTypes([
                                            selectedContentType,
                                        ])
                                        setSelectedContentType(null)
                                    }
                                } else {
                                    // Switching to single mode - take first from array
                                    if (selectedContentTypes.length > 0) {
                                        setSelectedContentType(
                                            selectedContentTypes[0]
                                        )
                                        setSelectedContentTypes([])
                                    }
                                }
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                                batchMode
                                    ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-700'
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-600'
                            }`}
                        >
                            <Layers className="w-3.5 h-3.5" />
                            {batchMode
                                ? t(
                                      'knowledgehub.contentStudio.batchModeOn',
                                      'Batch Mode'
                                  )
                                : t(
                                      'knowledgehub.contentStudio.batchModeOff',
                                      'Single'
                                  )}
                        </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                // Quick Overview: FAQ + Study Guide (batch)
                                setBatchMode(true)
                                setSelectedContentTypes(['faq', 'study_guide'])
                                setSelectedContentType(null)
                            }}
                            className="px-3 py-1.5 text-xs font-medium rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200/50 dark:border-emerald-700/50 transition-colors"
                        >
                            {t(
                                'knowledgehub.contentStudio.quickOverview',
                                'Quick Overview'
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                // Deep Dive: Report + Mind Map (batch)
                                setBatchMode(true)
                                setSelectedContentTypes(['report', 'mind_map'])
                                setSelectedContentType(null)
                            }}
                            className="px-3 py-1.5 text-xs font-medium rounded-full bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 border border-violet-200/50 dark:border-violet-700/50 transition-colors"
                        >
                            {t(
                                'knowledgehub.contentStudio.deepDive',
                                'Deep Dive'
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                // Learning Pack: Flashcards + Study Guide (batch)
                                setBatchMode(true)
                                setSelectedContentTypes([
                                    'flashcards',
                                    'study_guide',
                                ])
                                setSelectedContentType(null)
                            }}
                            className="px-3 py-1.5 text-xs font-medium rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200/50 dark:border-amber-700/50 transition-colors"
                        >
                            {t(
                                'knowledgehub.contentStudio.learningPack',
                                'Learning Pack'
                            )}
                        </button>
                    </div>

                    {/* Step 1: Select Content Type */}
                    <ContentTypeSelector
                        contentTypes={contentTypes}
                        selectedType={selectedContentType}
                        selectedTypes={selectedContentTypes}
                        multiSelect={batchMode}
                        onSelectType={(type) => {
                            setSelectedContentType(type)
                            // Reset language/voice when switching types
                            if (
                                type &&
                                (type === 'audio_overview' ||
                                    type === 'video_overview')
                            ) {
                                setSelectedLanguage(DEFAULT_LANGUAGE)
                                setSelectedVoice(DEFAULT_VOICE)
                            }
                        }}
                        onToggleType={toggleContentType}
                    />

                    {/* Audio/Video Settings */}
                    {isAudioVideoType && (
                        <AudioVideoSettings
                            selectedLanguage={selectedLanguage}
                            selectedVoice={selectedVoice}
                            selectedVoiceB={selectedVoiceB}
                            onLanguageChange={(lang) => {
                                setSelectedLanguage(lang)
                                const pair = getDefaultVoicePair(lang)
                                setSelectedVoice(pair.hostA)
                                setSelectedVoiceB(pair.hostB)
                            }}
                            onVoiceChange={setSelectedVoice}
                            onVoiceBChange={setSelectedVoiceB}
                        />
                    )}

                    {/* Step 2: Select Knowledge Units */}
                    <KnowledgeUnitPicker
                        units={knowledgeUnits}
                        selectedUnits={selectedUnits}
                        onToggleUnit={toggleUnitSelection}
                        isLoading={isLoadingUnits}
                        maxHeight="12rem"
                    />

                    {/* Step 3: Title (Optional) */}
                    <div>
                        <Input
                            id="content-title"
                            label={t(
                                'knowledgehub.contentStudio.enterTitle',
                                'Title (Optional)'
                            )}
                            value={generateTitle}
                            onChange={(e) => setGenerateTitle(e.target.value)}
                            placeholder={t(
                                'knowledgehub.contentStudio.titlePlaceholder',
                                'Enter a title for your content...'
                            )}
                        />
                    </div>
                </div>
            </Modal>

            {/* Content Viewer Modal */}
            <ContentViewerModal
                isOpen={viewingItemId !== null}
                onClose={() => setViewingItemId(null)}
                output={viewingOutput ?? null}
                isLoading={isLoadingViewOutput}
            />

            <ConfirmDialog
                isOpen={showProcessingNotice}
                onClose={() => setShowProcessingNotice(false)}
                onConfirm={() => setShowProcessingNotice(false)}
                title={t(
                    'knowledgehub.contentStudio.queuedTitle',
                    'Content Generation Queued'
                )}
                description={t(
                    'knowledgehub.contentStudio.queuedDescription',
                    'Your content generation job has been queued and will be processed in the background. You can come back later to check the status on this page.'
                )}
                confirmLabel={t('common.ok', 'OK')}
                variant="info"
            />
        </div>
    )
}

const ContentStudioPage: React.FC = () => (
    <ErrorBoundary>
        <ContentStudioContent />
    </ErrorBoundary>
)

export default ContentStudioPage
