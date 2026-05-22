/**
 * Client Configuration
 *
 * Runtime configuration with smart defaults.
 * Client apps only need to specify values that differ from defaults.
 *
 * @example
 * ```typescript
 * // Client's main.tsx
 * import { initializeClientConfig } from '@nvest-solutions/insurance-core';
 *
 * // Only pass what's different - undefined values use defaults
 * initializeClientConfig({
 *   name: import.meta.env.VITE_CLIENT_NAME,
 *   regCode: import.meta.env.VITE_REG_CODE,
 *   companyCode: import.meta.env.VITE_COMPANY_CODE,
 * });
 * ```
 *
 * Client's .env only needs:
 * ```
 * VITE_CLIENT_NAME=KIWI Insurance
 * VITE_REG_CODE=KIWI
 * VITE_COMPANY_CODE=KIWI
 * ```
 */

export interface ClientConfig {
    name: string
    shortName: string
    appName: string
    companyCode: string
    regCode: string
    appCode: string
    logoUrl: string
    faviconUrl: string
    website: string
    supportEmail: string
    supportPhone: string
    emailDomain: string
    razorpayKey: string
    primaryColor: string
    secondaryColor: string
    assetBasePath: string
    /** Azure AD Client ID for Microsoft SSO */
    azureClientId: string
    /** Azure AD Tenant ID for Microsoft SSO (defaults to 'common') */
    azureTenantId: string
    /** Azure AD Redirect URI (defaults to window.location.origin) */
    azureRedirectUri: string
    /** Date format for UI display (date-fns format, e.g., 'dd-MMM-yyyy') */
    dateUIFormat: string
    /** Date format for API payloads (date-fns format, e.g., 'yyyy-MM-dd') */
    dateAPIFormat: string
}

/**
 * Default configuration - core's fallback values.
 * New keys added here automatically work for all clients.
 */
const DEFAULT_CONFIG: ClientConfig = {
    name: 'Nvest Solution',
    shortName: 'Nvest',
    appName: 'INSURANCEAPP',
    companyCode: 'NVEST',
    regCode: 'NVEST',
    appCode: 'INSURANCEAPP',
    logoUrl: '/logo.png',
    faviconUrl: '/favicon.ico',
    website: 'https://www.nvest.in',
    supportEmail: 'support@nvest.in',
    supportPhone: '1800-266-5844',
    emailDomain: 'nvest.in',
    razorpayKey: 'rzp_test_VQNG64JidAlK8G',
    primaryColor: '#3039c9', // Nvest brand blue
    secondaryColor: '#00a2ff', // Nvest accent cyan
    assetBasePath: '', // Base path for library assets (client apps should set to their asset location)
    azureClientId: '',
    azureTenantId: 'common',
    azureRedirectUri: '',
    dateUIFormat: 'dd-MMM-yyyy',
    dateAPIFormat: 'yyyy-MM-dd',
}

/**
 * Nvest client configuration (used when running core app directly)
 * Matches DEFAULT_CONFIG - exported for consistency with client app pattern
 */
export const nvestClientConfig: Partial<ClientConfig> = {
    name: 'Nvest Solution',
    shortName: 'Nvest',
    regCode: 'NVEST',
    companyCode: 'NVEST',
    primaryColor: '#3039c9',
    secondaryColor: '#00a2ff',
}

let _config: ClientConfig = { ...DEFAULT_CONFIG }

/**
 * Initialize client configuration.
 * Only pass values that differ from defaults.
 * Undefined/empty values are filtered out and use defaults.
 */
export function initializeClientConfig(config: Partial<ClientConfig>): void {
    // Filter out undefined/null/empty string values
    const overrides = Object.fromEntries(
        Object.entries(config).filter(([_, v]) => v != null && v !== '')
    ) as Partial<ClientConfig>

    _config = {
        ...DEFAULT_CONFIG,
        ...overrides,
    }
}

/**
 * Get current client configuration.
 */
export function getClientConfig(): ClientConfig {
    return _config
}

/**
 * Get default configuration (useful for reference).
 */
export function getDefaultClientConfig(): ClientConfig {
    return { ...DEFAULT_CONFIG }
}

/**
 * Get the full path for a library asset.
 * Combines the configured assetBasePath with the relative asset path.
 *
 * @param relativePath - Path relative to the assets folder (e.g., 'help/masters/countries-list.png')
 * @returns Full path to the asset
 *
 * @example
 * ```typescript
 * // Core app (assetBasePath = '')
 * getAssetPath('help/masters/countries-list.png')
 * // Returns: '/assets/help/masters/countries-list.png'
 *
 * // Client app (assetBasePath = '/node_modules/@nvest-solutions/insurance-core/src/assets')
 * getAssetPath('help/masters/countries-list.png')
 * // Returns: '/node_modules/@nvest-solutions/insurance-core/src/assets/help/masters/countries-list.png'
 * ```
 */
export function getAssetPath(relativePath: string): string {
    const basePath = _config.assetBasePath

    // If basePath is empty, use default /assets/ path
    if (!basePath) {
        return `/assets/${relativePath}`
    }

    // Ensure no double slashes when joining paths
    const normalizedBase = basePath.endsWith('/')
        ? basePath.slice(0, -1)
        : basePath
    const normalizedPath = relativePath.startsWith('/')
        ? relativePath.slice(1)
        : relativePath

    return `${normalizedBase}/${normalizedPath}`
}
