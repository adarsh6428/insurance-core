/**
 * Application Configuration Constants
 * Centralized configuration for magic numbers, timeouts, limits, etc.
 * Move hardcoded values here for easier maintenance
 */

// ============================================
// TIMEOUTS & INTERVALS
// ============================================

export const TIMEOUTS = {
  /** Default API request timeout (30s) */
  API_REQUEST: 30000,

  /** Toast notification duration (3s) */
  TOAST_DEFAULT: 3000,

  /** Toast duration for important messages (5s) */
  TOAST_IMPORTANT: 5000,

  /** Token refresh retry delay (1s) */
  TOKEN_REFRESH_RETRY: 1000,

  /** Debounce delay for search inputs (300ms) */
  SEARCH_DEBOUNCE: 300,

  /** Auto-save interval for forms (30s) */
  FORM_AUTOSAVE: 30000,

  /** Session timeout warning (5 min before expiry) */
  SESSION_WARNING: 5 * 60 * 1000,
} as const;

// ============================================
// PAGINATION
// ============================================

export const PAGINATION = {
  /** Default page size */
  DEFAULT_PAGE_SIZE: 10,

  /** Available page size options */
  PAGE_SIZE_OPTIONS: [10, 25, 50, 100],

  /** Maximum items to fetch in single request */
  MAX_FETCH_SIZE: 1000,
} as const;

// ============================================
// FILE UPLOAD
// ============================================

export const FILE_UPLOAD = {
  /** Maximum file size (10MB) */
  MAX_SIZE_MB: 10,

  /** Maximum file size in bytes */
  MAX_SIZE_BYTES: 10 * 1024 * 1024,

  /** Allowed document extensions */
  ALLOWED_EXTENSIONS: ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'],

  /** Allowed MIME types */
  ALLOWED_MIME_TYPES: [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],

  /** Maximum documents per upload batch */
  MAX_BATCH_SIZE: 5,
} as const;

// ============================================
// VALIDATION
// ============================================

export const VALIDATION = {
  /** Minimum password length */
  MIN_PASSWORD_LENGTH: 8,

  /** Maximum password length */
  MAX_PASSWORD_LENGTH: 128,

  /** Phone number length (India) */
  PHONE_LENGTH: 10,

  /** PIN code length (India) */
  PINCODE_LENGTH: 6,

  /** PAN card pattern */
  PAN_PATTERN: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,

  /** Aadhaar pattern (12 digits) */
  AADHAAR_PATTERN: /^\d{12}$/,

  /** GST pattern */
  GST_PATTERN: /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/,

  /** Email pattern */
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

// ============================================
// PAYMENT
// ============================================

export const PAYMENT = {
  /** Minimum premium for cash payment eligibility */
  CASH_PAYMENT_LIMIT: 50000,

  /** Payment gateway timeout (5 min) */
  GATEWAY_TIMEOUT: 5 * 60 * 1000,

  /** Supported payment methods */
  METHODS: ['card', 'upi', 'netbanking', 'wallet', 'cash'] as const,
} as const;

// ============================================
// CACHE & STALE TIME
// ============================================

export const CACHE = {
  /** Product list cache duration (10 min) */
  PRODUCTS_STALE_TIME: 10 * 60 * 1000,

  /** LOB list cache duration (30 min) */
  LOB_STALE_TIME: 30 * 60 * 1000,

  /** User preferences cache (1 hour) */
  USER_PREFS_STALE_TIME: 60 * 60 * 1000,

  /** Configuration cache (1 hour) */
  CONFIG_STALE_TIME: 60 * 60 * 1000,
} as const;

// ============================================
// ANIMATION
// ============================================

export const ANIMATION = {
  /** Fast transition (150ms) */
  FAST: 150,

  /** Normal transition (200ms) */
  NORMAL: 200,

  /** Slow transition (300ms) */
  SLOW: 300,

  /** Page transition (400ms) */
  PAGE: 400,
} as const;

// ============================================
// BREAKPOINTS (matches Tailwind)
// ============================================

export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  '2XL': 1536,
} as const;

// ============================================
// STORAGE KEYS
// ============================================

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'authToken',
  REFRESH_TOKEN: 'refreshToken',
  USER_DATA: 'userData',
  THEME: 'theme',
  LANGUAGE: 'language',
  SELECTED_CONFIG: 'selectedConfig',
  WIZARD_STATE: 'wizardState',
  FORM_DRAFT: 'formDraft',
} as const;

// ============================================
// API ENDPOINTS (Base paths)
// ============================================

export const API_PATHS = {
  AUTH: '/auth',
  USERS: '/users',
  PRODUCTS: '/products',
  QUOTES: '/quotes',
  PROPOSALS: '/proposals',
  DOCUMENTS: '/documents',
  CLAIMS: '/claims',
  REPORTS: '/reports',
} as const;

// ============================================
// FEATURE FLAGS
// ============================================

export const FEATURES = {
  /** Enable dark mode toggle */
  DARK_MODE: true,

  /** Enable multi-language support */
  I18N: true,

  /** Enable document upload */
  DOCUMENT_UPLOAD: true,

  /** Enable payment gateway */
  PAYMENTS: true,

  /** Enable analytics tracking */
  ANALYTICS: import.meta.env.PROD,

  /** Enable debug mode */
  DEBUG: import.meta.env.DEV,
} as const;
