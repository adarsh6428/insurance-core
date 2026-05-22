import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import type { ChatMessage } from '../../types'

// ─── Public types (re-exported from useChat.ts for backward compat) ──────────

export interface ChatSession {
    id: string
    title: string
    createdAt: string
    lastMessageAt: string
    messageCount: number
    /** Source scope (e.g., 'chat', 'workspace', 'widget', 'unit_123') */
    scope?: string
}

export interface UseChatOptions {
    /** Scope key to isolate sessions (e.g., 'workspace', 'widget', `unit_${unitId}`).
     *  When provided, all sessionStorage keys are namespaced so each scope
     *  has its own independent session pool and message history. */
    scopeKey?: string
    /** When true, sessions from ALL registered scopes are aggregated.
     *  Used by Chat Assistant to show a unified sidebar.
     *  switchSession/deleteSession resolve the correct scope automatically. */
    aggregateScopes?: boolean
}

// ─── Internal types (not exported to consumers) ──────────────────────────────

export interface UseChatSessionsReturn {
    sessionId: string
    sessions: ChatSession[]
    messages: ChatMessage[]
    setMessages: Dispatch<SetStateAction<ChatMessage[]>>
    setSessionId: Dispatch<SetStateAction<string>>
    sessionIdRef: MutableRefObject<string>
    messagesRef: MutableRefObject<ChatMessage[]>
    sessionsRef: MutableRefObject<ChatSession[]>
    activeScopeRef: MutableRefObject<string>
    createNewSession: () => void
    switchSession: (sessionId: string) => void
    deleteSession: (sessionId: string) => void
    deleteAllSessions: () => void
    deleteMultipleSessions: (sessionIds: string[]) => void
    persistSessionUpdate: (updatedSessions: ChatSession[]) => void
}

export interface UseChatFeedbackReturn {
    handleFeedback: (messageId: string, isHelpful: boolean) => void
}

export interface UseChatSuggestionsReturn {
    suggestions: string[]
    followUpSuggestions: string[]
    isLoadingSuggestions: boolean
    loadSuggestions: (category?: string) => Promise<void>
    clearSuggestions: () => void
    setFollowUpSuggestions: Dispatch<SetStateAction<string[]>>
}
