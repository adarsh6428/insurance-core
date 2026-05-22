/**
 * useSavedSearches - sessionStorage-backed saved search management
 * Features: Save, load, delete searches with persistence
 */
import { useState, useCallback, useEffect } from 'react'
import type { SavedSearch } from '../types'

const STORAGE_KEY = 'knowledgebot_saved_searches'
const RECENT_KEY = 'knowledgebot_recent_searches'
const MAX_RECENT = 10

function loadFromStorage<T>(key: string, fallback: T): T {
    try {
        const raw = sessionStorage.getItem(key)
        return raw ? JSON.parse(raw) : fallback
    } catch {
        return fallback
    }
}

function saveToStorage<T>(key: string, value: T): void {
    try {
        sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
        // Storage full or unavailable
    }
}

export function useSavedSearches() {
    const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() =>
        loadFromStorage(STORAGE_KEY, [])
    )
    const [recentSearches, setRecentSearches] = useState<string[]>(() =>
        loadFromStorage(RECENT_KEY, [])
    )

    // Persist on change
    useEffect(() => {
        saveToStorage(STORAGE_KEY, savedSearches)
    }, [savedSearches])

    useEffect(() => {
        saveToStorage(RECENT_KEY, recentSearches)
    }, [recentSearches])

    const saveSearch = useCallback(
        (name: string, query: string, filters: SavedSearch['filters']) => {
            const newSearch: SavedSearch = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                name,
                query,
                filters,
                timestamp: new Date().toISOString(),
            }
            setSavedSearches((prev) => [newSearch, ...prev])
            return newSearch
        },
        []
    )

    const deleteSearch = useCallback((id: string) => {
        setSavedSearches((prev) => prev.filter((s) => s.id !== id))
    }, [])

    const loadSearch = useCallback(
        (id: string): SavedSearch | undefined => {
            return savedSearches.find((s) => s.id === id)
        },
        [savedSearches]
    )

    const addRecentSearch = useCallback((query: string) => {
        if (!query.trim()) return
        setRecentSearches((prev) => {
            const filtered = prev.filter((q) => q !== query)
            return [query, ...filtered].slice(0, MAX_RECENT)
        })
    }, [])

    const clearRecentSearches = useCallback(() => {
        setRecentSearches([])
    }, [])

    return {
        savedSearches,
        recentSearches,
        saveSearch,
        deleteSearch,
        loadSearch,
        addRecentSearch,
        clearRecentSearches,
    }
}
