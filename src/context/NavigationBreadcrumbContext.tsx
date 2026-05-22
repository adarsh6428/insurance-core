import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useMemo,
    useRef,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import type { TFunction } from '@/context/LanguageContext'
import {
    ROUTE_TRANSLATION_MAP,
    FALLBACK_LABELS,
    isEncryptedId,
    toTitleCase,
    buildNavPathMap,
} from '@/utils/breadcrumbLabels'

// =============================================================================
// TYPES
// =============================================================================

export interface BreadcrumbEntry {
    /** Full pathname, e.g., "/banking/receipts" */
    path: string
    /** Resolved display title, e.g., "Receipts" */
    title: string
}

interface NavigationBreadcrumbContextValue {
    /** The current breadcrumb stack */
    breadcrumbStack: BreadcrumbEntry[]
    /** Navigate to a path in the stack (pops entries after it) */
    navigateTo: (path: string) => void
    /** Override or insert the title for the current page in the stack */
    overrideCurrentTitle: (title: string) => void
    /** Signal that the next navigation came from a sidebar click — allows the stack to reset */
    markSidebarNavigation: () => void
}

// =============================================================================
// CONSTANTS
// =============================================================================

/** Module root paths that immediately redirect — skip these from the stack */
const REDIRECT_PATHS = new Set([
    '/',
    '/product',
    '/banking',
    '/reinsurance',
    '/config',
    '/knowledgehub',
])

const STORAGE_KEY = 'navigation-breadcrumb-stack'

/** Load breadcrumb stack from sessionStorage */
function loadStack(): BreadcrumbEntry[] {
    try {
        const stored = sessionStorage.getItem(STORAGE_KEY)
        if (stored) return JSON.parse(stored)
    } catch {
        // Ignore parse errors
    }
    return []
}

/** Save breadcrumb stack to sessionStorage */
function saveStack(stack: BreadcrumbEntry[]): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stack))
    } catch {
        // Ignore quota errors
    }
}

/** Cached nav path map (built once) */
let cachedNavPathMap: Map<string, string> | null = null

function getNavPathMap(): Map<string, string> {
    if (!cachedNavPathMap) {
        cachedNavPathMap = buildNavPathMap()
    }
    return cachedNavPathMap
}

// =============================================================================
// TITLE RESOLUTION
// =============================================================================

/**
 * Try translating a key safely.
 * Returns the translated string, or null if the translation wasn't found.
 * (The t() function returns the key itself when no translation exists and
 * defaultValue is falsy, so we must check for that.)
 */
function tryTranslate(
    t: TFunction,
    key: string,
    fallback: string
): string | null {
    const result = t(key, fallback)
    // t() returns the key itself when translation is missing and default is falsy.
    // Guard against that by checking if the result equals the raw key.
    if (result && result !== key) return result
    return fallback || null
}

/**
 * Resolve a display title for a given pathname.
 * Returns null if the path has no meaningful title (e.g., encrypted IDs).
 */
function resolveTitle(pathname: string, t: TFunction): string | null {
    // Skip redirect-only paths
    if (REDIRECT_PATHS.has(pathname)) return null

    // Extract the last meaningful segment
    const segments = pathname.split('/').filter(Boolean)
    if (segments.length === 0) return null

    const lastSegment = segments[segments.length - 1]

    const fallback = FALLBACK_LABELS[lastSegment] || ''

    // 1. Try full path match against nav config FIRST (before encrypted ID check,
    //    so known routes with long kebab-case segments are never silently dropped)
    const navMap = getNavPathMap()
    const translationKey = navMap.get(pathname)
    if (translationKey) {
        const translated = tryTranslate(t, translationKey, fallback)
        if (translated) return translated
    }

    // Skip encrypted IDs and numeric-only segments
    if (isEncryptedId(lastSegment)) return null
    if (/^\d+$/.test(lastSegment)) return null

    // 2. Try last segment in ROUTE_TRANSLATION_MAP
    const mappedKey = ROUTE_TRANSLATION_MAP[lastSegment]
    if (mappedKey) {
        const translated = tryTranslate(t, mappedKey, fallback)
        if (translated) return translated
    }

    // 3. Try FALLBACK_LABELS directly
    if (fallback) return fallback

    // 4. Convert kebab-case to Title Case as last resort
    return toTitleCase(lastSegment)
}

// =============================================================================
// CONTEXT
// =============================================================================

const NavigationBreadcrumbContext =
    createContext<NavigationBreadcrumbContextValue | null>(null)

// =============================================================================
// PROVIDER
// =============================================================================

export const NavigationBreadcrumbProvider: React.FC<{
    children: React.ReactNode
}> = ({ children }) => {
    const location = useLocation()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const [breadcrumbStack, setBreadcrumbStack] = useState<BreadcrumbEntry[]>(
        () => {
            const stored = loadStack()
            const currentPath = location.pathname

            if (stored.length === 0) return []

            // Exact match — last entry is the current page (refresh)
            const lastEntry = stored[stored.length - 1]
            if (lastEntry.path === currentPath) {
                return stored
            }

            // Exact match elsewhere in stack — user went back to a previously visited page
            const exactIndex = stored.findIndex(
                (entry) => entry.path === currentPath
            )
            if (exactIndex !== -1) {
                return stored.slice(0, exactIndex + 1)
            }

            // Partial match — find the deepest stored entry that is an ancestor of the new URL
            // e.g., stored has "/banking/receipts", user types "/banking/receipts/new"
            let bestMatchIndex = -1
            for (let i = stored.length - 1; i >= 0; i--) {
                if (
                    currentPath.startsWith(stored[i].path + '/') ||
                    currentPath === stored[i].path
                ) {
                    bestMatchIndex = i
                    break
                }
            }

            if (bestMatchIndex !== -1) {
                // Keep the stack up to the matching ancestor
                return stored.slice(0, bestMatchIndex + 1)
            }

            // No match at all — reset
            return []
        }
    )
    const prevPathnameRef = useRef<string>('')
    const sidebarNavPendingRef = useRef(false)

    // Track navigation changes and push/pop the stack
    useEffect(() => {
        const currentPath = location.pathname

        // Skip if same path (e.g., query string change only)
        if (currentPath === prevPathnameRef.current) return
        prevPathnameRef.current = currentPath

        // Resolve title for new path
        const title = resolveTitle(currentPath, t)

        const isSidebarNav = sidebarNavPendingRef.current
        sidebarNavPendingRef.current = false

        setBreadcrumbStack((prevStack) => {
            // Reset only when the user explicitly clicked a sidebar nav item
            const navMap = getNavPathMap()
            if (isSidebarNav && navMap.has(currentPath)) {
                return title ? [{ path: currentPath, title }] : []
            }

            // Module switch via sidebar — reset when module changes
            const currentModule = currentPath.split('/').filter(Boolean)[0]
            const lastModule =
                prevStack.length > 0
                    ? prevStack[prevStack.length - 1].path
                          .split('/')
                          .filter(Boolean)[0]
                    : null

            if (
                isSidebarNav &&
                currentModule &&
                lastModule &&
                currentModule !== lastModule
            ) {
                return title ? [{ path: currentPath, title }] : []
            }

            // Check if the new path already exists in the stack (backward navigation)
            const existingIndex = prevStack.findIndex(
                (entry) => entry.path === currentPath
            )

            if (existingIndex !== -1) {
                // Pop everything after this index
                return prevStack.slice(0, existingIndex + 1)
            }

            if (!title) {
                // No title available — don't add to stack but keep existing stack
                return prevStack
            }

            // Push new entry
            return [...prevStack, { path: currentPath, title }]
        })
    }, [location.pathname, t])

    // Persist stack to sessionStorage on every change
    useEffect(() => {
        saveStack(breadcrumbStack)
    }, [breadcrumbStack])

    // Re-resolve titles when language changes
    const languageRef = useRef(t)
    useEffect(() => {
        if (languageRef.current === t) return
        languageRef.current = t

        setBreadcrumbStack((prevStack) =>
            prevStack
                .map((entry) => {
                    const newTitle = resolveTitle(entry.path, t)
                    return newTitle ? { ...entry, title: newTitle } : null
                })
                .filter((entry): entry is BreadcrumbEntry => entry !== null)
        )
    }, [t])

    const markSidebarNavigation = useCallback(() => {
        sidebarNavPendingRef.current = true
    }, [])

    const navigateTo = useCallback(
        (path: string) => {
            navigate(path)
        },
        [navigate]
    )

    const overrideCurrentTitle = useCallback(
        (title: string) => {
            const currentPath = location.pathname
            setBreadcrumbStack((prev) => {
                const existing = prev.findIndex((e) => e.path === currentPath)
                if (existing !== -1) {
                    const updated = [...prev]
                    updated[existing] = { path: currentPath, title }
                    return updated
                }
                return [...prev, { path: currentPath, title }]
            })
        },
        [location.pathname]
    )

    const contextValue = useMemo(
        () => ({
            breadcrumbStack,
            navigateTo,
            overrideCurrentTitle,
            markSidebarNavigation,
        }),
        [
            breadcrumbStack,
            navigateTo,
            overrideCurrentTitle,
            markSidebarNavigation,
        ]
    )

    return (
        <NavigationBreadcrumbContext.Provider value={contextValue}>
            {children}
        </NavigationBreadcrumbContext.Provider>
    )
}

// =============================================================================
// HOOK
// =============================================================================

export const useNavigationBreadcrumb = (): NavigationBreadcrumbContextValue => {
    const context = useContext(NavigationBreadcrumbContext)
    if (!context) {
        throw new Error(
            'useNavigationBreadcrumb must be used within NavigationBreadcrumbProvider'
        )
    }
    return context
}
