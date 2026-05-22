/**
 * ChatSidebar - Session history list with "New Chat" button
 * Features: Active session pulse indicator, hover actions, relative timestamps,
 *           multi-select mode, clear all, bulk delete
 */
import React, { useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Plus,
    MessageCircle,
    Trash2,
    Sparkles,
    CheckSquare,
    Square,
    X,
} from 'lucide-react'
import { clsx } from 'clsx'
import { Button } from '@/components/ui/Button'
import type { ChatSession } from '@/modules/knowledgebot/hooks/useChat'
import { formatRelativeTime } from '@/modules/knowledgebot/utils/formatting'

/** Map scope keys to readable labels */
function getScopeLabel(scope?: string): string | null {
    if (!scope || scope === 'chat') return null
    if (scope === 'workspace') return 'Workspace'
    if (scope === 'widget') return 'Widget'
    if (scope.startsWith('unit_')) return `Unit`
    return scope
}

interface ChatSidebarProps {
    sessions: ChatSession[]
    activeSessionId: string
    onNewChat: () => void
    onSelectSession: (sessionId: string) => void
    onDeleteSession: (sessionId: string) => void
    onClearAll: () => void
    onDeleteMultiple: (sessionIds: string[]) => void
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
    sessions,
    activeSessionId,
    onNewChat,
    onSelectSession,
    onDeleteSession,
    onClearAll,
    onDeleteMultiple,
}) => {
    const { t } = useTranslation()
    const [isSelectionMode, setIsSelectionMode] = useState(false)
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

    const toggleSelectionMode = useCallback(() => {
        setIsSelectionMode((prev) => {
            if (prev) setSelectedIds(new Set())
            return !prev
        })
    }, [])

    const toggleSelectAll = useCallback(() => {
        setSelectedIds((prev) => {
            if (prev.size === sessions.length) return new Set()
            return new Set(sessions.map((s) => s.id))
        })
    }, [sessions])

    const toggleSession = useCallback((id: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    const handleDeleteSelected = useCallback(() => {
        if (selectedIds.size === 0) return
        onDeleteMultiple(Array.from(selectedIds))
        setSelectedIds(new Set())
        setIsSelectionMode(false)
    }, [selectedIds, onDeleteMultiple])

    const handleCancelSelection = useCallback(() => {
        setSelectedIds(new Set())
        setIsSelectionMode(false)
    }, [])

    const allSelected =
        sessions.length > 0 && selectedIds.size === sessions.length

    return (
        <div className="flex flex-col h-full">
            {/* Header with New Chat Button */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-linear-to-b from-slate-50 to-transparent dark:from-slate-800/50 dark:to-transparent">
                <Button
                    variant="primary"
                    fullWidth
                    onClick={onNewChat}
                    icon={<Plus className="w-4 h-4" />}
                    className="bg-linear-to-r! from-violet-600! to-purple-600! hover:from-violet-700! hover:to-purple-700! shadow-md shadow-violet-500/20"
                >
                    {t('knowledgehub.chat.newChat', 'New Chat')}
                </Button>
                <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                        {sessions.length > 0
                            ? t(
                                  'knowledgehub.chat.sessionCount',
                                  '{{count}} conversations',
                                  { count: sessions.length }
                              )
                            : t(
                                  'knowledgehub.chat.readyToChat',
                                  'Ready to chat'
                              )}
                    </p>
                    {sessions.length > 0 && (
                        <div className="flex items-center gap-1">
                            {!isSelectionMode && (
                                <button
                                    onClick={toggleSelectionMode}
                                    className="p-1 text-slate-400 hover:text-violet-500 dark:text-slate-500 dark:hover:text-violet-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                                    aria-label={t(
                                        'knowledgehub.chat.selectMode',
                                        'Select sessions'
                                    )}
                                    title={t(
                                        'knowledgehub.chat.selectMode',
                                        'Select sessions'
                                    )}
                                >
                                    <CheckSquare className="w-3.5 h-3.5" />
                                </button>
                            )}
                            {!isSelectionMode && (
                                <button
                                    onClick={onClearAll}
                                    className="p-1 text-slate-400 hover:text-red-500 dark:text-slate-500 dark:hover:text-red-400 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                                    aria-label={t(
                                        'knowledgehub.chat.clearAll',
                                        'Clear all'
                                    )}
                                    title={t(
                                        'knowledgehub.chat.clearAll',
                                        'Clear all'
                                    )}
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Selection mode toolbar */}
            {isSelectionMode && (
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-violet-50 dark:bg-violet-900/20 flex items-center gap-2">
                    <button
                        onClick={toggleSelectAll}
                        className="flex items-center gap-1.5 text-xs font-medium text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors"
                    >
                        {allSelected ? (
                            <CheckSquare className="w-3.5 h-3.5" />
                        ) : (
                            <Square className="w-3.5 h-3.5" />
                        )}
                        {allSelected
                            ? t('knowledgehub.chat.deselectAll', 'Deselect all')
                            : t('knowledgehub.chat.selectAll', 'Select all')}
                    </button>
                    <div className="flex-1" />
                    {selectedIds.size > 0 && (
                        <button
                            onClick={handleDeleteSelected}
                            className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/60 rounded-md transition-colors"
                        >
                            <Trash2 className="w-3 h-3" />
                            {t(
                                'knowledgehub.chat.deleteSelected',
                                'Delete ({{count}})',
                                { count: selectedIds.size }
                            )}
                        </button>
                    )}
                    <button
                        onClick={handleCancelSelection}
                        className="p-1 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                        aria-label={t('common.cancel', 'Cancel')}
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Session List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                {sessions.length === 0 ? (
                    <div className="p-6 text-center">
                        <div className="w-10 h-10 mx-auto mb-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                            {t(
                                'knowledgehub.chat.noSessions',
                                'No chat sessions yet'
                            )}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            {t(
                                'knowledgehub.chat.startConversation',
                                'Start a new conversation'
                            )}
                        </p>
                    </div>
                ) : (
                    sessions.map((session) => {
                        const isActive = session.id === activeSessionId
                        const isSelected = selectedIds.has(session.id)
                        return (
                            <div
                                key={session.id}
                                className={clsx(
                                    'group relative flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200',
                                    isSelectionMode && isSelected
                                        ? 'bg-violet-50 dark:bg-violet-900/20 border border-violet-200/60 dark:border-violet-700/50'
                                        : isActive
                                          ? 'bg-linear-to-r from-violet-50 to-purple-50 dark:from-violet-900/30 dark:to-purple-900/20 border border-violet-200/60 dark:border-violet-700/50 shadow-xs'
                                          : 'hover:bg-slate-50 dark:hover:bg-slate-700/50 border border-transparent'
                                )}
                                onClick={() =>
                                    isSelectionMode
                                        ? toggleSession(session.id)
                                        : onSelectSession(session.id)
                                }
                            >
                                {/* Selection checkbox */}
                                {isSelectionMode && (
                                    <div className="shrink-0">
                                        {isSelected ? (
                                            <CheckSquare className="w-4 h-4 text-violet-500 dark:text-violet-400" />
                                        ) : (
                                            <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                                        )}
                                    </div>
                                )}
                                {/* Active session pulse indicator */}
                                {!isSelectionMode && isActive && (
                                    <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500" />
                                    </span>
                                )}
                                <div
                                    className={clsx(
                                        'p-1.5 rounded-lg shrink-0 transition-colors',
                                        isActive
                                            ? 'bg-violet-100 dark:bg-violet-800/40'
                                            : 'bg-slate-100 dark:bg-slate-700/50 group-hover:bg-slate-200 dark:group-hover:bg-slate-600/50'
                                    )}
                                >
                                    <MessageCircle
                                        className={clsx(
                                            'w-3.5 h-3.5',
                                            isActive
                                                ? 'text-violet-600 dark:text-violet-400'
                                                : 'text-slate-400 dark:text-slate-500'
                                        )}
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <p
                                            className={clsx(
                                                'text-sm truncate',
                                                isActive
                                                    ? 'font-medium text-violet-700 dark:text-violet-300'
                                                    : 'text-slate-700 dark:text-slate-300'
                                            )}
                                        >
                                            {session.title}
                                        </p>
                                        {getScopeLabel(session.scope) && (
                                            <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 font-medium">
                                                {getScopeLabel(session.scope)}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-400 dark:text-slate-500">
                                        {formatRelativeTime(
                                            session.lastMessageAt
                                        )}
                                    </p>
                                </div>
                                {!isSelectionMode && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            onDeleteSession(session.id)
                                        }}
                                        className="p-1.5 text-slate-400 hover:text-red-500 dark:text-slate-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-all duration-200 opacity-0 group-hover:opacity-100"
                                        aria-label={t(
                                            'common.delete',
                                            'Delete'
                                        )}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    )
}

export default ChatSidebar
