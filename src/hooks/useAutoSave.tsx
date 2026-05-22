/**
 * useAutoSave - Automatic form draft saving
 *
 * Features:
 * - Debounced auto-save to sessionStorage
 * - Recovery from drafts
 * - Conflict detection
 * - Expiration handling
 * - Type-safe storage
 */
import { useEffect, useRef, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toastStack } from '@/components/ui/feedback'

export interface AutoSaveOptions<T> {
    /** Unique key for storing the draft */
    key: string
    /** Current form data */
    data: T
    /** Debounce delay in milliseconds */
    debounceMs?: number
    /** Draft expiration in milliseconds (default: 24 hours) */
    expirationMs?: number
    /** Enable/disable auto-save */
    enabled?: boolean
    /** Callback when draft is saved */
    onSave?: (data: T) => void
    /** Callback when draft is restored */
    onRestore?: (data: T) => void
    /** Custom comparison function to check if data changed */
    isEqual?: (a: T, b: T) => boolean
}

interface DraftData<T> {
    data: T
    savedAt: number
    version: number
}

const STORAGE_PREFIX = 'autosave_draft_'
const DEFAULT_DEBOUNCE = 2000
const DEFAULT_EXPIRATION = 24 * 60 * 60 * 1000 // 24 hours

/**
 * Deep equality check (simple implementation)
 */
function defaultIsEqual<T>(a: T, b: T): boolean {
    return JSON.stringify(a) === JSON.stringify(b)
}

export function useAutoSave<T>({
    key,
    data,
    debounceMs = DEFAULT_DEBOUNCE,
    expirationMs = DEFAULT_EXPIRATION,
    enabled = true,
    onSave,
    onRestore,
    isEqual = defaultIsEqual,
}: AutoSaveOptions<T>) {
    const { t } = useTranslation()
    const [hasDraft, setHasDraft] = useState(false)
    const [draftTimestamp, setDraftTimestamp] = useState<number | null>(null)
    const [isRestoring, setIsRestoring] = useState(false)

    const previousDataRef = useRef<T>(data)
    const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const versionRef = useRef(0)

    const storageKey = `${STORAGE_PREFIX}${key}`

    // Load draft on mount
    useEffect(() => {
        if (!enabled) return

        try {
            const stored = sessionStorage.getItem(storageKey)
            if (stored) {
                const draft: DraftData<T> = JSON.parse(stored)
                const now = Date.now()

                // Check if draft is expired
                if (now - draft.savedAt > expirationMs) {
                    sessionStorage.removeItem(storageKey)
                    return
                }

                setHasDraft(true)
                setDraftTimestamp(draft.savedAt)
                versionRef.current = draft.version
            }
        } catch {
            // Invalid draft data
            sessionStorage.removeItem(storageKey)
        }
    }, [storageKey, expirationMs, enabled])

    // Save draft with debounce
    const saveDraft = useCallback(() => {
        if (!enabled) return

        try {
            versionRef.current += 1
            const draft: DraftData<T> = {
                data,
                savedAt: Date.now(),
                version: versionRef.current,
            }

            sessionStorage.setItem(storageKey, JSON.stringify(draft))
            setHasDraft(true)
            setDraftTimestamp(draft.savedAt)
            onSave?.(data)
        } catch (error) {
            console.error('Failed to save draft:', error)
        }
    }, [data, storageKey, enabled, onSave])

    // Debounced save when data changes
    useEffect(() => {
        if (!enabled) return

        // Check if data actually changed
        if (isEqual(data, previousDataRef.current)) {
            return
        }

        previousDataRef.current = data

        // Clear previous timeout
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current)
        }

        // Schedule new save
        saveTimeoutRef.current = setTimeout(saveDraft, debounceMs)

        return () => {
            if (saveTimeoutRef.current) {
                clearTimeout(saveTimeoutRef.current)
            }
        }
    }, [data, enabled, debounceMs, saveDraft, isEqual])

    // Restore draft
    const restoreDraft = useCallback((): T | null => {
        if (!enabled) return null

        try {
            const stored = sessionStorage.getItem(storageKey)
            if (!stored) return null

            const draft: DraftData<T> = JSON.parse(stored)
            const now = Date.now()

            // Check if draft is expired
            if (now - draft.savedAt > expirationMs) {
                sessionStorage.removeItem(storageKey)
                setHasDraft(false)
                return null
            }

            setIsRestoring(true)
            onRestore?.(draft.data)
            previousDataRef.current = draft.data

            toastStack.success(t('common.draftRestored', 'Draft restored'))

            // Short delay to prevent immediate re-save
            setTimeout(() => setIsRestoring(false), 100)

            return draft.data
        } catch {
            return null
        }
    }, [storageKey, expirationMs, enabled, onRestore, t])

    // Clear draft
    const clearDraft = useCallback(() => {
        sessionStorage.removeItem(storageKey)
        setHasDraft(false)
        setDraftTimestamp(null)
        versionRef.current = 0
    }, [storageKey])

    // Save immediately (bypass debounce)
    const saveNow = useCallback(() => {
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current)
        }
        saveDraft()
    }, [saveDraft])

    // Get draft info without restoring
    const getDraftInfo = useCallback((): {
        data: T
        savedAt: number
    } | null => {
        try {
            const stored = sessionStorage.getItem(storageKey)
            if (!stored) return null

            const draft: DraftData<T> = JSON.parse(stored)
            const now = Date.now()

            if (now - draft.savedAt > expirationMs) {
                return null
            }

            return { data: draft.data, savedAt: draft.savedAt }
        } catch {
            return null
        }
    }, [storageKey, expirationMs])

    return {
        /** Whether there's a saved draft */
        hasDraft,
        /** Timestamp of the saved draft */
        draftTimestamp,
        /** Whether we're currently restoring */
        isRestoring,
        /** Restore the saved draft */
        restoreDraft,
        /** Clear the saved draft */
        clearDraft,
        /** Save immediately (bypass debounce) */
        saveNow,
        /** Get draft info without restoring */
        getDraftInfo,
    }
}

/**
 * Draft recovery banner component
 */
export const DraftRecoveryBanner: React.FC<{
    hasDraft: boolean
    draftTimestamp: number | null
    onRestore: () => void
    onDiscard: () => void
}> = ({ hasDraft, draftTimestamp, onRestore, onDiscard }) => {
    const { t } = useTranslation()

    if (!hasDraft || !draftTimestamp) return null

    const savedDate = new Date(draftTimestamp)
    const timeAgo = formatTimeAgo(savedDate)

    return (
        <div className="mb-4 p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                        {t('common.draftFound', 'Unsaved draft found')}
                    </p>
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                        {t('common.savedTimeAgo', 'Saved {{time}}', {
                            time: timeAgo,
                        })}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onDiscard}
                        className="px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-md transition-colors"
                    >
                        {t('common.discard', 'Discard')}
                    </button>
                    <button
                        onClick={onRestore}
                        className="px-3 py-1.5 text-xs font-medium bg-amber-600 text-white hover:bg-amber-700 rounded-md transition-colors"
                    >
                        {t('common.restore', 'Restore')}
                    </button>
                </div>
            </div>
        </div>
    )
}

/**
 * Format time ago string
 */
function formatTimeAgo(date: Date): string {
    const now = Date.now()
    const diff = now - date.getTime()

    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'just now'
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`
    return `${days} day${days > 1 ? 's' : ''} ago`
}

export default useAutoSave
