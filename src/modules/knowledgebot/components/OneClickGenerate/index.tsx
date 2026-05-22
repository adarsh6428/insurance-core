/**
 * OneClickGenerate - Quick generation buttons for content types
 * Text content generates immediately, audio/video shows compact options modal
 */
import React, { useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
    Loader2,
    X,
    Languages,
    Mic,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui'
import { Tooltip } from '@/components/ui/Tooltip'
import { contentStudioService } from '@/modules/knowledgebot/services/knowledgeBotService'
import { ConfirmDialog } from '@/modules/knowledgebot/components/ConfirmDialog'
import { toast } from '@/utils/toast'
import {
    ContentTypeValue,
    type ContentType,
    type GenerateContentRequest,
} from '@/modules/knowledgebot/types'

interface OneClickGenerateProps {
    /** Knowledge unit IDs to generate from */
    unitIds: number[]
    /** Unit title for auto-naming */
    unitTitle?: string
    /** Category code for the generated content */
    categoryCode?: string
    /** Callback when generation starts */
    onGenerationStarted?: (contentType: ContentType) => void
    /** Compact mode - shows icons only */
    compact?: boolean
    className?: string
}

interface ContentTypeConfig {
    type: ContentType
    label: string
    description: string
    icon: React.ReactNode
    color: string
    isAudioVideo?: boolean
}

const CONTENT_TYPES: ContentTypeConfig[] = [
    {
        type: ContentTypeValue.FLASHCARDS,
        label: 'Flashcards',
        description: 'Study cards for quick review',
        icon: <BookOpen className="w-4 h-4" />,
        color: 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 hover:bg-violet-200 dark:hover:bg-violet-900/50',
    },
    {
        type: ContentTypeValue.FAQ,
        label: 'FAQ',
        description: 'Questions & answers',
        icon: <HelpCircle className="w-4 h-4" />,
        color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/50',
    },
    {
        type: ContentTypeValue.STUDY_GUIDE,
        label: 'Study Guide',
        description: 'Comprehensive guide',
        icon: <FileText className="w-4 h-4" />,
        color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50',
    },
    {
        type: ContentTypeValue.MIND_MAP,
        label: 'Mind Map',
        description: 'Visual concept map',
        icon: <BarChart3 className="w-4 h-4" />,
        color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50',
    },
    {
        type: ContentTypeValue.TIMELINE,
        label: 'Timeline',
        description: 'Chronological events',
        icon: <Clock className="w-4 h-4" />,
        color: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-200 dark:hover:bg-cyan-900/50',
    },
    {
        type: ContentTypeValue.DATA_TABLE,
        label: 'Data Table',
        description: 'Structured data',
        icon: <Table2 className="w-4 h-4" />,
        color: 'bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700',
    },
    {
        type: ContentTypeValue.REPORT,
        label: 'Report',
        description: 'Detailed report',
        icon: <FileBarChart className="w-4 h-4" />,
        color: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 hover:bg-rose-200 dark:hover:bg-rose-900/50',
    },
    {
        type: ContentTypeValue.AUDIO_OVERVIEW,
        label: 'Audio',
        description: 'Listen to summary',
        icon: <AudioLines className="w-4 h-4" />,
        color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 hover:bg-purple-200 dark:hover:bg-purple-900/50',
        isAudioVideo: true,
    },
]

// Language and voice options
const LANGUAGES = [
    { value: 'en-US', label: 'English (US)' },
    { value: 'en-GB', label: 'English (UK)' },
    { value: 'en-IN', label: 'English (India)' },
    { value: 'hi-IN', label: 'Hindi' },
]

const VOICES: Record<string, { value: string; label: string }[]> = {
    'en-US': [
        { value: 'en_US-amy-medium', label: 'Amy (Female)' },
        { value: 'en_US-joe-medium', label: 'Joe (Male)' },
    ],
    'en-GB': [
        { value: 'en_GB-alba-medium', label: 'Alba (Female)' },
        { value: 'en_GB-jenny_dioco-medium', label: 'Jenny (Female)' },
    ],
    'en-IN': [{ value: 'en_IN-rohan-medium', label: 'Rohan (Male)' }],
    'hi-IN': [{ value: 'hi_IN-rohan-medium', label: 'Rohan (Male)' }],
}

export const OneClickGenerate: React.FC<OneClickGenerateProps> = ({
    unitIds,
    unitTitle,
    categoryCode,
    onGenerationStarted,
    compact = false,
    className = '',
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    // State for audio/video options modal
    const [showAudioOptions, setShowAudioOptions] = useState(false)
    const [selectedAudioType, setSelectedAudioType] =
        useState<ContentType | null>(null)
    const [showProcessingNotice, setShowProcessingNotice] = useState(false)
    const [selectedLanguage, setSelectedLanguage] = useState('en-US')
    const [selectedVoice, setSelectedVoice] = useState('en_US-amy-medium')
    const [generatingType, setGeneratingType] = useState<ContentType | null>(
        null
    )

    // Get available voices for selected language
    const availableVoices = VOICES[selectedLanguage] || VOICES['en-US']

    // Update voice when language changes
    const handleLanguageChange = useCallback((lang: string) => {
        setSelectedLanguage(lang)
        const voices = VOICES[lang] || VOICES['en-US']
        setSelectedVoice(voices[0]?.value || 'en_US-amy-medium')
    }, [])

    // Generate mutation
    const generateMutation = useMutation({
        mutationFn: (request: GenerateContentRequest) =>
            contentStudioService.generateContent(request),
        onSuccess: (_, variables) => {
            toast.success(
                t('knowledgehub.oneClick.started', 'Generation started')
            )
            queryClient.invalidateQueries({
                queryKey: ['knowledgebot', 'content-studio'],
            })
            onGenerationStarted?.(variables.contenttype)
            setGeneratingType(null)
            setShowAudioOptions(false)
            setSelectedAudioType(null)
            setShowProcessingNotice(true)
        },
        onError: () => {
            toast.error(
                t('knowledgehub.oneClick.failed', 'Failed to start generation')
            )
            setGeneratingType(null)
        },
    })

    // Handle one-click generate for text content
    const handleGenerateText = useCallback(
        (config: ContentTypeConfig) => {
            if (unitIds.length === 0) {
                toast.error(
                    t('knowledgehub.oneClick.noUnits', 'No units selected')
                )
                return
            }

            setGeneratingType(config.type)
            generateMutation.mutate({
                knowledgeunitids: unitIds,
                contenttype: config.type,
                title: unitTitle
                    ? `${unitTitle} - ${config.label}`
                    : config.label,
                categorycode: categoryCode,
            })
        },
        [unitIds, unitTitle, categoryCode, generateMutation, t]
    )

    // Handle audio/video - show options modal
    const handleGenerateAudioVideo = useCallback(
        (config: ContentTypeConfig) => {
            if (unitIds.length === 0) {
                toast.error(
                    t('knowledgehub.oneClick.noUnits', 'No units selected')
                )
                return
            }

            setSelectedAudioType(config.type)
            setShowAudioOptions(true)
        },
        [unitIds, t]
    )

    // Confirm audio/video generation
    const handleConfirmAudioVideo = useCallback(() => {
        if (!selectedAudioType) return

        setGeneratingType(selectedAudioType)
        generateMutation.mutate({
            knowledgeunitids: unitIds,
            contenttype: selectedAudioType,
            title: unitTitle
                ? `${unitTitle} - Audio Overview`
                : 'Audio Overview',
            categorycode: categoryCode,
            config: {
                language: selectedLanguage,
                voice: selectedVoice,
            },
        })
    }, [
        selectedAudioType,
        unitIds,
        unitTitle,
        categoryCode,
        selectedLanguage,
        selectedVoice,
        generateMutation,
    ])

    // Handle click based on content type
    const handleClick = useCallback(
        (config: ContentTypeConfig) => {
            if (config.isAudioVideo) {
                handleGenerateAudioVideo(config)
            } else {
                handleGenerateText(config)
            }
        },
        [handleGenerateText, handleGenerateAudioVideo]
    )

    return (
        <div className={className}>
            {/* Content Type Buttons */}
            <div className={`flex flex-wrap gap-2 ${compact ? '' : 'gap-3'}`}>
                {CONTENT_TYPES.map((config) => {
                    const isGenerating = generatingType === config.type

                    if (compact) {
                        return (
                            <Tooltip
                                key={config.type}
                                content={`${config.label}: ${config.description}`}
                            >
                                <button
                                    onClick={() => handleClick(config)}
                                    disabled={
                                        isGenerating ||
                                        generateMutation.isPending
                                    }
                                    className={`p-2 rounded-lg transition-all ${config.color} disabled:opacity-50 disabled:cursor-not-allowed`}
                                    aria-label={config.label}
                                >
                                    {isGenerating ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        config.icon
                                    )}
                                </button>
                            </Tooltip>
                        )
                    }

                    return (
                        <button
                            key={config.type}
                            onClick={() => handleClick(config)}
                            disabled={
                                isGenerating || generateMutation.isPending
                            }
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all ${config.color} disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                            {isGenerating ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                config.icon
                            )}
                            <span className="text-sm font-medium">
                                {config.label}
                            </span>
                        </button>
                    )
                })}
            </div>

            {/* Audio/Video Options Modal */}
            {showAudioOptions && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        className="absolute inset-0 bg-black/30 backdrop-blur-xs animate-fade-in"
                        onClick={() => setShowAudioOptions(false)}
                    />
                    <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-fade-in-up">
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-linear-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                                    <AudioLines className="w-4 h-4 text-white" />
                                </div>
                                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {t(
                                        'knowledgehub.oneClick.audioOptions',
                                        'Audio Options'
                                    )}
                                </h3>
                            </div>
                            <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => setShowAudioOptions(false)}
                                aria-label={t('common.close', 'Close')}
                                icon={<X className="w-4 h-4" />}
                            />
                        </div>

                        {/* Options */}
                        <div className="p-4 space-y-4">
                            {/* Language */}
                            <div className="space-y-1.5">
                                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                                    <Languages className="w-3.5 h-3.5" />
                                    {t(
                                        'knowledgehub.oneClick.language',
                                        'Language'
                                    )}
                                </label>
                                <Select
                                    value={selectedLanguage}
                                    onChange={(val) =>
                                        handleLanguageChange(val as string)
                                    }
                                    options={LANGUAGES}
                                    size="sm"
                                />
                            </div>

                            {/* Voice */}
                            <div className="space-y-1.5">
                                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                                    <Mic className="w-3.5 h-3.5" />
                                    {t('knowledgehub.oneClick.voice', 'Voice')}
                                </label>
                                <Select
                                    value={selectedVoice}
                                    onChange={(val) =>
                                        setSelectedVoice(val as string)
                                    }
                                    options={availableVoices}
                                    size="sm"
                                />
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                            <Button
                                variant="outline"
                                size="sm"
                                fullWidth
                                onClick={() => setShowAudioOptions(false)}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                fullWidth
                                onClick={handleConfirmAudioVideo}
                                loading={generateMutation.isPending}
                                icon={<Sparkles className="w-4 h-4" />}
                                className="bg-linear-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700"
                            >
                                {t(
                                    'knowledgehub.oneClick.generate',
                                    'Generate'
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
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

export default OneClickGenerate
