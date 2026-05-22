/**
 * Theme Store - Theme/branding and appearance state management
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { ThemeConfig } from '../types'
import { getClientConfig } from '@/config/client'
import { applyColorsToRoot } from '@/utils/colorUtils'

// Background pattern options
export type BackgroundPattern =
    | 'none'
    | 'geometric'
    | 'geometric-dense'
    | 'shield'
    | 'mesh'
    | 'dots'
    | 'crosshatch'

// Loader style options
export type LoaderStyle =
    | 'spinner'
    | 'pulse'
    | 'dots'
    | 'bars'
    | 'ring'
    | 'orbit'

// Appearance settings interface
export interface AppearanceSettings {
    backgroundPattern: BackgroundPattern
    loaderStyle: LoaderStyle
}

interface ThemeState {
    theme: ThemeConfig
    appearance: AppearanceSettings
    setTheme: (theme: ThemeConfig) => void
    setBackgroundPattern: (pattern: BackgroundPattern) => void
    setLoaderStyle: (style: LoaderStyle) => void
    setAppearance: (settings: Partial<AppearanceSettings>) => void
    resetAppearanceToDefaults: () => void
}

const defaultTheme: ThemeConfig = {
    name: getClientConfig().name,
    code: getClientConfig().shortName.toLowerCase(),
    logo: getClientConfig().logoUrl,
    primaryColor: getClientConfig().primaryColor,
    secondaryColor: getClientConfig().secondaryColor,
    companyName: getClientConfig().name,
}

const defaultAppearance: AppearanceSettings = {
    backgroundPattern: 'geometric',
    loaderStyle: 'spinner',
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set) => ({
            theme: defaultTheme,
            appearance: defaultAppearance,

            setTheme: (theme) => {
                document.documentElement.setAttribute('data-theme', theme.code)
                // Apply theme colors to CSS variables with RGB variants
                applyColorsToRoot({
                    primary: theme.primaryColor,
                    secondary: theme.secondaryColor,
                })
                set({ theme })
            },

            setBackgroundPattern: (pattern) => {
                set((state) => ({
                    appearance: {
                        ...state.appearance,
                        backgroundPattern: pattern,
                    },
                }))
            },

            setLoaderStyle: (style) => {
                set((state) => ({
                    appearance: { ...state.appearance, loaderStyle: style },
                }))
            },

            setAppearance: (settings) => {
                set((state) => ({
                    appearance: { ...state.appearance, ...settings },
                }))
            },

            resetAppearanceToDefaults: () => {
                set({ appearance: defaultAppearance })
            },
        }),
        {
            name: 'theme-storage',
            storage: createJSONStorage(() => sessionStorage),
        }
    )
)

// Helper to get CSS class for background pattern
export const getBackgroundPatternClass = (
    pattern: BackgroundPattern
): string => {
    const patternClasses: Record<BackgroundPattern, string> = {
        none: '',
        geometric: 'bg-pattern-geometric',
        'geometric-dense': 'bg-pattern-geometric-dense',
        shield: 'bg-pattern-shield',
        mesh: 'bg-pattern-mesh',
        dots: 'bg-pattern-dots',
        crosshatch: 'bg-pattern-crosshatch',
    }
    return patternClasses[pattern] || ''
}

// Helper to get loader CSS class
export const getLoaderClass = (style: LoaderStyle): string => {
    const loaderClasses: Record<LoaderStyle, string> = {
        spinner: 'loader-spinner',
        pulse: 'loader-pulse',
        dots: 'loader-dots',
        bars: 'loader-bars',
        ring: 'loader-ring',
        orbit: 'loader-orbit',
    }
    return loaderClasses[style] || 'loader-spinner'
}

/**
 * Initialize theme colors on app startup
 * Call this in main.tsx after the store hydrates
 */
export const initializeThemeColors = (): void => {
    const { theme } = useThemeStore.getState()
    document.documentElement.setAttribute('data-theme', theme.code)
    applyColorsToRoot({
        primary: theme.primaryColor,
        secondary: theme.secondaryColor,
    })
}
