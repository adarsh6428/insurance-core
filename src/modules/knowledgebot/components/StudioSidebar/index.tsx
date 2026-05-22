/**
 * StudioSidebar - Quick generation buttons + recent outputs sidebar
 * Part of the Unified Workspace
 */
import React, { useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    Sparkles,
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
    Loader2,
    ChevronRight,
    RefreshCw,
} from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { SectionLoader } from '@/components/ui'
import { contentStudioService } from '@/modules/knowledgebot/services/knowledgeBotService'
import { ConfirmDialog } from '@/modules/knowledgebot/components/ConfirmDialog'
import { toast } from '@/utils/toast'
import type {
    ContentStudioListItem,
    ContentType,
    GenerateContentRequest,
} from '@/modules/knowledgebot/types'
import { ContentTypeValue } from '@/modules/knowledgebot/types'

interface StudioSidebarProps {
    /** Selected unit IDs for generation */
    selectedUnitIds: number[]
    /** Category code for generated content */
    categoryCode?: string
    /** Title for generated content */
    title?: string
    /** Callback when generation starts */
    onGenerationStarted?: (contentType: ContentType) => void
    /** Callback when view output is clicked */
    onViewOutput?: (output: ContentStudioListItem) => void
    /** Hide internal header (when parent provides its own) */
    hideHeader?: boolean
    className?: string
}

// Quick generate button config
interface QuickGenerateConfig {
    type: ContentType
    label: string
    icon: React.ReactNode
    color: string
    isAudioVideo?: boolean
}

const QUICK_GENERATE_OPTIONS: QuickGenerateConfig[] = [
    {
        type: ContentTypeValue.FLASHCARDS,
        label: 'Flashcards',
        icon: <BookOpen className="w-4 h-4" />,
        color: 'text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/30 hover:bg-violet-200 dark:hover:bg-violet-900/50',
    },
    {
        type: ContentTypeValue.FAQ,
        label: 'FAQ',
        icon: <HelpCircle className="w-4 h-4" />,
        color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30 hover:bg-emerald-200 dark:hover:bg-emerald-900/50',
    },
    {
        type: ContentTypeValue.STUDY_GUIDE,
        label: 'Study Guide',
        icon: <FileText className="w-4 h-4" />,
        color: 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-900/50',
    },
    {
        type: ContentTypeValue.MIND_MAP,
        label: 'Mind Map',
        icon: <BarChart3 className="w-4 h-4" />,
        color: 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30 hover:bg-amber-200 dark:hover:bg-amber-900/50',
    },
    {
        type: ContentTypeValue.AUDIO_OVERVIEW,
        label: 'Audio',
        icon: <AudioLines className="w-4 h-4" />,
        color: 'text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30 hover:bg-purple-200 dark:hover:bg-purple-900/50',
        isAudioVideo: true,
    },
]

// Content type icons for recent outputs
const TYPE_ICONS: Record<ContentType, React.ReactNode> = {
    [ContentTypeValue.FLASHCARDS]: <BookOpen className="w-3.5 h-3.5" />,
    [ContentTypeValue.FAQ]: <HelpCircle className="w-3.5 h-3.5" />,
    [ContentTypeValue.STUDY_GUIDE]: <FileText className="w-3.5 h-3.5" />,
    [ContentTypeValue.MIND_MAP]: <BarChart3 className="w-3.5 h-3.5" />,
    [ContentTypeValue.TIMELINE]: <Clock className="w-3.5 h-3.5" />,
    [ContentTypeValue.DATA_TABLE]: <Table2 className="w-3.5 h-3.5" />,
    [ContentTypeValue.REPORT]: <FileBarChart className="w-3.5 h-3.5" />,
    [ContentTypeValue.AUDIO_OVERVIEW]: <AudioLines className="w-3.5 h-3.5" />,
    [ContentTypeValue.VIDEO_OVERVIEW]: <Video className="w-3.5 h-3.5" />,
}

export const StudioSidebar: React.FC<StudioSidebarProps> = ({
    selectedUnitIds,
    categoryCode,
    title,
    onGenerationStarted,
    onViewOutput,
    hideHeader = false,
    className = '',
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const queryClient = useQueryClient()

    // Track generating content types
    const [generatingTypes, setGeneratingTypes] = React.useState<
        Set<ContentType>
    >(new Set())
    const [showProcessingNotice, setShowProcessingNotice] = useState(false)

    // Fetch recent outputs
    const {
        data: recentOutputs = [],
        isLoading: isLoadingOutputs,
        refetch,
    } = useQuery({
        queryKey: ['knowledgebot', 'content-studio', 'recent'],
        queryFn: () =>
            contentStudioService.getOutputs(undefined, undefined, 1, 10),
        staleTime: 30_000,
        refetchInterval: (query) => {
            const data = query.state.data
            const hasActiveJobs = data?.some(
                (item) =>
                    item.status === 'queued' || item.status === 'processing'
            )
            return hasActiveJobs ? 5_000 : 60_000
        },
    })

    // Generate mutation
    const generateMutation = useMutation({
        mutationFn: (request: GenerateContentRequest) =>
            contentStudioService.generateContent(request),
        onSuccess: (_, variables) => {
            toast.success(
                t('knowledgehub.studio.started', 'Generation started')
            )
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'content-studio'],
            })
            onGenerationStarted?.(variables.contenttype)
            setShowProcessingNotice(true)
            setGeneratingTypes((prev) => {
                const next = new Set(prev)
                next.delete(variables.contenttype)
                return next
            })
        },
        onError: (_, variables) => {
            toast.error(
                t('knowledgehub.studio.failed', 'Failed to start generation')
            )
            setGeneratingTypes((prev) => {
                const next = new Set(prev)
                next.delete(variables.contenttype)
                return next
            })
        },
    })

    // Handle quick generate
    const handleQuickGenerate = useCallback(
        (config: QuickGenerateConfig) => {
            if (selectedUnitIds.length === 0) {
                toast.error(
                    t('knowledgehub.studio.noUnits', 'Select sources first')
                )
                return
            }

            setGeneratingTypes((prev) => new Set(prev).add(config.type))

            generateMutation.mutate({
                knowledgeunitids: selectedUnitIds,
                contenttype: config.type,
                title: title || `Generated ${config.label}`,
                categorycode: categoryCode,
                ...(config.isAudioVideo && {
                    config: {
                        language: 'en-US',
                        voice: 'en_US-amy-medium',
                    },
                }),
            })
        },
        [selectedUnitIds, title, categoryCode, generateMutation, t]
    )

    // Filter active/recent outputs
    // Filter outputs to those relevant to selected units
    const filterBySelectedUnits = useCallback(
        (outputs: ContentStudioListItem[]) => {
            if (selectedUnitIds.length === 0) return outputs
            return outputs.filter((o) => {
                if (!o.knowledgeunitids || o.knowledgeunitids.length === 0)
                    return false
                return o.knowledgeunitids.some((id) =>
                    selectedUnitIds.includes(id)
                )
            })
        },
        [selectedUnitIds]
    )

    const activeOutputs = useMemo(() => {
        return filterBySelectedUnits(
            recentOutputs.filter(
                (o) => o.status === 'processing' || o.status === 'queued'
            )
        )
    }, [recentOutputs, filterBySelectedUnits])

    const completedOutputs = useMemo(() => {
        return filterBySelectedUnits(
            recentOutputs.filter((o) => o.status === 'completed')
        ).slice(0, 5)
    }, [recentOutputs, filterBySelectedUnits])

    return (
        <div
            className={`flex flex-col h-full bg-white dark:bg-slate-900 ${className}`}
        >
            {/* Header */}
            {!hideHeader && (
                <div className="shrink-0 p-3 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-purple-500" />
                            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {t('knowledgehub.studio.title', 'Studio')}
                            </h3>
                        </div>
                        <button
                            onClick={() => refetch()}
                            aria-label={t('common.refresh', 'Refresh')}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Quick Generate Section */}
            <div className="shrink-0 p-3 border-b border-slate-200 dark:border-slate-700">
                <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    {t('knowledgehub.studio.quickGenerate', 'Quick Generate')}
                </h4>
                <div className="grid grid-cols-2 gap-2">
                    {QUICK_GENERATE_OPTIONS.map((config) => {
                        const isGenerating = generatingTypes.has(config.type)
                        return (
                            <Tooltip key={config.type} content={config.label}>
                                <button
                                    onClick={() => handleQuickGenerate(config)}
                                    disabled={
                                        isGenerating ||
                                        selectedUnitIds.length === 0
                                    }
                                    className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg transition-all ${config.color} disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                    {isGenerating ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        config.icon
                                    )}
                                    <span className="text-xs font-medium">
                                        {config.label}
                                    </span>
                                </button>
                            </Tooltip>
                        )
                    })}
                </div>
                {selectedUnitIds.length === 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-2">
                        {t(
                            'knowledgehub.studio.selectFirst',
                            'Select sources to generate'
                        )}
                    </p>
                )}
                {selectedUnitIds.length > 0 && (
                    <p className="text-xs text-primary-600 dark:text-primary-400 text-center mt-2">
                        {selectedUnitIds.length}{' '}
                        {t(
                            'knowledgehub.studio.unitsSelected',
                            'units selected'
                        )}
                    </p>
                )}
            </div>

            {/* Active Jobs */}
            {activeOutputs.length > 0 && (
                <div className="shrink-0 p-3 border-b border-slate-200 dark:border-slate-700 bg-blue-50/50 dark:bg-blue-900/10">
                    <h4 className="text-xs font-medium text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        {t('knowledgehub.studio.inProgress', 'In Progress')}
                    </h4>
                    <div className="space-y-1.5">
                        {activeOutputs.map((output) => (
                            <div
                                key={output.id}
                                className="flex items-center gap-2 px-2 py-1.5 bg-white dark:bg-slate-800 rounded-lg"
                            >
                                <div className="shrink-0 text-blue-500">
                                    {TYPE_ICONS[output.contenttype] || (
                                        <FileText className="w-3.5 h-3.5" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                                        {output.title || output.contenttype}
                                    </p>
                                    <div className="flex items-center gap-1 mt-0.5">
                                        <div className="flex-1 h-1 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-blue-500 rounded-full transition-all"
                                                style={{
                                                    width: `${output.progress || 0}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="text-2xs text-slate-500 tabular-nums">
                                            {output.progress || 0}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Recent Outputs */}
            <div className="flex-1 overflow-y-auto p-3">
                <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    {t('knowledgehub.studio.recent', 'Recent')}
                </h4>
                {isLoadingOutputs ? (
                    <SectionLoader size="sm" padding="sm" />
                ) : completedOutputs.length === 0 ? (
                    <div className="text-center py-6">
                        <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.studio.noRecent',
                                'No recent outputs'
                            )}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-1">
                        {completedOutputs.map((output) => (
                            <button
                                key={output.id}
                                onClick={() => onViewOutput?.(output)}
                                className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left group"
                            >
                                <div className="shrink-0 w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:bg-primary-100 dark:group-hover:bg-primary-900/30 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                    {TYPE_ICONS[output.contenttype] || (
                                        <FileText className="w-3.5 h-3.5" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                        {output.title || output.contenttype}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        {output.contenttype.replace('_', ' ')}
                                    </p>
                                </div>
                                <Eye className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* View All Link */}
            <div className="shrink-0 p-3 border-t border-slate-200 dark:border-slate-700">
                <button
                    onClick={() => navigate('/knowledgehub/content-studio')}
                    className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                    <span>
                        {t('knowledgehub.studio.viewAll', 'View all outputs')}
                    </span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
            </div>
            <ConfirmDialog
                isOpen={showProcessingNotice}
                onClose={() => setShowProcessingNotice(false)}
                onConfirm={() => setShowProcessingNotice(false)}
                title={t(
                    'knowledgehub.oneClick.queuedTitle',
                    'Content Generation Queued'
                )}
                description={t(
                    'knowledgehub.oneClick.queuedDescription',
                    'Your content generation job has been queued and will be processed in the background. You can come back later to check the status in Content Studio.'
                )}
                confirmLabel={t('common.ok', 'OK')}
                variant="info"
            />
        </div>
    )
}

export default StudioSidebar
