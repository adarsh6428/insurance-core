import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

export interface ListingFiltersOptions<
    F = Record<string, string>,
    T extends string = string,
> {
    debounceMs?: number
    initialFilters?: F
    initialTab: T
    pageSize?: number
    /** URL search params persistence (default: 'url'). Use 'none' to disable. */
    persist?: 'url' | 'none'
}

export interface ListingFiltersReturn<
    F = Record<string, string>,
    T extends string = string,
> {
    searchTerm: string
    debouncedSearch: string
    setSearchTerm: (value: string) => void
    filters: F
    setFilter: <K extends keyof F>(key: K, value: F[K]) => void
    setFilters: (updates: Partial<F>) => void
    activeTab: T
    setActiveTab: (tab: T) => void
    currentPage: number
    setCurrentPage: (page: number) => void
    pageSize: number
    resetAll: () => void
    hasActiveFilters: boolean
    clearFilters: () => void
}

/** Reserved URL param names used by the hook */
const RESERVED_PARAMS = new Set(['q', 'tab', 'page'])

/** Build URLSearchParams from local state, omitting default values */
function buildParams<F extends Record<string, string>, T extends string>(
    filters: F,
    initialFilters: F,
    debouncedSearch: string,
    activeTab: T,
    initialTab: T,
    currentPage: number
): URLSearchParams {
    const params = new URLSearchParams()

    // Filters — only non-default values
    for (const key of Object.keys(initialFilters)) {
        const value = filters[key]
        if (value !== undefined && value !== initialFilters[key]) {
            params.set(key, value)
        }
    }

    // Search
    if (debouncedSearch) params.set('q', debouncedSearch)

    // Tab — only if not default
    if (activeTab !== initialTab) params.set('tab', activeTab)

    // Page — only if not 1
    if (currentPage > 1) params.set('page', String(currentPage))

    return params
}

/** Decode URL params into local state values */
function decodeParams<F extends Record<string, string>, T extends string>(
    searchParams: URLSearchParams,
    initialFilters: F,
    initialTab: T
): { filters: F; search: string; tab: T; page: number } {
    const filters: Record<string, string> = { ...initialFilters }

    for (const key of Object.keys(initialFilters)) {
        const value = searchParams.get(key)
        if (value !== null) {
            filters[key] = value
        }
    }

    const search = searchParams.get('q') ?? ''
    const tab = (searchParams.get('tab') ?? initialTab) as T
    const pageStr = searchParams.get('page')
    const page = pageStr ? Math.max(1, parseInt(pageStr, 10) || 1) : 1

    return { filters: filters as F, search, tab, page }
}

/** Stringify only our managed params (ignore foreign ones) for comparison */
function stringifyOurParams(
    searchParams: URLSearchParams,
    filterKeys: Set<string>
): string {
    const entries: string[] = []
    for (const [key, value] of searchParams.entries()) {
        if (RESERVED_PARAMS.has(key) || filterKeys.has(key)) {
            entries.push(`${key}=${value}`)
        }
    }
    return entries.sort().join('&')
}

export function useListingFilters<
    F extends Record<string, string> = Record<string, string>,
    T extends string = string,
>(options: ListingFiltersOptions<F, T>): ListingFiltersReturn<F, T> {
    const {
        debounceMs = 300,
        initialFilters = {} as F,
        initialTab,
        pageSize = 25,
        persist = 'url',
    } = options

    const [searchParams, setSearchParams] = useSearchParams()

    // Stable refs for initial values to avoid effect dependency churn
    const initialFiltersRef = useRef(initialFilters)
    const initialTabRef = useRef(initialTab)
    const filterKeysRef = useRef(new Set(Object.keys(initialFilters)))

    // Track last URL we wrote/read to prevent cycles
    const prevUrlRef = useRef('')

    // Initialize state from URL if persist === 'url'
    const [filters, setFiltersState] = useState<F>(() => {
        if (persist === 'url') {
            const urlParams = new URLSearchParams(window.location.search)
            return decodeParams(urlParams, initialFilters, initialTab).filters
        }
        return initialFilters
    })

    const [activeTab, setActiveTabState] = useState<T>(() => {
        if (persist === 'url') {
            const urlParams = new URLSearchParams(window.location.search)
            return decodeParams(urlParams, initialFilters, initialTab).tab
        }
        return initialTab
    })

    const [currentPage, setCurrentPageState] = useState(() => {
        if (persist === 'url') {
            const urlParams = new URLSearchParams(window.location.search)
            return decodeParams(urlParams, initialFilters, initialTab).page
        }
        return 1
    })

    const [searchTerm, setSearchTermState] = useState(() => {
        if (persist === 'url') {
            const urlParams = new URLSearchParams(window.location.search)
            return decodeParams(urlParams, initialFilters, initialTab).search
        }
        return ''
    })

    const [debouncedSearch, setDebouncedSearch] = useState(searchTerm)

    // Seed prevUrlRef on mount so the first sync doesn't write duplicates
    useEffect(() => {
        if (persist === 'url') {
            const params = buildParams(
                filters,
                initialFiltersRef.current,
                debouncedSearch,
                activeTab,
                initialTabRef.current,
                currentPage
            )
            prevUrlRef.current = params.toString()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Sync local state → URL
    useEffect(() => {
        if (persist !== 'url') return

        const params = buildParams(
            filters,
            initialFiltersRef.current,
            debouncedSearch,
            activeTab,
            initialTabRef.current,
            currentPage
        )
        const serialized = params.toString()

        if (serialized === prevUrlRef.current) return
        prevUrlRef.current = serialized

        setSearchParams(
            (prev) => {
                // Preserve foreign params
                const next = new URLSearchParams()
                for (const [key, value] of prev.entries()) {
                    if (
                        !RESERVED_PARAMS.has(key) &&
                        !filterKeysRef.current.has(key)
                    ) {
                        next.set(key, value)
                    }
                }
                // Merge our params
                for (const [key, value] of params.entries()) {
                    next.set(key, value)
                }
                // Remove our params that are now default (not in params)
                for (const key of [
                    ...RESERVED_PARAMS,
                    ...filterKeysRef.current,
                ]) {
                    if (!params.has(key)) {
                        next.delete(key)
                    }
                }
                return next
            },
            { replace: true }
        )
    }, [
        persist,
        filters,
        debouncedSearch,
        activeTab,
        currentPage,
        setSearchParams,
    ])

    // Sync URL → local state (back/forward button)
    useEffect(() => {
        if (persist !== 'url') return

        const currentUrlStr = stringifyOurParams(
            searchParams,
            filterKeysRef.current
        )
        if (currentUrlStr === prevUrlRef.current) return

        // URL changed externally (back/forward) — sync local state
        prevUrlRef.current = currentUrlStr
        const decoded = decodeParams(
            searchParams,
            initialFiltersRef.current,
            initialTabRef.current
        )
        setFiltersState(decoded.filters)
        setActiveTabState(decoded.tab)
        setCurrentPageState(decoded.page)
        setSearchTermState(decoded.search)
        setDebouncedSearch(decoded.search)
    }, [persist, searchParams])

    // Debounce search (no page reset — quick search filters current page client-side)
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchTerm !== debouncedSearch) {
                setDebouncedSearch(searchTerm)
            }
        }, debounceMs)
        return () => clearTimeout(timer)
    }, [searchTerm, debouncedSearch, debounceMs])

    const setSearchTerm = useCallback((value: string) => {
        setSearchTermState(value)
    }, [])

    const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
        setFiltersState((prev) => ({ ...prev, [key]: value }))
        setCurrentPageState(1)
    }, [])

    const setFilters = useCallback((updates: Partial<F>) => {
        setFiltersState((prev) => ({ ...prev, ...updates }))
        setCurrentPageState(1)
    }, [])

    const setActiveTab = useCallback((tab: T) => {
        setActiveTabState(tab)
        setCurrentPageState(1)
    }, [])

    const setCurrentPage = useCallback((page: number) => {
        setCurrentPageState(page)
    }, [])

    const resetAll = useCallback(() => {
        setSearchTermState('')
        setDebouncedSearch('')
        setFiltersState(initialFiltersRef.current)
        setActiveTabState(initialTabRef.current)
        setCurrentPageState(1)
    }, [])

    const clearFilters = useCallback(() => {
        setFiltersState(initialFiltersRef.current)
        setCurrentPageState(1)
    }, [])

    const hasActiveFilters = useMemo(() => {
        const init = initialFiltersRef.current
        return Object.keys(init).some((key) => filters[key] !== init[key])
    }, [filters])

    return {
        searchTerm,
        debouncedSearch,
        setSearchTerm,
        filters,
        setFilter,
        setFilters,
        activeTab,
        setActiveTab,
        currentPage,
        setCurrentPage,
        pageSize,
        resetAll,
        hasActiveFilters,
        clearFilters,
    }
}
