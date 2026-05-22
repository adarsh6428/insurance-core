/**
 * AudioVideoSettings - Two-voice selection for podcast-style audio/video content
 * Features: Host A & Host B voice selection, voice preview, language support
 */
import React, { useState, useCallback, useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import { Mic, Play, Square, Volume2, Loader2, Info } from 'lucide-react'
import { Select, Tooltip } from '@/components/ui'
import { contentStudioService } from '@/modules/knowledgebot/services/knowledgeBotService'
import {
    LANGUAGE_OPTIONS,
    VOICE_OPTIONS_BY_LANGUAGE,
    getDefaultVoicePair,
    getVoiceInfo,
} from '../../constants/contentTypeConfig'

interface AudioVideoSettingsProps {
    selectedLanguage: string
    selectedVoice: string // Legacy - now represents hostA voice
    selectedVoiceB?: string // Host B voice
    onLanguageChange: (language: string) => void
    onVoiceChange: (voice: string) => void
    onVoiceBChange?: (voice: string) => void
}

// Voice preview button component
const VoicePreviewButton: React.FC<{
    voice: string
    language: string
    label: string
    gender: 'male' | 'female' | 'neutral'
    isPlaying: boolean
    isLoading: boolean
    onPlay: (
        voice: string,
        language: string,
        label: string,
        gender: 'male' | 'female' | 'neutral'
    ) => void
    onStop: () => void
}> = ({
    voice,
    language,
    label,
    gender,
    isPlaying,
    isLoading,
    onPlay,
    onStop,
}) => {
    return (
        <Tooltip
            content={isPlaying ? 'Stop preview' : `Preview ${label}'s voice`}
        >
            <button
                type="button"
                onClick={
                    isPlaying
                        ? onStop
                        : () => onPlay(voice, language, label, gender)
                }
                disabled={isLoading && !isPlaying}
                className={`p-1.5 rounded-lg transition-all ${
                    isPlaying
                        ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-primary-100 dark:hover:bg-primary-900/30 hover:text-primary-600 dark:hover:text-primary-400'
                } disabled:opacity-50`}
            >
                {isLoading && !isPlaying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                    <Square className="w-4 h-4" />
                ) : (
                    <Play className="w-4 h-4" />
                )}
            </button>
        </Tooltip>
    )
}

export const AudioVideoSettings: React.FC<AudioVideoSettingsProps> = ({
    selectedLanguage,
    selectedVoice,
    selectedVoiceB,
    onLanguageChange,
    onVoiceChange,
    onVoiceBChange,
}) => {
    const { t } = useTranslation()
    const [playingVoice, setPlayingVoice] = useState<string | null>(null)
    const [loadingVoice, setLoadingVoice] = useState<string | null>(null)
    const audioRef = useRef<HTMLAudioElement | null>(null)

    const handleLanguageChange = (language: string) => {
        onLanguageChange(language)
        // Auto-select default voice pair for the new language
        const pair = getDefaultVoicePair(language)
        onVoiceChange(pair.hostA)
        onVoiceBChange?.(pair.hostB)
    }

    const voiceOptions =
        VOICE_OPTIONS_BY_LANGUAGE[selectedLanguage] ||
        VOICE_OPTIONS_BY_LANGUAGE['en-us']

    // Convert to select options format
    const voiceSelectOptions = voiceOptions.map((v) => ({
        value: v.value,
        label: v.label,
    }))

    // Get current voice info
    const hostAInfo = getVoiceInfo(selectedLanguage, selectedVoice)
    const hostBInfo = getVoiceInfo(selectedLanguage, selectedVoiceB || '')

    // Language-specific preview texts for TTS (gender-aware for grammatical correctness)
    const getPreviewText = (
        language: string,
        speakerName: string,
        gender: 'male' | 'female' | 'neutral'
    ): string => {
        const isFemale = gender === 'female'
        const texts: Record<string, string> = {
            // Hindi: रहा/रही (male/female verb forms)
            hi: isFemale
                ? `नमस्कार दोस्तों, मैं ${speakerName} बोल रही हूं। आज हम एक बहुत ही रोचक विषय पर बात करेंगे।`
                : `नमस्कार दोस्तों, मैं ${speakerName} बोल रहा हूं। आज हम एक बहुत ही रोचक विषय पर बात करेंगे।`,
            // Telugu: no verb gender change needed
            te: `హలో ఫ్రెండ్స్, నేను ${speakerName} ని. ఈ రోజు మనం చాలా ఆసక్తికరమైన విషయం గురించి మాట్లాడుకుందాం.`,
            // Malayalam: no verb gender change needed
            ml: `ഹലോ സുഹൃത്തുക്കളെ, ഞാൻ ${speakerName} ആണ്. ഇന്ന് നമ്മൾ വളരെ രസകരമായ ഒരു വിഷയത്തെ കുറിച്ച് സംസാരിക്കാം.`,
            // Nepali: को/की (male/female verb forms)
            ne: isFemale
                ? `नमस्कार साथीहरू, म ${speakerName} बोलिरहेकी छु। आज हामी एउटा रोचक विषयमा कुरा गर्नेछौं।`
                : `नमस्कार साथीहरू, म ${speakerName} बोलिरहेको छु। आज हामी एउटा रोचक विषयमा कुरा गर्नेछौं।`,
            'en-gb': `Hello everyone, I'm ${speakerName}. Today we're going to talk about something really interesting.`,
            'en-us': `Hey folks, I'm ${speakerName}. Today we're diving into something really exciting.`,
        }
        return texts[language] || texts['en-us']
    }

    // Preview voice - voice and language can be used for language-specific TTS settings
    const handlePreviewVoice = useCallback(
        async (
            voice: string,
            language: string,
            speakerName: string,
            gender: 'male' | 'female' | 'neutral'
        ) => {
            try {
                // Stop any currently playing audio
                if (audioRef.current) {
                    audioRef.current.pause()
                    audioRef.current = null
                }

                setLoadingVoice(voice)
                setPlayingVoice(null)

                // Get preview text in the appropriate language with correct gender
                const previewText = getPreviewText(
                    language,
                    speakerName,
                    gender
                )

                // Call TTS preview API
                const audioBlob = await contentStudioService.previewVoice(
                    voice,
                    previewText
                )

                // Create audio element and play
                const audioUrl = URL.createObjectURL(audioBlob)
                const audio = new Audio(audioUrl)
                audioRef.current = audio

                audio.onended = () => {
                    setPlayingVoice(null)
                    URL.revokeObjectURL(audioUrl)
                }

                audio.onerror = () => {
                    setPlayingVoice(null)
                    URL.revokeObjectURL(audioUrl)
                }

                setLoadingVoice(null)
                setPlayingVoice(voice)
                await audio.play()
            } catch (error) {
                logger.error(
                    'AudioVideoSettings',
                    'Voice preview failed:',
                    error
                )
                setLoadingVoice(null)
                setPlayingVoice(null)
            }
        },
        []
    )

    const handleStopPreview = useCallback(() => {
        if (audioRef.current) {
            audioRef.current.pause()
            audioRef.current = null
        }
        setPlayingVoice(null)
    }, [])

    // Ensure we have two different voices for Host A and B
    const getAvailableVoicesForHostB = () => {
        // If only one voice available, return all
        if (voiceOptions.length <= 1) return voiceSelectOptions
        // Filter out the selected Host A voice for Host B options
        return voiceSelectOptions.filter((v) => v.value !== selectedVoice)
    }

    return (
        <div className="mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-700/60">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-linear-to-br from-purple-500 to-violet-600 flex items-center justify-center">
                    <Mic className="w-4 h-4 text-white" />
                </div>
                <div>
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {t(
                            'knowledgehub.contentStudio.podcastSettings',
                            'Podcast Settings'
                        )}
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'knowledgehub.contentStudio.twoVoiceDesc',
                            'Select two voices for natural dialogue'
                        )}
                    </p>
                </div>
            </div>

            {/* Info banner */}
            <div className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30">
                <Info className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                <p className="text-xs text-blue-700 dark:text-blue-300">
                    {t(
                        'knowledgehub.contentStudio.twoVoiceInfo',
                        'Your content will be generated as a conversation between two hosts. Choose different voices for a more engaging experience.'
                    )}
                </p>
            </div>

            {/* Language Selection */}
            <div className="mb-4">
                <Select
                    label={t('knowledgehub.contentStudio.language', 'Language')}
                    value={selectedLanguage}
                    onChange={(val) => handleLanguageChange(val as string)}
                    options={LANGUAGE_OPTIONS}
                    size="sm"
                />
            </div>

            {/* Two-Voice Selection */}
            <div className="space-y-4">
                {/* Host A */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                            <span className="text-xs font-bold text-primary-600 dark:text-primary-400">
                                A
                            </span>
                        </div>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('knowledgehub.contentStudio.hostA', 'Host A')}
                            {hostAInfo && (
                                <span className="text-slate-500 ml-1">
                                    ({hostAInfo.speakerName})
                                </span>
                            )}
                        </span>
                    </div>
                    <div className="flex items-end gap-2">
                        <div className="flex-1">
                            <Select
                                value={selectedVoice}
                                onChange={(val) => onVoiceChange(val as string)}
                                options={voiceSelectOptions}
                                size="sm"
                            />
                        </div>
                        <VoicePreviewButton
                            voice={selectedVoice}
                            language={selectedLanguage}
                            label={hostAInfo?.speakerName || 'Host A'}
                            gender={hostAInfo?.gender || 'neutral'}
                            isPlaying={playingVoice === selectedVoice}
                            isLoading={loadingVoice === selectedVoice}
                            onPlay={handlePreviewVoice}
                            onStop={handleStopPreview}
                        />
                    </div>
                </div>

                {/* Host B */}
                {onVoiceBChange && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="w-6 h-6 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                                <span className="text-xs font-bold text-violet-600 dark:text-violet-400">
                                    B
                                </span>
                            </div>
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                {t(
                                    'knowledgehub.contentStudio.hostB',
                                    'Host B'
                                )}
                                {hostBInfo && (
                                    <span className="text-slate-500 ml-1">
                                        ({hostBInfo.speakerName})
                                    </span>
                                )}
                            </span>
                        </div>
                        <div className="flex items-end gap-2">
                            <div className="flex-1">
                                <Select
                                    value={selectedVoiceB || ''}
                                    onChange={(val) =>
                                        onVoiceBChange(val as string)
                                    }
                                    options={getAvailableVoicesForHostB()}
                                    size="sm"
                                />
                            </div>
                            {selectedVoiceB && (
                                <VoicePreviewButton
                                    voice={selectedVoiceB}
                                    language={selectedLanguage}
                                    label={hostBInfo?.speakerName || 'Host B'}
                                    gender={hostBInfo?.gender || 'neutral'}
                                    isPlaying={playingVoice === selectedVoiceB}
                                    isLoading={loadingVoice === selectedVoiceB}
                                    onPlay={handlePreviewVoice}
                                    onStop={handleStopPreview}
                                />
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Volume indicator */}
            {playingVoice && (
                <div className="mt-3 flex items-center gap-2 text-xs text-primary-600 dark:text-primary-400">
                    <Volume2 className="w-4 h-4 animate-pulse" />
                    <span>
                        {t(
                            'knowledgehub.contentStudio.playingPreview',
                            'Playing voice preview...'
                        )}
                    </span>
                </div>
            )}
        </div>
    )
}

export default AudioVideoSettings
