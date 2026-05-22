/**
 * InlineUnitChat - Expandable streaming chat widget scoped to current unit
 * Uses the useChat hook for full session management + streaming
 */
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    MessageSquare,
    Send,
    ChevronDown,
    ChevronUp,
    Loader2,
    Sparkles,
    User,
    Bot,
    RefreshCw,
    Lightbulb,
} from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { useChat } from '@/modules/knowledgebot/hooks/useChat'
import { AnimatedMessage } from '@/modules/knowledgebot/components/AnimatedMessage'
import { MessageActions } from '@/modules/knowledgebot/components/MessageActions'

interface InlineUnitChatProps {
    /** The unit ID to scope the chat to */
    unitId: number
    /** The unit title for context */
    unitTitle: string
    /** Suggested questions based on unit content */
    suggestedQuestions?: string[]
    /** Category code for RAG context */
    categoryCode?: string
    /** Initial collapsed state */
    defaultCollapsed?: boolean
    /** Callback when chat is expanded */
    onExpand?: () => void
    className?: string
}

const DEFAULT_SUGGESTED_QUESTIONS = [
    'Summarize this content in bullet points',
    'What are the key takeaways?',
    'Explain the main concepts',
    'What questions might someone have about this?',
]

export const InlineUnitChat: React.FC<InlineUnitChatProps> = ({
    unitId,
    unitTitle,
    suggestedQuestions = DEFAULT_SUGGESTED_QUESTIONS,
    categoryCode,
    defaultCollapsed = true,
    onExpand,
    className = '',
}) => {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(!defaultCollapsed)
    const [inputValue, setInputValue] = useState('')
    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    const {
        messages,
        isLoading,
        isStreaming,
        sendMessage,
        createNewSession,
        followUpSuggestions,
    } = useChat({ scopeKey: `unit_${unitId}` })

    // Scoping params for this unit
    const categories = useMemo(
        () => (categoryCode ? [categoryCode] : undefined),
        [categoryCode]
    )
    const sourceunitids = useMemo(() => [unitId], [unitId])

    const isBusy = isLoading || isStreaming

    // Filter out welcome message — only show real conversation
    const realMessages = useMemo(
        () => messages.filter((m) => m.id !== 'welcome'),
        [messages]
    )

    // Scroll chat container to bottom when messages or follow-ups change
    useEffect(() => {
        const container = messagesContainerRef.current
        if (container) {
            container.scrollTop = container.scrollHeight
        }
    }, [realMessages, followUpSuggestions])

    // Focus input when expanded
    useEffect(() => {
        if (isExpanded) {
            inputRef.current?.focus()
            onExpand?.()
        }
    }, [isExpanded, onExpand])

    const handleToggle = useCallback(() => {
        setIsExpanded((prev) => !prev)
    }, [])

    const handleSend = useCallback(() => {
        const query = inputValue.trim()
        if (!query || isBusy) return
        setInputValue('')
        sendMessage(query, categories, sourceunitids)
    }, [inputValue, isBusy, sendMessage, categories, sourceunitids])

    const handleSuggestedQuestion = useCallback(
        (question: string) => {
            if (isBusy) return
            sendMessage(question, categories, sourceunitids)
        },
        [isBusy, sendMessage, categories, sourceunitids]
    )

    const handleKeyPress = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
            }
        },
        [handleSend]
    )

    const handleClear = useCallback(() => {
        createNewSession()
        setInputValue('')
    }, [createNewSession])

    // Determine if the last message is the one currently streaming
    const lastAssistantIdx = useMemo(() => {
        for (let i = realMessages.length - 1; i >= 0; i--) {
            if (realMessages[i].role === 'assistant') return i
        }
        return -1
    }, [realMessages])

    return (
        <div
            className={`bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden transition-all duration-300 ${className}`}
        >
            {/* Header */}
            <button
                onClick={handleToggle}
                className="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                        <MessageSquare className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="text-left">
                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {t(
                                'knowledgehub.inlineChat.title',
                                'Ask about this content'
                            )}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'knowledgehub.inlineChat.subtitle',
                                'AI-powered Q&A for this unit'
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {realMessages.length > 0 && (
                        <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                            {realMessages.length}{' '}
                            {t('knowledgehub.inlineChat.messages', 'messages')}
                        </span>
                    )}
                    {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-slate-400" />
                    ) : (
                        <ChevronDown className="w-5 h-5 text-slate-400" />
                    )}
                </div>
            </button>

            {/* Expanded Content */}
            {isExpanded && (
                <div className="border-t border-slate-200 dark:border-slate-700">
                    {/* Messages Area */}
                    <div
                        ref={messagesContainerRef}
                        className="h-64 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-slate-900/30"
                    >
                        {realMessages.length === 0 && !isBusy ? (
                            <div className="h-full flex flex-col items-center justify-center text-center">
                                <Sparkles className="w-8 h-8 text-primary-400 dark:text-primary-500 mb-3" />
                                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                                    {t(
                                        'knowledgehub.inlineChat.welcome',
                                        'Ask any question about:'
                                    )}
                                </p>
                                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 px-4 truncate max-w-full">
                                    {unitTitle}
                                </p>

                                {/* Suggested Questions */}
                                {suggestedQuestions.length > 0 && (
                                    <div className="mt-4 w-full">
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-center gap-1">
                                            <Lightbulb className="w-3 h-3" />
                                            {t(
                                                'knowledgehub.inlineChat.suggestions',
                                                'Try asking:'
                                            )}
                                        </p>
                                        <div className="flex flex-wrap justify-center gap-2 px-2">
                                            {suggestedQuestions
                                                .slice(0, 3)
                                                .map((question, index) => (
                                                    <button
                                                        key={index}
                                                        onClick={() =>
                                                            handleSuggestedQuestion(
                                                                question
                                                            )
                                                        }
                                                        className="text-xs px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-slate-600 dark:text-slate-400 hover:border-primary-300 dark:hover:border-primary-700 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                                                    >
                                                        {question}
                                                    </button>
                                                ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                {realMessages.map((message, idx) => (
                                    <div
                                        key={message.id}
                                        className={`flex gap-3 ${
                                            message.role === 'user'
                                                ? 'justify-end'
                                                : 'justify-start'
                                        }`}
                                    >
                                        {message.role === 'assistant' && (
                                            <div className="shrink-0 w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                                                <Bot className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                                            </div>
                                        )}
                                        <div
                                            className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                                                message.role === 'user'
                                                    ? 'bg-primary-500 text-white'
                                                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                            }`}
                                        >
                                            {message.role === 'assistant' ? (
                                                <>
                                                    <AnimatedMessage
                                                        content={
                                                            message.content
                                                        }
                                                        isStreaming={
                                                            isStreaming &&
                                                            idx ===
                                                                lastAssistantIdx
                                                        }
                                                        animate={true}
                                                        className="text-sm"
                                                    />
                                                    {message.content?.trim() &&
                                                        !isStreaming && (
                                                            <div className="mt-1.5 pt-1.5 border-t border-slate-200/50 dark:border-slate-600/50">
                                                                <MessageActions
                                                                    content={
                                                                        message.content
                                                                    }
                                                                    compact
                                                                />
                                                            </div>
                                                        )}
                                                </>
                                            ) : (
                                                <p className="text-sm whitespace-pre-wrap">
                                                    {message.content}
                                                </p>
                                            )}
                                        </div>
                                        {message.role === 'user' && (
                                            <div className="shrink-0 w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                                                <User className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                                            </div>
                                        )}
                                    </div>
                                ))}
                                {/* Follow-up suggestions after response */}
                                {followUpSuggestions.length > 0 && !isBusy && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {followUpSuggestions
                                            .slice(0, 3)
                                            .map((q, i) => (
                                                <button
                                                    key={i}
                                                    onClick={() =>
                                                        handleSuggestedQuestion(
                                                            q
                                                        )
                                                    }
                                                    title={q}
                                                    className="text-[11px] px-2.5 py-1 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-full text-primary-600 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-900/40 transition-colors truncate max-w-[90%]"
                                                >
                                                    {q}
                                                </button>
                                            ))}
                                    </div>
                                )}
                                {/* Thinking indicator — shows when loading but no assistant content yet */}
                                {isBusy &&
                                    (realMessages.length === 0 ||
                                        realMessages[realMessages.length - 1]
                                            ?.role === 'user') && (
                                        <div className="flex gap-3">
                                            <div className="shrink-0 w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                                                <Loader2 className="w-4 h-4 text-primary-600 dark:text-primary-400 animate-spin" />
                                            </div>
                                            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2">
                                                <span className="text-sm text-slate-500 dark:text-slate-400">
                                                    {t(
                                                        'knowledgehub.inlineChat.thinking',
                                                        'Thinking...'
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                            </>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="p-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                        <div className="flex items-center gap-2">
                            <input
                                ref={inputRef}
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder={t(
                                    'knowledgehub.inlineChat.placeholder',
                                    'Ask a question...'
                                )}
                                disabled={isBusy}
                                className="flex-1 px-4 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:opacity-50"
                            />
                            {realMessages.length > 0 && (
                                <Tooltip content={t('common.clear', 'Clear')}>
                                    <button
                                        onClick={handleClear}
                                        aria-label={t('common.clear', 'Clear')}
                                        className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        <RefreshCw className="w-4 h-4" />
                                    </button>
                                </Tooltip>
                            )}
                            <Tooltip content={t('common.send', 'Send')}>
                                <button
                                    onClick={handleSend}
                                    disabled={!inputValue.trim() || isBusy}
                                    aria-label={t('common.send', 'Send')}
                                    className="p-2 rounded-xl bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    {isBusy ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Send className="w-4 h-4" />
                                    )}
                                </button>
                            </Tooltip>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default InlineUnitChat
