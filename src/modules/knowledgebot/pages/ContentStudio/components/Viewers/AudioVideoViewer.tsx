/**
 * AudioVideoViewer - Premium media player with interactive transcript
 * Features: Playback controls, speed/volume adjustment, time-synced transcript, chapters
 * Design: Theme-aware with refined typography and subtle animations
 */
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Headphones,
    AlertTriangle,
    Download,
    RotateCcw,
    RotateCw,
    Play,
    Pause,
    Volume1,
    Volume2,
    VolumeX,
    Repeat,
    Radio,
} from 'lucide-react'
import type { AudioOverview } from '../../../../types'

interface AudioVideoViewerProps {
    data: AudioOverview
    s3url?: string
    contenttype: 'audio_overview' | 'video_overview'
    onDownload?: () => void
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

const formatDuration = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000)
    const mins = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
}

// Speaker color palette - distinct colors for each speaker
const SPEAKER_COLORS = [
    {
        bg: 'bg-primary-100 dark:bg-primary-900/30',
        text: 'text-primary-700 dark:text-primary-300',
        dot: 'bg-primary-500',
    },
    {
        bg: 'bg-amber-100 dark:bg-amber-900/30',
        text: 'text-amber-700 dark:text-amber-300',
        dot: 'bg-amber-500',
    },
    {
        bg: 'bg-emerald-100 dark:bg-emerald-900/30',
        text: 'text-emerald-700 dark:text-emerald-300',
        dot: 'bg-emerald-500',
    },
    {
        bg: 'bg-rose-100 dark:bg-rose-900/30',
        text: 'text-rose-700 dark:text-rose-300',
        dot: 'bg-rose-500',
    },
]

export const AudioVideoViewer: React.FC<AudioVideoViewerProps> = ({
    data,
    s3url,
    contenttype,
    onDownload,
}) => {
    const { t } = useTranslation()
    const isVideo = contenttype === 'video_overview'
    const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement>(null)
    const transcriptRef = useRef<HTMLDivElement>(null)
    const lineRefs = useRef<(HTMLParagraphElement | null)[]>([])
    const progressRef = useRef<HTMLDivElement>(null)

    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [isPlaying, setIsPlaying] = useState(false)
    const [playbackSpeed, setPlaybackSpeed] = useState(1)
    const [volume, setVolume] = useState(1)
    const [isMuted, setIsMuted] = useState(false)
    const [isLooping, setIsLooping] = useState(false)
    const [showSpeedMenu, setShowSpeedMenu] = useState(false)

    // Build transcript segments using actual TTS timings for accurate sync
    const transcriptSegments = useMemo(() => {
        if (!data.script || typeof data.script === 'string') return []
        const hasTimings = (data.segmenttimings?.length ?? 0) > 0

        const segments: {
            id: string
            type: 'intro' | 'line' | 'conclusion'
            text: string
            speaker?: string
            speakerId?: string
            startTime: number
            endTime: number
        }[] = []

        // Introduction
        if (data.script.introduction) {
            const timing = hasTimings
                ? data.segmenttimings!.find((t) => t.type === 'introduction')
                : null
            segments.push({
                id: 'seg-intro',
                type: 'intro',
                text: data.script.introduction,
                startTime: timing ? timing.starttimems / 1000 : 0,
                endTime: timing ? timing.endtimems / 1000 : 0,
            })
        }

        // Dialogue lines
        data.script.lines?.forEach((line, idx) => {
            const timing = hasTimings
                ? data.segmenttimings!.find(
                      (t) => t.type === 'line' && t.order === line.order
                  )
                : null
            const speaker = data.speakers?.find(
                (s) => s.id === line.speakerid
            )?.name
            segments.push({
                id: `seg-line-${idx}`,
                type: 'line',
                text: line.text,
                speaker,
                speakerId: line.speakerid,
                startTime: timing ? timing.starttimems / 1000 : 0,
                endTime: timing ? timing.endtimems / 1000 : 0,
            })
        })

        // Conclusion
        if (data.script.conclusion) {
            const timing = hasTimings
                ? data.segmenttimings!.find((t) => t.type === 'conclusion')
                : null
            segments.push({
                id: 'seg-conclusion',
                type: 'conclusion',
                text: data.script.conclusion,
                startTime: timing ? timing.starttimems / 1000 : 0,
                endTime: timing ? timing.endtimems / 1000 : 0,
            })
        }

        return segments
    }, [data.script, data.speakers, data.segmenttimings])

    const activeSegmentIndex = useMemo(() => {
        return transcriptSegments.findIndex(
            (seg) => currentTime >= seg.startTime && currentTime < seg.endTime
        )
    }, [transcriptSegments, currentTime])

    // Auto-scroll to active segment
    useEffect(() => {
        if (
            activeSegmentIndex >= 0 &&
            lineRefs.current[activeSegmentIndex] &&
            transcriptRef.current &&
            isPlaying
        ) {
            const line = lineRefs.current[activeSegmentIndex]
            const container = transcriptRef.current
            if (line && container) {
                const lineTop = line.offsetTop - container.offsetTop
                container.scrollTo({
                    top:
                        lineTop -
                        container.clientHeight / 2 +
                        line.clientHeight / 2,
                    behavior: 'smooth',
                })
            }
        }
    }, [activeSegmentIndex, isPlaying])

    // Sync playback speed with media element
    useEffect(() => {
        if (mediaRef.current) {
            mediaRef.current.playbackRate = playbackSpeed
        }
    }, [playbackSpeed])

    // Sync volume with media element
    useEffect(() => {
        if (mediaRef.current) {
            mediaRef.current.volume = isMuted ? 0 : volume
        }
    }, [volume, isMuted])

    // Sync loop with media element
    useEffect(() => {
        if (mediaRef.current) {
            mediaRef.current.loop = isLooping
        }
    }, [isLooping])

    const handleTimeUpdate = useCallback(() => {
        if (mediaRef.current) {
            setCurrentTime(mediaRef.current.currentTime)
        }
    }, [])

    const handleLoadedMetadata = useCallback(() => {
        if (mediaRef.current) {
            setDuration(mediaRef.current.duration)
        }
    }, [])

    const handleSegmentClick = useCallback((startTime: number) => {
        if (mediaRef.current) {
            mediaRef.current.currentTime = startTime
            mediaRef.current.play()
        }
    }, [])

    const handleProgressClick = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            if (progressRef.current && mediaRef.current) {
                const rect = progressRef.current.getBoundingClientRect()
                const clickX = e.clientX - rect.left
                const newTime = (clickX / rect.width) * duration
                mediaRef.current.currentTime = newTime
            }
        },
        [duration]
    )

    const togglePlayPause = useCallback(() => {
        if (mediaRef.current) {
            if (isPlaying) {
                mediaRef.current.pause()
            } else {
                mediaRef.current.play()
            }
        }
    }, [isPlaying])

    const skipTime = useCallback(
        (seconds: number) => {
            if (mediaRef.current) {
                mediaRef.current.currentTime = Math.max(
                    0,
                    Math.min(duration, mediaRef.current.currentTime + seconds)
                )
            }
        },
        [duration]
    )

    const formatTime = (seconds: number) => {
        if (!isFinite(seconds)) return '0:00'
        const mins = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0

    // Map speaker IDs to colors for consistent coloring
    const speakerColorMap = useMemo(() => {
        const map = new Map<string, (typeof SPEAKER_COLORS)[0]>()
        data.speakers?.forEach((speaker, idx) => {
            map.set(speaker.id, SPEAKER_COLORS[idx % SPEAKER_COLORS.length])
            map.set(speaker.name, SPEAKER_COLORS[idx % SPEAKER_COLORS.length])
        })
        return map
    }, [data.speakers])

    return (
        <div className="space-y-3">
            {/* Header with metadata - refined typography */}
            <header className="relative overflow-hidden rounded-2xl bg-linear-to-br from-slate-50 to-slate-100/80 dark:from-slate-800/80 dark:to-slate-900/60 border border-slate-200/60 dark:border-slate-700/40">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(var(--color-primary-rgb,59,130,246),0.06),transparent_50%)]" />
                <div className="relative p-4">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                            <h4 className="font-display text-lg font-semibold text-slate-800 dark:text-slate-100 tracking-tight truncate">
                                {data.title}
                            </h4>
                            {data.description && (
                                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                                    {data.description}
                                </p>
                            )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            {data.language && (
                                <span className="px-2.5 py-1 text-xs font-medium bg-slate-200/80 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 rounded-lg uppercase tracking-wide">
                                    {data.language}
                                </span>
                            )}
                            {data.speakers && data.speakers.length > 0 && (
                                <span className="px-2.5 py-1 text-xs font-medium bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 rounded-lg">
                                    {data.speakers.length}{' '}
                                    {data.speakers.length === 1
                                        ? t(
                                              'knowledgehub.contentStudio.voice',
                                              'voice'
                                          )
                                        : t(
                                              'knowledgehub.contentStudio.voices',
                                              'voices'
                                          )}
                                </span>
                            )}
                        </div>
                    </div>
                    {/* Speaker badges with distinct colors */}
                    {data.speakers && data.speakers.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {data.speakers.map((speaker, idx) => {
                                const color =
                                    SPEAKER_COLORS[idx % SPEAKER_COLORS.length]
                                return (
                                    <span
                                        key={speaker.id}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full ${color.bg} ${color.text} transition-transform hover:scale-105`}
                                    >
                                        <span
                                            className={`w-2 h-2 rounded-full ${color.dot} animate-pulse`}
                                        />
                                        {speaker.name}
                                        <span className="opacity-60">
                                            ({speaker.role})
                                        </span>
                                    </span>
                                )
                            })}
                        </div>
                    )}
                </div>
            </header>

            {/* Two-column layout: Player (left) + Transcript (right) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* Left: Media Player */}
                <div className="flex flex-col">
                    {/* Custom Media Player - theme-aware gradient */}
                    {s3url ? (
                        <div className="rounded-2xl overflow-hidden bg-linear-to-br from-[var(--color-primary-600,#2563eb)] via-[var(--color-primary-700,#1d4ed8)] to-[var(--color-primary-800,#1e40af)] shadow-xl shadow-primary-500/20 dark:shadow-primary-900/30">
                            {/* Hidden native media element */}
                            {isVideo ? (
                                <video
                                    ref={
                                        mediaRef as React.RefObject<HTMLVideoElement>
                                    }
                                    className="w-full max-h-[300px]"
                                    poster={data.thumbnailurl}
                                    onTimeUpdate={handleTimeUpdate}
                                    onLoadedMetadata={handleLoadedMetadata}
                                    onPlay={() => setIsPlaying(true)}
                                    onPause={() => setIsPlaying(false)}
                                >
                                    <source src={s3url} type="video/mp4" />
                                </video>
                            ) : (
                                <>
                                    <audio
                                        ref={
                                            mediaRef as React.RefObject<HTMLAudioElement>
                                        }
                                        className="hidden"
                                        onTimeUpdate={handleTimeUpdate}
                                        onLoadedMetadata={handleLoadedMetadata}
                                        onPlay={() => setIsPlaying(true)}
                                        onPause={() => setIsPlaying(false)}
                                    >
                                        <source src={s3url} type="audio/wav" />
                                    </audio>
                                    {/* Audio visualization - refined with animated rings */}
                                    <div className="relative p-10 flex items-center justify-center">
                                        {/* Animated background rings */}
                                        {isPlaying && (
                                            <>
                                                <span
                                                    className="absolute w-32 h-32 rounded-full border-2 border-white/10 animate-ping"
                                                    style={{
                                                        animationDuration: '2s',
                                                    }}
                                                />
                                                <span
                                                    className="absolute w-40 h-40 rounded-full border border-white/5 animate-ping"
                                                    style={{
                                                        animationDuration: '3s',
                                                    }}
                                                />
                                            </>
                                        )}
                                        <div
                                            className={`relative w-28 h-28 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center transition-all duration-500 ${isPlaying ? 'scale-110 shadow-2xl shadow-white/20' : 'hover:scale-105'}`}
                                        >
                                            <div className="absolute inset-1 rounded-full bg-linear-to-br from-white/20 to-transparent" />
                                            <Headphones className="relative w-12 h-12 text-white drop-shadow-lg" />
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Custom Controls - refined glass morphism */}
                            <div className="p-5 bg-black/25 backdrop-blur-md border-t border-white/10">
                                {/* Progress bar with glow effect */}
                                <div
                                    ref={progressRef}
                                    onClick={handleProgressClick}
                                    className="h-1.5 bg-white/20 rounded-full cursor-pointer mb-5 group hover:h-2 transition-all"
                                >
                                    <div
                                        className="h-full bg-linear-to-r from-white via-white to-white/80 rounded-full relative transition-all shadow-[0_0_8px_rgba(255,255,255,0.4)]"
                                        style={{ width: `${progressPercent}%` }}
                                    >
                                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg scale-0 group-hover:scale-100 transition-transform ring-4 ring-white/20" />
                                    </div>
                                </div>

                                {/* Controls row */}
                                <div className="flex items-center justify-between">
                                    {/* Left: Play controls & time */}
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => skipTime(-10)}
                                            className="p-2.5 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all active:scale-95"
                                            title={t(
                                                'knowledgehub.contentStudio.rewind10',
                                                'Rewind 10s'
                                            )}
                                        >
                                            <RotateCcw className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={togglePlayPause}
                                            className="p-4 bg-white rounded-full text-[var(--color-primary-600,#2563eb)] hover:scale-110 active:scale-95 transition-all shadow-xl shadow-black/20 hover:shadow-2xl"
                                        >
                                            {isPlaying ? (
                                                <Pause className="w-6 h-6" />
                                            ) : (
                                                <Play className="w-6 h-6 ml-0.5" />
                                            )}
                                        </button>
                                        <button
                                            onClick={() => skipTime(10)}
                                            className="p-2.5 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all active:scale-95"
                                            title={t(
                                                'knowledgehub.contentStudio.forward10',
                                                'Forward 10s'
                                            )}
                                        >
                                            <RotateCw className="w-5 h-5" />
                                        </button>
                                        <div className="ml-4 flex items-center gap-1.5 px-3 py-1.5 bg-white/10 rounded-lg backdrop-blur-xs">
                                            <span className="text-white text-sm font-mono tabular-nums min-w-[36px] text-right">
                                                {formatTime(currentTime)}
                                            </span>
                                            <span className="text-white/40">
                                                /
                                            </span>
                                            <span className="text-white/70 text-sm font-mono tabular-nums min-w-[36px]">
                                                {formatTime(duration)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Right: Speed, Volume, Loop, Download */}
                                    <div className="flex items-center gap-1.5">
                                        {/* Speed control */}
                                        <div className="relative">
                                            <button
                                                onClick={() =>
                                                    setShowSpeedMenu(
                                                        !showSpeedMenu
                                                    )
                                                }
                                                className="min-w-[48px] px-2.5 py-1.5 text-xs font-bold text-white bg-white/15 hover:bg-white/25 rounded-lg transition-all border border-white/10"
                                            >
                                                {playbackSpeed}x
                                            </button>
                                            {showSpeedMenu && (
                                                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900 backdrop-blur-xl rounded-xl shadow-2xl py-1.5 min-w-[80px] z-50 border border-slate-700 overflow-hidden">
                                                    {PLAYBACK_SPEEDS.map(
                                                        (speed) => (
                                                            <button
                                                                key={speed}
                                                                onClick={() => {
                                                                    setPlaybackSpeed(
                                                                        speed
                                                                    )
                                                                    setShowSpeedMenu(
                                                                        false
                                                                    )
                                                                }}
                                                                className={`w-full px-3 py-1.5 text-center text-sm font-medium hover:bg-white/10 transition-colors ${playbackSpeed === speed ? 'text-white bg-primary-600' : 'text-slate-300'}`}
                                                            >
                                                                {speed}x
                                                            </button>
                                                        )
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Volume */}
                                        <div className="relative group">
                                            <button
                                                onClick={() =>
                                                    setIsMuted(!isMuted)
                                                }
                                                className="p-2.5 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                            >
                                                {isMuted || volume === 0 ? (
                                                    <VolumeX className="w-5 h-5" />
                                                ) : volume < 0.5 ? (
                                                    <Volume1 className="w-5 h-5" />
                                                ) : (
                                                    <Volume2 className="w-5 h-5" />
                                                )}
                                            </button>
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 py-3 px-2 bg-slate-900/95 backdrop-blur-xl rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 border border-white/10">
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="1"
                                                    step="0.1"
                                                    value={isMuted ? 0 : volume}
                                                    onChange={(e) => {
                                                        setVolume(
                                                            parseFloat(
                                                                e.target.value
                                                            )
                                                        )
                                                        setIsMuted(false)
                                                    }}
                                                    className="w-24 h-1.5 accent-[var(--color-primary-400,#60a5fa)] cursor-pointer -rotate-90 origin-center"
                                                    style={{
                                                        transform:
                                                            'rotate(-90deg)',
                                                        width: '80px',
                                                        margin: '30px -30px',
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        {/* Loop */}
                                        <button
                                            onClick={() =>
                                                setIsLooping(!isLooping)
                                            }
                                            className={`p-2.5 rounded-xl transition-all ${isLooping ? 'bg-white/20 text-white ring-2 ring-white/30' : 'text-white/50 hover:text-white hover:bg-white/10'}`}
                                            title={t(
                                                'knowledgehub.contentStudio.loop',
                                                'Loop'
                                            )}
                                        >
                                            <Repeat className="w-5 h-5" />
                                        </button>

                                        {/* Download */}
                                        {onDownload && (
                                            <button
                                                onClick={onDownload}
                                                className="p-2.5 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                                                title={t(
                                                    'knowledgehub.contentStudio.download',
                                                    'Download'
                                                )}
                                            >
                                                <Download className="w-5 h-5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-linear-to-br from-amber-50 to-orange-50/50 dark:from-amber-900/20 dark:to-orange-900/10 border-2 border-dashed border-amber-200 dark:border-amber-800/50">
                            <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mb-4">
                                <AlertTriangle className="w-8 h-8 text-amber-500 dark:text-amber-400" />
                            </div>
                            <p className="text-amber-700 dark:text-amber-300 font-medium">
                                {t(
                                    'knowledgehub.contentStudio.mediaNotReady',
                                    'Media file is not available yet.'
                                )}
                            </p>
                            <p className="text-amber-600/70 dark:text-amber-400/60 text-sm mt-1">
                                {t(
                                    'knowledgehub.contentStudio.mediaProcessing',
                                    'It may still be processing.'
                                )}
                            </p>
                        </div>
                    )}
                </div>

                {/* Right: Interactive Transcript - refined with speaker colors */}
                <div className="flex flex-col min-h-0">
                    {transcriptSegments.length > 0 ? (
                        <div className="flex flex-col h-full">
                            <div className="flex items-center justify-between mb-3 shrink-0">
                                <h5 className="font-display text-base font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                    <Radio className="w-4 h-4 text-primary-500" />
                                    {t(
                                        'knowledgehub.contentStudio.transcript',
                                        'Transcript'
                                    )}
                                </h5>
                                <span className="text-xs text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                                    {t(
                                        'knowledgehub.contentStudio.clickToSeek',
                                        'click to seek'
                                    )}
                                </span>
                            </div>
                            <div
                                ref={transcriptRef}
                                className="relative rounded-2xl bg-linear-to-b from-slate-50 to-white dark:from-slate-800/60 dark:to-slate-900/40 border border-slate-200/60 dark:border-slate-700/40 flex-1 overflow-y-auto scroll-smooth max-h-[300px]"
                            >
                                {/* Fade overlay at top */}
                                <div className="sticky top-0 h-4 bg-linear-to-b from-slate-50 dark:from-slate-800/60 to-transparent z-10 pointer-events-none" />
                                <div className="px-4 pb-4 space-y-2">
                                    {transcriptSegments.map((segment, idx) => {
                                        // Use speaker name for color lookup (extracted from text or mapped from speakerId)
                                        const speakerColor = segment.speaker
                                            ? speakerColorMap.get(
                                                  segment.speaker
                                              )
                                            : undefined
                                        const isActive =
                                            activeSegmentIndex === idx

                                        return (
                                            <div
                                                key={segment.id}
                                                ref={(el) =>
                                                    (lineRefs.current[idx] = el)
                                                }
                                                onClick={() =>
                                                    handleSegmentClick(
                                                        segment.startTime
                                                    )
                                                }
                                                className={`
                          group p-3 rounded-xl cursor-pointer transition-all duration-300 border
                          ${segment.type === 'intro' || segment.type === 'conclusion' ? 'italic' : ''}
                          ${
                              isActive
                                  ? `${speakerColor?.bg || 'bg-primary-50 dark:bg-primary-900/30'} border-primary-200 dark:border-primary-700/50 shadow-md shadow-primary-500/10`
                                  : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-700/30 hover:border-slate-200 dark:hover:border-slate-600/50'
                          }
                        `}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <span
                                                        className={`shrink-0 font-mono text-xs tabular-nums px-2 py-0.5 rounded ${isActive ? 'bg-primary-200/50 dark:bg-primary-800/50 text-primary-700 dark:text-primary-300' : 'text-slate-400 dark:text-slate-500 group-hover:bg-slate-200 dark:group-hover:bg-slate-600/50'} transition-colors`}
                                                    >
                                                        {formatTime(
                                                            segment.startTime
                                                        )}
                                                    </span>
                                                    <div className="flex-1 min-w-0">
                                                        {segment.speaker && (
                                                            <span
                                                                className={`inline-flex items-center gap-1.5 text-xs font-semibold mb-1 ${speakerColor?.text || 'text-slate-700 dark:text-slate-200'}`}
                                                            >
                                                                <span
                                                                    className={`w-1.5 h-1.5 rounded-full ${speakerColor?.dot || 'bg-slate-400'}`}
                                                                />
                                                                {
                                                                    segment.speaker
                                                                }
                                                            </span>
                                                        )}
                                                        <p
                                                            className={`text-sm leading-relaxed ${isActive ? 'text-slate-800 dark:text-slate-100' : 'text-slate-600 dark:text-slate-300'}`}
                                                        >
                                                            {segment.text}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                                {/* Fade overlay at bottom */}
                                <div className="sticky bottom-0 h-4 bg-linear-to-t from-white dark:from-slate-900/40 to-transparent pointer-events-none" />
                            </div>
                        </div>
                    ) : data.script && typeof data.script === 'string' ? (
                        <div className="flex flex-col h-full">
                            <h5 className="font-display text-base font-semibold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2 shrink-0">
                                <Radio className="w-4 h-4 text-primary-500" />
                                {t(
                                    'knowledgehub.contentStudio.transcript',
                                    'Transcript'
                                )}
                            </h5>
                            <div className="p-5 rounded-2xl bg-linear-to-b from-slate-50 to-white dark:from-slate-800/60 dark:to-slate-900/40 border border-slate-200/60 dark:border-slate-700/40 flex-1 overflow-y-auto max-h-[300px]">
                                <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                                    {data.script}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-slate-100/50 dark:bg-slate-800/30 border-2 border-dashed border-slate-200 dark:border-slate-700">
                            <Radio className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
                                {t(
                                    'knowledgehub.contentStudio.noTranscript',
                                    'No transcript available'
                                )}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Sections/Chapters - refined styling */}
            {data.sections && data.sections.length > 0 && (
                <section className="mt-2">
                    <h5 className="font-display text-base font-semibold text-slate-800 dark:text-slate-100 mb-3">
                        {t('knowledgehub.contentStudio.chapters', 'Chapters')}
                    </h5>
                    <div className="grid gap-2">
                        {data.sections.map((section, i) => (
                            <button
                                key={i}
                                onClick={() => {
                                    if (mediaRef.current) {
                                        mediaRef.current.currentTime =
                                            section.starttimems / 1000
                                        mediaRef.current.play()
                                    }
                                }}
                                className="flex items-center gap-4 p-3 rounded-xl text-left bg-slate-50/80 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-700/50 border border-transparent hover:border-slate-200 dark:hover:border-slate-600/50 transition-all group"
                            >
                                <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500 bg-slate-200/50 dark:bg-slate-700/50 px-2 py-1 rounded group-hover:bg-primary-100 group-hover:text-primary-600 dark:group-hover:bg-primary-900/30 dark:group-hover:text-primary-400 transition-colors">
                                    {formatDuration(section.starttimems)}
                                </span>
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200 group-hover:text-primary-700 dark:group-hover:text-primary-300 transition-colors">
                                    {section.title}
                                </span>
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {/* Download option - subtle footer link */}
            {(s3url || onDownload) && (
                <div className="flex justify-center pt-3 border-t border-slate-200/50 dark:border-slate-700/30">
                    <button
                        onClick={
                            onDownload || (() => window.open(s3url, '_blank'))
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-xl transition-all"
                    >
                        <Download className="w-4 h-4" />
                        {t(
                            'knowledgehub.contentStudio.downloadFile',
                            'Download file'
                        )}
                    </button>
                </div>
            )}
        </div>
    )
}

export default AudioVideoViewer
