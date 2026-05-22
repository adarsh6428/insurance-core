/**
 * Unit Content Studio - Embedded mini Content Studio for Knowledge Unit detail page
 * Reuses shared components from the main Content Studio
 */
import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    Sparkles,
    RefreshCw,
    Trash2,
    Eye,
    Plus,
    X,
    ChevronDown,
    ChevronUp,
    AlertTriangle,
    RotateCcw,
    Layers,
    Search,
} from 'lucide-react'
import { Card, SectionLoader, Tooltip } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/form-inputs/Input'
import { contentStudioService } from '@/modules/knowledgebot/services/knowledgeBotService'
import { toast } from '@/utils/toast'
import { STATUS_COLORS } from '@/modules/knowledgebot/config'

// Reuse shared components
import { ContentViewerModal } from './Viewers'
import { ContentTypeSelector, AudioVideoSettings } from './Generate'
import {
    CONTENT_TYPE_ICONS,
    CONTENT_TYPE_COLORS,
    DEFAULT_LANGUAGE,
    getDefaultVoicePair,
} from '../constants/contentTypeConfig'

import type {
    ContentStudioListItem,
    ContentType,
    KnowledgeUnit,
    GenerateContentRequest,
} from '@/modules/knowledgebot/types'

interface UnitContentStudioProps {
    unit: KnowledgeUnit
}

const UnitContentStudio: React.FC<UnitContentStudioProps> = ({ unit }) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    // State
    const [showGenerateModal, setShowGenerateModal] = useState(false)
    const [selectedContentType, setSelectedContentType] =
        useState<ContentType | null>(null)
    const [generateTitle, setGenerateTitle] = useState('')
    const [selectedLanguage, setSelectedLanguage] = useState(DEFAULT_LANGUAGE)
    const [selectedVoice, setSelectedVoice] = useState(
        getDefaultVoicePair(DEFAULT_LANGUAGE).hostA
    )
    const [selectedVoiceB, setSelectedVoiceB] = useState(
        getDefaultVoicePair(DEFAULT_LANGUAGE).hostB
    )
    const [expandedErrors, setExpandedErrors] = useState<Set<number>>(new Set())
    const [viewingItemId, setViewingItemId] = useState<number | null>(null)
    const [searchQuery, setSearchQuery] = useState('')

    // Fetch content types from backend
    const { data: contentTypes = [] } = useQuery({
        queryKey: ['knowledgebot', 'content-types'],
        queryFn: () => contentStudioService.getContentTypes(),
        staleTime: 5 * 60 * 1000,
    })

    // Fetch outputs for this unit - use backend filter
    const {
        data: outputs = [],
        isLoading,
        isRefetching,
        refetch,
    } = useQuery({
        queryKey: ['knowledgebot', 'content-studio', 'unit', unit.id],
        queryFn: () =>
            contentStudioService.getOutputs(
                undefined,
                undefined,
                1,
                100,
                unit.id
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

    // Fetch output for viewing
    const { data: viewingOutput, isLoading: isLoadingViewOutput } = useQuery({
        queryKey: ['knowledgebot', 'content-studio', 'output', viewingItemId],
        queryFn: () => contentStudioService.getOutputById(viewingItemId!),
        enabled: viewingItemId !== null,
    })

    // Mutations
    const generateMutation = useMutation({
        mutationFn: (request: GenerateContentRequest) =>
            contentStudioService.generateContent(request),
        onSuccess: () => {
            toast.success(
                t(
                    'knowledgehub.contentStudio.generateSuccess',
                    'Content generation started'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'content-studio'],
            })
            resetForm()
        },
        onError: () =>
            toast.error(
                t(
                    'knowledgehub.contentStudio.generateFailed',
                    'Failed to start generation'
                )
            ),
    })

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
        onError: () =>
            toast.error(
                t('knowledgehub.contentStudio.deleteFailed', 'Failed to delete')
            ),
    })

    const retryMutation = useMutation({
        mutationFn: (id: number) => contentStudioService.retryOutput(id),
        onSuccess: () => {
            toast.success(
                t(
                    'knowledgehub.contentStudio.retrySuccess',
                    'Retrying generation'
                )
            )
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'content-studio'],
            })
        },
        onError: () =>
            toast.error(
                t('knowledgehub.contentStudio.retryFailed', 'Failed to retry')
            ),
    })

    const resetForm = () => {
        setShowGenerateModal(false)
        setSelectedContentType(null)
        setGenerateTitle('')
        setSelectedLanguage(DEFAULT_LANGUAGE)
        const defaultPair = getDefaultVoicePair(DEFAULT_LANGUAGE)
        setSelectedVoice(defaultPair.hostA)
        setSelectedVoiceB(defaultPair.hostB)
    }

    const handleGenerate = () => {
        if (!selectedContentType) return
        const isAudioVideo =
            selectedContentType === 'audio_overview' ||
            selectedContentType === 'video_overview'
        generateMutation.mutate({
            knowledgeunitids: [unit.id],
            contenttype: selectedContentType,
            title:
                generateTitle ||
                `${unit.title} - ${selectedContentType.replace('_', ' ')}`,
            categorycode: unit.categorycode,
            ...(isAudioVideo && {
                config: {
                    language: selectedLanguage,
                    voice: selectedVoice,
                    voiceB: selectedVoiceB,
                },
            }),
        })
    }

    const toggleError = (id: number) => {
        setExpandedErrors((prev) => {
            const next = new Set(prev)
            if (next.has(id)) {
                next.delete(id)
            } else {
                next.add(id)
            }
            return next
        })
    }

    // Filter outputs by search query
    const filteredOutputs = useMemo(() => {
        if (!searchQuery.trim()) return outputs || []
        const query = searchQuery.toLowerCase()
        return (outputs || []).filter(
            (item) =>
                item.title?.toLowerCase().includes(query) ||
                item.contenttype?.toLowerCase().includes(query) ||
                item.status?.toLowerCase().includes(query)
        )
    }, [outputs, searchQuery])

    // Group outputs by type for badges
    const outputsByType = useMemo(() => {
        const groups: Record<string, ContentStudioListItem[]> = {}
        ;(outputs || []).forEach((item) => {
            if (!groups[item.contenttype]) groups[item.contenttype] = []
            groups[item.contenttype].push(item)
        })
        return groups
    }, [outputs])

    const isAudioVideoType =
        selectedContentType === 'audio_overview' ||
        selectedContentType === 'video_overview'

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-purple-100 to-purple-50 dark:from-slate-700 dark:to-slate-800 border border-purple-200 dark:border-slate-600">
                        <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 font-display">
                            {t(
                                'knowledgehub.contentStudio.title',
                                'Content Studio'
                            )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {(outputs || []).length}{' '}
                            {t(
                                'knowledgehub.contentStudio.itemsGenerated',
                                'items generated'
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetch()}
                        disabled={isRefetching}
                        icon={
                            <RefreshCw
                                className={isRefetching ? 'animate-spin' : ''}
                            />
                        }
                    >
                        {t('common.refresh', 'Refresh')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setShowGenerateModal(true)}
                        icon={<Plus />}
                    >
                        {t('knowledgehub.contentStudio.generate', 'Generate')}
                    </Button>
                </div>
            </div>

            {/* Content Type Quick Actions */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
                {contentTypes
                    .filter((ct) => ct.isenabled)
                    .map((ct) => {
                        const colors =
                            CONTENT_TYPE_COLORS[ct.type] ||
                            CONTENT_TYPE_COLORS.flashcards
                        const count = outputsByType[ct.type]?.length || 0
                        return (
                            <button
                                key={ct.type}
                                onClick={() => {
                                    setSelectedContentType(ct.type)
                                    setShowGenerateModal(true)
                                }}
                                className={`relative p-2.5 rounded-xl ${colors.bg} border border-transparent hover:border-current transition-all`}
                            >
                                <div
                                    className={`${colors.text} mb-1.5 flex justify-center`}
                                >
                                    {CONTENT_TYPE_ICONS[ct.type]}
                                </div>
                                <p
                                    className={`text-2xs font-medium ${colors.text} text-center truncate`}
                                >
                                    {ct.name}
                                </p>
                                {count > 0 && (
                                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-800 dark:bg-white text-white dark:text-slate-800 text-2xs font-bold flex items-center justify-center">
                                        {count}
                                    </span>
                                )}
                            </button>
                        )
                    })}
            </div>

            {/* Search */}
            {(outputs || []).length > 0 && (
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder={t(
                            'knowledgehub.contentStudio.searchPlaceholder',
                            'Search by title, type...'
                        )}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-transparent w-full sm:w-64"
                    />
                </div>
            )}

            {/* Generated Content List */}
            <Card
                padding="none"
                className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 overflow-hidden"
            >
                {isLoading ? (
                    <SectionLoader size="md" padding="md" />
                ) : filteredOutputs.length === 0 ? (
                    <div className="p-8 text-center">
                        <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
                            {searchQuery
                                ? t(
                                      'knowledgehub.contentStudio.noSearchResults',
                                      'No content matches your search'
                                  )
                                : t(
                                      'knowledgehub.contentStudio.noContentForUnit',
                                      'No content generated from this unit yet'
                                  )}
                        </p>
                        {!searchQuery && (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => setShowGenerateModal(true)}
                                icon={<Plus />}
                            >
                                {t(
                                    'knowledgehub.contentStudio.generateFirst',
                                    'Generate Content'
                                )}
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-700">
                        {filteredOutputs.map((item) => (
                            <ContentListItem
                                key={item.id}
                                item={item}
                                isErrorExpanded={expandedErrors.has(item.id)}
                                onToggleError={() => toggleError(item.id)}
                                onView={() => setViewingItemId(item.id)}
                                onRetry={() => retryMutation.mutate(item.id)}
                                onDelete={() => deleteMutation.mutate(item.id)}
                                isRetrying={retryMutation.isPending}
                                isDeleting={deleteMutation.isPending}
                            />
                        ))}
                    </div>
                )}
            </Card>

            {/* Generate Modal */}
            <Modal
                isOpen={showGenerateModal}
                onClose={resetForm}
                size="lg"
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
                                            'knowledgehub.contentStudio.generateFromUnit',
                                            'Generate from Unit'
                                        )}
                                    </h4>
                                    <p className="text-xs text-white/80 truncate max-w-[200px]">
                                        {unit.title}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={resetForm}
                                className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                            >
                                <X className="w-4 h-4 text-white" />
                            </button>
                        </div>
                    </div>
                }
                footer={
                    <div className="flex items-center justify-end gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={resetForm}
                            disabled={generateMutation.isPending}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleGenerate}
                            disabled={
                                !selectedContentType ||
                                generateMutation.isPending
                            }
                            loading={generateMutation.isPending}
                            icon={<Sparkles />}
                        >
                            {t(
                                'knowledgehub.contentStudio.generate',
                                'Generate'
                            )}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <ContentTypeSelector
                        contentTypes={contentTypes}
                        selectedType={selectedContentType}
                        onSelectType={(type) => {
                            setSelectedContentType(type)
                            if (
                                type &&
                                (type === 'audio_overview' ||
                                    type === 'video_overview')
                            ) {
                                setSelectedLanguage(DEFAULT_LANGUAGE)
                                const defaultPair =
                                    getDefaultVoicePair(DEFAULT_LANGUAGE)
                                setSelectedVoice(defaultPair.hostA)
                                setSelectedVoiceB(defaultPair.hostB)
                            }
                        }}
                    />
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
                    <Input
                        id="content-title"
                        label={t(
                            'knowledgehub.contentStudio.enterTitle',
                            'Title (Optional)'
                        )}
                        value={generateTitle}
                        onChange={(e) => setGenerateTitle(e.target.value)}
                        placeholder={`${unit.title} - ${selectedContentType?.replace('_', ' ') || 'content'}`}
                    />
                </div>
            </Modal>

            {/* Content Viewer Modal - Reused component */}
            <ContentViewerModal
                isOpen={viewingItemId !== null}
                onClose={() => setViewingItemId(null)}
                output={viewingOutput ?? null}
                isLoading={isLoadingViewOutput}
            />
        </div>
    )
}

// Content List Item - extracted for readability
const ContentListItem: React.FC<{
    item: ContentStudioListItem
    isErrorExpanded: boolean
    onToggleError: () => void
    onView: () => void
    onRetry: () => void
    onDelete: () => void
    isRetrying: boolean
    isDeleting: boolean
}> = ({
    item,
    isErrorExpanded,
    onToggleError,
    onView,
    onRetry,
    onDelete,
    isRetrying,
    isDeleting,
}) => {
    const { t } = useTranslation()
    const colors =
        CONTENT_TYPE_COLORS[item.contenttype] || CONTENT_TYPE_COLORS.flashcards
    const statusCfg = STATUS_COLORS[item.status] || STATUS_COLORS.queued

    return (
        <div>
            <div className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <div
                        className={`w-9 h-9 rounded-lg ${colors.bg} flex items-center justify-center shrink-0`}
                    >
                        <span className={colors.text}>
                            {CONTENT_TYPE_ICONS[item.contenttype]}
                        </span>
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                            {item.title || item.contenttype.replace('_', ' ')}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-medium ${statusCfg.bg} ${statusCfg.color}`}
                            >
                                {item.status}
                            </span>
                            {(item.status === 'queued' ||
                                item.status === 'processing') && (
                                <span className="text-xs text-slate-500">
                                    {item.progress}%
                                </span>
                            )}
                            {item.language && (
                                <span className="px-1.5 py-0.5 text-2xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full font-medium">
                                    {item.language.toUpperCase()}
                                </span>
                            )}
                            <span className="text-xs text-slate-400">
                                {item.addeddate
                                    ? new Date(
                                          item.addeddate
                                      ).toLocaleDateString()
                                    : ''}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    {item.status === 'completed' && (
                        <>
                            <Tooltip content={t('common.view', 'View')}>
                                <button
                                    onClick={onView}
                                    className="p-1.5 text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                >
                                    <Eye className="w-4 h-4" />
                                </button>
                            </Tooltip>
                            <Tooltip
                                content={t(
                                    'knowledgehub.contentStudio.regenerate',
                                    'Regenerate'
                                )}
                            >
                                <button
                                    onClick={onRetry}
                                    disabled={isRetrying}
                                    className="p-1.5 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                </button>
                            </Tooltip>
                        </>
                    )}
                    {item.status === 'failed' && (
                        <>
                            <Tooltip
                                content={t(
                                    'knowledgehub.contentStudio.retry',
                                    'Retry'
                                )}
                            >
                                <button
                                    onClick={onRetry}
                                    disabled={isRetrying}
                                    className="p-1.5 text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                </button>
                            </Tooltip>
                            {item.errormessage && (
                                <button
                                    onClick={onToggleError}
                                    className="p-1.5 text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                >
                                    {isErrorExpanded ? (
                                        <ChevronUp className="w-4 h-4" />
                                    ) : (
                                        <ChevronDown className="w-4 h-4" />
                                    )}
                                </button>
                            )}
                        </>
                    )}
                    <Tooltip content={t('common.delete', 'Delete')}>
                        <button
                            onClick={onDelete}
                            disabled={isDeleting}
                            className="p-1.5 text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </Tooltip>
                </div>
            </div>
            {isErrorExpanded && item.errormessage && (
                <div className="px-4 pb-4">
                    <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/30">
                        <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                        <pre className="text-xs text-red-700 dark:text-red-300 whitespace-pre-wrap break-words font-mono">
                            {item.errormessage}
                        </pre>
                    </div>
                </div>
            )}
        </div>
    )
}

export default UnitContentStudio
