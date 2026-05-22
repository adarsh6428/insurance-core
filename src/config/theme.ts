/**
 * Centralized Theme Configuration
 * Change colors here and they apply everywhere!
 */

// ==============================================
// COLOR PALETTES - Pick your style!
// ==============================================

export const palettes = {
  // Royal Navy Blue - Rich & Luxurious
  navyBlue: {
    name: 'Navy Blue',
    description: 'Traditional corporate, trust & stability',
    primary: {
      50: '#eef2ff',
      100: '#dce4fc',
      200: '#b8c9f7',
      300: '#8aa4ed',
      400: '#5c7de0',
      500: '#3a5bc7',
      600: '#2845a8',
      700: '#1a3278',
      800: '#0f2052',
      900: '#081432',
    },
  },

  // Modern Slate - Neutral Professional
  slate: {
    name: 'Slate',
    description: 'Modern, minimal, sophisticated',
    primary: {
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
    },
  },

  // Royal Indigo - Modern Fintech
  indigo: {
    name: 'Indigo',
    description: 'Modern fintech, innovative',
    primary: {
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
    },
  },

  // Rich Emerald - Growth & Prosperity
  emerald: {
    name: 'Emerald',
    description: 'Wealth, growth, prosperity',
    primary: {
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
    },
  },

  // Ocean Teal - Fresh & Approachable
  teal: {
    name: 'Teal',
    description: 'Fresh, modern, approachable',
    primary: {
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
    },
  },

  // Warm Burgundy - Premium Luxury
  burgundy: {
    name: 'Burgundy',
    description: 'Premium, luxury, exclusive',
    primary: {
      50: '#fef2f2',
      100: '#fee2e2',
      200: '#fecaca',
      300: '#fca5a5',
      400: '#f87171',
      500: '#ef4444',
      600: '#dc2626',
      700: '#b91c1c',
      800: '#991b1b',
      900: '#7f1d1d',
    },
  },
};

// ==============================================
// ACCENT COLORS - Pair with primary
// ==============================================

export const accents = {
  amber: {
    name: 'Warm Amber',
    colors: {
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
    },
  },
  coral: {
    name: 'Coral',
    colors: {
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
    },
  },
  gold: {
    name: 'Gold',
    colors: {
      50: '#fefce8',
      100: '#fef9c3',
      200: '#fef08a',
      300: '#fde047',
      400: '#facc15',
      500: '#eab308',
      600: '#ca8a04',
      700: '#a16207',
      800: '#854d0e',
      900: '#713f12',
    },
  },
};

// ==============================================
// ACTIVE THEME - Change this to switch!
// ==============================================

export const activeTheme = {
  palette: 'navyBlue' as keyof typeof palettes,
  accent: 'amber' as keyof typeof accents,
};

// Get current colors
export const currentPalette = palettes[activeTheme.palette];
export const currentAccent = accents[activeTheme.accent];

// ==============================================
// SEMANTIC COLORS (Don't change these)
// ==============================================

export const semanticColors = {
  success: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',
    600: '#16a34a',
    700: '#15803d',
  },
  warning: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',
    600: '#d97706',
    700: '#b45309',
  },
  danger: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
  },
  info: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
  },
};

// ==============================================
// HELPER: Generate CSS Variables
// ==============================================

export function generateCSSVariables(
  palette: keyof typeof palettes = activeTheme.palette,
  accent: keyof typeof accents = activeTheme.accent
): string {
  const p = palettes[palette].primary;
  const a = accents[accent].colors;

  return `
  --color-primary-50: ${p[50]};
  --color-primary-100: ${p[100]};
  --color-primary-200: ${p[200]};
  --color-primary-300: ${p[300]};
  --color-primary-400: ${p[400]};
  --color-primary-500: ${p[500]};
  --color-primary-600: ${p[600]};
  --color-primary-700: ${p[700]};
  --color-primary-800: ${p[800]};
  --color-primary-900: ${p[900]};

  --color-secondary-50: ${a[50]};
  --color-secondary-100: ${a[100]};
  --color-secondary-200: ${a[200]};
  --color-secondary-300: ${a[300]};
  --color-secondary-400: ${a[400]};
  --color-secondary-500: ${a[500]};
  --color-secondary-600: ${a[600]};
  --color-secondary-700: ${a[700]};
  --color-secondary-800: ${a[800]};
  --color-secondary-900: ${a[900]};
  `.trim();
}

// ==============================================
// TYPE EXPORTS
// ==============================================

export type PaletteName = keyof typeof palettes;
export type AccentName = keyof typeof accents;
export type ColorShade = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
