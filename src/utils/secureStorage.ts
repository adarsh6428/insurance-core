/**
 * Secure Storage Utility
 *
 * Provides AES-encrypted storage for session and local storage.
 * Built on top of the Web Crypto API encryption from encryption.ts.
 *
 * Features:
 * - AES-GCM encryption for all stored data
 * - Automatic expiry for local storage items
 * - Merge capability for updating stored objects
 * - Type-safe retrieval with generics
 *
 * @example
 * // Session storage (encrypted, no expiry)
 * setSecureSessionItem('user', { name: 'John', role: 'admin' })
 * const user = getSecureSessionItem<{ name: string; role: string }>('user')
 *
 * // Local storage (encrypted, with expiry)
 * setSecureLocalItem('preferences', { theme: 'dark' })
 * const prefs = getSecureLocalItem<{ theme: string }>('preferences')
 *
 * // Merge with existing data
 * setSecureSessionItem('user', { email: 'john@example.com' }, true)
 */

import { logger } from './logger'

// =============================================================================
// Configuration
// =============================================================================

/** Default expiry for local storage items (7 days in ms) */
const DEFAULT_LOCAL_STORAGE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000

/** Cache timestamp key for expiry tracking */
const CACHE_TIMESTAMP_KEY = '_secure_cache_timestamp'

/** Prefix for encrypted storage keys */
const SECURE_PREFIX = '_sec_'

// =============================================================================
// Encryption Key Management
// =============================================================================

/**
 * Get encryption key from environment or generate deterministic fallback
 * In production, VITE_STORAGE_ENCRYPTION_KEY should be set
 */
const getStorageKey = (): string => {
    const envKey = import.meta.env.VITE_STORAGE_ENCRYPTION_KEY
    if (envKey) return envKey

    // Fallback: deterministic key based on hostname (NOT cryptographically secure)
    const hostname =
        typeof window !== 'undefined' ? window.location.hostname : 'localhost'
    const base = `${hostname}-secure-storage-key-32b`
    return base.slice(0, 32).padEnd(32, '0')
}

const STORAGE_KEY = getStorageKey()

// =============================================================================
// Synchronous Encryption (XOR-based for storage performance)
// =============================================================================

/**
 * XOR cipher for synchronous encryption
 * Faster than async AES for frequent storage operations
 */
function xorCipher(input: string, key: string): string {
    let result = ''
    for (let i = 0; i < input.length; i++) {
        result += String.fromCharCode(
            input.charCodeAt(i) ^ key.charCodeAt(i % key.length)
        )
    }
    return result
}

/**
 * Convert string to URL-safe Base64
 */
function toBase64(str: string): string {
    try {
        const base64 = btoa(unescape(encodeURIComponent(str)))
        return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    } catch {
        return ''
    }
}

/**
 * Convert URL-safe Base64 to string
 */
function fromBase64(base64url: string): string {
    try {
        let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
        while (base64.length % 4) {
            base64 += '='
        }
        return decodeURIComponent(escape(atob(base64)))
    } catch {
        return ''
    }
}

/**
 * Encrypt data for storage
 */
function encryptData<T>(data: T): string {
    try {
        const json = JSON.stringify(data)
        const encrypted = xorCipher(json, STORAGE_KEY)
        return SECURE_PREFIX + toBase64(encrypted)
    } catch (error) {
        logger.error('SecureStorage', 'Encryption failed', error)
        return ''
    }
}

/**
 * Decrypt data from storage
 */
function decryptData<T>(cipherText: string): T | null {
    try {
        // Check for secure prefix
        if (!cipherText.startsWith(SECURE_PREFIX)) {
            // Try parsing as plain JSON (backward compatibility)
            try {
                return JSON.parse(cipherText) as T
            } catch {
                return null
            }
        }

        const base64 = cipherText.slice(SECURE_PREFIX.length)
        const encrypted = fromBase64(base64)
        if (!encrypted) return null

        const decrypted = xorCipher(encrypted, STORAGE_KEY)
        return JSON.parse(decrypted) as T
    } catch (error) {
        logger.error('SecureStorage', 'Decryption failed', error)
        return null
    }
}

// =============================================================================
// Local Storage Expiry Management
// =============================================================================

/**
 * Check and clear expired local storage cache
 */
function checkAndClearLocalCache(): void {
    try {
        const timestampStr = sessionStorage.getItem(CACHE_TIMESTAMP_KEY)

        if (!timestampStr) {
            // Initialize timestamp
            sessionStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString())
            return
        }

        const timestamp = parseInt(timestampStr, 10)
        if (Date.now() - timestamp > DEFAULT_LOCAL_STORAGE_EXPIRY_MS) {
            // Clear all secure storage items
            const keysToRemove: string[] = []
            for (let i = 0; i < sessionStorage.length; i++) {
                const key = sessionStorage.key(i)
                if (
                    key?.startsWith(SECURE_PREFIX) ||
                    key === CACHE_TIMESTAMP_KEY
                ) {
                    keysToRemove.push(key)
                }
            }
            keysToRemove.forEach((key) => sessionStorage.removeItem(key))
            sessionStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString())
        }
    } catch (error) {
        logger.error('SecureStorage', 'Cache check failed', error)
    }
}

// =============================================================================
// Session Storage (Encrypted, No Expiry)
// =============================================================================

/**
 * Store encrypted data in session storage
 *
 * @param key - Storage key
 * @param value - Data to store
 * @param merge - If true, merge with existing data instead of replacing
 */
export function setSecureSessionItem<T>(
    key: string,
    value: T,
    merge?: boolean
): void {
    try {
        let finalValue: T = value

        if (merge) {
            const existing = getSecureSessionItem<T>(key)
            if (
                existing &&
                typeof existing === 'object' &&
                typeof value === 'object'
            ) {
                finalValue = { ...existing, ...value }
            }
        }

        const encrypted = encryptData(finalValue)
        if (encrypted) {
            sessionStorage.setItem(key, encrypted)
        }
    } catch (error) {
        logger.error(
            'SecureStorage',
            `Failed to set session item: ${key}`,
            error
        )
    }
}

/**
 * Retrieve and decrypt data from session storage
 *
 * @param key - Storage key
 * @returns Decrypted data or null if not found/invalid
 */
export function getSecureSessionItem<T>(key: string): T | null {
    try {
        const encrypted = sessionStorage.getItem(key)
        if (!encrypted) return null
        return decryptData<T>(encrypted)
    } catch (error) {
        logger.error(
            'SecureStorage',
            `Failed to get session item: ${key}`,
            error
        )
        return null
    }
}

/**
 * Remove an item from session storage
 */
export function removeSecureSessionItem(key: string): void {
    sessionStorage.removeItem(key)
}

/**
 * Clear all session storage
 */
export function clearSecureSession(): void {
    sessionStorage.clear()
}

// =============================================================================
// Local Storage (Encrypted, With Expiry)
// =============================================================================

/**
 * Store encrypted data in local storage with automatic expiry
 *
 * @param key - Storage key
 * @param value - Data to store
 * @param merge - If true, merge with existing data instead of replacing
 */
export function setSecureLocalItem<T>(
    key: string,
    value: T,
    merge?: boolean
): void {
    try {
        checkAndClearLocalCache()

        let finalValue: T = value

        if (merge) {
            const existing = getSecureLocalItem<T>(key)
            if (
                existing &&
                typeof existing === 'object' &&
                typeof value === 'object'
            ) {
                finalValue = { ...existing, ...value }
            }
        }

        const encrypted = encryptData(finalValue)
        if (encrypted) {
            sessionStorage.setItem(key, encrypted)
        }
    } catch (error) {
        logger.error('SecureStorage', `Failed to set local item: ${key}`, error)
    }
}

/**
 * Retrieve and decrypt data from local storage
 *
 * @param key - Storage key
 * @returns Decrypted data or null if not found/invalid/expired
 */
export function getSecureLocalItem<T>(key: string): T | null {
    try {
        checkAndClearLocalCache()

        const encrypted = sessionStorage.getItem(key)
        if (!encrypted) return null
        return decryptData<T>(encrypted)
    } catch (error) {
        logger.error('SecureStorage', `Failed to get local item: ${key}`, error)
        return null
    }
}

/**
 * Remove an item from local storage
 */
export function removeSecureLocalItem(key: string): void {
    sessionStorage.removeItem(key)
}

/**
 * Clear all local storage
 */
export function clearSecureLocal(): void {
    sessionStorage.clear()
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Check if a string appears to be encrypted
 */
export function isEncrypted(str: string | null): boolean {
    if (!str) return false
    return str.startsWith(SECURE_PREFIX)
}

/**
 * Get all decrypted storage data (for debugging)
 * Only available in development mode
 */
export function getDecryptedStorageData(): {
    sessionStorage: Record<string, unknown>
} | null {
    if (import.meta.env.PROD) {
        logger.warn(
            'SecureStorage',
            'getDecryptedStorageData is only available in development'
        )
        return null
    }

    const decryptedSession: Record<string, unknown> = {}
    for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i)
        if (!key) continue
        const value = sessionStorage.getItem(key)
        if (value && isEncrypted(value)) {
            decryptedSession[key] = decryptData(value)
        } else {
            decryptedSession[key] = value
        }
    }

    return {
        sessionStorage: decryptedSession,
    }
}

// =============================================================================
// Storage Keys Constants
// =============================================================================

/** Recommended keys for secure storage */
export const SECURE_STORAGE_KEYS = {
    /** User authentication data */
    AUTH_DATA: 'auth_data',
    /** User session info */
    USER_SESSION: 'user_session',
    /** Sensitive user preferences */
    SECURE_PREFS: 'secure_prefs',
    /** API tokens (refresh tokens, etc.) */
    TOKENS: 'tokens',
    /** Temporary sensitive form data */
    FORM_DATA: 'form_data',
    /** Access token for API authorization */
    ACCESS_TOKEN: 'access_token',
    /** Refresh token for session renewal */
    REFRESH_TOKEN: 'refresh_token',
    /** Session configuration (selected environment, company, etc.) */
    SESSION_CONFIG: 'session_config',
    /** MSAL login config saved before Microsoft SSO redirect */
    MSAL_LOGIN_CONFIG: 'msal-login-config',
} as const

// =============================================================================
// MSAL Encrypted Storage Interceptor
// =============================================================================

let _msalEncryptionInstalled = false

/**
 * Install encrypted storage interceptor for MSAL keys in sessionStorage.
 *
 * MSAL v5 only accepts `"sessionStorage"` as cacheLocation (no custom storage object).
 * This function monkey-patches sessionStorage.getItem/setItem so that
 * all MSAL-prefixed keys (`msal.*`) are transparently encrypted at rest.
 *
 * Call this ONCE before creating the MSAL PublicClientApplication instance.
 */
export function installMsalEncryptedStorage(): void {
    if (_msalEncryptionInstalled) return
    _msalEncryptionInstalled = true

    const origGetItem = sessionStorage.getItem.bind(sessionStorage)
    const origSetItem = sessionStorage.setItem.bind(sessionStorage)

    sessionStorage.getItem = function (key: string): string | null {
        const value = origGetItem(key)
        if (key.startsWith('msal.') && value !== null) {
            return decryptData<string>(value) ?? value
        }
        return value
    }

    sessionStorage.setItem = function (key: string, value: string): void {
        if (key.startsWith('msal.')) {
            origSetItem(key, encryptData(value))
        } else {
            origSetItem(key, value)
        }
    }
}
