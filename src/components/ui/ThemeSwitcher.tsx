/**
 * ThemeSwitcher Component
 * Professional insurance/fintech theme selector with smooth animations
 * Supports grid and inline variants with full dark mode support
 * Includes custom theme creation with color picker
 *
 * Client Override:
 * - Client brand theme appears first (generated from primaryColor in config)
 * - Nvest theme only shown for Nvest clients (shortName === 'Nvest')
 */
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { Check, Palette, Sparkles, Plus } from 'lucide-react'
import {
    CustomThemeModal,
    loadCustomThemes,
    saveCustomThemes,
    type CustomTheme,
} from './CustomThemeModal'
import { getClientConfig } from '@/config/client'
import { generateColorShades } from '@/utils/colorUtils'

// Base theme definitions (generic themes available to all clients)
// Client brand theme is generated dynamically from client.ts config
const baseThemes = {
    navyBlue: {
        name: 'Navy Blue',
        nameKey: 'theme.navyBlue',
        description: 'Traditional corporate',
        descriptionKey: 'theme.navyBlueDesc',
        preview: '#1e3a8a',
        colors: {
            50: '#eff6ff',
            100: '#dbeafe',
            200: '#bfdbfe',
            300: '#93c5fd',
            400: '#60a5fa',
            500: '#3b82f6',
            600: '#2563eb',
            700: '#1d4ed8',
            800: '#1e40af',
            900: '#1e3a8a',
            950: '#172554',
        },
        secondaryColors: {
            50: '#fffbeb',
            100: '#fef3c7',
            200: '#fde68a',
            300: '#fcd34d',
            400: '#fbbf24',
            500: '#f59e0b',
            600: '#d97706',
            700: '#b45309',
            800: '#92400e',
            900: '#78350f',
            950: '#451a03',
        },
    },
    indigo: {
        name: 'Indigo',
        nameKey: 'theme.indigo',
        description: 'Modern fintech',
        descriptionKey: 'theme.indigoDesc',
        preview: '#4338ca',
        colors: {
            50: '#eef2ff',
            100: '#e0e7ff',
            200: '#c7d2fe',
            300: '#a5b4fc',
            400: '#818cf8',
            500: '#6366f1',
            600: '#4f46e5',
            700: '#4338ca',
            800: '#3730a3',
            900: '#312e81',
            950: '#1e1b4b',
        },
        secondaryColors: {
            50: '#fdf4ff',
            100: '#fae8ff',
            200: '#f5d0fe',
            300: '#f0abfc',
            400: '#e879f9',
            500: '#d946ef',
            600: '#c026d3',
            700: '#a21caf',
            800: '#86198f',
            900: '#701a75',
            950: '#4a044e',
        },
    },
    emerald: {
        name: 'Emerald',
        nameKey: 'theme.emerald',
        description: 'Growth & prosperity',
        descriptionKey: 'theme.emeraldDesc',
        preview: '#047857',
        colors: {
            50: '#ecfdf5',
            100: '#d1fae5',
            200: '#a7f3d0',
            300: '#6ee7b7',
            400: '#34d399',
            500: '#10b981',
            600: '#059669',
            700: '#047857',
            800: '#065f46',
            900: '#064e3b',
            950: '#022c22',
        },
        secondaryColors: {
            50: '#fffbeb',
            100: '#fef3c7',
            200: '#fde68a',
            300: '#fcd34d',
            400: '#fbbf24',
            500: '#f59e0b',
            600: '#d97706',
            700: '#b45309',
            800: '#92400e',
            900: '#78350f',
            950: '#451a03',
        },
    },
    teal: {
        name: 'Teal',
        nameKey: 'theme.teal',
        description: 'Fresh & approachable',
        descriptionKey: 'theme.tealDesc',
        preview: '#0f766e',
        colors: {
            50: '#f0fdfa',
            100: '#ccfbf1',
            200: '#99f6e4',
            300: '#5eead4',
            400: '#2dd4bf',
            500: '#14b8a6',
            600: '#0d9488',
            700: '#0f766e',
            800: '#115e59',
            900: '#134e4a',
            950: '#042f2e',
        },
        secondaryColors: {
            50: '#fff7ed',
            100: '#ffedd5',
            200: '#fed7aa',
            300: '#fdba74',
            400: '#fb923c',
            500: '#f97316',
            600: '#ea580c',
            700: '#c2410c',
            800: '#9a3412',
            900: '#7c2d12',
            950: '#431407',
        },
    },
    slate: {
        name: 'Slate',
        nameKey: 'theme.slate',
        description: 'Modern minimal',
        descriptionKey: 'theme.slateDesc',
        preview: '#334155',
        colors: {
            50: '#f8fafc',
            100: '#f1f5f9',
            200: '#e2e8f0',
            300: '#cbd5e1',
            400: '#94a3b8',
            500: '#64748b',
            600: '#475569',
            700: '#334155',
            800: '#1e293b',
            900: '#0f172a',
            950: '#020617',
        },
        secondaryColors: {
            50: '#ecfeff',
            100: '#cffafe',
            200: '#a5f3fc',
            300: '#67e8f9',
            400: '#22d3ee',
            500: '#06b6d4',
            600: '#0891b2',
            700: '#0e7490',
            800: '#155e75',
            900: '#164e63',
            950: '#083344',
        },
    },
    violet: {
        name: 'Violet',
        nameKey: 'theme.violet',
        description: 'Creative & bold',
        descriptionKey: 'theme.violetDesc',
        preview: '#7c3aed',
        colors: {
            50: '#f5f3ff',
            100: '#ede9fe',
            200: '#ddd6fe',
            300: '#c4b5fd',
            400: '#a78bfa',
            500: '#8b5cf6',
            600: '#7c3aed',
            700: '#6d28d9',
            800: '#5b21b6',
            900: '#4c1d95',
            950: '#2e1065',
        },
        secondaryColors: {
            50: '#fdf2f8',
            100: '#fce7f3',
            200: '#fbcfe8',
            300: '#f9a8d4',
            400: '#f472b6',
            500: '#ec4899',
            600: '#db2777',
            700: '#be185d',
            800: '#9d174d',
            900: '#831843',
            950: '#500724',
        },
    },
}

// Theme type definitions
type ThemeDefinition = typeof baseThemes.navyBlue
type ThemesMap = Record<string, ThemeDefinition>
type ThemeKey = string

/** API theme details shape from GetUserTemplateDetails */
export interface ApiThemeConfig {
    themecode: string | null
    themedetails: {
        color: {
            primary: string
            secondary: string
            [key: string]: string | Record<string, string>
        }
        fontsizes?: Record<string, string>
        fontfamily?: Record<string, string>
    } | null
}

/**
 * Build themes based on client config
 * Called at runtime (not module load) to ensure config is initialized
 *
 * First theme is always the client's brand theme (generated from client.ts config)
 * This ensures consistent architecture for all clients (Nvest, KIWI, etc.)
 */
function buildThemesForClient(apiTheme?: ApiThemeConfig | null): ThemesMap {
    const config = getClientConfig()
    const result: ThemesMap = {}

    // Always add client's brand theme first (generated from config colors)
    if (config.primaryColor) {
        const primaryShades = generateColorShades(config.primaryColor)
        const secondaryShades = config.secondaryColor
            ? generateColorShades(config.secondaryColor)
            : generateColorShades('#f59e0b') // Default amber accent

        const clientKey = config.shortName.toLowerCase()
        result[clientKey] = {
            name: config.shortName,
            nameKey: `theme.${clientKey}`,
            description: `${config.shortName} brand theme`,
            descriptionKey: `theme.${clientKey}Desc`,
            preview: config.primaryColor,
            colors: { ...primaryShades, 950: primaryShades[900] },
            secondaryColors: { ...secondaryShades, 950: secondaryShades[900] },
        }
    }

    // Add generic base themes (available to all clients)
    Object.entries(baseThemes).forEach(([key, theme]) => {
        result[key] = theme
    })

    // Add API theme if available and colors don't match any existing static theme
    if (apiTheme?.themecode && apiTheme?.themedetails?.color) {
        const { color } = apiTheme.themedetails
        const primaryColor = color.primary
        const secondaryColor = color.secondary
        const normHex = (h: string) => h.toLowerCase().trim()

        // Check if API colors match any of the 7 static themes
        const matchesExisting = Object.values(result).some(
            (t) =>
                normHex(t.colors[500]) === normHex(primaryColor) &&
                normHex(t.secondaryColors[500]) === normHex(secondaryColor)
        )

        if (!matchesExisting) {
            // Colors don't match — create new theme entry from API
            const primaryShades = generateColorShades(primaryColor)
            const secondaryShades = generateColorShades(secondaryColor)
            const themeKey = apiTheme.themecode.toLowerCase()

            result[themeKey] = {
                name: apiTheme.themecode,
                nameKey: `theme.${themeKey}`,
                description: 'User theme',
                descriptionKey: `theme.${themeKey}Desc`,
                preview: primaryColor,
                colors: { ...primaryShades, 950: primaryShades[900] },
                secondaryColors: {
                    ...secondaryShades,
                    950: secondaryShades[900],
                },
            }
        }
    }

    return result
}

/**
 * Get available themes - exported for use in other components
 * Always call this at runtime, not at module level
 */
export function getAvailableThemes(
    apiTheme?: ApiThemeConfig | null
): ThemesMap {
    return buildThemesForClient(apiTheme)
}

/**
 * Resolve API theme to the correct theme key.
 * If API colors match a static theme, returns that key (e.g., "teal").
 * If not, returns the themecode as key (new entry will be created).
 * If no API theme, returns the client default key.
 */
export function resolveApiThemeKey(apiTheme?: ApiThemeConfig | null): ThemeKey {
    if (!apiTheme?.themecode || !apiTheme?.themedetails?.color) {
        return getDefaultThemeKey()
    }
    const { color } = apiTheme.themedetails
    const normHex = (h: string) => h.toLowerCase().trim()
    const themes = buildThemesForClient()

    // Check if API colors match any static theme
    for (const [key, t] of Object.entries(themes)) {
        if (
            normHex(t.colors[500]) === normHex(color.primary) &&
            normHex(t.secondaryColors[500]) === normHex(color.secondary)
        ) {
            return key
        }
    }
    // No match — return themecode (buildThemesForClient will create a new entry)
    return apiTheme.themecode.toLowerCase()
}

type ActiveThemeState = ThemeKey | 'custom'

// Apply preset theme to document
export function applyPresetTheme(
    themeKey: ThemeKey,
    apiTheme?: ApiThemeConfig | null
) {
    const themes = buildThemesForClient(apiTheme)
    const theme = themes[themeKey]
    if (!theme) return
    const root = document.documentElement

    // Apply primary colors
    Object.entries(theme.colors).forEach(([shade, value]) => {
        root.style.setProperty(`--color-primary-${shade}`, value as string)
    })

    // Apply secondary colors if theme has them (e.g., Nvest brand theme)
    if ('secondaryColors' in theme && theme.secondaryColors) {
        Object.entries(theme.secondaryColors).forEach(([shade, value]) => {
            root.style.setProperty(
                `--color-secondary-${shade}`,
                value as string
            )
        })
    }

    // Save theme selection
    sessionStorage.setItem('app-theme', themeKey)
    sessionStorage.removeItem('app-theme-custom-id')

    // Persist API theme colors so getSavedTheme can restore without API data
    if (apiTheme?.themecode && apiTheme?.themedetails) {
        sessionStorage.setItem(
            'app-theme-api-colors',
            JSON.stringify({
                colors: theme.colors,
                secondaryColors: theme.secondaryColors,
            })
        )
    } else {
        sessionStorage.removeItem('app-theme-api-colors')
    }
}

// Apply custom theme to document
function applyCustomTheme(customTheme: CustomTheme) {
    const root = document.documentElement

    // Apply primary color shades
    Object.entries(customTheme.primaryShades).forEach(([shade, value]) => {
        root.style.setProperty(`--color-primary-${shade}`, value)
    })

    // Apply secondary color shades
    Object.entries(customTheme.secondaryShades).forEach(([shade, value]) => {
        root.style.setProperty(`--color-secondary-${shade}`, value)
    })

    // Mark as custom theme
    sessionStorage.setItem('app-theme', 'custom')
    sessionStorage.setItem('app-theme-custom-id', customTheme.id)

    // Update custom themes storage with active ID
    const storage = loadCustomThemes()
    storage.activeCustomId = customTheme.id
    saveCustomThemes(storage)
}

// Get default theme key - always the client's brand theme
function getDefaultThemeKey(): ThemeKey {
    const config = getClientConfig()
    return config.shortName.toLowerCase()
}

// Get saved theme (preset or custom indicator)
function getSavedTheme(): ActiveThemeState {
    const saved = sessionStorage.getItem('app-theme')
    if (saved === 'custom') {
        return 'custom'
    }
    const themes = buildThemesForClient()
    if (saved && saved in themes) {
        return saved as ThemeKey
    }
    // Check if saved theme is an API theme (persisted colors in sessionStorage)
    if (saved && sessionStorage.getItem('app-theme-api-colors')) {
        return saved as ThemeKey
    }
    return getDefaultThemeKey()
}

// Get active custom theme ID
function getActiveCustomThemeId(): string | null {
    return sessionStorage.getItem('app-theme-custom-id')
}

// Initialize theme from sessionStorage - call this at app startup
export function initializeTheme() {
    const savedTheme = getSavedTheme()

    if (savedTheme === 'custom') {
        // Load and apply custom theme
        const storage = loadCustomThemes()
        const customId = getActiveCustomThemeId() || storage.activeCustomId

        if (customId) {
            const customTheme = storage.themes.find((t) => t.id === customId)
            if (customTheme) {
                applyCustomTheme(customTheme)
                return
            }
        }
        // Fallback to default if custom theme not found
        applyPresetTheme(getDefaultThemeKey())
    } else {
        // Try applying from static themes first
        const themes = buildThemesForClient()
        if (savedTheme in themes) {
            applyPresetTheme(savedTheme)
        } else {
            // API theme — restore colors from sessionStorage
            const savedColors = sessionStorage.getItem('app-theme-api-colors')
            if (savedColors) {
                const { colors, secondaryColors } = JSON.parse(savedColors)
                const root = document.documentElement
                Object.entries(colors).forEach(([shade, value]) => {
                    root.style.setProperty(
                        `--color-primary-${shade}`,
                        value as string
                    )
                })
                Object.entries(secondaryColors).forEach(([shade, value]) => {
                    root.style.setProperty(
                        `--color-secondary-${shade}`,
                        value as string
                    )
                })
                sessionStorage.setItem('app-theme', savedTheme)
            } else {
                applyPresetTheme(getDefaultThemeKey())
            }
        }
    }
}

interface ThemeSwitcherProps {
    variant?: 'grid' | 'inline'
    showLabels?: boolean
    className?: string
    apiTheme?: ApiThemeConfig | null | undefined
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
    variant = 'grid',
    showLabels = true,
    className = '',
    apiTheme,
}) => {
    const { t } = useTranslation()
    const [activeTheme, setActiveTheme] =
        useState<ActiveThemeState>(getSavedTheme)
    const [activeCustomId, setActiveCustomId] = useState<string | null>(
        getActiveCustomThemeId
    )
    const [focusedIndex, setFocusedIndex] = useState<number>(-1)
    const [customModalOpen, setCustomModalOpen] = useState(false)

    // Build themes at render time (after client config is initialized)
    const themes = useMemo(() => buildThemesForClient(apiTheme), [apiTheme])
    const themeEntries = useMemo(() => Object.entries(themes), [themes])

    // Get client brand theme key (all clients have a brand theme now)
    const config = getClientConfig()
    const clientBrandKey = config.shortName.toLowerCase()

    // Sync active theme from sessionStorage (respects user's manual selection)
    // Only auto-apply API theme if no user preference is saved
    useEffect(() => {
        if (apiTheme === undefined) return // Data not loaded yet

        const savedTheme = sessionStorage.getItem('app-theme')

        // If user has a saved preference that exists in current themes, respect it
        if (savedTheme && savedTheme in themes) {
            setActiveTheme(savedTheme as ThemeKey)
            return
        }

        // No saved preference or saved theme not found — apply based on API response
        if (apiTheme?.themecode && apiTheme?.themedetails) {
            const resolvedKey = resolveApiThemeKey(apiTheme)
            setActiveTheme(resolvedKey)
            applyPresetTheme(resolvedKey, apiTheme)
        } else {
            setActiveTheme(clientBrandKey)
            applyPresetTheme(clientBrandKey)
        }
    }, [apiTheme, clientBrandKey, themes])

    const handleThemeChange = useCallback(
        (themeKey: ThemeKey) => {
            setActiveTheme(themeKey)
            setActiveCustomId(null)

            // Always rebuild fresh with current apiTheme to ensure API card is included
            const freshThemes = buildThemesForClient(apiTheme)
            const theme = freshThemes[themeKey]

            if (!theme) return

            const root = document.documentElement
            Object.entries(theme.colors).forEach(([shade, value]) => {
                root.style.setProperty(
                    `--color-primary-${shade}`,
                    value as string
                )
            })
            if (theme.secondaryColors) {
                Object.entries(theme.secondaryColors).forEach(
                    ([shade, value]) => {
                        root.style.setProperty(
                            `--color-secondary-${shade}`,
                            value as string
                        )
                    }
                )
            }
            sessionStorage.setItem('app-theme', themeKey)
            sessionStorage.removeItem('app-theme-custom-id')
        },
        [apiTheme]
    )

    // Handle applying a custom theme
    const handleApplyCustomTheme = useCallback((customTheme: CustomTheme) => {
        setActiveTheme('custom')
        setActiveCustomId(customTheme.id)
        applyCustomTheme(customTheme)
    }, [])

    // Open custom theme modal
    const handleOpenCustomModal = useCallback(() => {
        setCustomModalOpen(true)
    }, [])

    // Keyboard navigation for inline variant
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent, index: number) => {
            const keys = Object.keys(themes)

            switch (e.key) {
                case 'ArrowRight':
                case 'ArrowDown': {
                    e.preventDefault()
                    const nextIndex = (index + 1) % keys.length
                    setFocusedIndex(nextIndex)
                    break
                }
                case 'ArrowLeft':
                case 'ArrowUp': {
                    e.preventDefault()
                    const prevIndex = (index - 1 + keys.length) % keys.length
                    setFocusedIndex(prevIndex)
                    break
                }
                case 'Enter':
                case ' ':
                    e.preventDefault()
                    handleThemeChange(keys[index])
                    break
            }
        },
        [handleThemeChange]
    )

    // Inline variant - compact theme swatches
    if (variant === 'inline') {
        return (
            <>
                <div
                    className={clsx(
                        'flex items-center gap-1.5 sm:gap-2',
                        className
                    )}
                    role="radiogroup"
                    aria-label={t('theme.selectTheme', 'Select color theme')}
                >
                    {themeEntries.map(([key, theme], index) => (
                        <button
                            key={key}
                            onClick={() => handleThemeChange(key as ThemeKey)}
                            onKeyDown={(e) => handleKeyDown(e, index)}
                            onFocus={() => setFocusedIndex(index)}
                            onBlur={() => setFocusedIndex(-1)}
                            tabIndex={
                                focusedIndex === -1 && index === 0
                                    ? 0
                                    : focusedIndex === index
                                      ? 0
                                      : -1
                            }
                            role="radio"
                            aria-checked={activeTheme === key}
                            aria-label={t(theme.nameKey, theme.name)}
                            className={clsx(
                                // Base styles
                                'relative w-7 h-7 sm:w-8 sm:h-8 rounded-full',
                                'transition-all duration-300 ease-out',
                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2',
                                'focus-visible:ring-primary-500 dark:focus-visible:ring-primary-400',
                                'dark:focus-visible:ring-offset-slate-900',
                                // Hover effects
                                'hover:scale-110 hover:shadow-lg hover:shadow-black/20',
                                'dark:hover:shadow-black/40',
                                // Active state
                                activeTheme === key
                                    ? clsx(
                                          'ring-2 ring-offset-2 ring-white dark:ring-slate-300',
                                          'scale-110 shadow-lg shadow-black/25',
                                          'dark:ring-offset-slate-800'
                                      )
                                    : 'ring-1 ring-white/60 dark:ring-slate-600/60',
                                // Pressed state
                                'active:scale-95'
                            )}
                            style={{ backgroundColor: theme.preview }}
                        >
                            {/* Selection indicator */}
                            {activeTheme === key && (
                                <span className="absolute inset-0 flex items-center justify-center animate-in zoom-in-50 duration-200">
                                    <Check
                                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white drop-shadow-md"
                                        strokeWidth={3}
                                    />
                                </span>
                            )}
                            {/* Shine effect */}
                            <span
                                className={clsx(
                                    'absolute inset-0 rounded-full',
                                    'bg-linear-to-br from-white/30 to-transparent',
                                    'pointer-events-none'
                                )}
                            />
                        </button>
                    ))}

                    {/* Custom Theme Button */}
                    <button
                        onClick={handleOpenCustomModal}
                        aria-label={t('theme.custom', 'Custom theme')}
                        className={clsx(
                            'relative w-7 h-7 sm:w-8 sm:h-8 rounded-full',
                            'transition-all duration-300 ease-out',
                            'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2',
                            'focus-visible:ring-primary-500 dark:focus-visible:ring-primary-400',
                            'dark:focus-visible:ring-offset-slate-900',
                            'hover:scale-110 hover:shadow-lg',
                            'active:scale-95',
                            // Custom active state
                            activeTheme === 'custom'
                                ? clsx(
                                      'ring-2 ring-offset-2 ring-white dark:ring-slate-300',
                                      'scale-110 shadow-lg shadow-black/25',
                                      'dark:ring-offset-slate-800',
                                      'bg-linear-to-br from-primary-500 to-secondary-500'
                                  )
                                : clsx(
                                      'border-2 border-dashed border-slate-300 dark:border-slate-600',
                                      'bg-white/80 dark:bg-slate-700/80',
                                      'hover:border-primary-400 dark:hover:border-primary-500'
                                  )
                        )}
                    >
                        {activeTheme === 'custom' ? (
                            <Check
                                className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white drop-shadow-md absolute inset-0 m-auto"
                                strokeWidth={3}
                            />
                        ) : (
                            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 dark:text-slate-500 absolute inset-0 m-auto" />
                        )}
                    </button>
                </div>

                {/* Custom Theme Modal */}
                <CustomThemeModal
                    isOpen={customModalOpen}
                    onClose={() => setCustomModalOpen(false)}
                    onApplyTheme={handleApplyCustomTheme}
                    activeThemeId={activeCustomId}
                />
            </>
        )
    }

    // Grid variant - full theme cards
    return (
        <div className={clsx('space-y-4', className)}>
            {/* Header */}
            <div className="flex items-center gap-3">
                <div
                    className={clsx(
                        'w-10 h-10 rounded-xl flex items-center justify-center',
                        'bg-linear-to-br from-primary-100 to-primary-50',
                        'dark:from-slate-700 dark:to-slate-800',
                        'border border-primary-200-60 dark:border-slate-700',
                        'shadow-xs'
                    )}
                >
                    <Palette className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                        {t('theme.colorTheme', 'Color Theme')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(
                            'theme.selectPreference',
                            'Choose your preferred color scheme'
                        )}
                    </p>
                </div>
            </div>

            {/* Theme Grid */}
            <div
                className="grid grid-cols-2 sm:grid-cols-3 gap-3"
                role="radiogroup"
                aria-label={t('theme.selectTheme', 'Select color theme')}
            >
                {themeEntries.map(([key, theme], index) => {
                    const isActive = activeTheme === key

                    return (
                        <button
                            key={key}
                            onClick={() => handleThemeChange(key as ThemeKey)}
                            onKeyDown={(e) => handleKeyDown(e, index)}
                            role="radio"
                            aria-checked={isActive}
                            tabIndex={isActive ? 0 : -1}
                            className={clsx(
                                // Base styles
                                'relative p-3.5 sm:p-4 rounded-xl text-left',
                                'transition-all duration-300 ease-out',
                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                                'focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
                                'group overflow-hidden',
                                // Border and background
                                isActive
                                    ? clsx(
                                          'border-2 border-primary-500 dark:border-primary-400',
                                          'bg-primary-50-80 dark:bg-slate-800',
                                          'shadow-lg shadow-primary-500-10 dark:shadow-primary-500-5'
                                      )
                                    : clsx(
                                          'border-2 border-slate-200 dark:border-slate-700',
                                          'bg-white/80 dark:bg-slate-800 backdrop-blur-xs',
                                          'hover:border-primary-300 dark:hover:border-primary-600',
                                          'hover:bg-slate-50/80 dark:hover:bg-slate-700',
                                          'hover:shadow-md hover:-translate-y-0.5'
                                      ),
                                // Active press effect
                                'active:scale-[0.98]'
                            )}
                        >
                            {/* Gradient overlay for active state */}
                            {isActive && (
                                <div
                                    className={clsx(
                                        'absolute inset-0 opacity-10',
                                        'bg-linear-to-br from-primary-400 to-primary-600',
                                        'pointer-events-none'
                                    )}
                                />
                            )}

                            {/* Color preview swatches - 2 rows with labels, 4 blocks each */}
                            <div className="relative space-y-1 mb-3">
                                {/* Primary colors row */}
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 w-10 shrink-0">
                                        {t('theme.primary', 'Primary')}
                                    </span>
                                    <div className="relative flex gap-0.5 flex-1">
                                        {[400, 500, 600, 700].map(
                                            (shade, idx) => (
                                                <div
                                                    key={`primary-${shade}`}
                                                    className={clsx(
                                                        'h-4 flex-1 transition-transform duration-200',
                                                        'group-hover:scale-y-110',
                                                        idx === 0 &&
                                                            'rounded-l-md',
                                                        idx === 3 &&
                                                            'rounded-r-md'
                                                    )}
                                                    style={{
                                                        backgroundColor:
                                                            theme.colors[
                                                                shade as keyof typeof theme.colors
                                                            ],
                                                        transitionDelay: `${idx * 50}ms`,
                                                    }}
                                                />
                                            )
                                        )}
                                    </div>
                                </div>
                                {/* Secondary colors row */}
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 w-10 shrink-0">
                                        {t('theme.secondary', 'Accent')}
                                    </span>
                                    <div className="relative flex gap-0.5 flex-1">
                                        {[400, 500, 600, 700].map(
                                            (shade, idx) => (
                                                <div
                                                    key={`secondary-${shade}`}
                                                    className={clsx(
                                                        'h-4 flex-1 transition-transform duration-200',
                                                        'group-hover:scale-y-110',
                                                        idx === 0 &&
                                                            'rounded-l-md',
                                                        idx === 3 &&
                                                            'rounded-r-md'
                                                    )}
                                                    style={{
                                                        backgroundColor:
                                                            theme
                                                                .secondaryColors[
                                                                shade as keyof typeof theme.secondaryColors
                                                            ],
                                                        transitionDelay: `${(idx + 4) * 50}ms`,
                                                    }}
                                                />
                                            )
                                        )}
                                    </div>
                                </div>
                                {/* Shine overlay */}
                                <div
                                    className={clsx(
                                        'absolute inset-0 rounded-lg',
                                        'bg-linear-to-r from-white/0 via-white/20 to-white/0',
                                        'translate-x-[-100%] group-hover:translate-x-[100%]',
                                        'transition-transform duration-700 ease-out',
                                        'pointer-events-none'
                                    )}
                                />
                            </div>

                            {/* Labels */}
                            {showLabels && (
                                <div className="relative">
                                    <div className="flex items-center gap-2">
                                        <p
                                            className={clsx(
                                                'font-semibold text-sm tracking-tight',
                                                'text-slate-800 dark:text-slate-100',
                                                isActive &&
                                                    'text-primary-700 dark:text-primary-300'
                                            )}
                                        >
                                            {t(theme.nameKey, theme.name)}
                                        </p>
                                        {/* "Your Brand" badge for client's brand theme */}
                                        {key === clientBrandKey && (
                                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 rounded">
                                                {t(
                                                    'theme.yourBrand',
                                                    'Your Brand'
                                                )}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {t(
                                            theme.descriptionKey,
                                            theme.description
                                        )}
                                    </p>
                                </div>
                            )}

                            {/* Active indicator badge */}
                            {isActive && (
                                <div
                                    className={clsx(
                                        'absolute top-2.5 right-2.5',
                                        'w-5 h-5 rounded-full',
                                        'bg-primary-500 dark:bg-primary-400',
                                        'flex items-center justify-center',
                                        'shadow-md animate-in zoom-in-50 duration-300'
                                    )}
                                >
                                    <Check
                                        className="w-3 h-3 text-white"
                                        strokeWidth={3}
                                    />
                                </div>
                            )}

                            {/* Premium sparkle for active */}
                            {isActive && (
                                <Sparkles
                                    className={clsx(
                                        'absolute bottom-2 right-2',
                                        'w-4 h-4 text-primary-400-50 dark:dark-text-primary-500-50',
                                        'animate-pulse'
                                    )}
                                />
                            )}
                        </button>
                    )
                })}

                {/* Custom Theme Card */}
                <button
                    onClick={handleOpenCustomModal}
                    className={clsx(
                        'relative p-3.5 sm:p-4 rounded-xl text-left',
                        'transition-all duration-300 ease-out',
                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                        'focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
                        'group overflow-hidden',
                        activeTheme === 'custom'
                            ? clsx(
                                  'border-2 border-primary-500 dark:border-primary-400',
                                  'bg-primary-50-80 dark:bg-slate-800',
                                  'shadow-lg shadow-primary-500-10 dark:shadow-primary-500-5'
                              )
                            : clsx(
                                  'border-2 border-dashed border-slate-300 dark:border-slate-600',
                                  'bg-white/80 dark:bg-slate-800 backdrop-blur-xs',
                                  'hover:border-primary-400 dark:hover:border-primary-500',
                                  'hover:bg-slate-50/80 dark:hover:bg-slate-700',
                                  'hover:shadow-md hover:-translate-y-0.5'
                              ),
                        'active:scale-[0.98]'
                    )}
                >
                    {/* Gradient overlay for active state */}
                    {activeTheme === 'custom' && (
                        <div
                            className={clsx(
                                'absolute inset-0 opacity-10',
                                'bg-linear-to-br from-primary-400 via-secondary-400 to-primary-600',
                                'pointer-events-none'
                            )}
                        />
                    )}

                    {/* Custom preview - gradient swatches or plus icon */}
                    <div className="relative flex gap-0.5 mb-3">
                        {activeTheme === 'custom' ? (
                            // Show gradient when custom is active
                            [500, 600, 700, 800].map((shade, idx) => (
                                <div
                                    key={shade}
                                    className={clsx(
                                        'h-6 sm:h-7 flex-1 transition-transform duration-200',
                                        'group-hover:scale-y-110',
                                        idx === 0 && 'rounded-l-lg',
                                        idx === 3 && 'rounded-r-lg',
                                        idx < 2
                                            ? 'bg-primary-500'
                                            : 'bg-secondary-500'
                                    )}
                                    style={{ transitionDelay: `${idx * 50}ms` }}
                                />
                            ))
                        ) : (
                            // Show plus icon when not active
                            <div className="h-6 sm:h-7 flex-1 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                                <Plus className="w-5 h-5 text-slate-400 dark:text-slate-500 group-hover:text-primary-500 transition-colors" />
                            </div>
                        )}
                    </div>

                    {/* Labels */}
                    {showLabels && (
                        <div className="relative">
                            <p
                                className={clsx(
                                    'font-semibold text-sm tracking-tight',
                                    'text-slate-800 dark:text-slate-100',
                                    activeTheme === 'custom' &&
                                        'text-primary-700 dark:text-primary-300'
                                )}
                            >
                                {t('theme.custom', 'Custom')}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {t('theme.customDesc', 'Create your own')}
                            </p>
                        </div>
                    )}

                    {/* Active indicator badge */}
                    {activeTheme === 'custom' && (
                        <div
                            className={clsx(
                                'absolute top-2.5 right-2.5',
                                'w-5 h-5 rounded-full',
                                'bg-primary-500 dark:bg-primary-400',
                                'flex items-center justify-center',
                                'shadow-md animate-in zoom-in-50 duration-300'
                            )}
                        >
                            <Check
                                className="w-3 h-3 text-white"
                                strokeWidth={3}
                            />
                        </div>
                    )}

                    {/* Premium sparkle for active custom */}
                    {activeTheme === 'custom' && (
                        <Sparkles
                            className={clsx(
                                'absolute bottom-2 right-2',
                                'w-4 h-4 text-secondary-400-50 dark:text-secondary-500-50',
                                'animate-pulse'
                            )}
                        />
                    )}
                </button>
            </div>

            {/* Custom Theme Modal */}
            <CustomThemeModal
                isOpen={customModalOpen}
                onClose={() => setCustomModalOpen(false)}
                onApplyTheme={handleApplyCustomTheme}
                activeThemeId={activeCustomId}
            />
        </div>
    )
}

// Hook for theme management
export function useTheme() {
    const [theme, setTheme] = useState<ActiveThemeState>(getSavedTheme)
    const [customThemeId, setCustomThemeId] = useState<string | null>(
        getActiveCustomThemeId
    )

    // Build themes at hook initialization (after client config is ready)
    const themes = useMemo(() => buildThemesForClient(), [])

    const changeTheme = useCallback((themeKey: ThemeKey) => {
        setTheme(themeKey)
        setCustomThemeId(null)
        applyPresetTheme(themeKey)
    }, [])

    const changeToCustomTheme = useCallback((customTheme: CustomTheme) => {
        setTheme('custom')
        setCustomThemeId(customTheme.id)
        applyCustomTheme(customTheme)
    }, [])

    // Reset to client's default theme
    const resetToDefault = useCallback(() => {
        const defaultKey = getDefaultThemeKey()
        setTheme(defaultKey)
        setCustomThemeId(null)
        applyPresetTheme(defaultKey)
    }, [])

    useEffect(() => {
        initializeTheme()
    }, [])

    return {
        theme,
        customThemeId,
        isCustomTheme: theme === 'custom',
        changeTheme,
        changeToCustomTheme,
        resetToDefault,
        themes,
        defaultThemeKey: getDefaultThemeKey(),
    }
}

export default ThemeSwitcher
