/**
 * Color Utilities for Custom Theme Generation
 *
 * Provides functions to convert colors between formats and
 * generate full shade palettes (50-900) from a single base color.
 */

// =============================================================================
// RGB Conversion (for CSS variable opacity support)
// =============================================================================

/**
 * Convert hex color to RGB string (comma-separated)
 * Useful for CSS variables with opacity support: rgba(var(--color-rgb), 0.5)
 *
 * @param hex - Hex color (with or without #, 3 or 6 digits)
 * @returns RGB string like "255, 128, 0" or null if invalid
 *
 * @example
 * hexToRgb('#ff8000') // "255, 128, 0"
 * hexToRgb('f80')     // "255, 136, 0"
 */
export function hexToRgb(hex: string): string | null {
    const cleanHex = hex.replace('#', '')

    if (cleanHex.length !== 6 && cleanHex.length !== 3) {
        return null
    }

    let r: number, g: number, b: number

    if (cleanHex.length === 3) {
        r = parseInt(cleanHex[0] + cleanHex[0], 16)
        g = parseInt(cleanHex[1] + cleanHex[1], 16)
        b = parseInt(cleanHex[2] + cleanHex[2], 16)
    } else {
        r = parseInt(cleanHex.substring(0, 2), 16)
        g = parseInt(cleanHex.substring(2, 4), 16)
        b = parseInt(cleanHex.substring(4, 6), 16)
    }

    if (isNaN(r) || isNaN(g) || isNaN(b)) {
        return null
    }

    return `${r}, ${g}, ${b}`
}

/**
 * Convert hex color to RGB object
 *
 * @param hex - Hex color string
 * @returns Object with r, g, b values (0-255) or null if invalid
 */
export function hexToRgbObject(
    hex: string
): { r: number; g: number; b: number } | null {
    const rgb = hexToRgb(hex)
    if (!rgb) return null

    const [r, g, b] = rgb.split(', ').map(Number)
    return { r, g, b }
}

/**
 * Apply theme colors to CSS variables with RGB variants
 * Sets both --color-name and --color-name-rgb for opacity support
 *
 * @param colors - Object of color name to hex value
 * @param prefix - CSS variable prefix (default: '--color')
 *
 * @example
 * applyColorsToRoot({ primary: '#3b82f6', secondary: '#f59e0b' })
 * // Sets: --color-primary: #3b82f6; --color-primary-rgb: 59, 130, 246;
 */
export function applyColorsToRoot(
    colors: Record<string, string>,
    prefix: string = '--color'
): void {
    const root = document.documentElement

    Object.entries(colors).forEach(([key, value]) => {
        // Convert camelCase to kebab-case
        const cssVarName = `${prefix}-${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`

        // Set hex value
        root.style.setProperty(cssVarName, value)

        // Set RGB value for opacity support
        const rgb = hexToRgb(value)
        if (rgb) {
            root.style.setProperty(`${cssVarName}-rgb`, rgb)
        }
    })
}

// =============================================================================
// Color Shades Generation
// =============================================================================

export interface ColorShades {
    50: string
    100: string
    200: string
    300: string
    400: string
    500: string
    600: string
    700: string
    800: string
    900: string
}

interface HSL {
    h: number // 0-360
    s: number // 0-100
    l: number // 0-100
}

/**
 * Convert hex color to HSL
 */
export function hexToHSL(hex: string): HSL {
    // Remove # if present
    hex = hex.replace(/^#/, '')

    // Parse hex values
    const r = parseInt(hex.slice(0, 2), 16) / 255
    const g = parseInt(hex.slice(2, 4), 16) / 255
    const b = parseInt(hex.slice(4, 6), 16) / 255

    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const l = (max + min) / 2

    let h = 0
    let s = 0

    if (max !== min) {
        const d = max - min
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min)

        switch (max) {
            case r:
                h = ((g - b) / d + (g < b ? 6 : 0)) / 6
                break
            case g:
                h = ((b - r) / d + 2) / 6
                break
            case b:
                h = ((r - g) / d + 4) / 6
                break
        }
    }

    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100),
    }
}

/**
 * Convert HSL to hex color
 */
export function hslToHex(h: number, s: number, l: number): string {
    s /= 100
    l /= 100

    const c = (1 - Math.abs(2 * l - 1)) * s
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
    const m = l - c / 2

    let r = 0,
        g = 0,
        b = 0

    if (h >= 0 && h < 60) {
        r = c
        g = x
        b = 0
    } else if (h >= 60 && h < 120) {
        r = x
        g = c
        b = 0
    } else if (h >= 120 && h < 180) {
        r = 0
        g = c
        b = x
    } else if (h >= 180 && h < 240) {
        r = 0
        g = x
        b = c
    } else if (h >= 240 && h < 300) {
        r = x
        g = 0
        b = c
    } else {
        r = c
        g = 0
        b = x
    }

    const toHex = (n: number) => {
        const hex = Math.round((n + m) * 255).toString(16)
        return hex.length === 1 ? '0' + hex : hex
    }

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/**
 * Validate hex color format
 */
export function isValidHex(hex: string): boolean {
    return /^#?([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(hex)
}

/**
 * Normalize hex color (ensure # prefix and 6 digits)
 */
export function normalizeHex(hex: string): string {
    hex = hex.replace(/^#/, '')

    // Expand 3-digit hex to 6-digit
    if (hex.length === 3) {
        hex = hex
            .split('')
            .map((c) => c + c)
            .join('')
    }

    return `#${hex.toLowerCase()}`
}

/**
 * Lightness values for each shade (perceptually balanced)
 */
const LIGHTNESS_MAP: Record<keyof ColorShades, number> = {
    50: 97,
    100: 94,
    200: 86,
    300: 74,
    400: 62,
    500: 50,
    600: 42,
    700: 34,
    800: 26,
    900: 18,
}

/**
 * Saturation multipliers for each shade
 * Lighter shades are less saturated for a natural look
 */
const SATURATION_MULTIPLIER: Record<keyof ColorShades, number> = {
    50: 0.3,
    100: 0.4,
    200: 0.6,
    300: 0.8,
    400: 0.95,
    500: 1.0,
    600: 1.0,
    700: 0.95,
    800: 0.9,
    900: 0.85,
}

/**
 * Generate a full color shade palette (50-900) from a single base color
 * Uses HSL color model for perceptually smooth transitions
 *
 * @param baseHex - The base color in hex format (e.g., '#3b82f6')
 * @returns Object with shades from 50 to 900
 */
export function generateColorShades(baseHex: string): ColorShades {
    const normalized = normalizeHex(baseHex)
    const { h, s } = hexToHSL(normalized)

    const shades: Partial<ColorShades> = {}

    for (const [shade, lightness] of Object.entries(LIGHTNESS_MAP)) {
        const shadeKey = shade as unknown as keyof ColorShades
        const adjustedSaturation = Math.min(
            100,
            s * SATURATION_MULTIPLIER[shadeKey]
        )
        shades[shadeKey] = hslToHex(h, adjustedSaturation, lightness)
    }

    return shades as ColorShades
}

/**
 * Get contrasting text color (black or white) for a given background
 * Uses relative luminance calculation for accessibility
 *
 * @param hex - Background color in hex format
 * @returns '#000000' or '#ffffff'
 */
export function getContrastColor(hex: string): string {
    const normalized = normalizeHex(hex)

    // Parse RGB values
    const r = parseInt(normalized.slice(1, 3), 16)
    const g = parseInt(normalized.slice(3, 5), 16)
    const b = parseInt(normalized.slice(5, 7), 16)

    // Calculate relative luminance (WCAG formula)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255

    // Return black for light backgrounds, white for dark
    return luminance > 0.5 ? '#000000' : '#ffffff'
}

/**
 * Check if a color provides sufficient contrast against white/light backgrounds
 * Useful for warning users about colors that may be hard to see
 *
 * @param hex - Color to check
 * @returns true if the color has good contrast against light backgrounds
 */
export function hasGoodLightContrast(hex: string): boolean {
    const { l } = hexToHSL(hex)
    return l < 60 // Colors with lightness >= 60% may be hard to see on light backgrounds
}

/**
 * Check if a color provides sufficient contrast against dark backgrounds
 *
 * @param hex - Color to check
 * @returns true if the color has good contrast against dark backgrounds
 */
export function hasGoodDarkContrast(hex: string): boolean {
    const { l } = hexToHSL(hex)
    return l > 40 // Colors with lightness <= 40% may be hard to see on dark backgrounds
}

/**
 * Preset colors for quick selection in color picker
 */
export const PRESET_COLORS = {
    primary: [
        '#3b82f6', // Blue (default)
        '#6366f1', // Indigo
        '#8b5cf6', // Violet
        '#a855f7', // Purple
        '#ec4899', // Pink
        '#ef4444', // Red
        '#f97316', // Orange
        '#eab308', // Yellow
        '#22c55e', // Green
        '#14b8a6', // Teal
        '#06b6d4', // Cyan
        '#64748b', // Slate
    ],
    secondary: [
        '#f59e0b', // Amber (default)
        '#fb923c', // Orange
        '#fbbf24', // Yellow
        '#a3e635', // Lime
        '#34d399', // Emerald
        '#2dd4bf', // Teal
        '#38bdf8', // Sky
        '#818cf8', // Indigo
        '#c084fc', // Purple
        '#f472b6', // Pink
        '#fb7185', // Rose
        '#94a3b8', // Slate
    ],
}
