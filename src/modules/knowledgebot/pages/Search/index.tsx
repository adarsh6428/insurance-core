/**
 * Search Page - Semantic Search Interface
 * Features: Vector similarity search, category filtering, result preview
 * UI: Mission Control design with premium fintech aesthetic
 */
import React, { useState, useCallback, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import {
    Search,
    Filter,
    BookOpen,
    Tag,
    Clock,
    ChevronDown,
    ChevronUp,
    AlertCircle,
    Sparkles,
    Brain,
    FileText,
    Layers,
    CheckCircle2,
    Bookmark,
    History,
    X,
    Trash2,
    Target,
    TrendingUp,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select, Breadcrumb } from '@/components/ui'
import { Input } from '@/components/ui/form-inputs/Input'
import { knowledgeService } from '../../services/knowledgeBotService'
import { useCategories, useSavedSearches } from '../../hooks'
import {
    ChunkVisualization,
    PageHeader,
    InsightGrid,
    type InsightGridItem,
    type SystemStatus,
} from '../../components'
import { toast } from '@/utils/toast'
import type { KnowledgeSearchResult } from '../../types'

type SearchMode = 'semantic' | 'fulltext' | 'hybrid'

const SearchPage: React.FC = () => {
    const { t } = useTranslation()

    // Search state
    const [query, setQuery] = useState('')
    const [searching, setSearching] = useState(false)
    const [results, setResults] = useState<KnowledgeSearchResult[]>([])
    const [hasSearched, setHasSearched] = useState(false)
    const [searchMode, setSearchMode] = useState<SearchMode>('semantic')

    // Filter state
    const [showFilters, setShowFilters] = useState(false)
    const [categoryFilter, setCategoryFilter] = useState('')
    const [maxResults, setMaxResults] = useState(10)
    const [minSimilarity, setMinSimilarity] = useState(0.5)

    // Expanded results
    const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())

    // Data
    const { data: categories = [] } = useCategories()
    const {
        savedSearches,
        recentSearches,
        saveSearch,
        deleteSearch,
        addRecentSearch,
        clearRecentSearches,
    } = useSavedSearches()
    const [showSaved, setShowSaved] = useState(false)
    const [saveDialogOpen, setSaveDialogOpen] = useState(false)
    const [saveName, setSaveName] = useState('')

    // Search status
    const searchStatus: SystemStatus = useMemo(() => {
        if (searching) return 'loading'
        if (hasSearched && results.length === 0) return 'degraded'
        return 'healthy'
    }, [searching, hasSearched, results.length])

    const statusLabel = useMemo(() => {
        if (searching) return t('knowledgehub.search.searching', 'Searching...')
        if (hasSearched && results.length > 0)
            return t('knowledgehub.search.foundResults', '{{count}} found', {
                count: results.length,
            })
        if (hasSearched)
            return t('knowledgehub.search.noResultsShort', 'No results')
        return t('knowledgehub.search.ready', 'Ready')
    }, [t, searching, hasSearched, results.length])

    // Average similarity for insights
    const avgSimilarity = useMemo(() => {
        if (results.length === 0) return 0
        const sum = results.reduce((acc, r) => acc + r.similarity, 0)
        return Math.round((sum / results.length) * 100)
    }, [results])

    // Insight Grid
    // Only show insights after a search has been performed
    const insights: InsightGridItem[] = useMemo(() => {
        if (!hasSearched) return []

        return [
            {
                label: t('knowledgehub.search.resultsCount', 'Results'),
                value: results.length,
                subtext:
                    results.length > 0
                        ? t('knowledgehub.search.matchesFound', 'Matches found')
                        : t(
                              'knowledgehub.search.tryDifferent',
                              'Try different query'
                          ),
                icon: <Target className="w-5 h-5" />,
                status: results.length > 0 ? 'good' : 'warning',
            },
            {
                label: t('knowledgehub.search.avgSimilarity', 'Avg Match'),
                value: results.length > 0 ? `${avgSimilarity}%` : '-',
                subtext:
                    results.length > 0
                        ? avgSimilarity >= 70
                            ? t(
                                  'knowledgehub.search.highQuality',
                                  'High quality'
                              )
                            : t(
                                  'knowledgehub.search.moderateQuality',
                                  'Moderate quality'
                              )
                        : '',
                icon: <TrendingUp className="w-5 h-5" />,
                status:
                    results.length > 0
                        ? avgSimilarity >= 70
                            ? 'good'
                            : 'warning'
                        : 'neutral',
            },
        ]
    }, [t, hasSearched, results.length, avgSimilarity])

    const handleSaveSearch = useCallback(() => {
        if (!saveName.trim() || !query.trim()) return
        saveSearch(saveName.trim(), query.trim(), {
            searchmode: searchMode,
            categorycode: categoryFilter || undefined,
            maxresults: maxResults,
            minsimilarity: minSimilarity,
        })
        setSaveDialogOpen(false)
        setSaveName('')
        toast.success(t('knowledgebot.searchSaved', 'Search saved'))
    }, [
        saveName,
        query,
        searchMode,
        categoryFilter,
        maxResults,
        minSimilarity,
        saveSearch,
    ])

    const handleLoadSaved = useCallback(
        (id: string) => {
            const saved = savedSearches.find((s) => s.id === id)
            if (!saved) return
            setQuery(saved.query)
            if (saved.filters.searchmode)
                setSearchMode(saved.filters.searchmode)
            if (saved.filters.categorycode)
                setCategoryFilter(saved.filters.categorycode)
            if (saved.filters.maxresults)
                setMaxResults(saved.filters.maxresults)
            if (saved.filters.minsimilarity !== undefined)
                setMinSimilarity(saved.filters.minsimilarity)
            setShowSaved(false)
        },
        [savedSearches]
    )

    const handleLoadRecent = useCallback((recentQuery: string) => {
        setQuery(recentQuery)
        setShowSaved(false)
    }, [])

    // Search handler
    const handleSearch = useCallback(
        async (e?: React.FormEvent) => {
            e?.preventDefault()

            if (!query.trim()) {
                toast.warning(
                    t(
                        'knowledgehub.search.enterQuery',
                        'Please enter a search query'
                    )
                )
                return
            }

            setSearching(true)
            setHasSearched(true)
            addRecentSearch(query.trim())
            try {
                const searchResults = await knowledgeService.searchKnowledge({
                    query: query.trim(),
                    searchmode: searchMode,
                    categorycode: categoryFilter || undefined,
                    maxresults: maxResults,
                    minsimilarity:
                        searchMode !== 'fulltext' ? minSimilarity : undefined,
                    includecontent: false, // Optimization: fetch snippets only, load full content on expand
                })
                setResults(searchResults)

                if (searchResults.length === 0) {
                    toast.info(
                        t(
                            'knowledgehub.search.noResults',
                            'No results found. Try a different query or adjust filters.'
                        )
                    )
                }
            } catch (err) {
                logger.error('Search', 'Search failed:', err)
                toast.error(
                    t(
                        'knowledgehub.search.searchFailed',
                        'Search failed. Please try again.'
                    )
                )
                setResults([])
            } finally {
                setSearching(false)
            }
        },
        [query, categoryFilter, maxResults, minSimilarity, searchMode, t]
    )

    // Toggle expanded state
    const toggleExpanded = useCallback((id: number) => {
        setExpandedIds((prev) => {
            const newSet = new Set(prev)
            if (newSet.has(id)) {
                newSet.delete(id)
            } else {
                newSet.add(id)
            }
            return newSet
        })
    }, [])

    // Get similarity color with dark mode support
    const getSimilarityColor = (similarity: number) => {
        if (similarity >= 0.8)
            return 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30'
        if (similarity >= 0.6)
            return 'text-primary-600 dark:text-primary-400 bg-primary-100 dark:bg-primary-900/30'
        if (similarity >= 0.4)
            return 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30'
        return 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-700'
    }

    // Format similarity percentage
    const formatSimilarity = (similarity: number) => {
        return `${Math.round(similarity * 100)}%`
    }

    return (
        <div
            className="space-y-6 animate-fade-in"
            role="main"
            aria-label={t('knowledgehub.search.pageTitle', 'Knowledge Search')}
        >
            <Breadcrumb className="mb-2" />

            {/* Header with Status */}
            <PageHeader
                title={t('knowledgehub.search.title', 'Knowledge Search')}
                subtitle={t(
                    'knowledgehub.search.subtitle',
                    'Search through your knowledge base using semantic similarity'
                )}
                icon={<Search className="w-7 h-7 text-white" />}
                gradient="from-sky-600 via-sky-700 to-cyan-800"
                status={{ type: searchStatus, label: statusLabel }}
            />

            {/* Insight Zone - Only show after search */}
            {insights.length > 0 && (
                <InsightGrid insights={insights} columns={2} />
            )}

            {/* Search Form */}
            <Card className="p-6 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                <form onSubmit={handleSearch} className="space-y-4">
                    {/* Search Mode Toggle */}
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                            {t('knowledgehub.search.searchMode', 'Search Mode')}
                            :
                        </span>
                        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                            <Button
                                type="button"
                                variant={
                                    searchMode === 'semantic'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                size="sm"
                                onClick={() => setSearchMode('semantic')}
                                icon={<Brain className="w-4 h-4" />}
                                className={
                                    searchMode === 'semantic'
                                        ? 'bg-white! dark:bg-slate-700! shadow-xs'
                                        : ''
                                }
                            >
                                {t('knowledgehub.search.semantic', 'Semantic')}
                            </Button>
                            <Button
                                type="button"
                                variant={
                                    searchMode === 'fulltext'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                size="sm"
                                onClick={() => setSearchMode('fulltext')}
                                icon={<FileText className="w-4 h-4" />}
                                className={
                                    searchMode === 'fulltext'
                                        ? 'bg-white! dark:bg-slate-700! shadow-xs'
                                        : ''
                                }
                            >
                                {t('knowledgehub.search.fulltext', 'Full-Text')}
                            </Button>
                            <Button
                                type="button"
                                variant={
                                    searchMode === 'hybrid'
                                        ? 'secondary'
                                        : 'ghost'
                                }
                                size="sm"
                                onClick={() => setSearchMode('hybrid')}
                                icon={<Sparkles className="w-4 h-4" />}
                                className={
                                    searchMode === 'hybrid'
                                        ? 'bg-white! dark:bg-slate-700! shadow-xs'
                                        : ''
                                }
                            >
                                {t('knowledgehub.search.hybrid', 'Hybrid')}
                            </Button>
                        </div>
                        <span className="text-xs text-slate-400 dark:text-slate-500 ml-2">
                            {searchMode === 'semantic'
                                ? t(
                                      'knowledgehub.search.semanticHint',
                                      'AI-powered similarity matching'
                                  )
                                : searchMode === 'fulltext'
                                  ? t(
                                        'knowledgehub.search.fulltextHint',
                                        'Keyword-based text matching'
                                    )
                                  : t(
                                        'knowledgehub.search.hybridHint',
                                        'Combined semantic + keyword search'
                                    )}
                        </span>
                    </div>

                    {/* Search Input */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1">
                            <Input
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={t(
                                    'knowledgehub.search.placeholder',
                                    "Ask a question or describe what you're looking for..."
                                )}
                                leftIcon={
                                    <Sparkles className="text-violet-400" />
                                }
                                size="lg"
                            />
                        </div>
                        <Button
                            type="submit"
                            disabled={searching}
                            loading={searching}
                            className="px-8 bg-linear-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white shadow-lg shadow-violet-500/30"
                        >
                            {t('common.search', 'Search')}
                        </Button>
                    </div>

                    {/* Save & Saved Searches Row */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <Button
                            type="button"
                            variant="link"
                            size="sm"
                            onClick={() =>
                                query.trim()
                                    ? setSaveDialogOpen(true)
                                    : undefined
                            }
                            disabled={!query.trim()}
                            icon={<Bookmark />}
                        >
                            {t('knowledgehub.search.saveSearch', 'Save Search')}
                        </Button>
                        <span className="text-slate-300 dark:text-slate-600">
                            |
                        </span>
                        <Button
                            type="button"
                            variant="link"
                            size="sm"
                            onClick={() => setShowSaved(!showSaved)}
                            icon={<History />}
                        >
                            {t(
                                'knowledgehub.search.savedRecent',
                                'Saved & Recent'
                            )}
                            {savedSearches.length + recentSearches.length >
                                0 && (
                                <span className="ml-1 px-1.5 py-0.5 text-xs bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 rounded-full">
                                    {savedSearches.length +
                                        recentSearches.length}
                                </span>
                            )}
                        </Button>
                        <span className="text-slate-300 dark:text-slate-600">
                            |
                        </span>
                        <Button
                            type="button"
                            variant="link"
                            size="sm"
                            onClick={() => setShowFilters(!showFilters)}
                            icon={<Filter />}
                        >
                            {t('common.filters', 'Filters')}
                            {showFilters ? (
                                <ChevronUp className="w-4 h-4 ml-1" />
                            ) : (
                                <ChevronDown className="w-4 h-4 ml-1" />
                            )}
                        </Button>
                    </div>

                    {/* Save Search Dialog */}
                    {saveDialogOpen && (
                        <div className="flex items-center gap-2 p-3 bg-violet-50 dark:bg-violet-900/20 rounded-xl border border-violet-200 dark:border-violet-800/30">
                            <div className="flex-1">
                                <Input
                                    value={saveName}
                                    onChange={(e) =>
                                        setSaveName(e.target.value)
                                    }
                                    placeholder={t(
                                        'knowledgehub.search.searchName',
                                        'Search name...'
                                    )}
                                    size="sm"
                                    autoFocus
                                    onKeyDown={(e) =>
                                        e.key === 'Enter' && handleSaveSearch()
                                    }
                                />
                            </div>
                            <Button
                                type="button"
                                size="sm"
                                onClick={handleSaveSearch}
                                disabled={!saveName.trim()}
                            >
                                {t('common.save', 'Save')}
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={() => setSaveDialogOpen(false)}
                                aria-label={t(
                                    'ui.knowledgeSearch.closeSaveDialog',
                                    'Close'
                                )}
                                icon={<X />}
                            />
                        </div>
                    )}

                    {/* Saved & Recent Panel */}
                    {showSaved && (
                        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
                            {savedSearches.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                                        {t(
                                            'knowledgehub.search.savedSearches',
                                            'Saved Searches'
                                        )}
                                    </h4>
                                    <div className="space-y-1">
                                        {savedSearches.map((s) => (
                                            <div
                                                key={s.id}
                                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition-colors group"
                                            >
                                                <Button
                                                    type="button"
                                                    variant="link"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleLoadSaved(s.id)
                                                    }
                                                    className="flex-1 text-left justify-start! truncate"
                                                >
                                                    <span className="font-medium">
                                                        {s.name}
                                                    </span>
                                                    <span className="text-slate-400 dark:text-slate-500 ml-2">
                                                        "{s.query}"
                                                    </span>
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="xs"
                                                    onClick={() =>
                                                        deleteSearch(s.id)
                                                    }
                                                    className="opacity-0 group-hover:opacity-100"
                                                    aria-label={t(
                                                        'ui.knowledgeSearch.deleteSavedSearch',
                                                        'Delete saved search'
                                                    )}
                                                    icon={<Trash2 />}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {recentSearches.length > 0 && (
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'knowledgehub.search.recentSearches',
                                                'Recent Searches'
                                            )}
                                        </h4>
                                        <Button
                                            type="button"
                                            variant="link"
                                            size="xs"
                                            onClick={clearRecentSearches}
                                            className="text-slate-400 hover:text-red-500"
                                        >
                                            {t('common.clearAll', 'Clear all')}
                                        </Button>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {recentSearches.map((q, i) => (
                                            <Button
                                                key={i}
                                                type="button"
                                                variant="outline"
                                                size="xs"
                                                onClick={() =>
                                                    handleLoadRecent(q)
                                                }
                                            >
                                                {q}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {savedSearches.length === 0 &&
                                recentSearches.length === 0 && (
                                    <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-2">
                                        {t(
                                            'knowledgehub.search.noSavedSearches',
                                            'No saved or recent searches yet'
                                        )}
                                    </p>
                                )}
                        </div>
                    )}

                    {/* Filters */}
                    {showFilters && (
                        <div
                            className={`grid grid-cols-1 ${searchMode !== 'fulltext' ? 'sm:grid-cols-2 md:grid-cols-3' : 'sm:grid-cols-2'} gap-3 sm:gap-4 p-3 sm:p-5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700`}
                        >
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                    {t(
                                        'knowledgehub.search.category',
                                        'Category'
                                    )}
                                </label>
                                <Select
                                    value={categoryFilter}
                                    onChange={(val) =>
                                        setCategoryFilter(val as string)
                                    }
                                    options={categories.map((cat) => ({
                                        value: cat.code,
                                        label: cat.displayname,
                                    }))}
                                    placeholder={t(
                                        'common.allCategories',
                                        'All Categories'
                                    )}
                                    clearable
                                    searchable
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                    {t(
                                        'knowledgehub.search.maxResults',
                                        'Max Results'
                                    )}
                                </label>
                                <Select
                                    value={maxResults}
                                    onChange={(val) =>
                                        setMaxResults(Number(val))
                                    }
                                    options={[
                                        {
                                            value: 5,
                                            label: `5 ${t('common.results', 'results')}`,
                                        },
                                        {
                                            value: 10,
                                            label: `10 ${t('common.results', 'results')}`,
                                        },
                                        {
                                            value: 20,
                                            label: `20 ${t('common.results', 'results')}`,
                                        },
                                        {
                                            value: 50,
                                            label: `50 ${t('common.results', 'results')}`,
                                        },
                                    ]}
                                    placeholder={t(
                                        'knowledgehub.search.selectMaxResults',
                                        'Select max results'
                                    )}
                                />
                            </div>

                            {(searchMode === 'semantic' ||
                                searchMode === 'hybrid') && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                        {t(
                                            'knowledgehub.search.minSimilarity',
                                            'Min Similarity'
                                        )}
                                        : {Math.round(minSimilarity * 100)}%
                                    </label>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={minSimilarity * 100}
                                        onChange={(e) =>
                                            setMinSimilarity(
                                                Number(e.target.value) / 100
                                            )
                                        }
                                        className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-violet-500"
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </form>
            </Card>

            {/* Results */}
            {hasSearched && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                            {results.length > 0
                                ? t(
                                      'knowledgehub.search.resultsFound',
                                      '{{count}} Results Found',
                                      { count: results.length }
                                  )
                                : t(
                                      'knowledgehub.search.noResultsTitle',
                                      'No Results'
                                  )}
                        </h2>
                    </div>

                    {results.length === 0 ? (
                        <Card className="p-10 text-center bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                            <AlertCircle className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
                                {t(
                                    'knowledgehub.search.noMatchingResults',
                                    'No matching results'
                                )}
                            </h3>
                            <p className="text-slate-500 dark:text-slate-400">
                                {t(
                                    'knowledgehub.search.tryAdjusting',
                                    'Try adjusting your search query or lowering the minimum similarity threshold.'
                                )}
                            </p>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            {results.map((result) => {
                                const isExpanded = expandedIds.has(
                                    result.knowledgeunitid
                                )

                                return (
                                    <Card
                                        key={result.knowledgeunitid}
                                        className="p-3 sm:p-5 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:shadow-lg hover:shadow-violet-500/10 transition-all duration-300 cursor-pointer"
                                        onClick={() =>
                                            toggleExpanded(
                                                result.knowledgeunitid
                                            )
                                        }
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <div className="p-1.5 bg-violet-100 dark:bg-violet-900/30 rounded-lg">
                                                        <BookOpen className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                                                    </div>
                                                    <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                                        {result.title}
                                                    </h3>
                                                </div>

                                                <p
                                                    className={`text-sm text-slate-600 dark:text-slate-400 ${isExpanded ? '' : 'line-clamp-2'}`}
                                                >
                                                    {result.summary}
                                                </p>

                                                {isExpanded && (
                                                    <div className="mt-4 space-y-4">
                                                        {/* Matching Chunks Section */}
                                                        {result.matchingchunks &&
                                                            result
                                                                .matchingchunks
                                                                .length > 0 && (
                                                                <ChunkVisualization
                                                                    chunks={
                                                                        result.matchingchunks
                                                                    }
                                                                    queryTerms={
                                                                        query
                                                                    }
                                                                />
                                                            )}

                                                        {/* Full Content Section */}
                                                        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                                                            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                                                {result.content
                                                                    ? t(
                                                                          'knowledgehub.search.fullContent',
                                                                          'Full Content'
                                                                      )
                                                                    : t(
                                                                          'knowledgehub.search.contentPreview',
                                                                          'Content Preview'
                                                                      )}
                                                            </h4>
                                                            <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                                                                {result.content ||
                                                                    result.snippet ||
                                                                    result.summary}
                                                            </p>
                                                            {!result.content &&
                                                                result.snippet && (
                                                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 italic">
                                                                        {t(
                                                                            'knowledgehub.search.snippetNote',
                                                                            'Showing preview. Click to view full content.'
                                                                        )}
                                                                    </p>
                                                                )}
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="flex items-center gap-3 mt-3">
                                                    {result.categorycode && (
                                                        <span className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400">
                                                            <Tag className="w-3 h-3" />
                                                            {
                                                                result.categorycode
                                                            }
                                                        </span>
                                                    )}
                                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                                        <Clock className="w-3 h-3" />
                                                        {result.matchtype}
                                                    </span>
                                                    {result.matchingchunks &&
                                                        result.matchingchunks
                                                            .length > 0 && (
                                                            <span className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400">
                                                                <Layers className="w-3 h-3" />
                                                                {
                                                                    result
                                                                        .matchingchunks
                                                                        .length
                                                                }{' '}
                                                                {t(
                                                                    'knowledgehub.search.chunks',
                                                                    'chunks'
                                                                )}
                                                            </span>
                                                        )}
                                                    {result.isverified && (
                                                        <span className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                                                            <CheckCircle2 className="w-3 h-3" />
                                                            {t(
                                                                'knowledgehub.search.verified',
                                                                'Verified'
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-col items-end gap-2">
                                                <span
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${getSimilarityColor(result.similarity)}`}
                                                >
                                                    {formatSimilarity(
                                                        result.similarity
                                                    )}{' '}
                                                    {t(
                                                        'knowledgehub.search.match',
                                                        'match'
                                                    )}
                                                </span>
                                                {isExpanded ? (
                                                    <ChevronUp className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                                ) : (
                                                    <ChevronDown className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                                                )}
                                            </div>
                                        </div>
                                    </Card>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Initial state */}
            {!hasSearched && (
                <Card className="p-14 text-center bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                    <div className="p-4 bg-violet-100 dark:bg-violet-900/30 rounded-2xl w-fit mx-auto mb-6">
                        <Search className="w-12 h-12 text-violet-500 dark:text-violet-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
                        {t(
                            'knowledgehub.search.searchYourKnowledge',
                            'Search Your Knowledge Base'
                        )}
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        {t(
                            'knowledgehub.search.enterDescription',
                            'Enter a question or description above to find relevant knowledge units using semantic similarity search.'
                        )}
                    </p>
                </Card>
            )}
        </div>
    )
}

export default SearchPage
