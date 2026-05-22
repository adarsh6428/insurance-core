/**
 * Cache utilities for clearing application cache
 * Preserves auth tokens while clearing data cache
 */

// Keys to preserve when clearing cache (auth-related and user preferences)
const PRESERVE_KEYS = [
    'auth-storage', // Zustand auth store
    'template-access-storage', // Zustand template access store (cleared on logout only)
    'theme-storage', // Zustand theme store (legacy)
    'ui-storage', // UI preferences
    'app-theme', // ThemeSwitcher color theme
    'app-theme-custom', // Custom theme definitions
    'dark-mode', // Dark/light mode preference
    'i18nextLng', // Language preference
]

/** Shape of the journey session config stored in sessionStorage */
export interface JourneySessionConfig {
    companycode: string
    regcode: string
    quotationid: string
    proposalid: string
    quotationgroupid?: string
    prospectid?: string
    customerid?: string
}

/**
 * Read the journey session config from sessionStorage.
 * Returns null if not found or parse fails.
 */
export const getJourneySessionConfig = (): JourneySessionConfig | null => {
    try {
        const raw = sessionStorage.getItem('selectedConfig')
        if (!raw) return null
        return JSON.parse(raw) as JourneySessionConfig
    } catch {
        return null
    }
}

/**
 * Check if user is currently in an active journey (has a saved quotation/proposal in session)
 */
export const hasActiveJourney = (): boolean => {
    const config = getJourneySessionConfig()
    return !!(config?.quotationid || config?.proposalid)
}

/**
 * Clear application cache while preserving auth
 * - Clears React Query cache (if queryClient provided)
 * - Clears sessionStorage completely
 * - Selectively clears sessionStorage (preserves auth)
 *
 * @param queryClient - Optional React Query client to clear
 * @param reload - Whether to reload the page after clearing (default: true)
 * @param redirectToDashboard - Whether to redirect to dashboard instead of reloading (default: false)
 */
export const clearAppCache = async (
    queryClient?: { clear: () => void },
    reload: boolean = true,
    redirectToDashboard: boolean = false
): Promise<void> => {
    // Clear React Query cache if provided
    if (queryClient) {
        queryClient.clear()
    }

    // Selectively clear sessionStorage (preserve auth keys)
    const keysToRemove: string[] = []
    for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i)
        if (key && !PRESERVE_KEYS.some((pk) => key.includes(pk))) {
            keysToRemove.push(key)
        }
    }
    keysToRemove.forEach((key) => sessionStorage.removeItem(key))

    if (reload) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        if (redirectToDashboard) {
            // Navigate to the nearest module root (e.g., /product, /ghi, /config)
            // instead of always going to '/' — preserves context for non-dashboard users
            const segments = window.location.pathname.split('/').filter(Boolean)
            const moduleRoot = segments.length > 0 ? `/${segments[0]}` : '/'
            window.location.href = moduleRoot
        } else {
            window.location.reload()
        }
    }
}

/**
 * Get cache size estimate (for display purposes)
 */
export const getCacheSize = (): string => {
    let totalSize = 0

    // sessionStorage size
    for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i)
        if (key) {
            totalSize += sessionStorage.getItem(key)?.length || 0
        }
    }

    // Convert to KB/MB
    const sizeInKB = totalSize / 1024
    if (sizeInKB < 1024) {
        return `${sizeInKB.toFixed(1)} KB`
    }
    return `${(sizeInKB / 1024).toFixed(1)} MB`
}
