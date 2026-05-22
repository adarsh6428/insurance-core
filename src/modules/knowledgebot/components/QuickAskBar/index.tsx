/**
 * QuickAskBar - Hero section search bar for quick AI queries from Dashboard
 * Routes to Chat page with pre-filled query, shows recent queries as suggestions
 */
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { ArrowRight, Sparkles, Clock, X, MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface RecentQuery {
    query: string
    timestamp: Date
}

interface QuickAskBarProps {
    /** Placeholder text for the input */
    placeholder?: string
    /** Recent queries for autocomplete */
    recentQueries?: RecentQuery[]
    /** Suggested queries to show when input is empty */
    suggestedQueries?: string[]
    /** Maximum number of suggestions to show */
    maxSuggestions?: number
    /** Callback when query is submitted */
    onSubmit?: (query: string) => void
    /** Whether to navigate to chat page on submit (default: true) */
    navigateOnSubmit?: boolean
    className?: string
}

const STORAGE_KEY = 'knowledgehub_recent_queries'
const MAX_STORED_QUERIES = 10

// Get recent queries from sessionStorage
function getStoredQueries(): RecentQuery[] {
    try {
        const stored = sessionStorage.getItem(STORAGE_KEY)
        if (!stored) return []
        return JSON.parse(stored).map(
            (q: { query: string; timestamp: string }) => ({
                query: q.query,
                timestamp: new Date(q.timestamp),
            })
        )
    } catch {
        return []
    }
}

// Save query to sessionStorage
function saveQuery(query: string): void {
    try {
        const existing = getStoredQueries()
        // Remove duplicate if exists
        const filtered = existing.filter(
            (q) => q.query.toLowerCase() !== query.toLowerCase()
        )
        // Add new query at the beginning
        const updated = [
            { query, timestamp: new Date().toISOString() },
            ...filtered,
        ].slice(0, MAX_STORED_QUERIES)
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    } catch {
        // Ignore storage errors
    }
}

// Default suggestions are translated in the component using t()

export const QuickAskBar: React.FC<QuickAskBarProps> = ({
    placeholder,
    recentQueries: recentQueriesProp,
    suggestedQueries: suggestedQueriesProp,
    maxSuggestions = 5,
    onSubmit,
    navigateOnSubmit = true,
    className = '',
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()

    // Default suggestions with translations
    const defaultSuggestions = useMemo(
        () => [
            t(
                'knowledgehub.quickAsk.suggestions.configureProduct',
                'How do I configure a new product?'
            ),
            t(
                'knowledgehub.quickAsk.suggestions.claimSteps',
                'What are the claim processing steps?'
            ),
            t(
                'knowledgehub.quickAsk.suggestions.premiumCalc',
                'How does premium calculation work?'
            ),
            t(
                'knowledgehub.quickAsk.suggestions.endorsementRules',
                'What are the endorsement rules?'
            ),
        ],
        [t]
    )

    const suggestedQueries = suggestedQueriesProp ?? defaultSuggestions
    const [inputValue, setInputValue] = useState('')
    const [isFocused, setIsFocused] = useState(false)
    const [recentQueries, setRecentQueries] = useState<RecentQuery[]>([])
    const [selectedIndex, setSelectedIndex] = useState(-1)
    const inputRef = useRef<HTMLInputElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    // Load recent queries from sessionStorage on mount
    useEffect(() => {
        if (!recentQueriesProp) {
            setRecentQueries(getStoredQueries())
        }
    }, [recentQueriesProp])

    // Use prop or sessionStorage queries
    const effectiveRecentQueries = recentQueriesProp ?? recentQueries

    // Filter and combine suggestions
    const suggestions = useMemo(() => {
        const query = inputValue.toLowerCase().trim()

        if (!query) {
            // Show recent queries first, then suggested
            const recent = effectiveRecentQueries.slice(0, 3).map((q) => ({
                text: q.query,
                type: 'recent' as const,
            }))
            const suggested = suggestedQueries
                .slice(0, maxSuggestions - recent.length)
                .map((q) => ({
                    text: q,
                    type: 'suggested' as const,
                }))
            return [...recent, ...suggested]
        }

        // Filter by query
        const recentMatches = effectiveRecentQueries
            .filter((q) => q.query.toLowerCase().includes(query))
            .slice(0, 3)
            .map((q) => ({ text: q.query, type: 'recent' as const }))

        const suggestedMatches = suggestedQueries
            .filter((q) => q.toLowerCase().includes(query))
            .slice(0, maxSuggestions - recentMatches.length)
            .map((q) => ({ text: q, type: 'suggested' as const }))

        return [...recentMatches, ...suggestedMatches]
    }, [inputValue, effectiveRecentQueries, suggestedQueries, maxSuggestions])

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsFocused(false)
                setSelectedIndex(-1)
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // Handle keyboard navigation
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (!isFocused) return

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault()
                    setSelectedIndex((prev) =>
                        prev < suggestions.length - 1 ? prev + 1 : 0
                    )
                    break
                case 'ArrowUp':
                    e.preventDefault()
                    setSelectedIndex((prev) =>
                        prev > 0 ? prev - 1 : suggestions.length - 1
                    )
                    break
                case 'Enter':
                    e.preventDefault()
                    if (
                        selectedIndex >= 0 &&
                        selectedIndex < suggestions.length
                    ) {
                        handleSubmit(suggestions[selectedIndex].text)
                    } else if (inputValue.trim()) {
                        handleSubmit(inputValue.trim())
                    }
                    break
                case 'Escape':
                    setIsFocused(false)
                    setSelectedIndex(-1)
                    inputRef.current?.blur()
                    break
            }
        },
        [isFocused, suggestions, selectedIndex, inputValue]
    )

    const handleSubmit = useCallback(
        (query: string) => {
            if (!query.trim()) return

            // Save to recent queries
            saveQuery(query)
            setRecentQueries(getStoredQueries())

            // Call onSubmit callback
            onSubmit?.(query)

            // Navigate to chat with query
            if (navigateOnSubmit) {
                const params = new URLSearchParams()
                params.set('q', query)
                navigate(`/knowledgehub/chat?${params.toString()}`)
            }

            // Reset input
            setInputValue('')
            setIsFocused(false)
            setSelectedIndex(-1)
        },
        [onSubmit, navigateOnSubmit, navigate]
    )

    const handleSuggestionClick = useCallback(
        (suggestion: string) => {
            handleSubmit(suggestion)
        },
        [handleSubmit]
    )

    const clearInput = useCallback(() => {
        setInputValue('')
        inputRef.current?.focus()
    }, [])

    const showDropdown = isFocused && suggestions.length > 0

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            {/* Search Input Container */}
            <div
                className={`relative bg-white dark:bg-slate-800 rounded-2xl border-2 transition-all duration-200 shadow-lg ${
                    isFocused
                        ? 'border-primary-500 dark:border-primary-400 shadow-primary-500/20 dark:shadow-primary-500/10'
                        : 'border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600'
                }`}
            >
                <div className="flex items-center gap-3 px-4 py-3">
                    {/* Icon */}
                    <div className="shrink-0">
                        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                            <MessageSquare className="w-5 h-5 text-white" />
                        </div>
                    </div>

                    {/* Input */}
                    <input
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={(e) => {
                            setInputValue(e.target.value)
                            setSelectedIndex(-1)
                        }}
                        onFocus={() => setIsFocused(true)}
                        onKeyDown={handleKeyDown}
                        placeholder={
                            placeholder ||
                            t(
                                'knowledgehub.quickAsk.placeholder',
                                'Ask AI anything about the knowledge base...'
                            )
                        }
                        className="flex-1 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-base focus:outline-hidden"
                        aria-label={t(
                            'knowledgehub.quickAsk.inputLabel',
                            'Quick ask input'
                        )}
                        aria-autocomplete="list"
                        aria-expanded={showDropdown}
                        role="combobox"
                    />

                    {/* Clear Button */}
                    {inputValue && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={clearInput}
                            aria-label={t('common.clear', 'Clear')}
                            icon={<X className="w-4 h-4" />}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        />
                    )}

                    {/* Submit Button */}
                    <Button
                        variant="primary"
                        size="lg"
                        onClick={() =>
                            inputValue.trim() && handleSubmit(inputValue.trim())
                        }
                        disabled={!inputValue.trim()}
                        aria-label={t('knowledgehub.quickAsk.search', 'Search')}
                        icon={<ArrowRight className="w-5 h-5" />}
                        className="bg-linear-to-br from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 shadow-xs hover:shadow-lg hover:shadow-violet-500/20 disabled:opacity-50 disabled:shadow-none"
                    />
                </div>
            </div>

            {/* Suggestions Dropdown */}
            {showDropdown && (
                <div
                    className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden z-50 animate-fade-in-up"
                    role="listbox"
                >
                    <div className="py-2">
                        {suggestions.map((suggestion, index) => (
                            <button
                                key={`${suggestion.type}-${suggestion.text}`}
                                onClick={() =>
                                    handleSuggestionClick(suggestion.text)
                                }
                                onMouseEnter={() => setSelectedIndex(index)}
                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                                    index === selectedIndex
                                        ? 'bg-primary-50 dark:bg-primary-900/30'
                                        : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                }`}
                                role="option"
                                aria-selected={index === selectedIndex}
                            >
                                <div
                                    className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
                                        suggestion.type === 'recent'
                                            ? 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                            : 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400'
                                    }`}
                                >
                                    {suggestion.type === 'recent' ? (
                                        <Clock className="w-4 h-4" />
                                    ) : (
                                        <Sparkles className="w-4 h-4" />
                                    )}
                                </div>
                                <span className="flex-1 text-sm text-slate-700 dark:text-slate-300 truncate">
                                    {suggestion.text}
                                </span>
                                <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100" />
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Keyboard hint */}
            <div className="flex items-center justify-center gap-4 mt-3 text-xs text-slate-400 dark:text-slate-500">
                <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-2xs font-mono">
                        Enter
                    </kbd>
                    <span>
                        {t('knowledgehub.quickAsk.toSearch', 'to search')}
                    </span>
                </span>
                <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-2xs font-mono">
                        /
                    </kbd>
                    <span>
                        {t('knowledgehub.quickAsk.toFocus', 'to focus')}
                    </span>
                </span>
            </div>
        </div>
    )
}

export default QuickAskBar
