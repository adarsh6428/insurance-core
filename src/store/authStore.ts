/**
 * Auth Store - Authentication state management
 */
import { useState, useEffect } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import {
    getDefaultEnvironment,
    getEnvironmentById,
    type Environment,
} from '@/config/environments'
import { queryClient } from '@/lib/queryClient'
import {
    removeSecureSessionItem,
    SECURE_STORAGE_KEYS,
} from '@/utils/secureStorage'

import type { User } from '../types'

import { useModuleStore } from './moduleStore'
import { useGHIStore } from '@modules/product/pages/GHI/store/ghiStore'
import { useGHIDemoStore } from '@modules/product/pages/GHI/store/ghiDemoStore'

/**
 * Selected registered user/company configuration
 * regcode = Registered user code (not region)
 * Set at login, used for all API calls
 */
export interface SelectedConfig {
    regcode: string
    companycode: string
    appcode: string
    regtype?: string
    lob?: string | null
    sublob?: string | null
    productid?: number | string | null
    productname?: string | null
    prodtype?: string | null
    transactioncode?: string | null
    transactionname?: string | null
    calcstep?: string | null
    riderid?: number | string | null
    versionid?: string | null
    ratetype?: string | null
    formulasgroupid?: string | null
    templateuid?: string | null
    templateproductaccessuid?: string | null
    from?: string | null
}

interface AuthState {
    user: User | null
    isAuthenticated: boolean
    isLoggingOut: boolean // Tracks intentional logout to prevent session modal flash
    selectedConfig: SelectedConfig
    selectedEnvironment: Environment
    login: (user: User) => void
    logout: () => void
    clearLoggingOutFlag: () => void
    setSelectedConfig: (config: SelectedConfig) => void
    setSelectedEnvironment: (env: Environment) => void
}

// Default config - empty, will use getClientConfig() as fallback in apiClient
// Cannot use getClientConfig() here because this runs at module load time,
// before initializeClientConfig() is called in client's main.tsx
const defaultConfig: SelectedConfig = {
    regcode: '',
    companycode: '',
    appcode: '',
    regtype: '',
    lob: null,
    sublob: null,
    productid: null,
    productname: null,
    prodtype: null,
    transactioncode: null,
    calcstep: null,
    riderid: null,
    versionid: null,
    templateuid: null,
    templateproductaccessuid: null,
    from: null,
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            isAuthenticated: false,
            isLoggingOut: false,
            selectedConfig: defaultConfig,
            selectedEnvironment: getDefaultEnvironment(),
            login: (user) =>
                set({ user, isAuthenticated: true, isLoggingOut: false }),
            logout: () => {
                // Set logging out flag FIRST to prevent session modal flash
                set({ isLoggingOut: true })
                // Clear tokens from sessionStorage (encrypted)
                removeSecureSessionItem(SECURE_STORAGE_KEYS.ACCESS_TOKEN)
                removeSecureSessionItem(SECURE_STORAGE_KEYS.REFRESH_TOKEN)
                // Clear session-level selectedConfig (quotationid, prospectid, etc.)
                removeSecureSessionItem(SECURE_STORAGE_KEYS.SESSION_CONFIG)
                // Clear module selection so user sees module portal on next login
                useModuleStore.getState().clearSelectedModule()
                // Clear GHI module state
                useGHIStore.getState().reset()
                useGHIDemoStore.getState().setDemoMode(false)
                // Clear config setup type flag
                sessionStorage.removeItem('configSetupType')
                // Clear all MSAL cache from sessionStorage
                const msalKeys = Object.keys(sessionStorage).filter(
                    (key) => key.startsWith('msal.') || key.includes('msal')
                )
                msalKeys.forEach((key) => sessionStorage.removeItem(key))
                // Template access state is auto-cleared via subscription in templateAccessStore
                sessionStorage.removeItem('template-access-storage')
                // Reset state to defaults — persist middleware saves this to sessionStorage
                set({
                    user: null,
                    isAuthenticated: false,
                    isLoggingOut: false,
                    selectedConfig: defaultConfig,
                })
            },
            clearLoggingOutFlag: () => set({ isLoggingOut: false }),
            setSelectedConfig: (config) => {
                const currentConfig = useAuthStore.getState().selectedConfig
                // Clear all React Query caches if regcode or companycode changed
                if (
                    currentConfig.regcode !== config.regcode ||
                    currentConfig.companycode !== config.companycode
                ) {
                    queryClient.clear()
                }
                set({ selectedConfig: config })
            },
            setSelectedEnvironment: (env) => {
                const currentEnv = useAuthStore.getState().selectedEnvironment
                // Clear all React Query caches if environment changed
                if (currentEnv.id !== env.id) {
                    queryClient.clear()
                }
                set({ selectedEnvironment: env })
            },
        }),
        {
            name: 'auth-storage',
            storage: createJSONStorage(() => sessionStorage),
            // Don't persist transient flags like isLoggingOut
            partialize: (state) => ({
                user: state.user,
                isAuthenticated: state.isAuthenticated,
                selectedConfig: state.selectedConfig,
                selectedEnvironment: state.selectedEnvironment,
            }),
            // Validate persisted environment against current valid environments
            // If persisted env has stale apiUrl (e.g., old port), reset to default
            merge: (persistedState, currentState) => {
                const persisted = persistedState as
                    | Partial<AuthState>
                    | undefined
                const merged = { ...currentState, ...persisted }

                // Ensure selectedConfig has all required fields after hydration
                // (handles upgrade from old persisted shape that lacks appcode)
                if (persisted?.selectedConfig) {
                    merged.selectedConfig = {
                        ...defaultConfig,
                        ...persisted.selectedConfig,
                    }
                }

                // Validate selectedEnvironment - check if it matches a valid environment.
                // Call getDefaultEnvironment() lazily (not the module-level snapshot) so
                // that client overrides via setEnvironments() are picked up.
                if (persisted?.selectedEnvironment) {
                    const validEnv = getEnvironmentById(
                        persisted.selectedEnvironment.id
                    )
                    if (
                        !validEnv ||
                        validEnv.apiUrl !== persisted.selectedEnvironment.apiUrl
                    ) {
                        // Persisted environment is stale or invalid, reset to default
                        merged.selectedEnvironment = getDefaultEnvironment()
                    }
                } else {
                    // No persisted environment — use the current default
                    merged.selectedEnvironment = getDefaultEnvironment()
                }

                return merged
            },
        }
    )
)

/**
 * Check if the store has been hydrated from sessionStorage
 * Use this to gate rendering until hydration is complete
 */
export const useHasHydrated = () => {
    const [hasHydrated, setHasHydrated] = useState(
        useAuthStore.persist.hasHydrated()
    )

    useEffect(() => {
        const unsubscribe = useAuthStore.persist.onFinishHydration(() => {
            setHasHydrated(true)
        })
        return unsubscribe
    }, [])

    return hasHydrated
}

/**
 * Get the currently selected config (for use outside React components)
 * Reads directly from Zustand store state
 */
export const getSelectedConfig = (): SelectedConfig => {
    return useAuthStore.getState().selectedConfig
}

/**
 * Get the currently selected environment (for use outside React components)
 * Reads directly from Zustand store state
 */
export const getSelectedEnvironment = (): Environment => {
    return useAuthStore.getState().selectedEnvironment
}

/**
 * Get the current API base URL from selected environment
 */
export const getApiBaseUrl = (): string => {
    return useAuthStore.getState().selectedEnvironment.apiUrl
}

/**
 * Reset selected environment to the current default (respects VITE_DEFAULT_ENVIRONMENT).
 * Call this before clearAppCache so the preserved auth-storage already contains
 * the default environment when the store re-hydrates after reload.
 */
export const resetEnvironmentToDefault = (): void => {
    useAuthStore.getState().setSelectedEnvironment(getDefaultEnvironment())
}

/**
 * Get the currently logged in user (for use outside React components)
 * Reads directly from Zustand store state
 */
export const getUser = (): User | null => {
    return useAuthStore.getState().user
}
