import {
    File,
    Image as ImageIcon,
    Loader2,
    Paperclip,
    Send,
    X,
    MessageCircle,
    Inbox,
    User,
} from 'lucide-react'
import { useCommentSection } from './useCommentSection'
import { useLayoutEffect, useRef, useState, useMemo } from 'react'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Button, IconButton } from '@/components/ui/Button'
import type { CommentFilterParam } from '@/types'

type FilterTab = 'all' | 'mine'

interface CommentSectionProps {
    /** Read-only mode - hides the input area for adding new comments */
    readOnly?: boolean
    /** Filter parameters for fetching comments (e.g., { quotationid, proposalid }) */
    filterParam: CommentFilterParam
}

/**
 * Filter Tab Button Component
 * Premium pill-style filter buttons
 */
const FilterTabButton: React.FC<{
    active: boolean
    icon: React.ReactNode
    label: string
    count?: number
    onClick: () => void
}> = ({ active, icon, label, count, onClick }) => (
    <button
        onClick={onClick}
        className={clsx(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-full',
            'text-xs font-medium whitespace-nowrap',
            'transition-all duration-200 active:scale-95',
            active
                ? [
                      'bg-linear-to-r from-primary-500 to-primary-600',
                      'text-white shadow-md shadow-primary-500-25',
                  ]
                : [
                      'bg-white/80 dark:bg-slate-800/80',
                      'text-slate-600 dark:text-slate-400',
                      'border border-slate-200/60 dark:border-slate-700/50',
                      'hover:border-primary-300-60 dark:hover:border-slate-500',
                      'hover:text-primary-600 dark:hover:text-primary-400',
                  ]
        )}
    >
        {icon}
        <span>{label}</span>
        {typeof count === 'number' && count > 0 && (
            <span
                className={clsx(
                    'min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center',
                    active
                        ? 'bg-white/25 text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                )}
            >
                {count > 99 ? '99+' : count}
            </span>
        )}
    </button>
)

/**
 * Premium Date Separator Component
 * Elegant horizontal line with centered date badge
 */
const DateSeparator: React.FC<{ date: string }> = ({ date }) => (
    <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-linear-to-r from-transparent via-slate-200 to-transparent dark:via-slate-700" />
        <span
            className={clsx(
                'text-[10px] font-semibold uppercase tracking-wider',
                'text-slate-400 dark:text-slate-500',
                'px-2.5 py-1 rounded-full',
                'bg-slate-100/80 dark:bg-slate-800/80',
                'border border-slate-200/50 dark:border-slate-700/50',
                'backdrop-blur-xs'
            )}
        >
            {date}
        </span>
        <div className="flex-1 h-px bg-linear-to-r from-transparent via-slate-200 to-transparent dark:via-slate-700" />
    </div>
)

/**
 * Avatar Component with subtle ring effect
 */
const Avatar: React.FC<{ initials: string; isOwn: boolean }> = ({
    initials,
    isOwn,
}) => (
    <div className="relative shrink-0">
        {/* Subtle glow ring */}
        <div
            className={clsx(
                'absolute -inset-0.5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-xs',
                isOwn
                    ? 'bg-secondary-400-30 dark:bg-slate-600/50'
                    : 'bg-primary-400-30 dark:bg-slate-600/50'
            )}
        />
        <div
            className={clsx(
                'relative w-8 h-8 rounded-xl flex items-center justify-center',
                'text-[11px] font-bold tracking-tight',
                'shadow-xs transition-transform duration-200 group-hover:scale-105',
                'ring-2',
                isOwn
                    ? [
                          'bg-linear-to-br from-secondary-400 via-secondary-500 to-secondary-600',
                          'dark:from-secondary-500 dark:via-secondary-400 dark:to-secondary-500',
                          'text-white',
                          'ring-secondary-200-50 dark:ring-slate-600',
                      ]
                    : [
                          'bg-linear-to-br from-primary-400 via-primary-500 to-primary-600',
                          'dark:from-primary-500 dark:via-primary-400 dark:to-primary-500',
                          'text-white',
                          'ring-primary-200-50 dark:ring-slate-600',
                      ]
            )}
        >
            {initials}
        </div>
    </div>
)

const CommentSection = ({
    readOnly = false,
    filterParam,
}: CommentSectionProps) => {
    const { t } = useTranslation()
    const [isInputFocused, setIsInputFocused] = useState(false)
    const [activeFilter, setActiveFilter] = useState<FilterTab>('all')
    const {
        data,
        error,
        isError,
        isLoading,
        commentText,
        commentAttachment,
        formatDate,
        formatTime,
        getFileType,
        setCommentText,
        handleKeyPress,
        handleSaveComment,
        setCommentAttachment,
        userId,
    } = useCommentSection({ filterParam })

    const allComments = data ?? []
    const scrollContainerRef = useRef<HTMLDivElement>(null)

    // Filter comments based on active tab
    const filteredComments = useMemo(() => {
        if (activeFilter === 'mine') {
            return allComments.filter((comment) => comment.createdby === userId)
        }
        return allComments
    }, [allComments, activeFilter, userId])

    // Calculate counts for tabs
    const mineCount = useMemo(() => {
        return allComments.filter((comment) => comment.createdby === userId)
            .length
    }, [allComments, userId])

    useLayoutEffect(() => {
        if (scrollContainerRef.current && filteredComments.length > 0) {
            scrollContainerRef.current.scrollTop =
                scrollContainerRef.current.scrollHeight
        }
    }, [filteredComments.length])

    // Loading state - elegant spinner
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-full py-12 bg-linear-to-b from-slate-50/50 to-white dark:from-slate-900/50 dark:to-slate-900">
                <div className="relative">
                    <div className="absolute inset-0 rounded-full bg-primary-400-20 dark:bg-slate-700/50 blur-xl animate-pulse" />
                    <Loader2 className="relative w-8 h-8 animate-spin text-primary-500 dark:text-primary-400" />
                </div>
                <p className="mt-4 text-xs font-medium text-slate-400 dark:text-slate-500 tracking-wide">
                    {t('comments.loadingConversation')}
                </p>
            </div>
        )
    }

    // Error state - refined
    if (isError) {
        toast.error(t('errors.somethingWentWrong'))
        return (
            <div className="flex flex-col items-center justify-center h-full py-12 px-6 bg-linear-to-b from-slate-50/50 to-white dark:from-slate-900/50 dark:to-slate-900">
                <div
                    className={clsx(
                        'w-14 h-14 rounded-2xl flex items-center justify-center mb-4',
                        'bg-linear-to-br from-rose-50 to-rose-100/50 dark:from-rose-900/30 dark:to-rose-900/10',
                        'border border-rose-200/50 dark:border-rose-800/30',
                        'shadow-lg shadow-rose-500/5'
                    )}
                >
                    <X className="w-6 h-6 text-rose-500 dark:text-rose-400" />
                </div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 text-center">
                    {t('comments.unableToLoadComments')}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5 text-center max-w-[200px]">
                    {error?.message || t('errors.tryAgainLater')}
                </p>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full bg-linear-to-b from-slate-50/30 to-white dark:from-slate-900/50 dark:to-slate-900">
            {/* Filter Tabs Bar */}
            <div
                className={clsx(
                    'shrink-0 px-4 py-3',
                    'bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs',
                    'border-b border-slate-100 dark:border-slate-800'
                )}
            >
                <div className="flex items-center gap-2">
                    <FilterTabButton
                        active={activeFilter === 'all'}
                        icon={<Inbox className="w-3.5 h-3.5" />}
                        label={t('comments.all', 'All')}
                        count={allComments.length}
                        onClick={() => setActiveFilter('all')}
                    />
                    <FilterTabButton
                        active={activeFilter === 'mine'}
                        icon={<User className="w-3.5 h-3.5" />}
                        label={t('comments.mine', 'Mine')}
                        count={mineCount}
                        onClick={() => setActiveFilter('mine')}
                    />
                </div>
            </div>

            {/* Scrollable Messages Area */}
            <div
                ref={scrollContainerRef}
                className={clsx(
                    'flex-1 overflow-y-auto px-4 py-4',
                    'scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700',
                    readOnly ? 'pb-4' : 'pb-24'
                )}
            >
                <div className="space-y-1">
                    {filteredComments.length > 0 ? (
                        filteredComments.map((comment, index) => {
                            const showDate =
                                index === 0 ||
                                formatDate(comment.createdon) !==
                                    formatDate(
                                        filteredComments[index - 1].createdon
                                    )
                            const isOwnComment = comment.createdby === userId

                            return (
                                <div
                                    key={comment.id}
                                    className="animate-fade-in"
                                    style={{
                                        animationDelay: `${Math.min(index * 30, 300)}ms`,
                                    }}
                                >
                                    {/* Date Separator - Premium */}
                                    {showDate && (
                                        <DateSeparator
                                            date={formatDate(comment.createdon)}
                                        />
                                    )}

                                    {/* Comment Row */}
                                    <div
                                        className={clsx(
                                            'flex items-start gap-3 group py-1.5',
                                            isOwnComment && 'flex-row-reverse'
                                        )}
                                    >
                                        {/* Avatar */}
                                        <Avatar
                                            initials={comment.createdby
                                                .slice(0, 2)
                                                .toUpperCase()}
                                            isOwn={isOwnComment}
                                        />

                                        {/* Message Content */}
                                        <div
                                            className={clsx(
                                                'flex-1 min-w-0 max-w-[85%]',
                                                isOwnComment &&
                                                    'flex flex-col items-end'
                                            )}
                                        >
                                            {/* Header row */}
                                            <div
                                                className={clsx(
                                                    'flex items-baseline gap-2 mb-1',
                                                    isOwnComment &&
                                                        'flex-row-reverse'
                                                )}
                                            >
                                                <span className="font-semibold text-slate-700 dark:text-slate-200 text-xs">
                                                    {isOwnComment
                                                        ? t(
                                                              'comments.you',
                                                              'You'
                                                          )
                                                        : comment.createdby}
                                                </span>
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                                                    {formatTime(
                                                        comment.createdon
                                                    )}
                                                </span>
                                            </div>

                                            {/* Message Bubble - Refined */}
                                            <div
                                                className={clsx(
                                                    'relative px-3 py-1.5',
                                                    'transition-all duration-200 ease-out',
                                                    isOwnComment
                                                        ? [
                                                              'bg-linear-to-br from-primary-50 to-primary-100-50',
                                                              'dark:from-slate-700 dark:to-slate-800',
                                                              'border border-primary-200-40 dark:border-slate-600',
                                                              'rounded-2xl rounded-tr-sm',
                                                              'shadow-xs shadow-primary-500-5',
                                                              'group-hover:shadow-md group-hover:shadow-primary-500-10',
                                                              'group-hover:border-primary-300-50 dark:group-hover:border-slate-500',
                                                          ]
                                                        : [
                                                              'bg-white dark:bg-slate-800/80',
                                                              'border border-slate-200/60 dark:border-slate-700/50',
                                                              'rounded-2xl rounded-tl-sm',
                                                              'shadow-xs shadow-slate-900/5 dark:shadow-black/10',
                                                              'group-hover:shadow-md group-hover:shadow-slate-900/10',
                                                              'group-hover:border-slate-300/60 dark:group-hover:border-slate-600/50',
                                                          ]
                                                )}
                                            >
                                                <p
                                                    className={clsx(
                                                        'text-[13px] leading-relaxed break-words',
                                                        isOwnComment
                                                            ? 'text-primary-900 dark:text-primary-100'
                                                            : 'text-slate-700 dark:text-slate-200'
                                                    )}
                                                >
                                                    {comment.comments}
                                                </p>
                                            </div>

                                            {/* File Attachments - Premium */}
                                            {comment.lstdocument &&
                                                comment.lstdocument.length >
                                                    0 && (
                                                    <div
                                                        className={clsx(
                                                            'mt-2 space-y-1.5',
                                                            isOwnComment &&
                                                                'flex flex-col items-end'
                                                        )}
                                                    >
                                                        {comment.lstdocument.map(
                                                            (doc, docIndex) => {
                                                                const fileType =
                                                                    getFileType(
                                                                        doc.docname
                                                                    )
                                                                const isImage =
                                                                    fileType ===
                                                                    'image'

                                                                return (
                                                                    <a
                                                                        key={
                                                                            docIndex
                                                                        }
                                                                        href={
                                                                            doc.docfile
                                                                        }
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className={clsx(
                                                                            'flex items-center gap-2.5 rounded-xl px-3 py-2 max-w-[220px]',
                                                                            'border transition-all duration-200',
                                                                            'hover:scale-[1.02] active:scale-[0.98]',
                                                                            isImage
                                                                                ? [
                                                                                      'bg-linear-to-r from-secondary-50 to-amber-50/50',
                                                                                      'dark:from-slate-700 dark:to-slate-800',
                                                                                      'border-secondary-200-50 dark:border-slate-600',
                                                                                      'hover:border-secondary-300 dark:hover:border-slate-500',
                                                                                      'hover:shadow-md hover:shadow-secondary-500-10',
                                                                                  ]
                                                                                : [
                                                                                      'bg-linear-to-r from-slate-50 to-slate-100/50',
                                                                                      'dark:from-slate-800 dark:to-slate-700',
                                                                                      'border-slate-200/60 dark:border-slate-600',
                                                                                      'hover:border-primary-300 dark:hover:border-slate-500',
                                                                                      'hover:shadow-md hover:shadow-primary-500-10',
                                                                                  ]
                                                                        )}
                                                                    >
                                                                        <div
                                                                            className={clsx(
                                                                                'w-7 h-7 rounded-lg flex items-center justify-center shrink-0',
                                                                                isImage
                                                                                    ? 'bg-secondary-100 dark:bg-slate-700'
                                                                                    : 'bg-primary-100 dark:bg-slate-700'
                                                                            )}
                                                                        >
                                                                            {isImage ? (
                                                                                <ImageIcon className="w-3.5 h-3.5 text-secondary-600 dark:text-secondary-400" />
                                                                            ) : (
                                                                                <File className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                                                                            )}
                                                                        </div>
                                                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                                                                            {
                                                                                doc.docname
                                                                            }
                                                                        </span>
                                                                    </a>
                                                                )
                                                            }
                                                        )}
                                                    </div>
                                                )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })
                    ) : (
                        /* Empty State - Premium */
                        <div className="flex flex-col items-center justify-center h-full min-h-[300px] py-12">
                            {/* Animated icon container */}
                            <div className="relative mb-5">
                                <div className="absolute inset-0 rounded-3xl bg-linear-to-br from-primary-400-20 to-secondary-400-20 dark:from-slate-700/50 dark:to-slate-700/50 blur-2xl animate-pulse" />
                                <div
                                    className={clsx(
                                        'relative w-16 h-16 rounded-2xl flex items-center justify-center',
                                        'bg-linear-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-800/50',
                                        'border border-slate-200/60 dark:border-slate-700/50',
                                        'shadow-lg shadow-slate-900/5 dark:shadow-black/20'
                                    )}
                                >
                                    {activeFilter === 'mine' ? (
                                        <User
                                            className="w-7 h-7 text-slate-400 dark:text-slate-500"
                                            strokeWidth={1.5}
                                        />
                                    ) : (
                                        <MessageCircle
                                            className="w-7 h-7 text-slate-400 dark:text-slate-500"
                                            strokeWidth={1.5}
                                        />
                                    )}
                                </div>
                            </div>
                            <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200">
                                {activeFilter === 'mine'
                                    ? t(
                                          'comments.noYourMessages',
                                          'No messages from you'
                                      )
                                    : t(
                                          'comments.noMessagesYet',
                                          'No messages yet'
                                      )}
                            </h3>
                            <p className="text-sm text-slate-400 dark:text-slate-500 mt-1.5 text-center max-w-[220px] leading-relaxed">
                                {activeFilter === 'mine'
                                    ? t(
                                          'comments.sendFirstMessage',
                                          'Send a message to start the conversation'
                                      )
                                    : t(
                                          'comments.startConversation',
                                          'Be the first to start the conversation'
                                      )}
                            </p>
                            {activeFilter !== 'all' &&
                                allComments.length > 0 && (
                                    <Button
                                        variant="outline"
                                        size="xs"
                                        onClick={() => setActiveFilter('all')}
                                        className={clsx(
                                            'mt-4 rounded-full',
                                            'bg-primary-50 dark:bg-slate-700',
                                            'text-primary-600 dark:text-primary-400',
                                            'border-primary-200-50 dark:border-slate-600',
                                            'hover:bg-primary-100 dark:hover:bg-slate-600'
                                        )}
                                    >
                                        {t(
                                            'comments.viewAllMessages',
                                            'View all messages'
                                        )}
                                    </Button>
                                )}
                        </div>
                    )}
                </div>
            </div>

            {/* Input Area - Premium Fixed Bottom */}
            {!readOnly && (
                <div
                    className={clsx(
                        'absolute bottom-0 left-0 right-0',
                        'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md',
                        'border-t border-slate-200/80 dark:border-slate-700/60',
                        'px-4 py-3',
                        'transition-all duration-300',
                        isInputFocused &&
                            'shadow-lg shadow-slate-900/5 dark:shadow-black/20'
                    )}
                >
                    {/* Attachment Preview - Premium */}
                    {commentAttachment && (
                        <div
                            className={clsx(
                                'mb-3 flex items-center gap-3',
                                'bg-linear-to-r from-primary-50 to-primary-100-50',
                                'dark:from-slate-700 dark:to-slate-800',
                                'border border-primary-200-50 dark:border-slate-600',
                                'rounded-xl px-3 py-2.5',
                                'animate-fade-in'
                            )}
                        >
                            <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                <File className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                            </div>
                            <span className="text-sm font-medium text-primary-700 dark:text-primary-300 truncate flex-1">
                                {commentAttachment.name}
                            </span>
                            <IconButton
                                variant="ghost"
                                size="xs"
                                onClick={() => setCommentAttachment(null)}
                                className={clsx(
                                    'shrink-0 w-7 h-7 rounded-lg',
                                    'text-primary-500 dark:text-primary-400',
                                    'hover:bg-primary-200 dark:hover:bg-slate-600'
                                )}
                                aria-label={t('comments.removeFile')}
                                title={t('comments.removeFile')}
                                icon={<X className="w-4 h-4" />}
                            />
                        </div>
                    )}

                    {/* Input Row - Premium */}
                    <div
                        className={clsx(
                            'flex items-center gap-2',
                            'p-1.5 rounded-2xl',
                            'bg-slate-100/80 dark:bg-slate-800/60',
                            'border border-slate-200/60 dark:border-slate-700/40',
                            'transition-all duration-200',
                            isInputFocused &&
                                'border-slate-300 dark:border-slate-600'
                        )}
                    >
                        {/* Attachment Button */}
                        <label
                            htmlFor="comment-file-upload"
                            className={clsx(
                                'relative flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer',
                                'transition-all duration-200 active:scale-95 shrink-0',
                                'bg-transparent',
                                commentAttachment
                                    ? 'text-primary-600 dark:text-primary-400'
                                    : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                            )}
                            title={t('comments.attachFile')}
                        >
                            <Paperclip className="w-4 h-4" />
                            {/* Active indicator dot */}
                            {commentAttachment && (
                                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-primary-500 ring-2 ring-white dark:ring-slate-800" />
                            )}
                        </label>
                        <input
                            id="comment-file-upload"
                            type="file"
                            className="hidden"
                            accept="*/*"
                            onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) {
                                    setCommentAttachment(file)
                                }
                            }}
                        />

                        {/* Text Input */}
                        <input
                            type="text"
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            onKeyPress={handleKeyPress}
                            onFocus={() => setIsInputFocused(true)}
                            onBlur={() => setIsInputFocused(false)}
                            placeholder={t('comments.typeMessage')}
                            className={clsx(
                                'flex-1 h-8 px-2 bg-transparent',
                                'text-sm text-slate-700 dark:text-slate-200',
                                'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                                'border-none! outline-hidden! ring-0! shadow-none!',
                                'focus:border-none! focus:outline-hidden! focus:ring-0! focus:shadow-none!'
                            )}
                        />

                        {/* Send Button - Premium */}
                        <button
                            onClick={handleSaveComment}
                            disabled={!commentText.trim() && !commentAttachment}
                            className={clsx(
                                'flex items-center justify-center w-9 h-9 rounded-xl shrink-0',
                                'transition-all duration-200 active:scale-95',
                                commentText.trim() || commentAttachment
                                    ? [
                                          'bg-linear-to-br from-primary-500 to-primary-600',
                                          'hover:from-primary-600 hover:to-primary-700',
                                          'dark:from-primary-500 dark:to-primary-600',
                                          'text-white shadow-md shadow-primary-500-30',
                                          'hover:shadow-lg hover:shadow-primary-500-40',
                                      ]
                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                            )}
                            title={t('comments.sendMessage')}
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default CommentSection
