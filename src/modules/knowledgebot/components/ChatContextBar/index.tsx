/**
 * ChatContextBar - Shows active RAG context (categories/units) being used for chat
 * Displays as chips below chat header, allows adding/removing sources
 */
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    FolderTree,
    BookOpen,
    Plus,
    X,
    Search,
    Check,
    Filter,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import type { Category } from '@/modules/knowledgebot/types'

export interface ContextSource {
    type: 'category' | 'unit'
    id: string | number
    name: string
    count?: number
}

interface ChatContextBarProps {
    /** Currently selected context sources */
    selectedSources: ContextSource[]
    /** Available categories to choose from */
    categories: Category[]
    /** Total knowledge units count (when no filter applied) */
    totalUnits?: number
    /** Callback when sources change */
    onSourcesChange: (sources: ContextSource[]) => void
    /** Callback when clear all is clicked */
    onClearAll?: () => void
    className?: string
}

const CATEGORY_COLORS = [
    'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800',
    'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
]

export const ChatContextBar: React.FC<ChatContextBarProps> = ({
    selectedSources,
    categories,
    totalUnits = 0,
    onSourcesChange,
    onClearAll,
    className = '',
}) => {
    const { t } = useTranslation()
    const [showDropdown, setShowDropdown] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const dropdownRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setShowDropdown(false)
                setSearchQuery('')
            }
        }

        if (showDropdown) {
            document.addEventListener('mousedown', handleClickOutside)
            inputRef.current?.focus()
        }
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [showDropdown])

    // Close on escape
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowDropdown(false)
                setSearchQuery('')
            }
        }

        if (showDropdown) {
            document.addEventListener('keydown', handleEscape)
        }
        return () => document.removeEventListener('keydown', handleEscape)
    }, [showDropdown])

    // Filter categories based on search
    const filteredCategories = useMemo(() => {
        if (!searchQuery.trim()) return categories
        const query = searchQuery.toLowerCase()
        return categories.filter(
            (cat) =>
                cat.displayname.toLowerCase().includes(query) ||
                cat.name.toLowerCase().includes(query)
        )
    }, [categories, searchQuery])

    // Check if a category is selected
    const isCategorySelected = useCallback(
        (categoryCode: string) => {
            return selectedSources.some(
                (s) => s.type === 'category' && s.id === categoryCode
            )
        },
        [selectedSources]
    )

    // Toggle category selection
    const toggleCategory = useCallback(
        (category: Category) => {
            const isSelected = isCategorySelected(category.code)
            if (isSelected) {
                onSourcesChange(
                    selectedSources.filter(
                        (s) =>
                            !(s.type === 'category' && s.id === category.code)
                    )
                )
            } else {
                const newSource: ContextSource = {
                    type: 'category',
                    id: category.code,
                    name: category.displayname,
                    count: category.knowledgeunitcount,
                }
                onSourcesChange([...selectedSources, newSource])
            }
        },
        [isCategorySelected, onSourcesChange, selectedSources]
    )

    // Remove a source
    const removeSource = useCallback(
        (source: ContextSource) => {
            onSourcesChange(
                selectedSources.filter(
                    (s) => !(s.type === source.type && s.id === source.id)
                )
            )
        },
        [onSourcesChange, selectedSources]
    )

    // Get color for a source chip
    const getChipColor = useCallback((index: number) => {
        return CATEGORY_COLORS[index % CATEGORY_COLORS.length]
    }, [])

    // Calculate total units in selected sources
    const selectedUnitsCount = useMemo(() => {
        return selectedSources.reduce(
            (acc, source) => acc + (source.count || 0),
            0
        )
    }, [selectedSources])

    const hasSelection = selectedSources.length > 0

    // Check if using compact inline mode (no border styling)
    const isInline = className.includes('border-0!')

    return (
        <div
            className={`border-b border-slate-200/60 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/50 ${className}`}
        >
            <div className={isInline ? '' : 'px-4 py-2'}>
                <div className="flex items-center gap-2 flex-wrap">
                    {/* Context Label - hide in inline mode */}
                    {!isInline && (
                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <Filter className="w-3.5 h-3.5" />
                            <span className="text-xs font-medium uppercase tracking-wide">
                                {t('knowledgehub.chat.context', 'Context')}:
                            </span>
                        </div>
                    )}

                    {/* All Knowledge (default state) */}
                    {!hasSelection && (
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-medium border border-slate-200 dark:border-slate-700">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                                {t(
                                    'knowledgehub.chat.allKnowledge',
                                    'All Knowledge'
                                )}
                            </span>
                            <span className="sm:hidden">
                                {t('common.all', 'All')}
                            </span>
                            {totalUnits > 0 && (
                                <span className="text-slate-400 dark:text-slate-500">
                                    ({totalUnits.toLocaleString()}
                                    <span className="hidden sm:inline">
                                        {' '}
                                        {t('knowledgehub.chat.units', 'units')}
                                    </span>
                                    )
                                </span>
                            )}
                        </div>
                    )}

                    {/* Selected Sources */}
                    {hasSelection && (
                        <>
                            {selectedSources.map((source, index) => (
                                <div
                                    key={`${source.type}-${source.id}`}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${getChipColor(index)}`}
                                >
                                    {source.type === 'category' ? (
                                        <FolderTree className="w-3.5 h-3.5" />
                                    ) : (
                                        <BookOpen className="w-3.5 h-3.5" />
                                    )}
                                    <span className="max-w-[120px] truncate">
                                        {source.name}
                                    </span>
                                    {source.count !== undefined && (
                                        <span className="opacity-70">
                                            ({source.count})
                                        </span>
                                    )}
                                    <button
                                        onClick={() => removeSource(source)}
                                        className="ml-0.5 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                                        aria-label={t(
                                            'common.remove',
                                            'Remove'
                                        )}
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}

                            {/* Selected count summary */}
                            <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                                ({selectedUnitsCount.toLocaleString()}{' '}
                                {t('knowledgehub.chat.units', 'units')})
                            </span>
                        </>
                    )}

                    {/* Add Source Button */}
                    <div className="relative" ref={dropdownRef}>
                        <Tooltip
                            content={t(
                                'knowledgehub.chat.addSource',
                                'Add source filter'
                            )}
                        >
                            <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => setShowDropdown(!showDropdown)}
                                aria-label={t(
                                    'knowledgehub.chat.addSource',
                                    'Add source filter'
                                )}
                                aria-expanded={showDropdown}
                                icon={<Plus className="w-3.5 h-3.5" />}
                                className="text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30"
                            />
                        </Tooltip>

                        {/* Dropdown Menu */}
                        {showDropdown && (
                            <div className="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl z-50 overflow-hidden animate-fade-in-up">
                                {/* Search Input */}
                                <div className="p-2 border-b border-slate-200 dark:border-slate-700">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) =>
                                                setSearchQuery(e.target.value)
                                            }
                                            placeholder={t(
                                                'knowledgehub.chat.searchCategories',
                                                'Search categories...'
                                            )}
                                            className="w-full pl-8 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                        />
                                    </div>
                                </div>

                                {/* Category List */}
                                <div className="max-h-64 overflow-y-auto p-2">
                                    {filteredCategories.length === 0 ? (
                                        <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-4">
                                            {t(
                                                'knowledgehub.chat.noCategories',
                                                'No categories found'
                                            )}
                                        </p>
                                    ) : (
                                        <div className="space-y-1">
                                            <div className="px-2 py-1 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {t(
                                                    'knowledgehub.chat.categories',
                                                    'Categories'
                                                )}
                                            </div>
                                            {filteredCategories.map(
                                                (category) => {
                                                    const isSelected =
                                                        isCategorySelected(
                                                            category.code
                                                        )
                                                    return (
                                                        <button
                                                            key={category.code}
                                                            onClick={() =>
                                                                toggleCategory(
                                                                    category
                                                                )
                                                            }
                                                            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors ${
                                                                isSelected
                                                                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                                                                    : 'hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-2 min-w-0">
                                                                <FolderTree className="w-4 h-4 shrink-0" />
                                                                <span className="text-sm font-medium truncate">
                                                                    {
                                                                        category.displayname
                                                                    }
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-2 shrink-0">
                                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                                    {
                                                                        category.knowledgeunitcount
                                                                    }
                                                                </span>
                                                                {isSelected && (
                                                                    <Check className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                                                )}
                                                            </div>
                                                        </button>
                                                    )
                                                }
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Clear All Button */}
                    {hasSelection && onClearAll && (
                        <button
                            onClick={onClearAll}
                            className="ml-auto text-xs text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                        >
                            {t('common.clearAll', 'Clear all')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default ChatContextBar
