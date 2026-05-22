/**
 * ChunkVisualization - Enhanced chunk renderer for search results
 * Features: Query term highlighting, similarity color-coding, collapsible chunks, sorting
 */
import React, { useState, useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Layers, ChevronDown, ChevronUp, ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { ChunkDto } from '@/modules/knowledgebot/types'

interface ChunkVisualizationProps {
    chunks: ChunkDto[]
    queryTerms?: string
}

type SortMode = 'similarity' | 'index'

const getSimilarityColor = (similarity: number) => {
    if (similarity >= 0.8)
        return 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30'
    if (similarity >= 0.6)
        return 'text-primary-600 dark:text-primary-400 bg-primary-100 dark:bg-primary-900/30'
    if (similarity >= 0.4)
        return 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30'
    return 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-700'
}

const highlightText = (text: string, query: string): React.ReactNode => {
    if (!query.trim()) return text
    const terms = query.trim().split(/\s+/).filter(Boolean)
    const pattern = terms
        .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('|')
    if (!pattern) return text
    const regex = new RegExp(`(${pattern})`, 'gi')
    const parts = text.split(regex)
    return parts.map((part, i) =>
        regex.test(part) ? (
            <mark
                key={i}
                className="bg-yellow-200 dark:bg-yellow-800 text-slate-900 dark:text-yellow-100 rounded px-0.5"
            >
                {part}
            </mark>
        ) : (
            part
        )
    )
}

export const ChunkVisualization: React.FC<ChunkVisualizationProps> = ({
    chunks,
    queryTerms = '',
}) => {
    const { t } = useTranslation()
    const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())
    const [sortMode, setSortMode] = useState<SortMode>('similarity')

    const sortedChunks = useMemo(() => {
        const sorted = [...chunks]
        if (sortMode === 'similarity') {
            sorted.sort((a, b) => (b.similarity ?? 0) - (a.similarity ?? 0))
        } else {
            sorted.sort((a, b) => a.chunkindex - b.chunkindex)
        }
        return sorted
    }, [chunks, sortMode])

    const toggleExpand = useCallback((id: number) => {
        setExpandedIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    const toggleSort = useCallback(() => {
        setSortMode((prev) => (prev === 'similarity' ? 'index' : 'similarity'))
    }, [])

    if (chunks.length === 0) return null

    return (
        <div className="p-4 bg-violet-50 dark:bg-violet-900/20 rounded-xl border border-violet-200 dark:border-violet-800">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                    <h4 className="text-sm font-medium text-violet-700 dark:text-violet-300">
                        {t(
                            'knowledgehub.search.matchingChunks',
                            'Matching Chunks'
                        )}
                        <span className="ml-2 text-xs font-normal text-violet-500 dark:text-violet-400">
                            ({chunks.length}{' '}
                            {t('knowledgehub.search.chunksFound', 'found')})
                        </span>
                    </h4>
                </div>
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={toggleSort}
                    icon={<ArrowUpDown />}
                >
                    {sortMode === 'similarity'
                        ? t(
                              'knowledgehub.search.sortBySimilarity',
                              'By similarity'
                          )
                        : t('knowledgehub.search.sortByIndex', 'By index')}
                </Button>
            </div>

            <div className="space-y-2">
                {sortedChunks.map((chunk) => {
                    const isExpanded = expandedIds.has(chunk.id)
                    return (
                        <div
                            key={chunk.id || chunk.chunkindex}
                            className="bg-white dark:bg-slate-800 rounded-lg border border-violet-100 dark:border-violet-900 overflow-hidden"
                        >
                            <Button
                                variant="ghost"
                                onClick={() => toggleExpand(chunk.id)}
                                className="w-full flex items-center justify-between p-3 text-left rounded-none!"
                                icon={
                                    isExpanded ? <ChevronUp /> : <ChevronDown />
                                }
                                iconPosition="right"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="flex items-center justify-center w-6 h-6 rounded-md bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 text-xs font-semibold">
                                        {chunk.chunkindex + 1}
                                    </span>
                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                        {chunk.chunktokens}{' '}
                                        {t(
                                            'knowledgehub.search.tokens',
                                            'tokens'
                                        )}
                                    </span>
                                    {chunk.similarity !== undefined && (
                                        <span
                                            className={`px-2 py-0.5 rounded text-xs font-medium ${getSimilarityColor(chunk.similarity)}`}
                                        >
                                            {Math.round(chunk.similarity * 100)}
                                            %
                                        </span>
                                    )}
                                </div>
                            </Button>
                            <div
                                className={`px-3 pb-3 ${isExpanded ? '' : 'line-clamp-3'}`}
                            >
                                <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                                    {highlightText(chunk.chunktext, queryTerms)}
                                </p>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export default ChunkVisualization
