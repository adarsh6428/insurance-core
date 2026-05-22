/**
 * ChatMessage - Message bubble with sources, feedback, long-message collapse, copy
 */
import React, { useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    ThumbsUp,
    ThumbsDown,
    BookOpen,
    CheckCircle,
    ChevronDown,
    ChevronUp,
    ExternalLink,
} from 'lucide-react'
import { clsx } from 'clsx'
import { Button } from '@/components/ui/Button'
import type { ChatMessage as ChatMessageType } from '@/modules/knowledgebot/types'
import {
    AnimatedMessage,
    MessageActions,
} from '@/modules/knowledgebot/components'

const COLLAPSE_THRESHOLD = 500 // characters

/** Thinking dots — infinite staggered bounce until data arrives */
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

interface ChatMessageProps {
    message: ChatMessageType
    onFeedback: (messageId: string, isHelpful: boolean) => void
    onSourceClick?: (knowledgeunitid: number) => void
    isStreaming?: boolean
}

export const ChatMessage: React.FC<ChatMessageProps> = React.memo(
    ({ message, onFeedback, onSourceClick, isStreaming }) => {
        const { t } = useTranslation()
        const isUser = message.role === 'user'
        const isWelcome = message.id === 'welcome'
        const [expanded, setExpanded] = useState(false)
        const [animationDone, setAnimationDone] = useState(!isStreaming)

        const isLong = message.content.length > COLLAPSE_THRESHOLD
        const displayContent =
            isLong && !expanded
                ? message.content.slice(0, COLLAPSE_THRESHOLD) + '...'
                : message.content

        const handleAnimationComplete = useCallback(
            () => setAnimationDone(true),
            []
        )

        // Show thinking state when streaming and no content yet
        const isThinking = isStreaming && !message.content?.trim()

        return (
            <div
                className={clsx(
                    'group flex',
                    isUser ? 'justify-end' : 'justify-start'
                )}
            >
                <div
                    className={clsx(
                        'relative max-w-[80%] rounded-2xl px-4 py-3',
                        isUser
                            ? 'bg-linear-to-br from-violet-500 to-purple-600 text-white rounded-br-md shadow-lg shadow-violet-500/20'
                            : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-md border border-slate-200 dark:border-slate-700 shadow-xs'
                    )}
                >
                    {isUser ? (
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">
                            {displayContent}
                        </p>
                    ) : (
                        <>
                            {/* Thinking dots — separate sibling, never replaces AnimatedMessage */}
                            {isThinking && (
                                <div className="flex items-center gap-2.5 py-1">
                                    <ThinkingDots />
                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {t(
                                            'knowledgehub.chat.thinking',
                                            'Thinking...'
                                        )}
                                    </span>
                                </div>
                            )}
                            {/* Always mounted for assistant messages — keeps isLiveRef stable (same as InlineUnitChat) */}
                            <AnimatedMessage
                                content={isThinking ? '' : displayContent}
                                isStreaming={isStreaming}
                                animate={true}
                                className={clsx(
                                    'text-sm whitespace-pre-wrap leading-relaxed',
                                    isThinking && 'hidden'
                                )}
                                onAnimationComplete={handleAnimationComplete}
                            />
                        </>
                    )}

                    {/* Show more/less toggle for long messages (after animation completes) */}
                    {isLong && animationDone && !isStreaming && (
                        <Button
                            variant="link"
                            size="xs"
                            onClick={() => setExpanded(!expanded)}
                            icon={expanded ? <ChevronUp /> : <ChevronDown />}
                            className={clsx(
                                'mt-1.5 p-0!',
                                isUser
                                    ? 'text-white/70 hover:text-white'
                                    : 'text-violet-500 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300'
                            )}
                        >
                            {expanded
                                ? t('common.showLess', 'Show less')
                                : t('common.showMore', 'Show more')}
                        </Button>
                    )}

                    {/* Source reference cards — visual relevance bar + click-to-preview */}
                    {message.sources && message.sources.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200/40 dark:border-slate-600/40">
                            <div className="flex items-center gap-1.5 mb-2">
                                <BookOpen className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    {t('knowledgehub.chat.sources', 'Sources')}{' '}
                                    ({message.sources.length})
                                </span>
                            </div>
                            <div className="space-y-1.5">
                                {message.sources.map((source, idx) => {
                                    const pct =
                                        source.similarity !== undefined
                                            ? Math.round(
                                                  source.similarity * 100
                                              )
                                            : null
                                    const barColor =
                                        pct !== null && pct >= 85
                                            ? 'bg-emerald-500'
                                            : pct !== null && pct >= 70
                                              ? 'bg-violet-500'
                                              : 'bg-amber-500'
                                    return (
                                        <div
                                            key={idx}
                                            className={clsx(
                                                'group/src flex items-start gap-2.5 px-3 py-2 rounded-lg border transition-all duration-200',
                                                'bg-slate-50 dark:bg-slate-700/40 border-slate-200/60 dark:border-slate-600/40',
                                                onSourceClick &&
                                                    'cursor-pointer hover:bg-violet-50 dark:hover:bg-violet-900/20 hover:border-violet-300 dark:hover:border-violet-600 hover:shadow-xs'
                                            )}
                                            onClick={() =>
                                                onSourceClick?.(
                                                    source.knowledgeunitid
                                                )
                                            }
                                            role={
                                                onSourceClick
                                                    ? 'button'
                                                    : undefined
                                            }
                                            tabIndex={
                                                onSourceClick ? 0 : undefined
                                            }
                                        >
                                            <span className="flex items-center justify-center w-5 h-5 rounded-md text-2xs font-bold bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5">
                                                {idx + 1}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate group-hover/src:text-violet-700 dark:group-hover/src:text-violet-300 transition-colors">
                                                    {source.title}
                                                </p>
                                                {pct !== null && (
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <div className="flex-1 h-1 rounded-full bg-slate-200 dark:bg-slate-600 overflow-hidden">
                                                            <div
                                                                className={clsx(
                                                                    'h-full rounded-full origin-left animate-fill-bar',
                                                                    barColor
                                                                )}
                                                                style={{
                                                                    width: `${pct}%`,
                                                                    animationDelay: `${idx * 100}ms`,
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="text-2xs font-medium text-slate-500 dark:text-slate-400 tabular-nums w-8 text-right">
                                                            {pct}%
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            {onSourceClick && (
                                                <ExternalLink className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5 opacity-0 group-hover/src:opacity-100 transition-opacity" />
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {/* Action bar — feedback + listen + copy (only for assistant messages with content) */}
                    {!isUser &&
                        !isWelcome &&
                        message.content.trim() &&
                        !isStreaming && (
                            <div className="mt-2.5 pt-2 border-t border-slate-200/40 dark:border-slate-600/40 flex items-center justify-between gap-2">
                                {/* Feedback */}
                                <div>
                                    {message.feedbackSubmitted ? (
                                        <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                                            <CheckCircle className="w-3.5 h-3.5" />
                                            {t(
                                                'knowledgehub.chat.feedbackThanks',
                                                'Thanks for your feedback!'
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() =>
                                                    onFeedback(message.id, true)
                                                }
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-full transition-colors"
                                            >
                                                <ThumbsUp className="w-3.5 h-3.5" />
                                                {t(
                                                    'knowledgehub.chat.helpful',
                                                    'Helpful'
                                                )}
                                            </button>
                                            <button
                                                onClick={() =>
                                                    onFeedback(
                                                        message.id,
                                                        false
                                                    )
                                                }
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-red-100 dark:hover:bg-red-900/30 hover:text-red-600 dark:hover:text-red-400 rounded-full transition-colors"
                                            >
                                                <ThumbsDown className="w-3.5 h-3.5" />
                                                {t(
                                                    'knowledgehub.chat.notHelpful',
                                                    'Not helpful'
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <MessageActions content={message.content} />
                            </div>
                        )}

                    {/* Copy + Listen for user messages (hover only) */}
                    {isUser && message.content.trim() && (
                        <div className="absolute bottom-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MessageActions content={message.content} compact />
                        </div>
                    )}

                    {/* Timestamp */}
                    <p
                        className={clsx(
                            'text-2xs mt-1.5',
                            isUser
                                ? 'text-white/60'
                                : 'text-slate-400 dark:text-slate-500'
                        )}
                    >
                        {new Date(message.timestamp).toLocaleTimeString(
                            'en-IN',
                            { hour: '2-digit', minute: '2-digit' }
                        )}
                    </p>
                </div>
            </div>
        )
    },
    (prevProps, nextProps) => {
        // During streaming, only content changes — skip expensive comparisons for sources/feedback/callbacks
        if (nextProps.isStreaming && prevProps.isStreaming) {
            return prevProps.message.content === nextProps.message.content
        }
        // Full comparison for non-streaming messages
        return (
            prevProps.message.id === nextProps.message.id &&
            prevProps.message.content === nextProps.message.content &&
            prevProps.message.feedbackSubmitted ===
                nextProps.message.feedbackSubmitted &&
            prevProps.message.sources?.length ===
                nextProps.message.sources?.length &&
            prevProps.isStreaming === nextProps.isStreaming &&
            prevProps.onFeedback === nextProps.onFeedback &&
            prevProps.onSourceClick === nextProps.onSourceClick
        )
    }
)

ChatMessage.displayName = 'ChatMessage'

export default ChatMessage
