/**
 * Feature Flags System
 *
 * Enables runtime feature toggling for:
 * - Gradual rollouts
 * - A/B testing
 * - Environment-specific features
 * - User role-based features
 *
 * Features:
 * - Static and dynamic flags
 * - Environment-based defaults
 * - User segment targeting
 * - Local storage override for testing
 * - React hooks integration
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { UserRole } from '@/types'

// Feature flag definition
export interface FeatureFlag {
    /** Unique identifier */
    key: string
    /** Human-readable name */
    name: string
    /** Description */
    description?: string
    /** Default enabled state */
    defaultEnabled: boolean
    /** Environments where this flag is enabled */
    enabledEnvironments?: ('development' | 'staging' | 'production')[]
    /** Roles that can access this feature */
    enabledRoles?: UserRole[]
    /** Percentage rollout (0-100) */
    rolloutPercentage?: number
    /** Start date for time-based rollout */
    enabledFrom?: Date
    /** End date for time-based rollout */
    enabledUntil?: Date
}

// Default feature flags
export const DEFAULT_FLAGS: Record<string, FeatureFlag> = {
    // UI Features
    DARK_MODE: {
        key: 'DARK_MODE',
        name: 'Dark Mode',
        description: 'Enable dark mode theme switching',
        defaultEnabled: true,
    },
    NEW_SIDEBAR: {
        key: 'NEW_SIDEBAR',
        name: 'New Module Sidebar',
        description: 'Use the new module-aware sidebar navigation',
        defaultEnabled: true,
    },
    VIRTUAL_TABLES: {
        key: 'VIRTUAL_TABLES',
        name: 'Virtual Scrolling Tables',
        description: 'Enable virtual scrolling for large data tables',
        defaultEnabled: true,
    },
    TOAST_STACKING: {
        key: 'TOAST_STACKING',
        name: 'Toast Stacking',
        description: 'Show multiple toast notifications simultaneously',
        defaultEnabled: true,
    },

    // Module Features
    REINSURANCE_MODULE: {
        key: 'REINSURANCE_MODULE',
        name: 'Reinsurance Module',
        description: 'Enable the Reinsurance Management module',
        defaultEnabled: true,
        enabledRoles: ['ADMIN', 'RI', 'UW', 'HOUW', 'FIN'],
    },
    BANKING_MODULE: {
        key: 'BANKING_MODULE',
        name: 'Banking Module',
        description: 'Enable the Banking Operations module',
        defaultEnabled: true,
        enabledRoles: ['ADMIN', 'FIN', 'OPS'],
    },

    // Experimental Features
    AI_ASSISTANT: {
        key: 'AI_ASSISTANT',
        name: 'AI Chat Assistant',
        description: 'Enable the AI-powered chat assistant',
        defaultEnabled: false,
        enabledRoles: ['ADMIN'],
        enabledEnvironments: ['development', 'staging'],
    },
    BULK_ACTIONS: {
        key: 'BULK_ACTIONS',
        name: 'Bulk Actions',
        description: 'Enable bulk actions in tables',
        defaultEnabled: true,
    },
    EXPORT_CSV: {
        key: 'EXPORT_CSV',
        name: 'CSV Export',
        description: 'Enable CSV export functionality',
        defaultEnabled: true,
    },
    EXPORT_EXCEL: {
        key: 'EXPORT_EXCEL',
        name: 'Excel Export',
        description: 'Enable Excel export functionality',
        defaultEnabled: true,
    },
    AUTO_SAVE: {
        key: 'AUTO_SAVE',
        name: 'Auto-Save Forms',
        description: 'Automatically save form drafts',
        defaultEnabled: true,
    },

    // Performance Features
    WEB_VITALS: {
        key: 'WEB_VITALS',
        name: 'Web Vitals Monitoring',
        description: 'Track Core Web Vitals performance metrics',
        defaultEnabled: true,
        enabledEnvironments: ['production'],
    },
    REQUEST_DEDUP: {
        key: 'REQUEST_DEDUP',
        name: 'Request Deduplication',
        description: 'Deduplicate concurrent identical API requests',
        defaultEnabled: true,
    },
    OPTIMISTIC_UPDATES: {
        key: 'OPTIMISTIC_UPDATES',
        name: 'Optimistic Updates',
        description: 'Enable optimistic UI updates for mutations',
        defaultEnabled: true,
    },
}

// Feature flags store
interface FeatureFlagsState {
    flags: Record<string, boolean>
    overrides: Record<string, boolean>
    setFlag: (key: string, enabled: boolean) => void
    setOverride: (key: string, enabled: boolean) => void
    clearOverride: (key: string) => void
    clearAllOverrides: () => void
    isEnabled: (key: string, context?: FeatureFlagContext) => boolean
}

interface FeatureFlagContext {
    userRole?: UserRole
    userId?: string
    environment?: 'development' | 'staging' | 'production'
}

// Get current environment
function getCurrentEnvironment(): 'development' | 'staging' | 'production' {
    if (import.meta.env.DEV) return 'development'
    if (
        window.location.hostname.includes('staging') ||
        window.location.hostname.includes('dev')
    ) {
        return 'staging'
    }
    return 'production'
}

// Check if user is in rollout percentage
function isInRollout(userId: string | undefined, percentage: number): boolean {
    if (!userId || percentage >= 100) return true
    if (percentage <= 0) return false

    // Simple hash-based rollout
    let hash = 0
    for (let i = 0; i < userId.length; i++) {
        hash = (hash << 5) - hash + userId.charCodeAt(i)
        hash = hash & hash
    }
    return Math.abs(hash % 100) < percentage
}

export const useFeatureFlags = create<FeatureFlagsState>()(
    persist(
        (set, get) => ({
            flags: Object.fromEntries(
                Object.entries(DEFAULT_FLAGS).map(([key, flag]) => [
                    key,
                    flag.defaultEnabled,
                ])
            ),
            overrides: {},

            setFlag: (key, enabled) => {
                set((state) => ({
                    flags: { ...state.flags, [key]: enabled },
                }))
            },

            setOverride: (key, enabled) => {
                set((state) => ({
                    overrides: { ...state.overrides, [key]: enabled },
                }))
            },

            clearOverride: (key) => {
                set((state) => {
                    const { [key]: _, ...rest } = state.overrides
                    return { overrides: rest }
                })
            },

            clearAllOverrides: () => {
                set({ overrides: {} })
            },

            isEnabled: (key, context = {}) => {
                const state = get()

                // Check for local override first
                if (key in state.overrides) {
                    return state.overrides[key]
                }

                // Get flag definition
                const flag = DEFAULT_FLAGS[key]
                if (!flag) {
                    console.warn(`Feature flag "${key}" not found`)
                    return false
                }

                // Check environment
                const env = context.environment || getCurrentEnvironment()
                if (
                    flag.enabledEnvironments &&
                    !flag.enabledEnvironments.includes(env)
                ) {
                    return false
                }

                // Check role
                if (flag.enabledRoles && context.userRole) {
                    if (!flag.enabledRoles.includes(context.userRole)) {
                        return false
                    }
                }

                // Check rollout percentage
                if (flag.rolloutPercentage !== undefined) {
                    if (!isInRollout(context.userId, flag.rolloutPercentage)) {
                        return false
                    }
                }

                // Check time-based rollout
                const now = new Date()
                if (flag.enabledFrom && now < flag.enabledFrom) {
                    return false
                }
                if (flag.enabledUntil && now > flag.enabledUntil) {
                    return false
                }

                // Return stored flag value
                return state.flags[key] ?? flag.defaultEnabled
            },
        }),
        {
            name: 'feature-flags-storage',
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({ overrides: state.overrides }),
        }
    )
)

/**
 * React hook to check if a feature is enabled
 */
export function useFeatureFlag(
    key: string,
    context?: FeatureFlagContext
): boolean {
    const isEnabled = useFeatureFlags((state) => state.isEnabled)
    return isEnabled(key, context)
}

/**
 * Get all feature flags with their current state
 */
export function getAllFlags(): Record<
    string,
    { flag: FeatureFlag; enabled: boolean }
> {
    const state = useFeatureFlags.getState()
    return Object.fromEntries(
        Object.entries(DEFAULT_FLAGS).map(([key, flag]) => [
            key,
            { flag, enabled: state.isEnabled(key) },
        ])
    )
}

/**
 * Feature flag component wrapper
 */
export const FeatureFlag: React.FC<{
    flag: string
    children: React.ReactNode
    fallback?: React.ReactNode
    context?: FeatureFlagContext
}> = ({ flag, children, fallback = null, context }) => {
    const enabled = useFeatureFlag(flag, context)
    return <>{enabled ? children : fallback}</>
}

export default useFeatureFlags
