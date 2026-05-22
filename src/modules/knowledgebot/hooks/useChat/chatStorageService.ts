import { logger } from '@/utils/logger'
import type { ChatMessage } from '../../types'
import type { ChatSession } from './types'
import {
    STORAGE_KEY_PREFIX,
    SESSIONS_KEY,
    SCOPE_REGISTRY_KEY,
    MAX_SESSIONS,
} from './constants'

/**
 * Pure storage service — no React dependencies.
 * Every method is a direct port of the original module-level functions.
 */
export class ChatStorageService {
    // ─── Key resolution ──────────────────────────────────────────────────

    static resolveSessionsKey(scope?: string): string {
        return scope && scope !== 'chat'
            ? `${SESSIONS_KEY}_${scope}`
            : SESSIONS_KEY
    }

    static resolveStoragePrefix(scope?: string): string {
        return scope && scope !== 'chat'
            ? `${STORAGE_KEY_PREFIX}${scope}_`
            : STORAGE_KEY_PREFIX
    }

    // ─── Scope registry ──────────────────────────────────────────────────

    static registerScope(scopeKey: string): void {
        try {
            const stored = sessionStorage.getItem(SCOPE_REGISTRY_KEY)
            const scopes: string[] = stored ? JSON.parse(stored) : []
            if (!scopes.includes(scopeKey)) {
                scopes.push(scopeKey)
                sessionStorage.setItem(
                    SCOPE_REGISTRY_KEY,
                    JSON.stringify(scopes)
                )
            }
        } catch {
            /* ignore */
        }
    }

    static getRegisteredScopes(): string[] {
        try {
            const stored = sessionStorage.getItem(SCOPE_REGISTRY_KEY)
            return stored ? JSON.parse(stored) : []
        } catch {
            return []
        }
    }

    // ─── Session CRUD ────────────────────────────────────────────────────

    static loadSessionsFromScope(scope: string): ChatSession[] {
        try {
            const key = this.resolveSessionsKey(
                scope === 'chat' ? undefined : scope
            )
            const stored = sessionStorage.getItem(key)
            if (!stored) return []
            const sessions: ChatSession[] = JSON.parse(stored)
            return sessions.map((s) => ({ ...s, scope }))
        } catch {
            return []
        }
    }

    static saveSessionsToScope(sessions: ChatSession[], scope: string): void {
        try {
            const key = this.resolveSessionsKey(
                scope === 'chat' ? undefined : scope
            )
            sessionStorage.setItem(
                key,
                JSON.stringify(sessions.slice(0, MAX_SESSIONS))
            )
        } catch (e) {
            logger.error('useChat', 'Failed to save sessions:', e)
        }
    }

    /** Load sessions from all registered scopes, sorted by most recent first */
    static loadAllScopedSessions(): ChatSession[] {
        const all: ChatSession[] = []
        all.push(...this.loadSessionsFromScope('chat'))
        for (const scope of this.getRegisteredScopes()) {
            all.push(...this.loadSessionsFromScope(scope))
        }
        return all.sort(
            (a, b) =>
                new Date(b.lastMessageAt).getTime() -
                new Date(a.lastMessageAt).getTime()
        )
    }

    // ─── Message CRUD ────────────────────────────────────────────────────

    static loadMessages(sid: string, scope?: string): ChatMessage[] {
        const prefix = this.resolveStoragePrefix(
            scope === 'chat' ? undefined : scope
        )
        try {
            const stored = sessionStorage.getItem(prefix + sid)
            if (!stored) return []
            return JSON.parse(stored).map((m: ChatMessage) => ({
                ...m,
                timestamp: new Date(m.timestamp),
            }))
        } catch {
            sessionStorage.removeItem(prefix + sid)
            return []
        }
    }

    static saveMessages(
        sid: string,
        msgs: ChatMessage[],
        scope?: string
    ): void {
        const prefix = this.resolveStoragePrefix(
            scope === 'chat' ? undefined : scope
        )
        try {
            sessionStorage.setItem(prefix + sid, JSON.stringify(msgs))
        } catch (e) {
            logger.error('useChat', 'Failed to save messages:', e)
        }
    }

    static removeMessages(sid: string, scope?: string): void {
        const prefix = this.resolveStoragePrefix(
            scope === 'chat' ? undefined : scope
        )
        sessionStorage.removeItem(prefix + sid)
    }

    // ─── Cross-component sync ───────────────────────────────────────────

    /** Notify other useChat instances that sessions changed for a scope */
    static dispatchChange(scope: string): void {
        window.dispatchEvent(
            new CustomEvent('knowledgebot-sessions-changed', {
                detail: { scope },
            })
        )
    }

    // ─── Utility ─────────────────────────────────────────────────────────

    static generateSessionId(): string {
        return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }
}
