/**
 * useUploadSessions - Track upload session history in sessionStorage
 * Queries each session via getUploadSession for live status
 */
import { useState, useEffect, useCallback } from 'react'
import { knowledgeService } from '../services/knowledgeBotService'
import type { UploadSession } from '../types'

const STORAGE_KEY = 'knowledgebot_upload_sessions'
const MAX_SESSIONS = 50

interface StoredSession {
    sessionId: string
    filename: string
    addedAt: string
}

interface UseUploadSessionsReturn {
    sessions: UploadSession[]
    loading: boolean
    addSession: (sessionId: string, filename: string) => void
    removeSession: (sessionId: string) => void
    refreshSessions: () => Promise<void>
}

function getStoredSessions(): StoredSession[] {
    try {
        const stored = sessionStorage.getItem(STORAGE_KEY)
        return stored ? JSON.parse(stored) : []
    } catch {
        return []
    }
}

function saveStoredSessions(sessions: StoredSession[]): void {
    sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(sessions.slice(0, MAX_SESSIONS))
    )
}

export function useUploadSessions(): UseUploadSessionsReturn {
    const [sessions, setSessions] = useState<UploadSession[]>([])
    const [loading, setLoading] = useState(false)

    const refreshSessions = useCallback(async () => {
        const stored = getStoredSessions()
        if (stored.length === 0) {
            setSessions([])
            return
        }

        setLoading(true)

        // Fetch all sessions in parallel (fixes N+1 sequential calls)
        const fetchPromises = stored.map((entry) =>
            knowledgeService
                .getUploadSession(entry.sessionId)
                .then((session) => ({ success: true as const, session, entry }))
                .catch(() => ({ success: false as const, entry }))
        )

        const settledResults = await Promise.all(fetchPromises)

        const results: UploadSession[] = settledResults.map((result) => {
            if (result.success) {
                return result.session
            }
            // Session may have expired or been deleted - keep entry with minimal info
            return {
                id: 0,
                sessionid: result.entry.sessionId,
                status: 'expired',
                filename: result.entry.filename,
                contenttype: '',
                filesizebytes: 0,
                sourcetype: '',
                s3key: '',
                createdat: result.entry.addedAt,
                expiresat: '',
            }
        })

        setSessions(results)
        setLoading(false)
    }, [])

    const addSession = useCallback(
        (sessionId: string, filename: string) => {
            const stored = getStoredSessions()
            const entry: StoredSession = {
                sessionId,
                filename,
                addedAt: new Date().toISOString(),
            }
            saveStoredSessions([entry, ...stored])
            // Refresh to fetch full session data
            refreshSessions()
        },
        [refreshSessions]
    )

    const removeSession = useCallback((sessionId: string) => {
        const stored = getStoredSessions().filter(
            (s) => s.sessionId !== sessionId
        )
        saveStoredSessions(stored)
        setSessions((prev) => prev.filter((s) => s.sessionid !== sessionId))
    }, [])

    // Load on mount
    useEffect(() => {
        refreshSessions()
    }, [refreshSessions])

    return { sessions, loading, addSession, removeSession, refreshSessions }
}
