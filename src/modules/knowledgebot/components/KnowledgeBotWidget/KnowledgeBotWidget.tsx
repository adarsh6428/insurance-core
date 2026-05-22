/**
 * KnowledgeBotWidget Component
 * Floating AI-powered chat widget for knowledge base assistance
 * Premium fintech aesthetic with glass morphism and refined animations
 */

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    MessageCircle,
    X,
    Send,
    ThumbsUp,
    ThumbsDown,
    Trash2,
    BookOpen,
    Maximize2,
    Sparkles,
    CheckCircle,
} from 'lucide-react'
import { clsx } from 'clsx'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import { logger } from '@/utils/logger'
import { ConfirmDialog } from '../ConfirmDialog'
import { AnimatedMessage } from '../AnimatedMessage'
import { MessageActions } from '../MessageActions'
import { useChat } from '../../hooks/useChat'
import { useDraggable } from '../../hooks/useDraggable'
import { chatService } from '../../services/knowledgeBotService'
import { encryptForUrl } from '@/hooks/useSecureUrl'
import { useCurrentModule } from '@/hooks/useCurrentModule'
import type { KnowledgeBotWidgetConfig } from '../../types'

interface KnowledgeBotWidgetProps extends KnowledgeBotWidgetConfig {
    className?: string
}

// Animated typing dots component
const ThinkingDots: React.FC = () => (
    <div className="flex items-center gap-1">
        <span
            className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce"
            style={{ animationDelay: '0ms' }}
        />
        <span
            className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce"
            style={{ animationDelay: '150ms' }}
        />
        <span
            className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-bounce"
            style={{ animationDelay: '300ms' }}
        />
    </div>
)

export const KnowledgeBotWidget: React.FC<KnowledgeBotWidgetProps> = ({
    className,
    showSuggestions = true,
    suggestedQuestions,
    headerTitle = 'Knowledge Assistant',
    placeholder = 'Ask me anything...',
    welcomeMessage,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const currentModule = useCurrentModule()
    const isKnowledgeHubModule = currentModule === 'knowledgehub'

    const {
        messages,
        isLoading,
        isStreaming,
        suggestions,
        followUpSuggestions,
        sendMessage,
        createNewSession,
        loadSuggestions,
        clearSuggestions,
    } = useChat({ scopeKey: 'widget' })

    const [isVisible, setIsVisible] = useState(isKnowledgeHubModule)
    const [isOpen, setIsOpen] = useState(false)
    const [inputValue, setInputValue] = useState('')
    const [lastReadCount, setLastReadCount] = useState<number>(0)
    const [clearConfirmOpen, setClearConfirmOpen] = useState(false)
    const [feedbackSubmitted, setFeedbackSubmitted] = useState<
        Record<string, boolean>
    >({})
    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const widgetRef = useRef<HTMLDivElement>(null)

    const {
        dragHandlers,
        style: dragStyle,
        wasDraggedRef,
        isDragging,
        resetPosition,
        panelAnchor,
        panelMaxHeight,
    } = useDraggable(widgetRef)

    const openInChatAssistant = useCallback(() => {
        const query = inputValue?.trim()
        if (query) {
            const params = new URLSearchParams()
            params.set('q', query)
            navigate(`/knowledgehub/chat?${params.toString()}`)
            setInputValue('')
        } else {
            navigate('/knowledgehub/chat')
        }
        setIsOpen(false)
    }, [navigate, inputValue])

    useEffect(() => {
        if (isKnowledgeHubModule && !isVisible) {
            setIsVisible(true)
        }
    }, [isKnowledgeHubModule])

    useEffect(() => {
        if (isVisible && suggestions.length === 0) {
            if (!suggestedQuestions) {
                loadSuggestions()
            }
        }
    }, [isVisible, suggestions.length, suggestedQuestions, loadSuggestions])

    useEffect(() => {
        const container = messagesContainerRef.current
        if (container) container.scrollTop = container.scrollHeight
    }, [messages])

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 100)
            const assistantCount = messages.filter(
                (m) => m.role === 'assistant' && m.id !== 'welcome'
            ).length
            setLastReadCount(assistantCount)
        }
    }, [isOpen, messages.length])

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) setIsOpen(false)
        }
        const handleClickOutside = (e: MouseEvent) => {
            if (
                isOpen &&
                widgetRef.current &&
                !widgetRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false)
            }
        }
        window.addEventListener('keydown', handleEscape)
        document.addEventListener('mousedown', handleClickOutside)
        return () => {
            window.removeEventListener('keydown', handleEscape)
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [isOpen])

    useEffect(() => {
        ;(window as any).showKnowledgeBot = () => {
            setIsVisible(true)
            logger.info(
                'KnowledgeBotWidget',
                'KnowledgeBot widget is now visible'
            )
        }
        ;(window as any).hideKnowledgeBot = () => {
            setIsVisible(false)
            setIsOpen(false)
            logger.info(
                'KnowledgeBotWidget',
                'KnowledgeBot widget is now hidden'
            )
        }
        return () => {
            delete (window as any).showKnowledgeBot
            delete (window as any).hideKnowledgeBot
        }
    }, [])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (inputValue.trim()) {
            sendMessage(inputValue.trim())
            setInputValue('')
        }
    }

    const handleSuggestionClick = (suggestion: string) => {
        sendMessage(suggestion)
    }

    const handleSourceClick = useCallback(
        async (knowledgeunitid: number) => {
            const encryptedId = await encryptForUrl(knowledgeunitid)
            navigate(`/knowledgehub/units/${encodeURIComponent(encryptedId)}`)
        },
        [navigate]
    )

    const handleClearRequest = useCallback(() => {
        if (messages.some((m) => m.id !== 'welcome')) {
            setClearConfirmOpen(true)
        }
    }, [messages])

    const handleClearConfirm = useCallback(() => {
        createNewSession()
        clearSuggestions()
        setFeedbackSubmitted({})
        setClearConfirmOpen(false)
    }, [createNewSession, clearSuggestions])

    const handleClearCancel = useCallback(() => {
        setClearConfirmOpen(false)
    }, [])

    const handleFeedback = async (messageId: string, isHelpful: boolean) => {
        const message = messages.find((m) => m.id === messageId)
        if (!message?.chathistoryid) {
            logger.warn(
                'KnowledgeBotWidget',
                'Cannot submit feedback: no chathistoryid'
            )
            return
        }
        try {
            await chatService.submitFeedback(
                message.chathistoryid,
                isHelpful ? 'helpful' : 'not_helpful'
            )
            setFeedbackSubmitted((prev) => ({ ...prev, [messageId]: true }))
        } catch (error) {
            logger.error(
                'KnowledgeBotWidget',
                'Failed to submit feedback:',
                error
            )
        }
    }

    const displaySuggestions = suggestedQuestions || suggestions

    if (!isVisible) return null

    const isBusy = isLoading || isStreaming
    const hasRealMessages = messages.some(
        (m) => m.id !== 'welcome' && m.content?.trim()
    )

    return (
        <div
            ref={widgetRef}
            className={clsx('fixed z-50', className)}
            style={dragStyle}
        >
            {/* Chat Window */}
            <div
                className={clsx(
                    'absolute transition-all duration-300 ease-out',
                    panelAnchor.origin,
                    panelAnchor.h,
                    panelAnchor.v,
                    isOpen
                        ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                        : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
                )}
            >
                <div
                    className={clsx(
                        'w-[360px] sm:w-[400px] flex flex-col',
                        'bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl',
                        'rounded-2xl overflow-hidden',
                        'border border-slate-200/60 dark:border-slate-700/60',
                        'shadow-2xl shadow-slate-900/20 dark:shadow-black/40',
                        'max-sm:fixed max-sm:inset-3 max-sm:w-auto max-sm:h-auto max-sm:bottom-[4.5rem]'
                    )}
                    style={{
                        height: panelMaxHeight
                            ? Math.min(560, panelMaxHeight)
                            : 560,
                        maxHeight: panelMaxHeight ?? 560,
                    }}
                >
                    {/* Header - Refined gradient with glass effect */}
                    <div className="relative shrink-0">
                        {/* Gradient background */}
                        <div className="absolute inset-0 bg-linear-to-br from-violet-600 via-purple-600 to-indigo-700" />
                        {/* Subtle pattern overlay */}
                        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_30%_20%,white_1px,transparent_1px)] bg-[length:20px_20px]" />

                        <div className="relative flex items-center justify-between px-4 py-3">
                            <div className="flex items-center gap-2.5">
                                <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-xs">
                                    <Sparkles className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                    <span className="font-semibold text-white text-sm">
                                        {headerTitle}
                                    </span>
                                    <p className="text-[10px] text-white/70 leading-tight">
                                        AI-powered assistance
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={openInChatAssistant}
                                    aria-label={t(
                                        'ui.knowledgeBot.openChat',
                                        'Open knowledge bot'
                                    )}
                                    title="Open full view"
                                    className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/15 transition-colors"
                                >
                                    <Maximize2 className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={handleClearRequest}
                                    aria-label={t(
                                        'ui.knowledgeBot.clearConversation',
                                        'Clear conversation'
                                    )}
                                    title="New conversation"
                                    className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/15 transition-colors"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    aria-label={t(
                                        'ui.knowledgeBot.closeChat',
                                        'Close knowledge bot'
                                    )}
                                    className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/15 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div
                        ref={messagesContainerRef}
                        className="flex-1 overflow-y-auto p-3 space-y-3 bg-linear-to-b from-slate-50/50 to-white dark:from-slate-800/50 dark:to-slate-900"
                        aria-live="polite"
                    >
                        {(() => {
                            const visibleMessages = messages.filter(
                                (m) =>
                                    m.content ||
                                    m.id === 'welcome' ||
                                    (isStreaming && m.role === 'assistant')
                            )
                            const lastIdx = visibleMessages.length - 1
                            return visibleMessages.map((message, idx) => {
                                const isLastStreaming =
                                    isStreaming && idx === lastIdx
                                const isEmptyStreaming =
                                    isLastStreaming && !message.content?.trim()
                                return (
                                    <div
                                        key={message.id}
                                        className={clsx(
                                            'flex animate-fade-in',
                                            message.role === 'user'
                                                ? 'justify-end'
                                                : 'justify-start',
                                            isEmptyStreaming && 'hidden'
                                        )}
                                        style={{
                                            animationDelay: `${idx * 50}ms`,
                                        }}
                                    >
                                        <div
                                            className={clsx(
                                                'max-w-[85%] rounded-2xl px-3.5 py-2.5 overflow-hidden',
                                                message.role === 'user'
                                                    ? 'bg-linear-to-br from-violet-500 to-purple-600 text-white rounded-br-md shadow-lg shadow-violet-500/20'
                                                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-bl-md border border-slate-200/80 dark:border-slate-700/80 shadow-xs'
                                            )}
                                        >
                                            <p className="text-sm leading-relaxed">
                                                {message.id === 'welcome' &&
                                                welcomeMessage ? (
                                                    welcomeMessage
                                                ) : message.role ===
                                                      'assistant' &&
                                                  message.id !== 'welcome' ? (
                                                    <AnimatedMessage
                                                        content={
                                                            message.content
                                                        }
                                                        isStreaming={
                                                            isLastStreaming
                                                        }
                                                        animate={true}
                                                    />
                                                ) : (
                                                    <span className="whitespace-pre-wrap break-words">
                                                        {message.content}
                                                    </span>
                                                )}
                                            </p>

                                            {/* Sources - Refined styling */}
                                            {message.sources &&
                                                message.sources.length > 0 && (
                                                    <div className="mt-2.5 pt-2 border-t border-slate-200/50 dark:border-slate-600/50">
                                                        <div className="flex items-center gap-1.5 mb-1.5">
                                                            <BookOpen className="w-3 h-3 text-violet-500" />
                                                            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                                                Sources
                                                            </span>
                                                        </div>
                                                        <div className="space-y-1.5">
                                                            {message.sources.map(
                                                                (
                                                                    source,
                                                                    idx
                                                                ) => (
                                                                    <button
                                                                        key={
                                                                            idx
                                                                        }
                                                                        onClick={() =>
                                                                            handleSourceClick(
                                                                                source.knowledgeunitid
                                                                            )
                                                                        }
                                                                        className="w-full flex items-start gap-2 p-1.5 rounded-lg bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-600/50 transition-colors text-left"
                                                                    >
                                                                        <span className="w-4 h-4 flex items-center justify-center rounded bg-violet-100 dark:bg-violet-900/40 text-[10px] font-bold text-violet-600 dark:text-violet-400 shrink-0 mt-0.5">
                                                                            {idx +
                                                                                1}
                                                                        </span>
                                                                        <div className="min-w-0 flex-1">
                                                                            <p className="text-xs font-medium text-violet-600 dark:text-violet-400 truncate">
                                                                                {
                                                                                    source.title
                                                                                }
                                                                            </p>
                                                                            {source.similarity !==
                                                                                undefined &&
                                                                                source.similarity >
                                                                                    0 && (
                                                                                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                                                                        {Math.round(
                                                                                            source.similarity *
                                                                                                100
                                                                                        )}

                                                                                        %
                                                                                        match
                                                                                    </p>
                                                                                )}
                                                                        </div>
                                                                    </button>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                            {/* Feedback + Actions - Refined with success state */}
                                            {message.role === 'assistant' &&
                                                message.id !== 'welcome' &&
                                                message.content?.trim() && (
                                                    <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-600/50 flex items-center justify-between">
                                                        {message.chathistoryid && (
                                                            <>
                                                                {feedbackSubmitted[
                                                                    message.id
                                                                ] ? (
                                                                    <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                                                                        <CheckCircle className="w-3 h-3" />
                                                                        <span className="text-[10px] font-medium">
                                                                            Thanks
                                                                            for
                                                                            your
                                                                            feedback!
                                                                        </span>
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex items-center gap-1.5">
                                                                        <button
                                                                            onClick={() =>
                                                                                handleFeedback(
                                                                                    message.id,
                                                                                    true
                                                                                )
                                                                            }
                                                                            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-full transition-all"
                                                                        >
                                                                            <ThumbsUp className="w-2.5 h-2.5" />
                                                                            Helpful
                                                                        </button>
                                                                        <button
                                                                            onClick={() =>
                                                                                handleFeedback(
                                                                                    message.id,
                                                                                    false
                                                                                )
                                                                            }
                                                                            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/50 hover:bg-rose-100 dark:hover:bg-rose-900/30 hover:text-rose-600 dark:hover:text-rose-400 rounded-full transition-all"
                                                                        >
                                                                            <ThumbsDown className="w-2.5 h-2.5" />
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}
                                                        <MessageActions
                                                            content={
                                                                message.content
                                                            }
                                                            compact
                                                        />
                                                    </div>
                                                )}
                                        </div>
                                    </div>
                                )
                            })
                        })()}

                        {/* Thinking indicator - shown when streaming message has no content yet */}
                        {isStreaming &&
                            (() => {
                                const last = messages[messages.length - 1]
                                return (
                                    last?.role === 'assistant' &&
                                    !last.content?.trim()
                                )
                            })() && (
                                <div className="flex justify-start animate-fade-in">
                                    <div className="bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl rounded-bl-md px-4 py-3 shadow-xs">
                                        <div className="flex items-center gap-2">
                                            <ThinkingDots />
                                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                                Thinking...
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                    </div>

                    {/* Suggestions - Compact horizontal scroll */}
                    {showSuggestions &&
                        !isBusy &&
                        !hasRealMessages &&
                        displaySuggestions.length > 0 && (
                            <div className="shrink-0 px-3 pb-2 border-t border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80">
                                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1 pt-2">
                                    Try asking
                                </p>
                                <div className="flex gap-1.5 flex-wrap">
                                    {displaySuggestions
                                        .slice(0, 4)
                                        .map((suggestion, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() =>
                                                    handleSuggestionClick(
                                                        suggestion
                                                    )
                                                }
                                                title={suggestion}
                                                className="max-w-[48%] px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/30 hover:bg-violet-100 dark:hover:bg-violet-900/50 rounded-full transition-colors border border-violet-200/50 dark:border-violet-700/50 truncate"
                                            >
                                                {suggestion}
                                            </button>
                                        ))}
                                </div>
                            </div>
                        )}

                    {/* Follow-up Suggestions - Compact horizontal scroll */}
                    {!isBusy &&
                        followUpSuggestions.length > 0 &&
                        hasRealMessages && (
                            <div className="shrink-0 px-3 pb-2 border-t border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80">
                                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1 pt-2">
                                    Follow-up
                                </p>
                                <div className="flex gap-1.5 flex-wrap">
                                    {followUpSuggestions
                                        .slice(0, 3)
                                        .map((suggestion, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() =>
                                                    handleSuggestionClick(
                                                        suggestion
                                                    )
                                                }
                                                title={suggestion}
                                                className="max-w-[48%] px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-full transition-colors border border-emerald-200/50 dark:border-emerald-700/50 truncate"
                                            >
                                                {suggestion}
                                            </button>
                                        ))}
                                </div>
                            </div>
                        )}

                    {/* Input - Premium glass effect */}
                    <form
                        onSubmit={handleSubmit}
                        className="shrink-0 p-3 border-t border-slate-200/60 dark:border-slate-700/60 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs"
                    >
                        <div className="flex items-center gap-2">
                            <input
                                ref={inputRef}
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder={placeholder}
                                disabled={isBusy}
                                className={clsx(
                                    'flex-1 px-3.5 py-2.5 rounded-xl',
                                    'bg-slate-100/80 dark:bg-slate-800/80',
                                    'border border-slate-200/60 dark:border-slate-700/60',
                                    'text-slate-800 dark:text-slate-200 text-sm',
                                    'placeholder-slate-400 dark:placeholder-slate-500',
                                    'focus:outline-hidden focus:ring-2 focus:ring-violet-500/50 focus:border-violet-400 dark:focus:border-violet-500',
                                    'disabled:opacity-50 disabled:cursor-not-allowed',
                                    'transition-all duration-200'
                                )}
                            />
                            <button
                                type="submit"
                                disabled={!inputValue.trim() || isBusy}
                                className={clsx(
                                    'flex items-center justify-center w-10 h-10 rounded-xl',
                                    'bg-linear-to-br from-violet-500 to-purple-600',
                                    'hover:from-violet-600 hover:to-purple-700',
                                    'active:scale-95',
                                    'text-white shadow-lg shadow-violet-500/25',
                                    'transition-all duration-200',
                                    'disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none disabled:scale-100'
                                )}
                                aria-label={t(
                                    'ui.knowledgeBot.sendMessage',
                                    'Send message'
                                )}
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Floating Action Button - Premium with glow effect */}
            <div className="relative">
                {/* Notification badge */}
                {(() => {
                    const assistantCount = messages.filter(
                        (m) => m.role === 'assistant' && m.id !== 'welcome'
                    ).length
                    const unreadCount = assistantCount - lastReadCount
                    return (
                        !isOpen &&
                        unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 z-10 min-w-5 h-5 px-1.5 bg-linear-to-br from-amber-400 to-orange-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg shadow-amber-500/30 animate-bounce">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )
                    )
                })()}

                {/* Glow effect */}
                {!isOpen && (
                    <div className="absolute inset-0 rounded-full bg-linear-to-br from-violet-500 to-purple-600 blur-lg opacity-40 animate-pulse" />
                )}

                <Button
                    onClick={() => {
                        if (!wasDraggedRef.current) setIsOpen(!isOpen)
                    }}
                    onDoubleClick={resetPosition}
                    {...dragHandlers}
                    rounded
                    className={clsx(
                        'group relative overflow-visible',
                        'w-14! h-14! p-0!',
                        'transition-all duration-300',
                        'touch-action-none',
                        isDragging
                            ? 'scale-110 shadow-2xl cursor-grabbing'
                            : 'cursor-grab',
                        isOpen
                            ? 'bg-slate-700 hover:bg-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 shadow-xl'
                            : 'bg-linear-to-br from-violet-500 via-purple-500 to-indigo-600 hover:from-violet-600 hover:via-purple-600 hover:to-indigo-700 shadow-xl shadow-violet-500/30 hover:shadow-violet-500/50 hover:scale-110',
                        'focus:ring-4 focus:ring-violet-500/30'
                    )}
                    style={{ touchAction: 'none' }}
                    aria-label={
                        isOpen
                            ? t(
                                  'ui.knowledgeBot.closeChat',
                                  'Close knowledge bot'
                              )
                            : t(
                                  'ui.knowledgeBot.openChat',
                                  'Open knowledge bot'
                              )
                    }
                >
                    <div className="relative w-6 h-6">
                        <MessageCircle
                            className={clsx(
                                'absolute inset-0 w-6 h-6 text-white transition-all duration-300',
                                isOpen
                                    ? 'opacity-0 rotate-90 scale-0'
                                    : 'opacity-100 rotate-0 scale-100'
                            )}
                        />
                        <X
                            className={clsx(
                                'absolute inset-0 w-6 h-6 text-white transition-all duration-300',
                                isOpen
                                    ? 'opacity-100 rotate-0 scale-100'
                                    : 'opacity-0 -rotate-90 scale-0'
                            )}
                        />
                    </div>

                    {/* Tooltip */}
                    {!isOpen && !isDragging && (
                        <span
                            className={clsx(
                                'absolute whitespace-nowrap px-3 py-1.5 rounded-lg',
                                'bg-slate-900 dark:bg-slate-700 text-white text-xs font-medium',
                                'opacity-0 group-hover:opacity-100 transition-all duration-200',
                                'pointer-events-none shadow-xl',
                                panelAnchor.h === 'right-0'
                                    ? 'right-16'
                                    : 'left-16',
                                'bottom-1/2 translate-y-1/2'
                            )}
                        >
                            Need help?
                            <span
                                className={clsx(
                                    'absolute top-1/2 -translate-y-1/2 w-2 h-2 bg-slate-900 dark:bg-slate-700 rotate-45',
                                    panelAnchor.h === 'right-0'
                                        ? '-right-1'
                                        : '-left-1'
                                )}
                            />
                        </span>
                    )}
                </Button>
            </div>

            {/* Clear Confirmation Modal */}
            <ConfirmDialog
                isOpen={clearConfirmOpen}
                onClose={handleClearCancel}
                onConfirm={handleClearConfirm}
                title="Clear Conversation"
                description="Are you sure you want to clear this conversation? This will start a new chat session. Your message history will be preserved in the Chat Assistant."
                confirmLabel="Clear"
                cancelLabel="Cancel"
                variant="warning"
            />
        </div>
    )
}

export default KnowledgeBotWidget
