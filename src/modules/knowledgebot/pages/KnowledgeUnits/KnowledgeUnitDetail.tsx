/**
 * View Knowledge Unit - Detail page for a single knowledge unit
 * Features: Full content display, chunk visualization, metadata
 * UI: Premium fintech aesthetic following ReceiptDetail pattern
 */
import React, { useState, useCallback, lazy, Suspense } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useNavigate } from 'react-router-dom'
import { useDecryptedParam, encryptForUrl } from '@/hooks/useSecureUrl'
import {
    ArrowLeft,
    BookOpen,
    Tag,
    Calendar,
    CheckCircle2,
    XCircle,
    FileText,
    Layers,
    Sparkles,
    Pencil,
    RefreshCw,
    Copy,
    HelpCircle,
    AlertTriangle,
    User,
    Hash,
    Clock,
    Database,
    Settings,
    Shield,
    Info,
    Link2,
    Plus,
    Trash2,
    Share2,
    Check,
    FileEdit,
} from 'lucide-react'
import {
    Card,
    TabButton,
    ScrollableTabBar,
    PageLoader,
    SectionLoader,
    Select,
    Breadcrumb,
} from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    useKnowledgeUnit,
    useTranscription,
    useCategories,
} from '@/modules/knowledgebot/hooks'
import {
    TranscriptionViewer,
    InlineUnitChat,
} from '@/modules/knowledgebot/components'

// Lazy load RelationshipGraph - only used when relationships tab is active
const RelationshipGraph = lazy(() =>
    import('@/modules/knowledgebot/components/RelationshipGraph').then((m) => ({
        default: m.RelationshipGraph,
    }))
)
import {
    knowledgeService,
    adminService,
} from '@/modules/knowledgebot/services/knowledgeBotService'
import { useGoBack } from '@/hooks'
import { toast } from '@/utils/toast'
import type { KnowledgeUnitRelationship } from '@/modules/knowledgebot/types'
import { SaveKnowledgeUnit } from './SaveKnowledgeUnit'
import UnitContentStudio from '../ContentStudio/components/UnitContentStudio'

// Tab types
type TabType = 'content' | 'chunks' | 'relationships' | 'metadata' | 'studio'

// Status badge component - Workflow: DRAFT → PROCESSING → ACTIVE
const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    const { t } = useTranslation()
    const statusConfig: Record<
        string,
        { bg: string; icon: React.ReactNode; label: string }
    > = {
        DRAFT: {
            bg: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
            icon: <FileEdit className="w-3.5 h-3.5" />,
            label: t('knowledgehub.units.draft', 'Draft'),
        },
        PROCESSING: {
            bg: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
            icon: <Clock className="w-3.5 h-3.5" />,
            label: t('knowledgehub.units.processing', 'Processing'),
        },
        ACTIVE: {
            bg: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
            icon: <CheckCircle2 className="w-3.5 h-3.5" />,
            label: t('knowledgehub.units.active', 'Active'),
        },
    }
    const config = statusConfig[status] || statusConfig.DRAFT
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${config.bg}`}
        >
            {config.icon}
            {config.label}
        </span>
    )
}

const KnowledgeUnitDetail: React.FC = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const goBack = useGoBack('/knowledgehub/units')

    // Use encrypted URL parameter
    const {
        id: unitId,
        isLoading: isDecrypting,
        error: decryptError,
    } = useDecryptedParam('id')

    // State
    const [activeTab, setActiveTab] = useState<TabType>('content')
    const [expandedChunks, setExpandedChunks] = useState<Set<number>>(new Set())
    const [showTranscription, setShowTranscription] = useState(false)
    const [showEditModal, setShowEditModal] = useState(false)
    const [copied, setCopied] = useState(false)
    const [isRegenerating, setIsRegenerating] = useState(false)

    // Parse unit ID from decrypted value
    const parsedUnitId =
        typeof unitId === 'number' ? unitId : unitId ? parseInt(unitId, 10) : 0

    // Fetch knowledge unit
    const {
        data: unit,
        isLoading,
        isRefetching,
        refetch,
        error,
    } = useKnowledgeUnit(
        parsedUnitId,
        undefined,
        !isDecrypting && parsedUnitId > 0
    )

    // Fetch categories for edit modal
    const { data: categories = [] } = useCategories()

    // Fetch transcription for audio/video sources
    const isAudioVideo =
        unit?.sourcetype === 'audio' || unit?.sourcetype === 'video'
    const { data: transcriptionData, isLoading: transcriptionLoading } =
        useTranscription(
            parsedUnitId,
            undefined,
            isAudioVideo && showTranscription
        )

    // Relationships
    const queryClient = useQueryClient()
    const [showAddRelationship, setShowAddRelationship] = useState(false)
    const [newRelTargetId, setNewRelTargetId] = useState('')
    const [newRelType, setNewRelType] = useState<
        'related' | 'prerequisite' | 'supersedes' | 'same_document'
    >('related')

    const { data: relationships = [], isLoading: relLoading } = useQuery({
        queryKey: ['knowledgebot', 'relationships', parsedUnitId],
        queryFn: () => knowledgeService.getRelationships(parsedUnitId),
        enabled: parsedUnitId > 0,
    })

    // Fetch chunks for this knowledge unit
    const { data: chunks = [] } = useQuery({
        queryKey: ['knowledgebot', 'chunks', parsedUnitId],
        queryFn: () => knowledgeService.getChunks(parsedUnitId),
        enabled: parsedUnitId > 0,
    })

    const saveRelMutation = useMutation({
        mutationFn: ({ targetId, type }: { targetId: number; type: string }) =>
            knowledgeService.saveRelationship(parsedUnitId, targetId, type),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'relationships', parsedUnitId],
            })
            setShowAddRelationship(false)
            setNewRelTargetId('')
            toast.success(
                t('knowledgehub.units.relationshipAdded', 'Relationship added')
            )
        },
        onError: () =>
            toast.error(
                t(
                    'knowledgehub.units.relationshipError',
                    'Failed to add relationship'
                )
            ),
    })

    const deleteRelMutation = useMutation({
        mutationFn: (id: number) => knowledgeService.deleteRelationship(id),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'relationships', parsedUnitId],
            })
            toast.success(
                t(
                    'knowledgehub.units.relationshipRemoved',
                    'Relationship removed'
                )
            )
        },
    })

    // Edit Lock - check if entity is locked by another user
    const { data: currentLock } = useQuery({
        queryKey: [
            'knowledgebot',
            'editlock',
            'knowledgeunit',
            String(parsedUnitId),
        ],
        queryFn: () =>
            adminService.getLock('knowledgeunit', String(parsedUnitId)),
        enabled: parsedUnitId > 0,
        refetchInterval: 30_000, // Poll every 30s
    })

    const isLockedByOther =
        currentLock != null && currentLock.userid !== undefined

    // Toggle chunk expansion
    const toggleChunk = useCallback((index: number) => {
        setExpandedChunks((prev) => {
            const newSet = new Set(prev)
            if (newSet.has(index)) {
                newSet.delete(index)
            } else {
                newSet.add(index)
            }
            return newSet
        })
    }, [])

    // Copy content to clipboard
    const copyToClipboard = useCallback(
        async (text: string, label: string) => {
            try {
                await navigator.clipboard.writeText(text)
                toast.success(
                    t('common.copied', '{{label}} copied to clipboard', {
                        label,
                    })
                )
            } catch {
                toast.error(t('common.copyFailed', 'Failed to copy'))
            }
        },
        [t]
    )

    // Handle edit - acquire lock and show modal
    const handleEdit = useCallback(async () => {
        if (!parsedUnitId) return
        try {
            await adminService.acquireLock(
                'knowledgeunit',
                String(parsedUnitId)
            )
            setShowEditModal(true)
        } catch {
            toast.error(
                t(
                    'knowledgehub.units.lockFailed',
                    'This unit is currently being edited by another user'
                )
            )
        }
    }, [parsedUnitId, t])

    // Handle save - refetch and close modal
    const handleSaveComplete = useCallback(async () => {
        setShowEditModal(false)
        await refetch()
        try {
            await adminService.releaseLock(
                'knowledgeunit',
                String(parsedUnitId)
            )
        } catch {
            // Ignore release errors
        }
    }, [parsedUnitId, refetch])

    // Handle close modal - release lock
    const handleCloseModal = useCallback(async () => {
        setShowEditModal(false)
        try {
            await adminService.releaseLock(
                'knowledgeunit',
                String(parsedUnitId)
            )
        } catch {
            // Ignore release errors
        }
    }, [parsedUnitId])

    // Handle regenerate embedding
    const handleRegenerateEmbedding = useCallback(async () => {
        if (!parsedUnitId || isRegenerating) return
        setIsRegenerating(true)
        try {
            await knowledgeService.regenerateUnitEmbedding(parsedUnitId)
            toast.success(
                t(
                    'knowledgehub.units.embeddingRegenerated',
                    'Embedding regenerated successfully'
                )
            )
        } catch {
            toast.error(
                t(
                    'knowledgehub.units.embeddingRegenerateFailed',
                    'Failed to regenerate embedding'
                )
            )
        } finally {
            setIsRegenerating(false)
        }
    }, [parsedUnitId, isRegenerating, t])

    // Handle share
    const handleShare = useCallback(async () => {
        if (!parsedUnitId || !unit) return
        try {
            const encryptedId = await encryptForUrl(parsedUnitId)
            const url = `${window.location.origin}/knowledgehub/units/${encodeURIComponent(encryptedId)}`

            if (navigator.share) {
                await navigator.share({
                    title: unit.title,
                    url,
                })
            } else {
                await navigator.clipboard.writeText(url)
                setCopied(true)
                toast.success(
                    t('common.linkCopied', 'Link copied to clipboard')
                )
                setTimeout(() => setCopied(false), 2000)
            }
        } catch (error) {
            if ((error as Error).name !== 'AbortError') {
                toast.error(t('common.shareFailed', 'Failed to share'))
            }
        }
    }, [parsedUnitId, unit, t])

    // Loading state (including decryption)
    if (isDecrypting || isLoading) {
        return (
            <div className="max-w-7xl mx-auto">
                <PageLoader minHeight="content" showMessage={false} />
            </div>
        )
    }

    // Handle invalid URL parameter or decryption error
    if (!parsedUnitId || decryptError) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in-stable">
                <div className="flex items-center gap-4">
                    <Button
                        variant="outline"
                        size="lg"
                        onClick={goBack}
                        aria-label={t(
                            'ui.knowledgeUnitDetail.goBack',
                            'Go back'
                        )}
                        icon={<ArrowLeft />}
                    />
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 font-display">
                        {t('common.invalidUrl', 'Invalid Link')}
                    </h1>
                </div>
                <div className="relative overflow-hidden rounded-2xl p-12 text-center bg-linear-to-br from-amber-50 via-white to-slate-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-amber-200/60 dark:border-amber-800/40">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-linear-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
                        <AlertTriangle className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-amber-900 dark:text-amber-100 mb-2">
                        {t('common.invalidUrlMessage', 'The link is invalid.')}
                    </h3>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={goBack}
                        icon={<ArrowLeft />}
                        className="mt-4"
                    >
                        {t(
                            'knowledgehub.units.goToList',
                            'Go to Knowledge Units'
                        )}
                    </Button>
                </div>
            </div>
        )
    }

    // Error state
    if (error || !unit) {
        return (
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col items-center justify-center gap-4 py-16">
                    <XCircle className="w-12 h-12 text-slate-400" />
                    <p className="text-slate-500 dark:text-slate-400">
                        {t('common.notFound', 'Record not found')}
                    </p>
                    <Button variant="link" size="sm" onClick={goBack}>
                        {t('common.backToList', 'Back to list')}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-7xl mx-auto space-y-4 animate-fade-in-stable">
            <Breadcrumb
                items={[
                    {
                        label: t('knowledgehub.title', 'Knowledge Hub'),
                        href: '/knowledgehub/dashboard',
                    },
                    {
                        label: t('knowledgehub.units.title', 'Knowledge Units'),
                        href: '/knowledgehub/units',
                    },
                    { label: unit.title },
                ]}
            />

            {/* Premium Header Card */}
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/50 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                {/* Top gradient line */}
                <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-primary-400 via-violet-400 to-primary-500 pointer-events-none" />
                {/* Subtle dot pattern */}
                <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03] pointer-events-none">
                    <div
                        className="absolute inset-0"
                        style={{
                            backgroundImage:
                                'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                            backgroundSize: '32px 32px',
                        }}
                    />
                </div>
                {/* Decorative blur */}
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-linear-to-br from-violet-400/10 to-transparent rounded-full blur-2xl pointer-events-none" />

                <div className="relative p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 sm:gap-6">
                        {/* Left side - Title and info */}
                        <div className="flex items-start gap-3 min-w-0">
                            <Button
                                variant="outline"
                                size="lg"
                                onClick={goBack}
                                aria-label={t(
                                    'ui.knowledgeUnitDetail.goBack',
                                    'Go back'
                                )}
                                className="shrink-0"
                                icon={<ArrowLeft />}
                            />
                            <div className="w-12 h-12 min-w-[3rem] rounded-xl flex items-center justify-center shrink-0 bg-linear-to-br from-primary-500 to-violet-600 text-white shadow-lg shadow-primary-500/30">
                                <BookOpen className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                        {unit.title}
                                    </h1>
                                    <StatusBadge status={unit.status} />
                                </div>
                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                    {unit.categorycode && (
                                        <>
                                            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                                                <Tag className="w-4 h-4" />
                                                <span className="text-sm font-medium">
                                                    {unit.categorycode}
                                                </span>
                                            </div>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                        </>
                                    )}
                                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                        <FileText className="w-4 h-4" />
                                        <span className="text-sm capitalize">
                                            {unit.sourcetype || 'text'}
                                        </span>
                                    </div>
                                    {unit.addeddate && (
                                        <>
                                            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                                <Calendar className="w-4 h-4" />
                                                <span className="text-sm">
                                                    {new Date(
                                                        unit.addeddate
                                                    ).toLocaleDateString(
                                                        'en-IN',
                                                        {
                                                            day: '2-digit',
                                                            month: 'short',
                                                            year: 'numeric',
                                                        }
                                                    )}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right side - Quick stats and actions */}
                        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-3">
                            {/* Quick Stats */}
                            <div className="flex items-center gap-4">
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                        {t(
                                            'knowledgehub.units.confidence',
                                            'Confidence'
                                        )}
                                    </p>
                                    <p className="text-lg font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                                        {Math.round(
                                            (unit.confidencescore || 0) * 100
                                        )}
                                        %
                                    </p>
                                </div>
                                {chunks.length > 0 && (
                                    <>
                                        <div className="w-px h-10 bg-slate-200 dark:bg-slate-700" />
                                        <div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                                {t(
                                                    'knowledgehub.units.chunks',
                                                    'Chunks'
                                                )}
                                            </p>
                                            <p className="text-lg font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                                                {chunks.length}
                                            </p>
                                        </div>
                                    </>
                                )}
                            </div>
                            {/* Actions */}
                            <div className="flex items-center gap-2 flex-wrap">
                                {isAudioVideo && (
                                    <Button
                                        variant="success"
                                        size="sm"
                                        onClick={() =>
                                            setShowTranscription(true)
                                        }
                                        icon={<FileText />}
                                    >
                                        {t(
                                            'knowledgehub.units.viewTranscription',
                                            'View Transcription'
                                        )}
                                    </Button>
                                )}
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={handleEdit}
                                    icon={<Pencil />}
                                >
                                    {t('common.edit', 'Edit')}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleShare}
                                    icon={
                                        copied ? (
                                            <Check className="text-emerald-500" />
                                        ) : (
                                            <Share2 />
                                        )
                                    }
                                >
                                    {t('common.share', 'Share')}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleRegenerateEmbedding}
                                    disabled={isRegenerating}
                                    icon={
                                        <RefreshCw
                                            className={
                                                isRegenerating
                                                    ? 'animate-spin'
                                                    : ''
                                            }
                                        />
                                    }
                                    title={t(
                                        'knowledgehub.units.regenerateEmbedding',
                                        'Regenerate Embedding'
                                    )}
                                >
                                    {t(
                                        'knowledgehub.units.regenerateEmbedding',
                                        'Regenerate Embedding'
                                    )}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => refetch()}
                                    disabled={isRefetching}
                                    icon={
                                        <RefreshCw
                                            className={
                                                isRefetching
                                                    ? 'animate-spin'
                                                    : ''
                                            }
                                        />
                                    }
                                >
                                    {t('common.refresh', 'Refresh')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Lock Banner */}
            {isLockedByOther && currentLock && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300">
                    <Shield className="w-5 h-5 shrink-0" />
                    <span className="text-sm">
                        {t(
                            'knowledgehub.units.lockedBy',
                            'Currently being edited by {{user}}',
                            { user: currentLock.username || currentLock.userid }
                        )}
                    </span>
                </div>
            )}

            {/* Main Content Grid - Two Column Layout */}
            <div className="grid xl:grid-cols-3 gap-6">
                {/* Main Content - Left Column */}
                <div className="xl:col-span-2 space-y-6 min-w-0">
                    {/* Tabs Card */}
                    <Card padding="none" variant="default">
                        <div className="p-4 border-b border-slate-200/60 dark:border-slate-700/60">
                            <ScrollableTabBar>
                                <TabButton
                                    active={activeTab === 'content'}
                                    icon={<FileText className="w-4 h-4" />}
                                    label={t(
                                        'knowledgehub.units.content',
                                        'Content'
                                    )}
                                    onClick={() => setActiveTab('content')}
                                />
                                <TabButton
                                    active={activeTab === 'chunks'}
                                    icon={<Layers className="w-4 h-4" />}
                                    label={t(
                                        'knowledgehub.units.chunks',
                                        'Chunks'
                                    )}
                                    onClick={() => setActiveTab('chunks')}
                                    badge={chunks.length || undefined}
                                />
                                <TabButton
                                    active={activeTab === 'relationships'}
                                    icon={<Link2 className="w-4 h-4" />}
                                    label={t(
                                        'knowledgehub.units.relationships',
                                        'Related'
                                    )}
                                    onClick={() =>
                                        setActiveTab('relationships')
                                    }
                                    badge={relationships.length || undefined}
                                />
                                <TabButton
                                    active={activeTab === 'metadata'}
                                    icon={<Info className="w-4 h-4" />}
                                    label={t(
                                        'knowledgehub.units.metadata',
                                        'Metadata'
                                    )}
                                    onClick={() => setActiveTab('metadata')}
                                />
                                <TabButton
                                    active={activeTab === 'studio'}
                                    icon={<Sparkles className="w-4 h-4" />}
                                    label={t(
                                        'knowledgehub.contentStudio.title',
                                        'Studio'
                                    )}
                                    onClick={() => setActiveTab('studio')}
                                />
                            </ScrollableTabBar>
                        </div>

                        {/* Tab Content */}
                        <div className="p-6 animate-fade-in">
                            {/* Content Tab */}
                            {activeTab === 'content' && (
                                <div className="space-y-6">
                                    {/* Summary Section */}
                                    <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                        <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400/40 to-transparent pointer-events-none" />
                                        <div className="p-5 sm:p-6">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-3.5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-800 border border-primary-100 dark:border-slate-600 shadow-xs text-primary-600 dark:text-primary-400">
                                                        <Sparkles className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'knowledgehub.units.summary',
                                                                'Summary'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'knowledgehub.units.summarySubtitle',
                                                                'AI-generated summary of content'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        copyToClipboard(
                                                            unit.summary,
                                                            t(
                                                                'knowledgehub.units.summary',
                                                                'Summary'
                                                            )
                                                        )
                                                    }
                                                    aria-label={t(
                                                        'ui.knowledgeUnitDetail.copySummary',
                                                        'Copy summary'
                                                    )}
                                                    icon={
                                                        <Copy className="w-4 h-4" />
                                                    }
                                                />
                                            </div>
                                            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                                                {unit.summary ||
                                                    t(
                                                        'knowledgehub.units.noSummary',
                                                        'No summary available'
                                                    )}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Full Content Section */}
                                    <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                        <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-violet-400/40 to-transparent pointer-events-none" />
                                        <div className="p-5 sm:p-6">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-3.5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-violet-50 to-violet-100 dark:from-slate-700 dark:to-slate-800 border border-violet-100 dark:border-slate-600 shadow-xs text-violet-600 dark:text-violet-400">
                                                        <FileText className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'knowledgehub.units.fullContent',
                                                                'Full Content'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'knowledgehub.units.contentSubtitle',
                                                                'Complete knowledge content'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        copyToClipboard(
                                                            unit.content,
                                                            t(
                                                                'knowledgehub.units.content',
                                                                'Content'
                                                            )
                                                        )
                                                    }
                                                    aria-label={t(
                                                        'ui.knowledgeUnitDetail.copyContent',
                                                        'Copy content'
                                                    )}
                                                    icon={
                                                        <Copy className="w-4 h-4" />
                                                    }
                                                />
                                            </div>
                                            <div className="prose prose-slate dark:prose-invert max-w-none">
                                                <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                                                    {unit.content}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Transcript Section (for audio/video sources) */}
                                    {unit.transcript && (
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-emerald-400/40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="flex items-center gap-3.5">
                                                        <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-emerald-50 to-emerald-100 dark:from-slate-700 dark:to-slate-800 border border-emerald-100 dark:border-slate-600 shadow-xs text-emerald-600 dark:text-emerald-400">
                                                            <FileText className="w-5 h-5" />
                                                        </div>
                                                        <div>
                                                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                                {t(
                                                                    'knowledgehub.units.transcript',
                                                                    'Transcript'
                                                                )}
                                                                {unit.transcriptlanguage && (
                                                                    <span className="ml-2 text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 font-normal">
                                                                        {
                                                                            unit.transcriptlanguage
                                                                        }
                                                                    </span>
                                                                )}
                                                            </h3>
                                                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                                {t(
                                                                    'knowledgehub.units.transcriptSubtitle',
                                                                    'Audio/video transcription'
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            copyToClipboard(
                                                                unit.transcript!,
                                                                t(
                                                                    'knowledgehub.units.transcript',
                                                                    'Transcript'
                                                                )
                                                            )
                                                        }
                                                        aria-label={t(
                                                            'ui.knowledgeUnitDetail.copyTranscript',
                                                            'Copy transcript'
                                                        )}
                                                        icon={
                                                            <Copy className="w-4 h-4" />
                                                        }
                                                    />
                                                </div>
                                                <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
                                                    {unit.transcript}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Chunks Tab */}
                            {activeTab === 'chunks' && (
                                <div className="space-y-6">
                                    <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                        <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-violet-400/40 to-transparent pointer-events-none" />
                                        <div className="p-5 sm:p-6">
                                            <div className="flex items-center gap-3.5 mb-5">
                                                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-violet-50 to-violet-100 dark:from-slate-700 dark:to-slate-800 border border-violet-100 dark:border-slate-600 shadow-xs text-violet-600 dark:text-violet-400">
                                                    <Layers className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                        {t(
                                                            'knowledgehub.units.contentChunks',
                                                            'Content Chunks'
                                                        )}
                                                    </h3>
                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {chunks.length}{' '}
                                                        {t(
                                                            'knowledgehub.units.chunksForRetrieval',
                                                            'chunks for RAG retrieval'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            {chunks.length === 0 ? (
                                                <div className="text-center py-12 rounded-xl bg-slate-50/50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
                                                    <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                                        {t(
                                                            'knowledgehub.units.noChunks',
                                                            'No chunks available'
                                                        )}
                                                    </p>
                                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                                                        {t(
                                                            'knowledgehub.units.chunksGeneratedOnProcessing',
                                                            'Chunks are generated during content processing'
                                                        )}
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="space-y-3">
                                                    {chunks.map(
                                                        (chunk, idx) => {
                                                            const isExpanded =
                                                                expandedChunks.has(
                                                                    idx
                                                                )
                                                            return (
                                                                <div
                                                                    key={
                                                                        chunk.id ||
                                                                        idx
                                                                    }
                                                                    className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden"
                                                                >
                                                                    <button
                                                                        onClick={() =>
                                                                            toggleChunk(
                                                                                idx
                                                                            )
                                                                        }
                                                                        className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors text-left"
                                                                    >
                                                                        <div className="flex items-center gap-3">
                                                                            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 text-sm font-medium">
                                                                                {idx +
                                                                                    1}
                                                                            </span>
                                                                            <div>
                                                                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                                                    {t(
                                                                                        'knowledgehub.units.chunk',
                                                                                        'Chunk'
                                                                                    )}{' '}
                                                                                    #
                                                                                    {chunk.chunkindex +
                                                                                        1}
                                                                                </span>
                                                                                <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                                                                                    {
                                                                                        chunk.chunktokens
                                                                                    }{' '}
                                                                                    {t(
                                                                                        'knowledgehub.units.tokens',
                                                                                        'tokens'
                                                                                    )}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                        <span
                                                                            className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                                                                        >
                                                                            <svg
                                                                                className="w-5 h-5 text-slate-400"
                                                                                fill="none"
                                                                                viewBox="0 0 24 24"
                                                                                stroke="currentColor"
                                                                            >
                                                                                <path
                                                                                    strokeLinecap="round"
                                                                                    strokeLinejoin="round"
                                                                                    strokeWidth={
                                                                                        2
                                                                                    }
                                                                                    d="M19 9l-7 7-7-7"
                                                                                />
                                                                            </svg>
                                                                        </span>
                                                                    </button>
                                                                    {isExpanded && (
                                                                        <div className="p-4 border-t border-slate-200 dark:border-slate-700">
                                                                            <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                                                                                {
                                                                                    chunk.chunktext
                                                                                }
                                                                            </p>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )
                                                        }
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Relationships Tab */}
                            {activeTab === 'relationships' && (
                                <div className="space-y-5">
                                    {/* Visual Relationship Graph - Lazy loaded */}
                                    <Suspense
                                        fallback={
                                            <SectionLoader
                                                size="md"
                                                padding="lg"
                                            />
                                        }
                                    >
                                        <RelationshipGraph
                                            centerNode={{
                                                id: unit.id,
                                                title: unit.title,
                                                categoryCode: unit.categorycode,
                                            }}
                                            relatedNodes={relationships.map(
                                                (
                                                    rel: KnowledgeUnitRelationship
                                                ) => {
                                                    const isSource =
                                                        rel.sourceunitid ===
                                                        parsedUnitId
                                                    return {
                                                        id: isSource
                                                            ? rel.targetunitid
                                                            : rel.sourceunitid,
                                                        title: isSource
                                                            ? rel.targetunittitle ||
                                                              `Unit #${rel.targetunitid}`
                                                            : rel.sourceunittitle ||
                                                              `Unit #${rel.sourceunitid}`,
                                                        type:
                                                            rel.relationshiptype ===
                                                            'prerequisite'
                                                                ? 'parent'
                                                                : rel.relationshiptype ===
                                                                    'supersedes'
                                                                  ? 'child'
                                                                  : 'sibling',
                                                    }
                                                }
                                            )}
                                            edges={relationships.map(
                                                (
                                                    rel: KnowledgeUnitRelationship
                                                ) => ({
                                                    source: rel.sourceunitid,
                                                    target: rel.targetunitid,
                                                    relationshipType:
                                                        rel.relationshiptype,
                                                })
                                            )}
                                            onNodeClick={async (node) => {
                                                if (node.id !== parsedUnitId) {
                                                    const encryptedId =
                                                        await encryptForUrl(
                                                            node.id
                                                        )
                                                    navigate(
                                                        `/knowledgehub/units/${encodeURIComponent(encryptedId)}`
                                                    )
                                                }
                                            }}
                                            isLoading={relLoading}
                                        />
                                    </Suspense>

                                    {/* Add Relationship Header */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                {t(
                                                    'knowledgehub.units.relatedUnits',
                                                    'Related Knowledge Units'
                                                )}
                                            </h3>
                                            {relationships.length > 0 && (
                                                <span className="text-2xs text-slate-400 bg-slate-100 dark:bg-slate-700/50 px-1.5 py-0.5 rounded-md font-medium">
                                                    {relationships.length}
                                                </span>
                                            )}
                                        </div>
                                        <Button
                                            variant="success"
                                            size="xs"
                                            onClick={() =>
                                                setShowAddRelationship(
                                                    !showAddRelationship
                                                )
                                            }
                                            icon={<Plus />}
                                        >
                                            {t(
                                                'knowledgehub.units.addRelationship',
                                                'Link Unit'
                                            )}
                                        </Button>
                                    </div>

                                    {/* Add Relationship Form */}
                                    {showAddRelationship && (
                                        <div className="p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <Input
                                                    type="number"
                                                    value={newRelTargetId}
                                                    onChange={(e) =>
                                                        setNewRelTargetId(
                                                            e.target.value
                                                        )
                                                    }
                                                    placeholder={t(
                                                        'knowledgehub.units.targetUnitId',
                                                        'Target Unit ID'
                                                    )}
                                                    size="sm"
                                                />
                                                <Select
                                                    value={newRelType}
                                                    onChange={(val) => {
                                                        if (
                                                            typeof val ===
                                                            'string'
                                                        ) {
                                                            setNewRelType(
                                                                val as
                                                                    | 'related'
                                                                    | 'prerequisite'
                                                                    | 'supersedes'
                                                                    | 'same_document'
                                                            )
                                                        }
                                                    }}
                                                    options={[
                                                        {
                                                            value: 'related',
                                                            label: t(
                                                                'knowledgehub.units.relType.related',
                                                                'Related'
                                                            ),
                                                        },
                                                        {
                                                            value: 'prerequisite',
                                                            label: t(
                                                                'knowledgehub.units.relType.prerequisite',
                                                                'Prerequisite'
                                                            ),
                                                        },
                                                        {
                                                            value: 'supersedes',
                                                            label: t(
                                                                'knowledgehub.units.relType.supersedes',
                                                                'Supersedes'
                                                            ),
                                                        },
                                                        {
                                                            value: 'same_document',
                                                            label: t(
                                                                'knowledgehub.units.relType.sameDocument',
                                                                'Same Document'
                                                            ),
                                                        },
                                                    ]}
                                                    size="sm"
                                                />
                                                <Button
                                                    variant="success"
                                                    size="sm"
                                                    onClick={() => {
                                                        const targetId =
                                                            parseInt(
                                                                newRelTargetId,
                                                                10
                                                            )
                                                        if (
                                                            targetId > 0 &&
                                                            targetId !==
                                                                parsedUnitId
                                                        ) {
                                                            saveRelMutation.mutate(
                                                                {
                                                                    targetId,
                                                                    type: newRelType,
                                                                }
                                                            )
                                                        }
                                                    }}
                                                    disabled={
                                                        !newRelTargetId ||
                                                        saveRelMutation.isPending
                                                    }
                                                    loading={
                                                        saveRelMutation.isPending
                                                    }
                                                >
                                                    {t(
                                                        'knowledgehub.units.addLink',
                                                        'Add Link'
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    )}

                                    {/* Relationships List */}
                                    {relLoading ? (
                                        <SectionLoader size="md" padding="md" />
                                    ) : relationships.length === 0 ? (
                                        <div className="text-center py-12">
                                            <Link2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {t(
                                                    'knowledgehub.units.noRelationships',
                                                    'No related units linked yet'
                                                )}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {relationships.map(
                                                (
                                                    rel: KnowledgeUnitRelationship
                                                ) => {
                                                    const isSource =
                                                        rel.sourceunitid ===
                                                        parsedUnitId
                                                    const linkedTitle = isSource
                                                        ? rel.targetunittitle
                                                        : rel.sourceunittitle
                                                    const linkedId = isSource
                                                        ? rel.targetunitid
                                                        : rel.sourceunitid
                                                    const typeColor =
                                                        rel.relationshiptype ===
                                                        'prerequisite'
                                                            ? {
                                                                  bg: 'bg-amber-50 dark:bg-amber-900/20',
                                                                  text: 'text-amber-600 dark:text-amber-400',
                                                                  border: 'border-amber-200/60 dark:border-amber-800/40',
                                                              }
                                                            : rel.relationshiptype ===
                                                                'supersedes'
                                                              ? {
                                                                    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
                                                                    text: 'text-emerald-600 dark:text-emerald-400',
                                                                    border: 'border-emerald-200/60 dark:border-emerald-800/40',
                                                                }
                                                              : rel.relationshiptype ===
                                                                  'same_document'
                                                                ? {
                                                                      bg: 'bg-teal-50 dark:bg-teal-900/20',
                                                                      text: 'text-teal-600 dark:text-teal-400',
                                                                      border: 'border-teal-200/60 dark:border-teal-800/40',
                                                                  }
                                                                : {
                                                                      bg: 'bg-indigo-50 dark:bg-indigo-900/20',
                                                                      text: 'text-indigo-600 dark:text-indigo-400',
                                                                      border: 'border-indigo-200/60 dark:border-indigo-800/40',
                                                                  }
                                                    return (
                                                        <div
                                                            key={rel.id}
                                                            className="group flex items-center justify-between p-3 rounded-xl border border-slate-200/60 dark:border-slate-700/60 bg-white dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs transition-all duration-150"
                                                        >
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <span
                                                                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-2xs font-semibold tracking-wide ${typeColor.bg} ${typeColor.text} ${typeColor.border}`}
                                                                >
                                                                    {rel.relationshiptype ===
                                                                    'same_document'
                                                                        ? 'Same Doc'
                                                                        : rel.relationshiptype}
                                                                </span>
                                                                <button
                                                                    onClick={async () => {
                                                                        const encryptedId =
                                                                            await encryptForUrl(
                                                                                linkedId
                                                                            )
                                                                        navigate(
                                                                            `/knowledgehub/units/${encodeURIComponent(encryptedId)}`
                                                                        )
                                                                    }}
                                                                    className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 truncate transition-colors"
                                                                >
                                                                    {linkedTitle ||
                                                                        `Unit #${linkedId}`}
                                                                </button>
                                                                <span className="text-2xs text-slate-400 font-mono">
                                                                    #{linkedId}
                                                                </span>
                                                            </div>
                                                            <Button
                                                                variant="ghost"
                                                                size="xs"
                                                                onClick={() =>
                                                                    deleteRelMutation.mutate(
                                                                        rel.id
                                                                    )
                                                                }
                                                                aria-label={t(
                                                                    'common.delete',
                                                                    'Delete'
                                                                )}
                                                                className="text-slate-300 group-hover:text-slate-400 hover:text-red-500! hover:bg-red-50! dark:hover:bg-red-900/20! transition-colors"
                                                                icon={
                                                                    <Trash2 />
                                                                }
                                                            />
                                                        </div>
                                                    )
                                                }
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Metadata Tab */}
                            {activeTab === 'metadata' && (
                                <div className="space-y-6">
                                    {/* Source File Info */}
                                    {unit.originalfilename && (
                                        <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                            <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-primary-400/40 to-transparent pointer-events-none" />
                                            <div className="p-5 sm:p-6">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-800 border border-primary-100 dark:border-slate-600 shadow-xs text-primary-600 dark:text-primary-400">
                                                        <Database className="w-5 h-5" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                            {t(
                                                                'knowledgehub.units.sourceFile',
                                                                'Source File'
                                                            )}
                                                        </h3>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {t(
                                                                'knowledgehub.units.sourceFileSubtitle',
                                                                'Original file information'
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                                                    <div className="group">
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <FileText className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-primary-500 transition-colors" />
                                                            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                                {t(
                                                                    'common.filename',
                                                                    'Filename'
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div
                                                            className="text-base font-medium text-slate-800 dark:text-slate-100 truncate"
                                                            title={
                                                                unit.originalfilename
                                                            }
                                                        >
                                                            {
                                                                unit.originalfilename
                                                            }
                                                        </div>
                                                    </div>
                                                    {unit.contenttype && (
                                                        <div className="group">
                                                            <div className="flex items-center gap-2 mb-1.5">
                                                                <Tag className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-primary-500 transition-colors" />
                                                                <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                                    {t(
                                                                        'common.type',
                                                                        'Type'
                                                                    )}
                                                                </span>
                                                            </div>
                                                            <div className="text-base font-medium text-slate-800 dark:text-slate-100">
                                                                {
                                                                    unit.contenttype
                                                                }
                                                            </div>
                                                        </div>
                                                    )}
                                                    {unit.filesizebytes && (
                                                        <div className="group">
                                                            <div className="flex items-center gap-2 mb-1.5">
                                                                <Database className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-primary-500 transition-colors" />
                                                                <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                                    {t(
                                                                        'common.size',
                                                                        'Size'
                                                                    )}
                                                                </span>
                                                            </div>
                                                            <div className="text-base font-medium text-slate-800 dark:text-slate-100">
                                                                {(
                                                                    unit.filesizebytes /
                                                                    1024
                                                                ).toFixed(
                                                                    1
                                                                )}{' '}
                                                                KB
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Audit Info */}
                                    <div className="relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                                        <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-emerald-400/40 to-transparent pointer-events-none" />
                                        <div className="p-5 sm:p-6">
                                            <div className="flex items-center gap-3.5 mb-5">
                                                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-linear-to-br from-emerald-50 to-emerald-100 dark:from-slate-700 dark:to-slate-800 border border-emerald-100 dark:border-slate-600 shadow-xs text-emerald-600 dark:text-emerald-400">
                                                    <Settings className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight font-display">
                                                        {t(
                                                            'knowledgehub.units.auditInfo',
                                                            'Audit Information'
                                                        )}
                                                    </h3>
                                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                                        {t(
                                                            'knowledgehub.units.auditInfoSubtitle',
                                                            'Creation and update details'
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                                                {unit.addedby && (
                                                    <div className="group">
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <User className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-emerald-500 transition-colors" />
                                                            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                                {t(
                                                                    'common.addedBy',
                                                                    'Added By'
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="text-base font-medium text-slate-800 dark:text-slate-100">
                                                            {unit.addedby}
                                                        </div>
                                                    </div>
                                                )}
                                                {unit.addeddate && (
                                                    <div className="group">
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-emerald-500 transition-colors" />
                                                            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                                {t(
                                                                    'common.addedDate',
                                                                    'Added Date'
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="text-base font-medium text-slate-800 dark:text-slate-100">
                                                            {new Date(
                                                                unit.addeddate
                                                            ).toLocaleDateString(
                                                                'en-IN',
                                                                {
                                                                    day: '2-digit',
                                                                    month: 'short',
                                                                    year: 'numeric',
                                                                }
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                                {unit.updatedby && (
                                                    <div className="group">
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <User className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-emerald-500 transition-colors" />
                                                            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                                {t(
                                                                    'common.updatedBy',
                                                                    'Updated By'
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="text-base font-medium text-slate-800 dark:text-slate-100">
                                                            {unit.updatedby}
                                                        </div>
                                                    </div>
                                                )}
                                                {unit.updateddate && (
                                                    <div className="group">
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-emerald-500 transition-colors" />
                                                            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                                                {t(
                                                                    'common.updatedDate',
                                                                    'Updated Date'
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="text-base font-medium text-slate-800 dark:text-slate-100">
                                                            {new Date(
                                                                unit.updateddate
                                                            ).toLocaleDateString(
                                                                'en-IN',
                                                                {
                                                                    day: '2-digit',
                                                                    month: 'short',
                                                                    year: 'numeric',
                                                                }
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Studio Tab */}
                            {activeTab === 'studio' && (
                                <UnitContentStudio unit={unit} />
                            )}
                        </div>
                    </Card>
                </div>

                {/* Sidebar - Right Column - Sticky */}
                <div className="xl:sticky xl:top-20 xl:self-start space-y-4">
                    {/* Inline Unit Chat - AI-powered Q&A for this unit */}
                    <InlineUnitChat
                        unitId={parsedUnitId}
                        unitTitle={unit.title}
                        categoryCode={unit.categorycode}
                        suggestedQuestions={
                            unit.questions?.slice(0, 3) || [
                                'Summarize this content',
                                'What are the key points?',
                                'Explain the main concepts',
                            ]
                        }
                        defaultCollapsed={true}
                    />

                    {/* Quick Info Card */}
                    <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                        <div className="absolute -top-16 -right-16 w-32 h-32 bg-linear-to-br from-primary-400/10 to-transparent rounded-full blur-xl pointer-events-none" />
                        <div className="relative p-5">
                            <div className="flex items-center gap-3 mb-5">
                                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-primary-100 to-primary-50 dark:from-slate-700 dark:to-slate-800 border border-primary-200 dark:border-slate-600">
                                    <Shield className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                </div>
                                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                    {t(
                                        'knowledgehub.units.quickInfo',
                                        'Quick Info'
                                    )}
                                </h3>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                    <div className="flex items-center gap-2">
                                        <Hash className="w-4 h-4 text-slate-400" />
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t('common.id', 'ID')}
                                        </span>
                                    </div>
                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                                        {unit.id}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                    <div className="flex items-center gap-2">
                                        <FileText className="w-4 h-4 text-slate-400" />
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t(
                                                'knowledgehub.units.sourceType',
                                                'Source'
                                            )}
                                        </span>
                                    </div>
                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 capitalize">
                                        {unit.sourcetype || 'text'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                    <div className="flex items-center gap-2">
                                        <Sparkles className="w-4 h-4 text-slate-400" />
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t(
                                                'knowledgehub.units.confidence',
                                                'Confidence'
                                            )}
                                        </span>
                                    </div>
                                    <span
                                        className={`text-sm font-semibold tabular-nums ${
                                            (unit.confidencescore || 0) >= 0.8
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : (unit.confidencescore || 0) >=
                                                    0.5
                                                  ? 'text-amber-600 dark:text-amber-400'
                                                  : 'text-rose-600 dark:text-rose-400'
                                        }`}
                                    >
                                        {Math.round(
                                            (unit.confidencescore || 0) * 100
                                        )}
                                        %
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Questions Section */}
                    {unit.questions && unit.questions.length > 0 && (
                        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                            <div className="relative p-5">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-violet-100 to-violet-50 dark:from-slate-700 dark:to-slate-800 border border-violet-200 dark:border-slate-600">
                                        <HelpCircle className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                                    </div>
                                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                        {t(
                                            'knowledgehub.units.relatedQuestions',
                                            'Related Questions'
                                        )}
                                    </h3>
                                </div>
                                <ul className="space-y-2">
                                    {unit.questions.map((question, idx) => (
                                        <li
                                            key={idx}
                                            className="text-sm text-slate-600 dark:text-slate-400 flex items-start gap-2 py-1"
                                        >
                                            <span className="text-violet-500 mt-1 shrink-0">
                                                •
                                            </span>
                                            <span>{question}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* Tags Section */}
                    {unit.tags && unit.tags.length > 0 && (
                        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                            <div className="relative p-5">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-slate-700 dark:to-slate-800 border border-emerald-200 dark:border-slate-600">
                                        <Tag className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                    </div>
                                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                        {t('knowledgehub.units.tags', 'Tags')}
                                    </h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {unit.tags.map((tag, idx) => (
                                        <span
                                            key={idx}
                                            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Keywords Section */}
                    {unit.keywords && unit.keywords.length > 0 && (
                        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                            <div className="relative p-5">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-amber-100 to-amber-50 dark:from-slate-700 dark:to-slate-800 border border-amber-200 dark:border-slate-600">
                                        <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                    </div>
                                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                        {t(
                                            'knowledgehub.units.keywords',
                                            'Keywords'
                                        )}
                                    </h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {unit.keywords.map((keyword, idx) => (
                                        <span
                                            key={idx}
                                            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400"
                                        >
                                            {keyword}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Applicability Section */}
                    {((unit.applicablewhen && unit.applicablewhen.length > 0) ||
                        (unit.notapplicablewhen &&
                            unit.notapplicablewhen.length > 0)) && (
                        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-white via-slate-50/30 to-white dark:from-slate-800 dark:via-slate-800 dark:to-slate-900 border border-slate-200/60 dark:border-slate-700/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
                            <div className="relative p-5">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800 border border-slate-200 dark:border-slate-600">
                                        <Shield className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                                    </div>
                                    <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100 font-display">
                                        {t(
                                            'knowledgehub.units.applicability',
                                            'Applicability'
                                        )}
                                    </h3>
                                </div>
                                {unit.applicablewhen &&
                                    unit.applicablewhen.length > 0 && (
                                        <div className="mb-3">
                                            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                                                {t(
                                                    'knowledgehub.units.applicableWhen',
                                                    'Applicable When'
                                                )}
                                            </span>
                                            <ul className="mt-2 space-y-1">
                                                {unit.applicablewhen.map(
                                                    (item, idx) => (
                                                        <li
                                                            key={idx}
                                                            className="text-sm text-slate-600 dark:text-slate-400 flex items-start gap-2"
                                                        >
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                                                            {item}
                                                        </li>
                                                    )
                                                )}
                                            </ul>
                                        </div>
                                    )}
                                {unit.notapplicablewhen &&
                                    unit.notapplicablewhen.length > 0 && (
                                        <div>
                                            <span className="text-xs font-medium text-rose-600 dark:text-rose-400 uppercase tracking-wide">
                                                {t(
                                                    'knowledgehub.units.notApplicableWhen',
                                                    'Not Applicable When'
                                                )}
                                            </span>
                                            <ul className="mt-2 space-y-1">
                                                {unit.notapplicablewhen.map(
                                                    (item, idx) => (
                                                        <li
                                                            key={idx}
                                                            className="text-sm text-slate-600 dark:text-slate-400 flex items-start gap-2"
                                                        >
                                                            <XCircle className="w-3.5 h-3.5 text-rose-500 mt-0.5 shrink-0" />
                                                            {item}
                                                        </li>
                                                    )
                                                )}
                                            </ul>
                                        </div>
                                    )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Transcription Modal */}
            {showTranscription && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
                    onClick={() => setShowTranscription(false)}
                >
                    <div
                        className="w-full max-w-3xl max-h-[80vh] overflow-y-auto bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-linear-to-br from-emerald-500 to-emerald-600 text-white">
                                    <FileText className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                                        {t(
                                            'knowledgehub.units.transcription',
                                            'Transcription'
                                        )}
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {unit.title}
                                    </p>
                                </div>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowTranscription(false)}
                                aria-label={t(
                                    'ui.knowledgeUnitDetail.closeTranscription',
                                    'Close transcription'
                                )}
                                icon={<XCircle />}
                            />
                        </div>
                        <div className="p-5">
                            {transcriptionLoading ? (
                                <SectionLoader size="lg" padding="lg" />
                            ) : transcriptionData?.result ? (
                                <TranscriptionViewer
                                    transcription={transcriptionData.result}
                                />
                            ) : (
                                <div className="text-center py-12">
                                    <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'knowledgehub.units.noTranscription',
                                            'No transcription available for this content'
                                        )}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {showEditModal && unit && (
                <SaveKnowledgeUnit
                    unit={unit}
                    isNew={false}
                    categories={categories}
                    onClose={handleCloseModal}
                    onSave={handleSaveComplete}
                />
            )}
        </div>
    )
}

export default KnowledgeUnitDetail
