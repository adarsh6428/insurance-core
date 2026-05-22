/**
 * useChat - Composer hook for KnowledgeBot chat
 *
 * Wires sub-hooks (sessions, feedback, suggestions) and owns
 * isLoading, isStreaming, chatAbortRef, and the full sendMessage logic.
 *
 * Streams are NOT aborted on unmount — they continue in the background
 * and persist the final response to sessionStorage. The user sees the
 * completed answer when they return to the session.
 *
 * Public API is identical to the original monolith — zero consumer changes.
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { chatService } from '../services/knowledgeBotService'
import type { ChatMessage, ChatResponse } from '../types'
import { TOKEN_FLUSH_INTERVAL_MS, STREAM_TIMEOUT_MS } from './useChat/constants'
import { ChatStorageService } from './useChat/chatStorageService'
import { useChatSessions } from './useChat/useChatSessions'
import { useChatFeedback } from './useChat/useChatFeedback'
import { useChatSuggestions } from './useChat/useChatSuggestions'

// Re-export public types for backward compat
export type { ChatSession, UseChatOptions } from './useChat/types'
import type { UseChatOptions } from './useChat/types'

interface UseChatReturn {
    messages: ChatMessage[]
    isLoading: boolean
    isStreaming: boolean
    isLoadingSuggestions: boolean
    sessionId: string
    sessions: import('./useChat/types').ChatSession[]
    suggestions: string[]
    followUpSuggestions: string[]
    sendMessage: (
        content: string,
        categories?: string[],
        sourceunitids?: number[],
        useStreaming?: boolean
    ) => Promise<void>
    handleFeedback: (messageId: string, isHelpful: boolean) => void
    createNewSession: () => void
    switchSession: (sessionId: string) => void
    deleteSession: (sessionId: string) => void
    deleteAllSessions: () => void
    deleteMultipleSessions: (sessionIds: string[]) => void
    loadSuggestions: (category?: string) => Promise<void>
    clearSuggestions: () => void
}

export function useChat(options?: UseChatOptions): UseChatReturn {
    // ─── Sub-hooks ──────────────────────────────────────────────────────
    const sessionHook = useChatSessions(options)
    const { handleFeedback } = useChatFeedback(
        sessionHook.messagesRef,
        sessionHook.setMessages
    )
    const suggestionsHook = useChatSuggestions(sessionHook.sessionIdRef)

    // ─── Local state (owned by composer) ────────────────────────────────
    const [isLoading, setIsLoading] = useState(false)
    const [isStreaming, setIsStreaming] = useState(false)
    const chatAbortRef = useRef<AbortController | null>(null)

    // Track mount state — streams continue after unmount, persist to storage
    // Must set true in effect body (not just useRef initial) for StrictMode remount
    const mountedRef = useRef(true)
    useEffect(() => {
        mountedRef.current = true
        return () => {
            mountedRef.current = false
        }
    }, [])

    // ─── Orchestration wrappers ─────────────────────────────────────────

    const createNewSession = useCallback(() => {
        suggestionsHook.clearSuggestions()
        suggestionsHook.setFollowUpSuggestions([])
        sessionHook.createNewSession()
    }, [
        suggestionsHook.clearSuggestions,
        suggestionsHook.setFollowUpSuggestions,
        sessionHook.createNewSession,
    ])

    const switchSession = useCallback(
        (targetSessionId: string) => {
            suggestionsHook.clearSuggestions()
            suggestionsHook.setFollowUpSuggestions([])
            sessionHook.switchSession(targetSessionId)
        },
        [
            suggestionsHook.clearSuggestions,
            suggestionsHook.setFollowUpSuggestions,
            sessionHook.switchSession,
        ]
    )

    const deleteAllSessions = useCallback(() => {
        suggestionsHook.clearSuggestions()
        suggestionsHook.setFollowUpSuggestions([])
        sessionHook.deleteAllSessions()
    }, [
        suggestionsHook.clearSuggestions,
        suggestionsHook.setFollowUpSuggestions,
        sessionHook.deleteAllSessions,
    ])

    const deleteMultipleSessions = useCallback(
        (sessionIds: string[]) => {
            suggestionsHook.clearSuggestions()
            suggestionsHook.setFollowUpSuggestions([])
            sessionHook.deleteMultipleSessions(sessionIds)
        },
        [
            suggestionsHook.clearSuggestions,
            suggestionsHook.setFollowUpSuggestions,
            sessionHook.deleteMultipleSessions,
        ]
    )

    // ─── Send message ─────────────────────────────────────────────────────

    const sendMessage = useCallback(
        async (
            content: string,
            categories?: string[],
            sourceunitids?: number[],
            useStreaming: boolean = true
        ) => {
            if (!content.trim() || isLoading || isStreaming) return

            suggestionsHook.clearSuggestions()

            const userMessage: ChatMessage = {
                id: `user_${Date.now()}`,
                role: 'user',
                content: content.trim(),
                timestamp: new Date(),
            }

            // Snapshot messages before mutation — used for direct storage persistence
            const preStreamMessages = [...sessionHook.messagesRef.current]

            sessionHook.setMessages((prev) => [...prev, userMessage])
            suggestionsHook.setFollowUpSuggestions([])

            chatAbortRef.current?.abort()
            const controller = new AbortController()
            chatAbortRef.current = controller

            const currentSessionId = sessionHook.sessionIdRef.current
            const currentScope = sessionHook.activeScopeRef.current

            const request = {
                query: content.trim(),
                sessionid: currentSessionId,
                categories: categories?.length ? categories : undefined,
                sourceunitids: sourceunitids?.length
                    ? sourceunitids
                    : undefined,
                maxresults: 3,
                minsimilarity: 0.75,
            }

            /** Persist final messages directly to sessionStorage (works even after unmount) */
            const persistMessages = (msgs: ChatMessage[]) => {
                ChatStorageService.saveMessages(
                    currentSessionId,
                    msgs,
                    currentScope
                )
            }

            /** Update session metadata after a message exchange */
            const updateSessionAfterMessage = () => {
                const currentSessions = sessionHook.sessionsRef.current
                const updatedSessions = currentSessions.map((s) =>
                    s.id === currentSessionId
                        ? {
                              ...s,
                              title:
                                  s.messageCount === 0
                                      ? content.trim().slice(0, 50)
                                      : s.title,
                              lastMessageAt: new Date().toISOString(),
                              messageCount: s.messageCount + 2,
                          }
                        : s
                )
                // persistSessionUpdate saves to storage AND calls setSessions (no-op if unmounted)
                sessionHook.persistSessionUpdate(updatedSessions)
            }

            if (useStreaming) {
                setIsStreaming(true)
                const assistantMessageId = `assistant_${Date.now()}`

                sessionHook.setMessages((prev) => [
                    ...prev,
                    {
                        id: assistantMessageId,
                        role: 'assistant',
                        content: '',
                        timestamp: new Date(),
                    },
                ])

                const timeoutId = setTimeout(() => {
                    controller.abort()
                    if (mountedRef.current) setIsStreaming(false)

                    const timeoutMsg: ChatMessage = {
                        id: assistantMessageId,
                        role: 'assistant',
                        content: 'Request timed out. Please try again.',
                        timestamp: new Date(),
                    }
                    sessionHook.setMessages((prev) =>
                        prev.map((m) =>
                            m.id === assistantMessageId ? timeoutMsg : m
                        )
                    )
                    persistMessages([
                        ...preStreamMessages,
                        userMessage,
                        timeoutMsg,
                    ])
                }, STREAM_TIMEOUT_MS)

                const contentRef = { current: '' }
                const flushTimerRef = {
                    current: null as ReturnType<typeof setTimeout> | null,
                }
                const isFirstTokenRef = { current: true }

                const flushContent = () => {
                    const snapshot = contentRef.current
                    sessionHook.setMessages((prev) =>
                        prev.map((m) =>
                            m.id === assistantMessageId
                                ? { ...m, content: snapshot }
                                : m
                        )
                    )
                }

                const scheduleFlush = () => {
                    if (isFirstTokenRef.current) {
                        isFirstTokenRef.current = false
                        flushContent()
                        return
                    }
                    if (!flushTimerRef.current) {
                        flushTimerRef.current = setTimeout(() => {
                            flushTimerRef.current = null
                            flushContent()
                        }, TOKEN_FLUSH_INTERVAL_MS)
                    }
                }

                let finalized = false

                try {
                    const generator = chatService.sendMessageStream(
                        request,
                        undefined,
                        controller.signal
                    )

                    let streamMetadata: ChatResponse | null = null

                    /** Flush, persist, update UI, and signal streaming done. Guarded — safe to call twice. */
                    const finalizeStream = () => {
                        if (finalized) return
                        finalized = true

                        // Cancel the timeout guard so it can't overwrite a good response
                        clearTimeout(timeoutId)

                        if (flushTimerRef.current) {
                            clearTimeout(flushTimerRef.current)
                            flushTimerRef.current = null
                        }
                        flushContent()

                        const finalAssistant: ChatMessage = {
                            id: assistantMessageId,
                            role: 'assistant',
                            content: contentRef.current,
                            timestamp: new Date(),
                            ...(streamMetadata
                                ? {
                                      sources: streamMetadata.sources,
                                      chathistoryid:
                                          streamMetadata.chathistoryid,
                                  }
                                : {}),
                        }

                        persistMessages([
                            ...preStreamMessages,
                            userMessage,
                            finalAssistant,
                        ])

                        if (!controller.signal.aborted) {
                            if (streamMetadata) {
                                sessionHook.setMessages((prev) =>
                                    prev.map((m) =>
                                        m.id === assistantMessageId
                                            ? {
                                                  ...m,
                                                  content: contentRef.current,
                                                  sources:
                                                      streamMetadata!.sources,
                                                  chathistoryid:
                                                      streamMetadata!
                                                          .chathistoryid,
                                              }
                                            : m
                                    )
                                )

                                if (
                                    mountedRef.current &&
                                    streamMetadata.suggestedfollowups?.length
                                ) {
                                    suggestionsHook.setFollowUpSuggestions(
                                        streamMetadata.suggestedfollowups
                                    )
                                }
                            }

                            updateSessionAfterMessage()
                        }

                        if (mountedRef.current) setIsStreaming(false)

                        // Close SSE connection — no more data expected after metadata
                        controller.abort()
                    }

                    for await (const token of generator) {
                        if (controller.signal.aborted) break

                        if (typeof token === 'object' && (token as any).type) {
                            const event = token as any
                            switch (event.type) {
                                case 'status':
                                    continue
                                case 'metadata':
                                    streamMetadata = event as ChatResponse
                                    // Content is complete — finalize immediately
                                    // (SSE connection may linger after metadata; don't block UI)
                                    finalizeStream()
                                    continue
                                case 'error':
                                    sessionHook.setMessages((prev) =>
                                        prev.map((m) =>
                                            m.id === assistantMessageId
                                                ? {
                                                      ...m,
                                                      content: `Error: ${event.error}`,
                                                  }
                                                : m
                                        )
                                    )
                                    continue
                            }
                        }

                        contentRef.current += token
                        scheduleFlush()
                    }

                    // Finalize after loop exits (handles streams with no metadata event)
                    finalizeStream()
                } catch (error: any) {
                    if (
                        error?.name !== 'AbortError' &&
                        !controller.signal.aborted &&
                        !finalized
                    ) {
                        const errorContent =
                            'I apologize, but I encountered an error. Please try again.'
                        const errorAssistant: ChatMessage = {
                            id: assistantMessageId,
                            role: 'assistant',
                            content: errorContent,
                            timestamp: new Date(),
                        }

                        sessionHook.setMessages((prev) =>
                            prev.map((m) =>
                                m.id === assistantMessageId ? errorAssistant : m
                            )
                        )
                        persistMessages([
                            ...preStreamMessages,
                            userMessage,
                            errorAssistant,
                        ])
                    }
                } finally {
                    clearTimeout(timeoutId)
                    if (flushTimerRef.current) {
                        clearTimeout(flushTimerRef.current)
                    }
                    if (mountedRef.current) setIsStreaming(false)
                }
            } else {
                setIsLoading(true)

                try {
                    const response = await chatService.sendMessage(request)

                    if (controller.signal.aborted) return

                    const assistantMessage: ChatMessage = {
                        id: `assistant_${Date.now()}`,
                        role: 'assistant',
                        content: response.response,
                        timestamp: new Date(),
                        sources: response.sources,
                        chathistoryid: response.chathistoryid,
                    }

                    sessionHook.setMessages((prev) => [
                        ...prev,
                        assistantMessage,
                    ])
                    persistMessages([
                        ...preStreamMessages,
                        userMessage,
                        assistantMessage,
                    ])
                    updateSessionAfterMessage()

                    if (
                        response.sessionid &&
                        response.sessionid !== currentSessionId
                    ) {
                        sessionHook.sessionIdRef.current = response.sessionid
                        if (mountedRef.current)
                            sessionHook.setSessionId(response.sessionid)
                    }

                    if (
                        mountedRef.current &&
                        response.suggestedfollowups?.length
                    ) {
                        suggestionsHook.setFollowUpSuggestions(
                            response.suggestedfollowups
                        )
                    }
                } catch (error: any) {
                    if (
                        error?.name === 'AbortError' ||
                        controller.signal.aborted
                    )
                        return

                    let errorContent =
                        'I apologize, but I encountered an error. Please try again.'
                    if (error?.response?.status === 429) {
                        const retryAfter =
                            error?.response?.headers?.['retry-after'] || '60'
                        errorContent = `Too many requests. Please wait ${retryAfter} seconds.`
                    } else if (error?.response?.data?.message?.[0]?.value) {
                        errorContent = error.response.data.message[0].value
                    }

                    const errorMessage: ChatMessage = {
                        id: `error_${Date.now()}`,
                        role: 'assistant',
                        content: errorContent,
                        timestamp: new Date(),
                    }

                    sessionHook.setMessages((prev) => [...prev, errorMessage])
                    persistMessages([
                        ...preStreamMessages,
                        userMessage,
                        errorMessage,
                    ])
                    if (mountedRef.current)
                        suggestionsHook.setFollowUpSuggestions([])
                } finally {
                    if (!controller.signal.aborted && mountedRef.current) {
                        setIsLoading(false)
                    }
                }
            }
        },
        [
            isLoading,
            isStreaming,
            suggestionsHook.clearSuggestions,
            suggestionsHook.setFollowUpSuggestions,
            sessionHook.setMessages,
            sessionHook.setSessionId,
            sessionHook.sessionIdRef,
            sessionHook.sessionsRef,
            sessionHook.activeScopeRef,
            sessionHook.persistSessionUpdate,
        ]
    )

    // ─── Return identical public API ────────────────────────────────────

    return {
        messages: sessionHook.messages,
        isLoading,
        isStreaming,
        isLoadingSuggestions: suggestionsHook.isLoadingSuggestions,
        sessionId: sessionHook.sessionId,
        sessions: sessionHook.sessions,
        suggestions: suggestionsHook.suggestions,
        followUpSuggestions: suggestionsHook.followUpSuggestions,
        sendMessage,
        handleFeedback,
        createNewSession,
        switchSession,
        deleteSession: sessionHook.deleteSession,
        deleteAllSessions,
        deleteMultipleSessions,
        loadSuggestions: suggestionsHook.loadSuggestions,
        clearSuggestions: suggestionsHook.clearSuggestions,
    }
}
