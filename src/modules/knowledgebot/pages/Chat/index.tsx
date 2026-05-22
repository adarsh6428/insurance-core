/**
 * Chat Page - Full-page AI chat interface with session management
 * Features: Sidebar sessions, message bubbles, sources, feedback, suggested questions,
 *           empty state, conversation export, source clickthrough
 * UI: Premium fintech aesthetic with dark mode support
 */
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    MessageCircle,
    Send,
    PanelLeftClose,
    PanelLeftOpen,
    Download,
    FileText,
    FileDown,
    Sparkles,
    BrainCircuit,
    BookOpen,
    HelpCircle,
    Settings,
    ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
    ErrorBoundary,
    ConfirmDialog,
    ChatContextBar,
    SourcePreviewDrawer,
    type ContextSource,
} from '@/modules/knowledgebot/components'
import type { SourceReference } from '@/modules/knowledgebot/types'
import { useStatistics, useCategories } from '@/modules/knowledgebot/hooks'
import { useChat } from '@/modules/knowledgebot/hooks/useChat'

import { ChatSidebar } from './ChatSidebar'
import { ChatMessage } from './ChatMessage'
import { SuggestedQuestions } from './SuggestedQuestions'
import { exportChatAsPdf } from '../../utils/pdfExport'

interface ChatContentProps {
    /** Embedded mode hides sidebar and simplifies header */
    embedded?: boolean
    /** Category code to scope chat context */
    categoryCode?: string
    /** Scope key to isolate chat sessions (e.g., 'workspace', 'widget') */
    scopeKey?: string
    /** Custom class name */
    className?: string
}

export const ChatContent: React.FC<ChatContentProps> = ({
    embedded = false,
    categoryCode,
    scopeKey,
    className,
}) => {
    const { t } = useTranslation()
    const {
        messages,
        isLoading,
        isStreaming,
        isLoadingSuggestions,
        sessionId,
        sessions,
        suggestions,
        followUpSuggestions,
        sendMessage,
        handleFeedback,
        createNewSession,
        switchSession,
        deleteSession,
        deleteAllSessions,
        deleteMultipleSessions,
        loadSuggestions,
    } = useChat(
        embedded
            ? scopeKey
                ? { scopeKey }
                : undefined
            : { aggregateScopes: true } // Standalone Chat Assistant aggregates all scopes
    )

    const [searchParams, setSearchParams] = useSearchParams()

    const { data: categories = [] } = useCategories()
    const { data: stats } = useStatistics()
    const [inputValue, setInputValue] = useState('')
    const [selectedCategory, setSelectedCategory] = useState(categoryCode || '')
    const [contextSources, setContextSources] = useState<ContextSource[]>([])
    // Default sidebar closed on mobile (< 768px), always closed in embedded mode
    const [sidebarOpen, setSidebarOpen] = useState(
        () => !embedded && window.innerWidth >= 768
    )
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const [sessionToDelete, setSessionToDelete] = useState<{
        id: string
        title: string
    } | null>(null)
    const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false)
    const [multiDeleteConfirmOpen, setMultiDeleteConfirmOpen] = useState(false)
    const [multiDeleteIds, setMultiDeleteIds] = useState<string[]>([])
    const [previewSource, setPreviewSource] = useState<SourceReference | null>(
        null
    )
    const [previewOpen, setPreviewOpen] = useState(false)
    const [exportOpen, setExportOpen] = useState(false)
    const exportRef = useRef<HTMLDivElement>(null)
    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    // Auto-scroll to bottom on any message change (new message or streaming content update)
    useEffect(() => {
        const container = messagesContainerRef.current
        if (container) container.scrollTop = container.scrollHeight
    }, [messages])

    // Load suggestions on mount and category change
    useEffect(() => {
        loadSuggestions(selectedCategory || undefined)
    }, [selectedCategory, loadSuggestions])

    // Focus input on session switch
    useEffect(() => {
        inputRef.current?.focus()
    }, [sessionId])

    // Auto-send query from URL params (e.g., from QuickAskBar or Widget redirect)
    const initialQuerySentRef = useRef(false)
    useEffect(() => {
        const query = searchParams.get('q')
        if (
            query &&
            !initialQuerySentRef.current &&
            !isLoading &&
            !isStreaming
        ) {
            initialQuerySentRef.current = true
            // Clear the ?q= param from URL to prevent re-send on re-render
            searchParams.delete('q')
            setSearchParams(searchParams, { replace: true })
            // Create new session and send the query
            createNewSession()
            // Small delay to let new session initialize before sending
            setTimeout(() => sendMessage(query), 50)
        }
    }, [
        searchParams,
        setSearchParams,
        isLoading,
        isStreaming,
        sendMessage,
        createNewSession,
    ])

    // Get active categories from context sources or selectedCategory
    const activeCategories = useMemo(() => {
        const categorySources = contextSources.filter(
            (s) => s.type === 'category'
        )
        if (categorySources.length > 0)
            return categorySources.map((s) => s.id as string)
        return selectedCategory ? [selectedCategory] : undefined
    }, [contextSources, selectedCategory])

    // Get active unit IDs from context sources for scoped search
    const activeUnitIds = useMemo(() => {
        const unitSources = contextSources.filter((s) => s.type === 'unit')
        return unitSources.length > 0
            ? unitSources.map((s) => s.id as number)
            : undefined
    }, [contextSources])

    // Handle context source changes
    const handleContextSourcesChange = useCallback(
        (sources: ContextSource[]) => {
            setContextSources(sources)
            // Sync selectedCategory with first category source for backwards compatibility
            const categorySource = sources.find((s) => s.type === 'category')
            setSelectedCategory(
                categorySource ? (categorySource.id as string) : ''
            )
        },
        []
    )

    const handleClearContext = useCallback(() => {
        setContextSources([])
        setSelectedCategory('')
    }, [])

    const handleSubmit = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault()
            if (inputValue.trim()) {
                sendMessage(inputValue.trim(), activeCategories, activeUnitIds)
                setInputValue('')
            }
        },
        [inputValue, sendMessage, activeCategories, activeUnitIds]
    )

    const handleSuggestionClick = useCallback(
        (text: string) => {
            sendMessage(text, activeCategories, activeUnitIds)
        },
        [sendMessage, activeCategories, activeUnitIds]
    )

    // Open source preview drawer instead of navigating
    const handleSourceClick = useCallback(
        (knowledgeunitid: number) => {
            // Find the source in active messages
            for (const msg of messages) {
                const source = msg.sources?.find(
                    (s) => s.knowledgeunitid === knowledgeunitid
                )
                if (source) {
                    setPreviewSource(source)
                    setPreviewOpen(true)
                    return
                }
            }
            // Fallback: create minimal source reference
            setPreviewSource({
                knowledgeunitid,
                title: `Unit #${knowledgeunitid}`,
                similarity: 0,
            })
            setPreviewOpen(true)
        },
        [messages]
    )

    // Handle "Ask about this" from preview drawer — adds unit as context source for scoped search
    const handleAskAboutSource = useCallback(
        (unitId: number, unitTitle: string) => {
            // Add unit to context sources so subsequent queries are scoped to this unit
            setContextSources((prev) => {
                const alreadyExists = prev.some(
                    (s) => s.type === 'unit' && s.id === unitId
                )
                if (alreadyExists) return prev
                return [...prev, { type: 'unit', id: unitId, name: unitTitle }]
            })
            setInputValue(`Tell me more about "${unitTitle}"`)
            inputRef.current?.focus()
        },
        []
    )

    // Close preview drawer
    const handleClosePreview = useCallback(() => {
        setPreviewOpen(false)
        setPreviewSource(null)
    }, [])

    const handleExportConversation = useCallback(() => {
        if (messages.length <= 1) return
        const lines = messages
            .filter((m) => m.id !== 'welcome')
            .map((m) => {
                const time = new Date(m.timestamp).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                })
                const role = m.role === 'user' ? 'You' : 'Assistant'
                return `[${time}] ${role}:\n${m.content}\n`
            })
        const text = `Knowledge Chat Export\nSession: ${sessionId}\nDate: ${new Date().toLocaleDateString()}\n${'='.repeat(50)}\n\n${lines.join('\n')}`
        const blob = new Blob([text], { type: 'text/plain' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `chat-export-${new Date().toISOString().slice(0, 10)}.txt`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }, [messages, sessionId])

    const handleExportPdf = useCallback(() => {
        if (messages.length <= 1) return
        exportChatAsPdf(messages, sessionId)
    }, [messages, sessionId])

    // Delete confirmation handlers
    const handleDeleteRequest = useCallback(
        (targetId: string) => {
            const session = sessions.find((s) => s.id === targetId)
            setSessionToDelete(
                session ? { id: session.id, title: session.title } : null
            )
            setDeleteConfirmOpen(true)
        },
        [sessions]
    )

    const handleDeleteConfirm = useCallback(() => {
        if (sessionToDelete) {
            deleteSession(sessionToDelete.id)
        }
        setDeleteConfirmOpen(false)
        setSessionToDelete(null)
    }, [sessionToDelete, deleteSession])

    const handleDeleteCancel = useCallback(() => {
        setDeleteConfirmOpen(false)
        setSessionToDelete(null)
    }, [])

    // Clear all handlers
    const handleClearAllRequest = useCallback(() => {
        setClearAllConfirmOpen(true)
    }, [])

    const handleClearAllConfirm = useCallback(() => {
        deleteAllSessions()
        setClearAllConfirmOpen(false)
    }, [deleteAllSessions])

    const handleClearAllCancel = useCallback(() => {
        setClearAllConfirmOpen(false)
    }, [])

    // Multi-delete handlers
    const handleMultiDeleteRequest = useCallback((sessionIds: string[]) => {
        setMultiDeleteIds(sessionIds)
        setMultiDeleteConfirmOpen(true)
    }, [])

    const handleMultiDeleteConfirm = useCallback(() => {
        deleteMultipleSessions(multiDeleteIds)
        setMultiDeleteConfirmOpen(false)
        setMultiDeleteIds([])
    }, [multiDeleteIds, deleteMultipleSessions])

    const handleMultiDeleteCancel = useCallback(() => {
        setMultiDeleteConfirmOpen(false)
        setMultiDeleteIds([])
    }, [])

    // Check if only welcome message exists (empty state)
    const hasRealMessages = messages.some((m) => m.id !== 'welcome')

    // Close export dropdown on outside click
    useEffect(() => {
        if (!exportOpen) return
        const handleClickOutside = (e: MouseEvent) => {
            if (
                exportRef.current &&
                !exportRef.current.contains(e.target as Node)
            ) {
                setExportOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [exportOpen])

    return (
        <div
            className={clsx(
                'flex flex-col overflow-hidden animate-fade-in',
                embedded ? 'h-full' : 'h-[calc(100vh-7rem)]',
                className
            )}
            role="main"
            aria-label={t('knowledgehub.chat.pageTitle', 'Chat')}
        >
            <div className="flex flex-1 min-h-0 overflow-hidden relative">
                {/* Mobile backdrop - only in non-embedded mode */}
                {!embedded && sidebarOpen && (
                    <div
                        className="fixed inset-0 bg-black/50 z-40 md:hidden"
                        onClick={() => setSidebarOpen(false)}
                    />
                )}

                {/* Sidebar - only in non-embedded mode */}
                {!embedded && (
                    <div
                        className={clsx(
                            'shrink-0 border-r border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 transition-all duration-300 overflow-hidden',
                            // Mobile: fixed overlay
                            'fixed md:relative inset-y-0 left-0 z-50 md:z-auto',
                            sidebarOpen ? 'w-72' : 'w-0'
                        )}
                    >
                        {sidebarOpen && (
                            <ChatSidebar
                                sessions={sessions}
                                activeSessionId={sessionId}
                                onNewChat={createNewSession}
                                onSelectSession={switchSession}
                                onDeleteSession={handleDeleteRequest}
                                onClearAll={handleClearAllRequest}
                                onDeleteMultiple={handleMultiDeleteRequest}
                            />
                        )}
                    </div>
                )}

                {/* Main Chat Area */}
                <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white dark:bg-slate-800">
                    {/* Compact Header - simplified in embedded mode */}
                    <div
                        className={clsx(
                            'shrink-0 flex items-center justify-between gap-2 px-2 py-1.5 border-b border-slate-200 dark:border-slate-700',
                            embedded
                                ? 'bg-slate-50 dark:bg-slate-800/50'
                                : 'bg-linear-to-r from-violet-500/5 to-purple-500/5 dark:from-violet-500/10 dark:to-purple-500/10'
                        )}
                    >
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            {!embedded && (
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => setSidebarOpen(!sidebarOpen)}
                                    aria-label={
                                        sidebarOpen
                                            ? t(
                                                  'ui.knowledgeChat.closeSidebar',
                                                  'Close sidebar'
                                              )
                                            : t(
                                                  'ui.knowledgeChat.openSidebar',
                                                  'Open sidebar'
                                              )
                                    }
                                    icon={
                                        sidebarOpen ? (
                                            <PanelLeftClose className="w-4 h-4" />
                                        ) : (
                                            <PanelLeftOpen className="w-4 h-4" />
                                        )
                                    }
                                    className="text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/30"
                                />
                            )}
                            <div className="p-1 rounded-md bg-linear-to-br from-violet-500 to-purple-600">
                                <MessageCircle className="w-3.5 h-3.5 text-white" />
                            </div>
                            {embedded ? (
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    {t(
                                        'knowledgehub.chat.assistant',
                                        'Chat Assistant'
                                    )}
                                </span>
                            ) : (
                                <ChatContextBar
                                    selectedSources={contextSources}
                                    categories={categories}
                                    totalUnits={stats?.totalknowledgeunits || 0}
                                    onSourcesChange={handleContextSourcesChange}
                                    onClearAll={handleClearContext}
                                    className="border-0! bg-transparent! py-0! flex-1 min-w-0"
                                />
                            )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            {hasRealMessages && (
                                <div className="relative" ref={exportRef}>
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        onClick={() =>
                                            setExportOpen(!exportOpen)
                                        }
                                        aria-label={t(
                                            'knowledgehub.chat.export',
                                            'Export conversation'
                                        )}
                                        aria-expanded={exportOpen}
                                        icon={<Download className="w-4 h-4" />}
                                    />
                                    {exportOpen && (
                                        <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shadow-lg z-50 overflow-hidden animate-fade-in">
                                            <button
                                                onClick={() => {
                                                    handleExportPdf()
                                                    setExportOpen(false)
                                                }}
                                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                            >
                                                <FileText className="w-4 h-4 text-slate-500" />
                                                {t(
                                                    'knowledgehub.chat.exportPdf',
                                                    'Export as PDF'
                                                )}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    handleExportConversation()
                                                    setExportOpen(false)
                                                }}
                                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                            >
                                                <FileDown className="w-4 h-4 text-slate-500" />
                                                {t(
                                                    'knowledgehub.chat.exportText',
                                                    'Export as Text'
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div
                        ref={messagesContainerRef}
                        className="flex-1 overflow-y-auto px-3 py-2 min-h-0 flex flex-col"
                        aria-live="polite"
                        aria-label={t(
                            'ui.knowledgeChat.chatMessages',
                            'Chat messages'
                        )}
                    >
                        {/* Welcome hero — branded empty state with clickable suggestion cards */}
                        {!hasRealMessages && !isLoading && !isStreaming && (
                            <div className="flex flex-col items-center justify-center flex-1 text-center px-4 animate-fade-in">
                                {/* Hero icon + title */}
                                <div className="relative mb-4">
                                    <div className="p-4 rounded-2xl bg-linear-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/25">
                                        <BrainCircuit className="w-10 h-10 text-white" />
                                    </div>
                                    <div className="absolute -top-1 -right-1 p-1 rounded-full bg-emerald-400 shadow-xs">
                                        <Sparkles className="w-3 h-3 text-white" />
                                    </div>
                                </div>
                                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">
                                    {t(
                                        'knowledgehub.chat.emptyTitle',
                                        'Knowledge Assistant'
                                    )}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6">
                                    {t(
                                        'knowledgehub.chat.emptyDescription',
                                        'Ask me anything about the knowledge base. I can help you find information, explain concepts, and answer questions.'
                                    )}
                                </p>

                                {/* Suggestion cards grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-lg">
                                    {[
                                        {
                                            icon: BookOpen,
                                            label: t(
                                                'knowledgehub.chat.card1',
                                                'How do I configure a new product?'
                                            ),
                                            color: 'violet',
                                        },
                                        {
                                            icon: HelpCircle,
                                            label: t(
                                                'knowledgehub.chat.card2',
                                                'What are the validation rules?'
                                            ),
                                            color: 'emerald',
                                        },
                                        {
                                            icon: Settings,
                                            label: t(
                                                'knowledgehub.chat.card3',
                                                'How do I set up rate tables?'
                                            ),
                                            color: 'blue',
                                        },
                                        {
                                            icon: Sparkles,
                                            label: t(
                                                'knowledgehub.chat.card4',
                                                'Explain the endorsement workflow'
                                            ),
                                            color: 'amber',
                                        },
                                    ].map((card, idx) => {
                                        const colors: Record<string, string> = {
                                            violet: 'from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 border-violet-200/60 dark:border-violet-700/40 hover:border-violet-400 dark:hover:border-violet-500 text-violet-700 dark:text-violet-300',
                                            emerald:
                                                'from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border-emerald-200/60 dark:border-emerald-700/40 hover:border-emerald-400 dark:hover:border-emerald-500 text-emerald-700 dark:text-emerald-300',
                                            blue: 'from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200/60 dark:border-blue-700/40 hover:border-blue-400 dark:hover:border-blue-500 text-blue-700 dark:text-blue-300',
                                            amber: 'from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200/60 dark:border-amber-700/40 hover:border-amber-400 dark:hover:border-amber-500 text-amber-700 dark:text-amber-300',
                                        }
                                        const iconColors: Record<
                                            string,
                                            string
                                        > = {
                                            violet: 'text-violet-500 dark:text-violet-400',
                                            emerald:
                                                'text-emerald-500 dark:text-emerald-400',
                                            blue: 'text-blue-500 dark:text-blue-400',
                                            amber: 'text-amber-500 dark:text-amber-400',
                                        }
                                        return (
                                            <button
                                                key={idx}
                                                onClick={() =>
                                                    handleSuggestionClick(
                                                        card.label
                                                    )
                                                }
                                                className={clsx(
                                                    'group flex items-center gap-3 px-4 py-3 rounded-xl border text-left',
                                                    'bg-linear-to-br transition-all duration-200 hover:shadow-md',
                                                    'opacity-0 animate-fade-in-up',
                                                    colors[card.color]
                                                )}
                                                style={{
                                                    animationDelay: `${idx * 75}ms`,
                                                }}
                                            >
                                                <card.icon
                                                    className={clsx(
                                                        'w-5 h-5 shrink-0',
                                                        iconColors[card.color]
                                                    )}
                                                />
                                                <span className="text-sm font-medium flex-1">
                                                    {card.label}
                                                </span>
                                                <ArrowRight className="w-4 h-4 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </button>
                                        )
                                    })}
                                </div>

                                {/* Mini stats strip — shows knowledge base size at a glance */}
                                {stats && (
                                    <div className="flex items-center gap-4 mt-5 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/40">
                                        {[
                                            {
                                                label: t(
                                                    'knowledgehub.stats.units',
                                                    'Knowledge Units'
                                                ),
                                                value: stats.totalknowledgeunits,
                                            },
                                            {
                                                label: t(
                                                    'knowledgehub.stats.categories',
                                                    'Categories'
                                                ),
                                                value: stats.totalcategories,
                                            },
                                            {
                                                label: t(
                                                    'knowledgehub.stats.queries',
                                                    'Queries Answered'
                                                ),
                                                value: stats.totalqueries,
                                            },
                                            {
                                                label: t(
                                                    'knowledgehub.stats.helpful',
                                                    'Helpful Rate'
                                                ),
                                                value: `${Math.round(stats.helpfulresponserate)}%`,
                                            },
                                        ].map((stat, idx) => (
                                            <React.Fragment key={idx}>
                                                {idx > 0 && (
                                                    <div className="w-px h-6 bg-slate-200 dark:bg-slate-700" />
                                                )}
                                                <div className="text-center min-w-0">
                                                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                                        {stat.value}
                                                    </p>
                                                    <p className="text-2xs text-slate-400 dark:text-slate-500 truncate">
                                                        {stat.label}
                                                    </p>
                                                </div>
                                            </React.Fragment>
                                        ))}
                                    </div>
                                )}

                                <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 mt-4">
                                    <Sparkles className="w-3 h-3" />
                                    <span>
                                        {t(
                                            'knowledgehub.chat.emptyHint',
                                            'Click a card above or type your own question'
                                        )}
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* Messages - only show when there are real messages */}
                        {hasRealMessages && (
                            <div className="space-y-2">
                                {messages
                                    .filter((m) => m.id !== 'welcome')
                                    .filter(
                                        (m) =>
                                            m.content?.trim() ||
                                            (isStreaming &&
                                                m.role === 'assistant')
                                    )
                                    .map((message, _idx, arr) => (
                                        <ChatMessage
                                            key={message.id}
                                            message={message}
                                            onFeedback={handleFeedback}
                                            onSourceClick={handleSourceClick}
                                            isStreaming={
                                                isStreaming &&
                                                message.role === 'assistant' &&
                                                arr[arr.length - 1]?.id ===
                                                    message.id
                                            }
                                        />
                                    ))}
                            </div>
                        )}

                        {/* Loading indicator - only show when loading, not streaming */}
                        {isLoading && !isStreaming && (
                            <div
                                className="flex justify-start mt-2"
                                role="status"
                            >
                                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl rounded-bl-sm px-4 py-3 shadow-xs">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex items-center gap-1">
                                            <span
                                                className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce"
                                                style={{
                                                    animationDelay: '0ms',
                                                }}
                                            />
                                            <span
                                                className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce"
                                                style={{
                                                    animationDelay: '150ms',
                                                }}
                                            />
                                            <span
                                                className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce"
                                                style={{
                                                    animationDelay: '300ms',
                                                }}
                                            />
                                        </div>
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            {t(
                                                'knowledgehub.chat.thinking',
                                                'Thinking...'
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Suggested Questions */}
                    <div className="shrink-0">
                        <SuggestedQuestions
                            suggestions={suggestions}
                            followUps={followUpSuggestions}
                            onSelect={handleSuggestionClick}
                            disabled={isLoading || isStreaming}
                            isLoading={isLoadingSuggestions}
                        />
                    </div>

                    {/* Input Bar - Compact */}
                    <form
                        onSubmit={handleSubmit}
                        className="shrink-0 px-3 py-2 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                        <div className="flex items-center gap-2">
                            <input
                                ref={inputRef}
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder={t(
                                    'knowledgehub.chat.placeholder',
                                    'Ask a question about the knowledge base...'
                                )}
                                disabled={isLoading || isStreaming}
                                className={clsx(
                                    'flex-1 px-3 py-2.5 rounded-xl',
                                    'bg-slate-50 dark:bg-slate-900',
                                    'border border-slate-200 dark:border-slate-700',
                                    'text-slate-800 dark:text-slate-200',
                                    'placeholder-slate-400 dark:placeholder-slate-500',
                                    'focus:outline-hidden focus:ring-2 focus:ring-violet-500 focus:border-transparent',
                                    'disabled:opacity-50 disabled:cursor-not-allowed',
                                    'text-sm'
                                )}
                                aria-label={t(
                                    'knowledgehub.chat.inputLabel',
                                    'Chat message input'
                                )}
                            />
                            <Button
                                type="submit"
                                variant="primary"
                                size="md"
                                disabled={
                                    !inputValue.trim() ||
                                    isLoading ||
                                    isStreaming
                                }
                                className="bg-linear-to-br from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                                aria-label={t(
                                    'knowledgehub.chat.send',
                                    'Send message'
                                )}
                                icon={<Send className="w-4 h-4" />}
                            />
                        </div>
                    </form>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            <ConfirmDialog
                isOpen={deleteConfirmOpen}
                onClose={handleDeleteCancel}
                onConfirm={handleDeleteConfirm}
                title={t(
                    'knowledgehub.chat.deleteSession',
                    'Delete Chat Session'
                )}
                description={t(
                    'knowledgehub.chat.deleteSessionConfirm',
                    `Are you sure you want to delete "${sessionToDelete?.title || 'this chat'}"? This action cannot be undone.`
                )}
                confirmLabel={t('common.delete', 'Delete')}
                cancelLabel={t('common.cancel', 'Cancel')}
                variant="danger"
            />

            {/* Clear All Confirmation Modal */}
            <ConfirmDialog
                isOpen={clearAllConfirmOpen}
                onClose={handleClearAllCancel}
                onConfirm={handleClearAllConfirm}
                title={t(
                    'knowledgehub.chat.clearAllTitle',
                    'Clear All Conversations'
                )}
                description={t(
                    'knowledgehub.chat.clearAllConfirm',
                    `Are you sure you want to delete all ${sessions.length} conversations? This action cannot be undone.`
                )}
                confirmLabel={t('knowledgehub.chat.clearAll', 'Clear All')}
                cancelLabel={t('common.cancel', 'Cancel')}
                variant="danger"
            />

            {/* Multi-Delete Confirmation Modal */}
            <ConfirmDialog
                isOpen={multiDeleteConfirmOpen}
                onClose={handleMultiDeleteCancel}
                onConfirm={handleMultiDeleteConfirm}
                title={t(
                    'knowledgehub.chat.deleteSelectedTitle',
                    'Delete Selected Conversations'
                )}
                description={t(
                    'knowledgehub.chat.deleteSelectedConfirm',
                    `Are you sure you want to delete ${multiDeleteIds.length} selected conversations? This action cannot be undone.`
                )}
                confirmLabel={t('common.delete', 'Delete')}
                cancelLabel={t('common.cancel', 'Cancel')}
                variant="danger"
            />

            {/* Source Preview Drawer */}
            <SourcePreviewDrawer
                isOpen={previewOpen}
                onClose={handleClosePreview}
                source={previewSource}
                onAskAbout={handleAskAboutSource}
            />
        </div>
    )
}

export const ChatPage: React.FC = () => (
    <ErrorBoundary>
        <ChatContent />
    </ErrorBoundary>
)

export default ChatPage
