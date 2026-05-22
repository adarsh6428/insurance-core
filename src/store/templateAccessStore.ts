/**
 * Template Access Store - Template-based navigation filtering
 *
 * Manages UI element visibility based on the user's licence template.
 * Uses licencemoduleuimap to map UI element IDs (dataattribute) to licensemodulecodes,
 * then checks if the user's template grants access to each code.
 *
 * NOTE: Backend now handles hierarchy expansion - if user has RECEIPTS access,
 * the API returns all child modules (RECEIPT-DETAILS, RECEIPT-LIMITS, etc.) already expanded.
 *
 * Data flow:
 *   1. Fetch licencemoduleuimap → Map<dataattribute, licensemodulecode>
 *   2. Fetch user's template → { modules: string[], accesstype: string }
 *   3. hasAccess(id) checks if the UI element's mapped code is allowed
 *
 * Usage:
 *   - React components: use `useHasTemplateAccess()` hook (reactive, safe for useMemo deps)
 *   - Imperative code:  use `useTemplateAccessStore.getState().hasAccess()` (e.g., in Login.tsx)
 */
import { useCallback } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { PERMISSIONS } from '@/constants/permissions'
import {
    fetchLicenceModuleUIMap,
    fetchLicenseModuleTemplate,
} from '@/services/templateAccess/api'
import { logger } from '@/utils/logger'

interface TemplateAccessState {
    /** Map: UI dataattribute → licensemodulecode */
    uiMap: Record<string, string>
    /** Set of licensemodulecodes from user's template (already expanded by backend) */
    allowedCodes: Set<string>
    /** 'allow' = allowedCodes are permitted; 'disallow' = allowedCodes are blocked */
    accessType: 'allow' | 'disallow'
    /** Whether the template data has been loaded */
    isLoaded: boolean
    /** Loading state for UI feedback */
    isLoading: boolean

    /** Fetch both UI map and template access, then store results */
    fetchTemplateAccess: (regcode: string, companycode: string) => Promise<void>
    /**
     * Check if a UI element (by its id/dataattribute) should be visible.
     * For React components, prefer `useHasTemplateAccess()` hook instead — it provides
     * a reactive function reference that works correctly with useMemo deps.
     */
    hasAccess: (dataAttribute: string) => boolean
    /** Grant full access to all modules (for SSO login without backend tokens) */
    grantFullAccess: () => void
    /** Clear all template access state (on logout) */
    clear: () => void
}

export const useTemplateAccessStore = create<TemplateAccessState>()(
    persist(
        (set, get) => ({
            uiMap: {},
            allowedCodes: new Set<string>(),
            accessType: 'allow',
            isLoaded: false,
            isLoading: false,

            fetchTemplateAccess: async (
                regcode: string,
                companycode: string
            ) => {
                set({ isLoading: true })

                try {
                    const [uiMapData, templateData] = await Promise.all([
                        fetchLicenceModuleUIMap(companycode, regcode),
                        fetchLicenseModuleTemplate(regcode, companycode),
                    ])

                    // Build dataattribute → licensemodulecode map
                    const uiMap: Record<string, string> = {}
                    for (const item of uiMapData) {
                        if (item.dataattribute && item.licensemodulecode) {
                            uiMap[item.dataattribute.toLowerCase()] =
                                item.licensemodulecode.toUpperCase()
                        }
                    }

                    // Backend returns already-expanded modules (includes children)
                    const allowedCodes = new Set(
                        templateData.modules.map((code) => code.toUpperCase())
                    )
                    const accessType = (
                        templateData.accesstype?.toLowerCase() === 'disallow'
                            ? 'disallow'
                            : 'allow'
                    ) as 'allow' | 'disallow'

                    set({
                        uiMap,
                        allowedCodes,
                        accessType,
                        isLoaded: true,
                        isLoading: false,
                    })

                    logger.debug('TemplateAccess', 'Template access loaded', {
                        uiMapCount: Object.keys(uiMap).length,
                        allowedCount: allowedCodes.size,
                        accessType,
                    })
                } catch (error) {
                    logger.error(
                        'TemplateAccess',
                        'Failed to fetch template access',
                        error
                    )
                    // Graceful fallback: mark as loaded with empty map → everything visible
                    set({
                        uiMap: {},
                        allowedCodes: new Set<string>(),
                        accessType: 'allow',
                        isLoaded: true,
                        isLoading: false,
                    })
                }
            },

            hasAccess: (dataAttribute: string): boolean => {
                const { isLoaded, uiMap, allowedCodes, accessType } = get()
                if (!isLoaded || !dataAttribute) return true
                const code = uiMap[dataAttribute.toLowerCase()]
                if (!code) return true
                if (accessType === 'allow') return allowedCodes.has(code)
                return !allowedCodes.has(code)
            },

            grantFullAccess: () => {
                set({
                    uiMap: {},
                    allowedCodes: new Set<string>(),
                    accessType: 'disallow',
                    isLoaded: true,
                    isLoading: false,
                })
            },

            clear: () => {
                set({
                    uiMap: {},
                    allowedCodes: new Set<string>(),
                    accessType: 'allow',
                    isLoaded: false,
                    isLoading: false,
                })
            },
        }),
        {
            name: 'template-access-storage',
            // Custom serialization for Set
            storage: {
                getItem: (name) => {
                    const str = sessionStorage.getItem(name)
                    if (!str) return null
                    const parsed = JSON.parse(str)
                    if (parsed.state?.allowedCodes) {
                        parsed.state.allowedCodes = new Set(
                            parsed.state.allowedCodes
                        )
                    }
                    return parsed
                },
                setItem: (name, value) => {
                    const toStore = {
                        ...value,
                        state: {
                            ...value.state,
                            allowedCodes: Array.from(
                                value.state.allowedCodes || []
                            ),
                        },
                    }
                    sessionStorage.setItem(name, JSON.stringify(toStore))
                },
                removeItem: (name) => sessionStorage.removeItem(name),
            },
        }
    )
)

/**
 * React hook that returns a reactive hasAccess function.
 *
 * Unlike the store's `hasAccess` (which reads via get() and has a stable reference),
 * this hook's returned function reference changes when the underlying access data
 * changes — making it safe to use as a useMemo/useEffect dependency.
 *
 * @example
 * const hasAccess = useHasTemplateAccess();
 * const modules = useMemo(
 *   () => allModules.filter(m => hasAccess(m.id)),
 *   [hasAccess] // re-runs when template data changes
 * );
 */
export function useHasTemplateAccess() {
    const uiMap = useTemplateAccessStore((s) => s.uiMap)
    const allowedCodes = useTemplateAccessStore((s) => s.allowedCodes)
    const accessType = useTemplateAccessStore((s) => s.accessType)
    const isLoaded = useTemplateAccessStore((s) => s.isLoaded)

    return useCallback(
        (dataAttribute: string): boolean => {
            if (!isLoaded) return true
            const code = uiMap[dataAttribute.toLowerCase()]
            if (!code) return true
            if (accessType === 'allow') return allowedCodes.has(code)
            return !allowedCodes.has(code)
        },
        [uiMap, allowedCodes, accessType, isLoaded]
    )
}

/**
 * React hook that returns a reactive hasModuleAccess function.
 *
 * Unlike `useHasTemplateAccess` (which resolves dataAttribute → moduleCode via uiMap),
 * this hook checks the module code DIRECTLY against allowedCodes — no uiMap lookup.
 *
 * Use this when the permission code from GetLicenseModuleTemplate IS the identifier
 * (e.g. RECEIPTFILTER-CUSTOMER, RECEIPTFILTER-PAYER), rather than a UI element
 * mapped to a module code via GetLicenceModuleUIMap.
 *
 * @example
 * const hasModuleAccess = useHasModuleAccess();
 * const fields = useMemo(
 *   () => allFields.filter(f => hasModuleAccess(PERMISSIONS.BANKING.RECEIPT_FILTERS.CUSTOMER)),
 *   [hasModuleAccess]
 * );
 */
export function useHasModuleAccess() {
    const allowedCodes = useTemplateAccessStore((s) => s.allowedCodes)
    const accessType = useTemplateAccessStore((s) => s.accessType)
    const isLoaded = useTemplateAccessStore((s) => s.isLoaded)

    return useCallback(
        (moduleCode: string): boolean => {
            if (!isLoaded || !moduleCode) return true
            const code = moduleCode.toUpperCase()
            if (accessType === 'allow') return allowedCodes.has(code)
            return !allowedCodes.has(code)
        },
        [allowedCodes, accessType, isLoaded]
    )
}

/**
 * Hook to check loading state for UI feedback
 */
export function useTemplateAccessLoading() {
    return useTemplateAccessStore((s) => s.isLoading)
}

/**
 * Hook to check if the current user can edit limits across all banking instruments.
 * Checks LIMIT-EDIT module code directly against allowedCodes (no uiMap lookup).
 * Returns false by default until template access is loaded (fail-closed).
 */
export function useCanEditLimit(): boolean {
    return useTemplateAccessStore((s) =>
        s.allowedCodes.has(PERMISSIONS.BANKING.LIMIT_EDIT)
    )
}

/**
 * Auto-clear template access state on logout.
 * Subscribes to authStore's isAuthenticated flag — when it goes false, clear all state.
 * This avoids a circular dependency (authStore → templateAccessStore → api → apiClient → authStore).
 */
import { useAuthStore } from './authStore'

let prevAuthenticated = useAuthStore.getState().isAuthenticated
useAuthStore.subscribe((state) => {
    if (prevAuthenticated && !state.isAuthenticated) {
        useTemplateAccessStore.getState().clear()
    }
    prevAuthenticated = state.isAuthenticated
})
