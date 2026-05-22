/**
 * UI Preferences Store - Extended user customization options
 *
 * Manages user preferences for UI appearance beyond theme colors.
 * Integrates with template API for organization-level defaults.
 *
 * Preferences hierarchy (highest to lowest priority):
 *   1. User's personal preference (sessionStorage)
 *   2. Template/organization default (from API)
 *   3. Application default
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** Card style options */
export type CardStyle = 'elevated' | 'flat' | 'bordered' | 'glass'

/** Table density options */
export type TableDensity = 'compact' | 'normal' | 'comfortable'

/** Animation preference */
export type AnimationLevel = 'full' | 'reduced' | 'none'

/** Sidebar behavior */
export type SidebarBehavior = 'expanded' | 'collapsed' | 'auto'

/** Date format preference */
export type DateFormat =
    | 'DD/MM/YYYY'
    | 'MM/DD/YYYY'
    | 'YYYY-MM-DD'
    | 'DD-MMM-YYYY'

/** Font size preference */
export type FontSize = 'small' | 'medium' | 'large'

/** All UI preferences */
export interface UIPreferences {
    // Layout preferences
    cardStyle: CardStyle
    tableDensity: TableDensity
    sidebarBehavior: SidebarBehavior
    fontSize: FontSize

    // Animation preferences
    animationLevel: AnimationLevel
    enableTransitions: boolean

    // Data display preferences
    dateFormat: DateFormat
    currency: string
    showCurrencySymbol: boolean
    decimalPlaces: number

    // Accessibility preferences
    highContrast: boolean
    reduceMotion: boolean
    largeClickTargets: boolean

    // Notification preferences
    showToastNotifications: boolean
    toastDuration: number // in milliseconds
    soundEnabled: boolean
}

/** Template-provided UI defaults */
export interface TemplateUIDefaults {
    cardStyle?: CardStyle
    tableDensity?: TableDensity
    animationLevel?: AnimationLevel
    dateFormat?: DateFormat
    fontSize?: FontSize
}

const DEFAULT_PREFERENCES: UIPreferences = {
    // Layout
    cardStyle: 'elevated',
    tableDensity: 'normal',
    sidebarBehavior: 'auto',
    fontSize: 'medium',

    // Animation
    animationLevel: 'full',
    enableTransitions: true,

    // Data display
    dateFormat: 'DD-MMM-YYYY',
    currency: 'INR',
    showCurrencySymbol: true,
    decimalPlaces: 2,

    // Accessibility
    highContrast: false,
    reduceMotion: false,
    largeClickTargets: false,

    // Notifications
    showToastNotifications: true,
    toastDuration: 4000,
    soundEnabled: false,
}

interface UIPreferencesState {
    /** User's personal preferences */
    preferences: UIPreferences
    /** Template-provided defaults */
    templateDefaults: TemplateUIDefaults | null
    /** Whether preferences have been initialized */
    isInitialized: boolean

    /** Set a single preference */
    setPreference: <K extends keyof UIPreferences>(
        key: K,
        value: UIPreferences[K]
    ) => void
    /** Set multiple preferences at once */
    setPreferences: (prefs: Partial<UIPreferences>) => void
    /** Set template defaults from API */
    setTemplateDefaults: (defaults: TemplateUIDefaults) => void
    /** Reset preferences to defaults (template or application) */
    resetToDefaults: () => void
    /** Get effective preference (user > template > default) */
    getEffectivePreference: <K extends keyof UIPreferences>(
        key: K
    ) => UIPreferences[K]
    /** Apply CSS custom properties for preferences */
    applyPreferencesToDOM: () => void
    /** Clear all preferences (on logout) */
    clear: () => void
}

export const useUIPreferencesStore = create<UIPreferencesState>()(
    persist(
        (set, get) => ({
            preferences: DEFAULT_PREFERENCES,
            templateDefaults: null,
            isInitialized: false,

            setPreference: (key, value) => {
                set((state) => ({
                    preferences: { ...state.preferences, [key]: value },
                }))
                get().applyPreferencesToDOM()
            },

            setPreferences: (prefs) => {
                set((state) => ({
                    preferences: { ...state.preferences, ...prefs },
                }))
                get().applyPreferencesToDOM()
            },

            setTemplateDefaults: (defaults) => {
                set({ templateDefaults: defaults, isInitialized: true })
                // Apply template defaults to preferences if user hasn't customized
                const currentPrefs = get().preferences
                const newPrefs = { ...currentPrefs }

                Object.entries(defaults).forEach(([key, value]) => {
                    if (
                        value !== undefined &&
                        currentPrefs[key as keyof UIPreferences] ===
                            DEFAULT_PREFERENCES[key as keyof UIPreferences]
                    ) {
                        ;(newPrefs as Record<string, unknown>)[key] = value
                    }
                })

                set({ preferences: newPrefs })
                get().applyPreferencesToDOM()
            },

            resetToDefaults: () => {
                const { templateDefaults } = get()
                const newPrefs = { ...DEFAULT_PREFERENCES }

                // Apply template defaults if available
                if (templateDefaults) {
                    Object.entries(templateDefaults).forEach(([key, value]) => {
                        if (value !== undefined) {
                            ;(newPrefs as Record<string, unknown>)[key] = value
                        }
                    })
                }

                set({ preferences: newPrefs })
                get().applyPreferencesToDOM()
            },

            getEffectivePreference: (key) => {
                const { preferences } = get()
                return preferences[key]
            },

            applyPreferencesToDOM: () => {
                const { preferences } = get()
                const root = document.documentElement

                // Clear previous preference classes
                const prefixesToClear = [
                    'table-density-',
                    'card-style-',
                    'animation-',
                ]
                root.classList.forEach((cls) => {
                    if (prefixesToClear.some((p) => cls.startsWith(p))) {
                        root.classList.remove(cls)
                    }
                })

                // Font size (CSS variable)
                const fontSizeMap: Record<FontSize, string> = {
                    small: '14px',
                    medium: '16px',
                    large: '18px',
                }
                root.style.setProperty(
                    '--ui-font-size-base',
                    fontSizeMap[preferences.fontSize]
                )

                // Table density (class + CSS variables)
                root.classList.add(`table-density-${preferences.tableDensity}`)
                const densityMap: Record<
                    TableDensity,
                    { cell: string; cellY: string; row: string }
                > = {
                    compact: {
                        cell: '0.375rem 0.5rem',
                        cellY: '0.375rem',
                        row: '2rem',
                    },
                    normal: {
                        cell: '0.75rem 1rem',
                        cellY: '0.75rem',
                        row: '2.5rem',
                    },
                    comfortable: {
                        cell: '1rem 1.25rem',
                        cellY: '1rem',
                        row: '3rem',
                    },
                }
                root.style.setProperty(
                    '--ui-table-cell-padding',
                    densityMap[preferences.tableDensity].cell
                )
                root.style.setProperty(
                    '--ui-table-cell-padding-y',
                    densityMap[preferences.tableDensity].cellY
                )
                root.style.setProperty(
                    '--ui-table-row-height',
                    densityMap[preferences.tableDensity].row
                )

                // Card style (class-based)
                root.classList.add(`card-style-${preferences.cardStyle}`)

                // Animation level (class + CSS variables)
                const animationOff =
                    preferences.animationLevel === 'none' ||
                    preferences.reduceMotion
                root.classList.toggle('animation-none', animationOff)
                root.classList.toggle(
                    'animation-reduced',
                    preferences.animationLevel === 'reduced' &&
                        !preferences.reduceMotion
                )
                root.classList.toggle('reduce-motion', preferences.reduceMotion)

                // CSS variables for components using them directly
                if (animationOff) {
                    root.style.setProperty('--ui-transition-duration', '0ms')
                    root.style.setProperty('--ui-animation-duration', '0ms')
                } else if (preferences.animationLevel === 'reduced') {
                    root.style.setProperty('--ui-transition-duration', '100ms')
                    root.style.setProperty('--ui-animation-duration', '150ms')
                } else {
                    root.style.setProperty('--ui-transition-duration', '200ms')
                    root.style.setProperty('--ui-animation-duration', '300ms')
                }

                // High contrast
                root.classList.toggle('high-contrast', preferences.highContrast)

                // Large click targets
                root.classList.toggle(
                    'large-targets',
                    preferences.largeClickTargets
                )
            },

            clear: () => {
                set({
                    preferences: DEFAULT_PREFERENCES,
                    templateDefaults: null,
                    isInitialized: false,
                })
            },
        }),
        {
            name: 'ui-preferences-storage',
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({
                preferences: state.preferences,
            }),
            onRehydrateStorage: () => (state) => {
                // Apply preferences to DOM after rehydration
                state?.applyPreferencesToDOM()
            },
        }
    )
)

/**
 * Hook to get a specific preference value
 */
export function useUIPreference<K extends keyof UIPreferences>(
    key: K
): UIPreferences[K] {
    return useUIPreferencesStore((state) => state.preferences[key])
}

/**
 * Hook to get date format preference
 */
export function useDateFormat(): DateFormat {
    return useUIPreferencesStore((state) => state.preferences.dateFormat)
}

/**
 * Hook to get currency preference
 */
export function useCurrency(): string {
    return useUIPreferencesStore((state) => state.preferences.currency)
}
