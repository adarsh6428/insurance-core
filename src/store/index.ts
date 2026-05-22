/**
 * Store Index - Re-exports all stores
 *
 * Stores are split into separate files for better organization:
 * - authStore.ts - Authentication state
 * - themeStore.ts - Theme/branding state
 * - uiStore.ts - UI state (sidebar, loading, toast, modal)
 * - accessControlStore.ts - Role-based permissions
 */

// Auth Store
export { useAuthStore, useHasHydrated } from './authStore'

// Theme Store
export { useThemeStore } from './themeStore'

// UI Store
export { useUIStore } from './uiStore'
export type { MessageType, MessageModalData } from './uiStore'

// Access Control
export { useAccessControl } from './accessControlStore'

// Module Store
export {
    useModuleStore,
    useModuleHasHydrated,
    getSelectedModule,
} from './moduleStore'

// Template Access Store
export {
    useTemplateAccessStore,
    useHasTemplateAccess,
} from './templateAccessStore'

// Loader Store
export { useLoaderStore, useLoaderMessages, useIsLoading } from './loaderStore'
export type { LoaderMessage, LoaderConfig } from './loaderStore'

// UI Preferences Store
export {
    useUIPreferencesStore,
    useUIPreference,
    useDateFormat,
    useCurrency,
} from './uiPreferencesStore'
export type {
    UIPreferences,
    TemplateUIDefaults,
    CardStyle,
    TableDensity,
    AnimationLevel,
    DateFormat,
    FontSize,
} from './uiPreferencesStore'

// Feedback Modal Store (app-specific)
export { useFeedbackModalStore, feedbackModal } from './feedbackModalStore'
