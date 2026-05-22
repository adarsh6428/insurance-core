/**
 * Theme Colors Utility
 * Centralized color definitions with dark mode support
 * Uses CSS custom properties for theme customization
 */

// Base color variants with dark mode support
// Using solid dark colors (no opacity modifiers) for better visibility
export const themeColors = {
    // Primary theme color (customizable via CSS variables)
    primary: {
        bg: 'bg-primary-50 dark:bg-slate-800',
        bgSolid: 'bg-primary-500 dark:bg-primary-600',
        border: 'border-primary-200 dark:border-primary-700',
        text: 'text-primary-700 dark:text-primary-300',
        textStrong: 'text-primary-800 dark:text-primary-200',
        textMuted: 'text-primary-600 dark:text-primary-400',
    },

    // Success (green)
    success: {
        bg: 'bg-emerald-50 dark:bg-slate-800',
        bgSolid: 'bg-emerald-500 dark:bg-emerald-600',
        border: 'border-emerald-200 dark:border-emerald-700',
        text: 'text-emerald-700 dark:text-emerald-300',
        textStrong: 'text-emerald-800 dark:text-emerald-200',
    },

    // Warning (amber)
    warning: {
        bg: 'bg-amber-50 dark:bg-slate-800',
        bgSolid: 'bg-amber-500 dark:bg-amber-600',
        border: 'border-amber-200 dark:border-amber-700',
        text: 'text-amber-700 dark:text-amber-300',
        textStrong: 'text-amber-800 dark:text-amber-200',
    },

    // Danger (red)
    danger: {
        bg: 'bg-red-50 dark:bg-slate-800',
        bgSolid: 'bg-red-500 dark:bg-red-600',
        border: 'border-red-200 dark:border-red-700',
        text: 'text-red-700 dark:text-red-300',
        textStrong: 'text-red-800 dark:text-red-200',
    },

    // Info (blue)
    info: {
        bg: 'bg-blue-50 dark:bg-slate-800',
        bgSolid: 'bg-blue-500 dark:bg-blue-600',
        border: 'border-blue-200 dark:border-blue-700',
        text: 'text-blue-700 dark:text-blue-300',
        textStrong: 'text-blue-800 dark:text-blue-200',
    },

    // Secondary Primary (for accent variations)
    secondaryPrimary: {
        bg: 'bg-primary-100 dark:bg-slate-800',
        bgSolid: 'bg-primary-600 dark:bg-primary-500',
        border: 'border-primary-300 dark:border-primary-700',
        text: 'text-primary-600 dark:text-primary-400',
        textStrong: 'text-primary-700 dark:text-primary-300',
    },

    // Orange
    orange: {
        bg: 'bg-orange-50 dark:bg-slate-800',
        bgSolid: 'bg-orange-500 dark:bg-orange-600',
        border: 'border-orange-200 dark:border-orange-700',
        text: 'text-orange-700 dark:text-orange-300',
        textStrong: 'text-orange-800 dark:text-orange-200',
    },

    // Cyan
    cyan: {
        bg: 'bg-cyan-50 dark:bg-slate-800',
        bgSolid: 'bg-cyan-500 dark:bg-cyan-600',
        border: 'border-cyan-200 dark:border-cyan-700',
        text: 'text-cyan-700 dark:text-cyan-300',
        textStrong: 'text-cyan-800 dark:text-cyan-200',
    },

    // Neutral (gray)
    neutral: {
        bg: 'bg-gray-50 dark:bg-slate-800',
        bgSolid: 'bg-gray-500 dark:bg-slate-600',
        border: 'border-gray-200 dark:border-slate-700',
        text: 'text-gray-700 dark:text-gray-300',
        textStrong: 'text-gray-800 dark:text-gray-200',
        textMuted: 'text-gray-500 dark:text-gray-400',
    },
} as const

// Section icon colors (for Section component iconColor prop)
export const sectionIconColors = {
    primary: 'text-primary-600 dark:text-primary-400',
    blue: 'text-blue-600 dark:text-blue-400',
    green: 'text-emerald-600 dark:text-emerald-400',
    amber: 'text-amber-600 dark:text-amber-400',
    orange: 'text-orange-600 dark:text-orange-400',
    red: 'text-red-600 dark:text-red-400',
    cyan: 'text-cyan-600 dark:text-cyan-400',
} as const

// Color palette for rotating through sections (e.g., coverage groups)
export const sectionColorPalette = [
    themeColors.primary,
    themeColors.info,
    themeColors.success,
    themeColors.secondaryPrimary,
] as const

// Get color scheme by index (cycles through palette)
export const getColorScheme = (index: number) => {
    return sectionColorPalette[index % sectionColorPalette.length]
}

// Input/form field styles
export const inputStyles = {
    base: 'bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 text-gray-900 dark:text-gray-100',
    focus: 'focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-primary-500 dark:focus:border-primary-400',
    error: 'border-red-300 dark:border-red-700',
    disabled: 'bg-gray-100 dark:bg-slate-700 cursor-not-allowed',
} as const

// Button styles
export const buttonStyles = {
    primary:
        'bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white',
    secondary:
        'bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-300',
    success:
        'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white',
    danger: 'bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 text-white',
    ghost: 'hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-600 dark:text-gray-400',
} as const

// ==============================================
// TYPOGRAPHY SYSTEM
// ==============================================
export const typography = {
    // Headings
    h1: 'text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100',
    h2: 'text-xl md:text-2xl font-semibold text-gray-900 dark:text-gray-100',
    h3: 'text-lg font-semibold text-gray-900 dark:text-gray-100',
    h4: 'text-base font-medium text-gray-900 dark:text-gray-100',

    // Body text
    body: 'text-base text-gray-700 dark:text-gray-300',
    bodySmall: 'text-sm text-gray-600 dark:text-gray-400',

    // Labels and captions
    label: 'text-sm font-medium text-gray-700 dark:text-gray-300',
    caption: 'text-xs text-gray-500 dark:text-gray-400',

    // Subtle/muted text (WCAG compliant - uses 600 instead of 400/500)
    muted: 'text-sm text-gray-600 dark:text-gray-400',
    subtle: 'text-xs text-gray-600 dark:text-gray-400',
} as const

// ==============================================
// SHADOW SYSTEM
// ==============================================
export const shadows = {
    none: 'shadow-none',
    sm: 'shadow-xs',
    md: 'shadow-md',
    lg: 'shadow-lg',
    xl: 'shadow-xl',
    // Card shadows with subtle color tint
    card: 'shadow-xs hover:shadow-md transition-shadow duration-200',
    cardElevated: 'shadow-md hover:shadow-lg transition-shadow duration-200',
    // Focus shadows (for accessibility)
    focus: 'shadow-[0_0_0_3px_rgba(59,130,246,0.5)] dark:shadow-[0_0_0_3px_rgba(96,165,250,0.5)]',
    focusPrimary: 'shadow-[0_0_0_3px_var(--color-primary-500)/0.3]',
} as const

// ==============================================
// BORDER RADIUS SYSTEM
// ==============================================
export const borderRadius = {
    none: 'rounded-none',
    sm: 'rounded-md', // 6px - small buttons, badges
    md: 'rounded-lg', // 8px - standard buttons, inputs
    lg: 'rounded-xl', // 12px - cards, modals, sections
    xl: 'rounded-2xl', // 16px - large cards, dialogs
    full: 'rounded-full', // Pills, avatars
} as const

// ==============================================
// SPACING SCALE (for consistency reference)
// ==============================================
export const spacing = {
    section: 'p-6', // Section padding
    card: 'p-4 md:p-5', // Card padding
    input: 'px-4 py-2.5', // Input padding
    button: 'px-4 py-2', // Button padding
    buttonSm: 'px-3 py-1.5', // Small button
    buttonLg: 'px-6 py-3', // Large button
    gap: {
        xs: 'gap-1',
        sm: 'gap-2',
        md: 'gap-3',
        lg: 'gap-4',
        xl: 'gap-6',
    },
} as const

// ==============================================
// ACCESSIBILITY HELPERS
// ==============================================
export const a11y = {
    // Focus ring styles (keyboard navigation)
    focusRing:
        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
    focusRingInset:
        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
    // Screen reader only
    srOnly: 'sr-only',
    // Skip link for keyboard users
    skipLink:
        'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-primary-600 text-white px-4 py-2 rounded-lg z-50',
} as const

// ==============================================
// TRANSITIONS
// ==============================================
export const transitions = {
    fast: 'transition-all duration-150 ease-in-out',
    normal: 'transition-all duration-200 ease-in-out',
    slow: 'transition-all duration-300 ease-in-out',
    colors: 'transition-colors duration-200',
    transform: 'transition-transform duration-200',
} as const

export type ThemeColorKey = keyof typeof themeColors
export type SectionIconColorKey = keyof typeof sectionIconColors
