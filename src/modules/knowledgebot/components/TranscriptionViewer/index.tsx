/**
 * TranscriptionViewer - Displays transcription with full text and segments tabs
 * Features: Timestamped segments, speaker labels, confidence badges, summary stats
 */
import React, { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { FileText, List, Clock, User, Globe, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { TranscriptionResult } from '@/modules/knowledgebot/types'

interface TranscriptionViewerProps {
    transcription: TranscriptionResult
}

type TabType = 'fulltext' | 'segments'

const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9)
        return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
    if (confidence >= 0.7)
        return 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
    if (confidence >= 0.5)
        return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
    return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
}

export const TranscriptionViewer: React.FC<TranscriptionViewerProps> = ({
    transcription,
}) => {
    const { t } = useTranslation()
    const [activeTab, setActiveTab] = useState<TabType>('fulltext')

    const segments = transcription.segments || []
    const totalDuration =
        segments.length > 0 ? Math.max(...segments.map((s) => s.endseconds)) : 0
    const avgConfidence =
        segments.length > 0
            ? segments.reduce((sum, s) => sum + (s.confidence ?? 0), 0) /
              segments.length
            : 0

    return (
        <div className="space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <Clock className="w-4 h-4 text-primary-500" />
                    <div>
                        <p className="text-2xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
                            {t(
                                'knowledgehub.transcription.duration',
                                'Duration'
                            )}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {formatTime(totalDuration)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <BarChart3 className="w-4 h-4 text-emerald-500" />
                    <div>
                        <p className="text-2xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
                            {t(
                                'knowledgehub.transcription.confidence',
                                'Avg Confidence'
                            )}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {Math.round(avgConfidence * 100)}%
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <List className="w-4 h-4 text-violet-500" />
                    <div>
                        <p className="text-2xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
                            {t(
                                'knowledgehub.transcription.segments',
                                'Segments'
                            )}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {segments.length}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <Globe className="w-4 h-4 text-amber-500" />
                    <div>
                        <p className="text-2xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
                            {t(
                                'knowledgehub.transcription.language',
                                'Language'
                            )}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {transcription.language || 'N/A'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 border-b border-slate-200 dark:border-slate-700">
                <Button
                    variant={activeTab === 'fulltext' ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setActiveTab('fulltext')}
                    icon={<FileText />}
                    className="rounded-none! border-b-2 border-transparent"
                >
                    {t('knowledgehub.transcription.fullText', 'Full Text')}
                </Button>
                <Button
                    variant={activeTab === 'segments' ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setActiveTab('segments')}
                    icon={<List />}
                    className="rounded-none! border-b-2 border-transparent"
                >
                    {t('knowledgehub.transcription.segmentsTab', 'Segments')}
                    {segments.length > 0 && (
                        <span className="ml-1 px-1.5 py-0.5 rounded text-2xs font-medium bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400">
                            {segments.length}
                        </span>
                    )}
                </Button>
            </div>

            {/* Tab Content */}
            {activeTab === 'fulltext' ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 max-h-96 overflow-y-auto">
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                        {transcription.text ||
                            t(
                                'knowledgehub.transcription.noText',
                                'No transcription text available'
                            )}
                    </p>
                </div>
            ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {segments.length === 0 ? (
                        <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.transcription.noSegments',
                                'No segments available'
                            )}
                        </div>
                    ) : (
                        segments.map((segment, idx) => (
                            <div
                                key={idx}
                                className="flex gap-3 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:shadow-xs transition-shadow"
                            >
                                {/* Timestamp */}
                                <div className="shrink-0 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums pt-0.5">
                                    [{formatTime(segment.startseconds)} -{' '}
                                    {formatTime(segment.endseconds)}]
                                </div>
                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    {segment.speaker && (
                                        <div className="flex items-center gap-1 mb-1">
                                            <User className="w-3 h-3 text-violet-500" />
                                            <span className="text-xs font-medium text-violet-600 dark:text-violet-400">
                                                {segment.speaker}
                                            </span>
                                        </div>
                                    )}
                                    <p className="text-sm text-slate-700 dark:text-slate-300">
                                        {segment.text}
                                    </p>
                                </div>
                                {/* Confidence */}
                                <span
                                    className={`self-start shrink-0 px-2 py-0.5 rounded text-2xs font-semibold tabular-nums ${getConfidenceColor(segment.confidence ?? 0)}`}
                                >
                                    {Math.round(
                                        (segment.confidence ?? 0) * 100
                                    )}
                                    %
                                </span>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    )
}

export default TranscriptionViewer
