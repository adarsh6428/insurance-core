/**
 * CommandPalette - Global keyboard navigation (Cmd+K / Ctrl+K)
 * Provides quick access to actions, search, and recent units
 */
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import {
    Search,
    MessageSquare,
    BookOpen,
    Upload,
    Sparkles,
    FolderTree,
    BarChart3,
    Settings,
    ArrowRight,
    Hash,
    Command,
    Clock,
} from 'lucide-react'
import { encryptForUrl } from '@/hooks/useSecureUrl'
import type { KnowledgeUnit } from '@/modules/knowledgebot/types'

interface CommandItem {
    id: string
    type: 'action' | 'unit' | 'recent'
    title: string
    subtitle?: string
    icon: React.ReactNode
    path?: string
    action?: () => void
    keywords?: string[]
}

interface CommandPaletteProps {
    /** Whether the palette is open */
    isOpen: boolean
    /** Callback to close the palette */
    onClose: () => void
    /** Recent knowledge units */
    recentUnits?: KnowledgeUnit[]
    /** Custom actions to add */
    customActions?: CommandItem[]
}

const DEFAULT_ACTIONS: CommandItem[] = [
    {
        id: 'chat',
        type: 'action',
        title: 'Chat with AI',
        subtitle: 'Ask questions about the knowledge base',
        icon: <MessageSquare className="w-5 h-5" />,
        path: '/knowledgehub/chat',
        keywords: ['ai', 'ask', 'question', 'help'],
    },
    {
        id: 'search',
        type: 'action',
        title: 'Search Knowledge',
        subtitle: 'Find knowledge units by content',
        icon: <Search className="w-5 h-5" />,
        path: '/knowledgehub/search',
        keywords: ['find', 'lookup', 'query'],
    },
    {
        id: 'units',
        type: 'action',
        title: 'Knowledge Units',
        subtitle: 'Browse all knowledge entries',
        icon: <BookOpen className="w-5 h-5" />,
        path: '/knowledgehub/units',
        keywords: ['list', 'browse', 'view'],
    },
    {
        id: 'upload',
        type: 'action',
        title: 'Upload Content',
        subtitle: 'Add new documents, audio, or video',
        icon: <Upload className="w-5 h-5" />,
        path: '/knowledgehub/upload',
        keywords: ['add', 'new', 'document', 'file'],
    },
    {
        id: 'studio',
        type: 'action',
        title: 'Content Studio',
        subtitle: 'Generate flashcards, FAQs, and more',
        icon: <Sparkles className="w-5 h-5" />,
        path: '/knowledgehub/content-studio',
        keywords: ['generate', 'create', 'flashcard', 'faq'],
    },
    {
        id: 'categories',
        type: 'action',
        title: 'Categories',
        subtitle: 'Organize content into categories',
        icon: <FolderTree className="w-5 h-5" />,
        path: '/knowledgehub/categories',
        keywords: ['organize', 'folder', 'group'],
    },
    {
        id: 'analytics',
        type: 'action',
        title: 'Analytics',
        subtitle: 'View usage statistics and insights',
        icon: <BarChart3 className="w-5 h-5" />,
        path: '/knowledgehub/analytics',
        keywords: ['stats', 'metrics', 'reports'],
    },
    {
        id: 'admin',
        type: 'action',
        title: 'Admin',
        subtitle: 'Export, import, and manage data',
        icon: <Settings className="w-5 h-5" />,
        path: '/knowledgehub/admin',
        keywords: ['settings', 'manage', 'export', 'import'],
    },
]

export const CommandPalette: React.FC<CommandPaletteProps> = ({
    isOpen,
    onClose,
    recentUnits = [],
    customActions = [],
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedIndex, setSelectedIndex] = useState(0)
    const inputRef = useRef<HTMLInputElement>(null)
    const listRef = useRef<HTMLDivElement>(null)

    // Build the full list of items
    const allItems = useMemo(() => {
        const actions = [...DEFAULT_ACTIONS, ...customActions]

        // Add recent units as items
        const unitItems: CommandItem[] = recentUnits
            .slice(0, 5)
            .map((unit) => ({
                id: `unit-${unit.id}`,
                type: 'recent' as const,
                title: unit.title,
                subtitle: `${unit.sourcetype} • ${unit.categorycode || 'Uncategorized'}`,
                icon: <Hash className="w-5 h-5" />,
                path: `/knowledgehub/units/${unit.id}`, // Will be encrypted on navigation
                keywords: [
                    unit.title,
                    unit.categorycode || '',
                    unit.sourcetype,
                ].filter(Boolean),
            }))

        return [...actions, ...unitItems]
    }, [recentUnits, customActions])

    // Filter items based on search query
    const filteredItems = useMemo(() => {
        if (!searchQuery.trim()) {
            return allItems
        }

        const query = searchQuery.toLowerCase()
        return allItems.filter((item) => {
            const searchText = [
                item.title,
                item.subtitle,
                ...(item.keywords || []),
            ]
                .join(' ')
                .toLowerCase()
            return searchText.includes(query)
        })
    }, [allItems, searchQuery])

    // Group items by type
    const groupedItems = useMemo(() => {
        const groups: { actions: CommandItem[]; recent: CommandItem[] } = {
            actions: [],
            recent: [],
        }

        filteredItems.forEach((item) => {
            if (item.type === 'action') {
                groups.actions.push(item)
            } else {
                groups.recent.push(item)
            }
        })

        return groups
    }, [filteredItems])

    // Flatten for keyboard navigation
    const flatItems = useMemo(() => {
        return [...groupedItems.actions, ...groupedItems.recent]
    }, [groupedItems])

    // Reset state when opened
    useEffect(() => {
        if (isOpen) {
            setSearchQuery('')
            setSelectedIndex(0)
            setTimeout(() => inputRef.current?.focus(), 50)
        }
    }, [isOpen])

    // Handle keyboard navigation
    useEffect(() => {
        if (!isOpen) return

        const handleKeyDown = (e: KeyboardEvent) => {
            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault()
                    setSelectedIndex((prev) =>
                        prev < flatItems.length - 1 ? prev + 1 : 0
                    )
                    break
                case 'ArrowUp':
                    e.preventDefault()
                    setSelectedIndex((prev) =>
                        prev > 0 ? prev - 1 : flatItems.length - 1
                    )
                    break
                case 'Enter':
                    e.preventDefault()
                    if (flatItems[selectedIndex]) {
                        handleItemSelect(flatItems[selectedIndex])
                    }
                    break
                case 'Escape':
                    e.preventDefault()
                    onClose()
                    break
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [isOpen, flatItems, selectedIndex, onClose])

    // Scroll selected item into view
    useEffect(() => {
        if (!listRef.current) return
        const selectedEl = listRef.current.querySelector(
            `[data-index="${selectedIndex}"]`
        )
        if (selectedEl) {
            selectedEl.scrollIntoView({ block: 'nearest' })
        }
    }, [selectedIndex])

    // Reset selected index when search changes
    useEffect(() => {
        setSelectedIndex(0)
    }, [searchQuery])

    // Handle item selection
    const handleItemSelect = useCallback(
        async (item: CommandItem) => {
            if (item.action) {
                item.action()
            } else if (item.path) {
                // For units, encrypt the ID
                if (item.type === 'recent' && item.id.startsWith('unit-')) {
                    const unitId = parseInt(item.id.replace('unit-', ''), 10)
                    const encryptedId = await encryptForUrl(unitId)
                    navigate(
                        `/knowledgehub/units/${encodeURIComponent(encryptedId)}`
                    )
                } else {
                    navigate(item.path)
                }
            }
            onClose()
        },
        [navigate, onClose]
    )

    // Don't render if not open
    if (!isOpen) return null

    return createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4"
            role="dialog"
            aria-modal="true"
            aria-label={t(
                'knowledgehub.commandPalette.title',
                'Command Palette'
            )}
        >
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-xs animate-fade-in"
                onClick={onClose}
            />

            {/* Palette */}
            <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-fade-in-up">
                {/* Search Input */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                    <Search className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t(
                            'knowledgehub.commandPalette.placeholder',
                            'Search commands and knowledge...'
                        )}
                        className="flex-1 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-base focus:outline-hidden"
                        aria-label={t(
                            'knowledgehub.commandPalette.search',
                            'Search'
                        )}
                    />
                    <div className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                        <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-2xs font-mono">
                            esc
                        </kbd>
                        <span>
                            {t(
                                'knowledgehub.commandPalette.toClose',
                                'to close'
                            )}
                        </span>
                    </div>
                </div>

                {/* Results */}
                <div ref={listRef} className="max-h-80 overflow-y-auto py-2">
                    {flatItems.length === 0 ? (
                        <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                            <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">
                                {t(
                                    'knowledgehub.commandPalette.noResults',
                                    'No results found'
                                )}
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Actions Section */}
                            {groupedItems.actions.length > 0 && (
                                <div>
                                    <div className="px-4 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'knowledgehub.commandPalette.actions',
                                            'Quick Actions'
                                        )}
                                    </div>
                                    {groupedItems.actions.map((item, index) => {
                                        const globalIndex = index
                                        const isSelected =
                                            selectedIndex === globalIndex
                                        return (
                                            <button
                                                key={item.id}
                                                data-index={globalIndex}
                                                onClick={() =>
                                                    handleItemSelect(item)
                                                }
                                                onMouseEnter={() =>
                                                    setSelectedIndex(
                                                        globalIndex
                                                    )
                                                }
                                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                                                    isSelected
                                                        ? 'bg-primary-50 dark:bg-primary-900/30'
                                                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                }`}
                                            >
                                                <div
                                                    className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                                                        isSelected
                                                            ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400'
                                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                                    }`}
                                                >
                                                    {item.icon}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                                                        {item.title}
                                                    </p>
                                                    {item.subtitle && (
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                            {item.subtitle}
                                                        </p>
                                                    )}
                                                </div>
                                                <ArrowRight
                                                    className={`w-4 h-4 shrink-0 transition-opacity ${
                                                        isSelected
                                                            ? 'opacity-100 text-primary-500'
                                                            : 'opacity-0'
                                                    }`}
                                                />
                                            </button>
                                        )
                                    })}
                                </div>
                            )}

                            {/* Recent Units Section */}
                            {groupedItems.recent.length > 0 && (
                                <div>
                                    <div className="px-4 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5" />
                                        {t(
                                            'knowledgehub.commandPalette.recent',
                                            'Recent Units'
                                        )}
                                    </div>
                                    {groupedItems.recent.map((item, index) => {
                                        const globalIndex =
                                            groupedItems.actions.length + index
                                        const isSelected =
                                            selectedIndex === globalIndex
                                        return (
                                            <button
                                                key={item.id}
                                                data-index={globalIndex}
                                                onClick={() =>
                                                    handleItemSelect(item)
                                                }
                                                onMouseEnter={() =>
                                                    setSelectedIndex(
                                                        globalIndex
                                                    )
                                                }
                                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                                                    isSelected
                                                        ? 'bg-primary-50 dark:bg-primary-900/30'
                                                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                }`}
                                            >
                                                <div
                                                    className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                                                        isSelected
                                                            ? 'bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-400'
                                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                                    }`}
                                                >
                                                    {item.icon}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                                                        {item.title}
                                                    </p>
                                                    {item.subtitle && (
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                            {item.subtitle}
                                                        </p>
                                                    )}
                                                </div>
                                                <ArrowRight
                                                    className={`w-4 h-4 shrink-0 transition-opacity ${
                                                        isSelected
                                                            ? 'opacity-100 text-primary-500'
                                                            : 'opacity-0'
                                                    }`}
                                                />
                                            </button>
                                        )
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer with keyboard hints */}
                <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-2xs font-mono">
                                ↑↓
                            </kbd>
                            <span>
                                {t(
                                    'knowledgehub.commandPalette.navigate',
                                    'navigate'
                                )}
                            </span>
                        </span>
                        <span className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-2xs font-mono">
                                ↵
                            </kbd>
                            <span>
                                {t(
                                    'knowledgehub.commandPalette.select',
                                    'select'
                                )}
                            </span>
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Command className="w-3 h-3" />
                        <span>K</span>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    )
}

export default CommandPalette
