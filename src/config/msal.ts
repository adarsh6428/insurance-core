/**
 * Microsoft Authentication Library (MSAL) Configuration
 *
 * Configures MSAL for Microsoft SSO login.
 * Azure AD credentials are loaded from environment variables (VITE_AZURE_*).
 *
 * Client apps can override these via initializeClientConfig() with azure* fields,
 * but env vars take precedence when set.
 */
import {
    PublicClientApplication,
    type Configuration,
    LogLevel,
} from '@azure/msal-browser'
import { getClientConfig } from './client'
import { installMsalEncryptedStorage } from '@/utils/secureStorage'

/** Get MSAL configuration, merging env vars with client config */
function getMsalConfig(): Configuration {
    const clientConfig = getClientConfig()

    const clientId =
        import.meta.env.VITE_MSAL_CLIENT_ID ||
        import.meta.env.VITE_AZURE_CLIENT_ID ||
        clientConfig.azureClientId ||
        ''
    const tenantId =
        import.meta.env.VITE_MSAL_TENANT_ID ||
        import.meta.env.VITE_AZURE_TENANT_ID ||
        clientConfig.azureTenantId ||
        'common'
    const redirectUri =
        import.meta.env.VITE_MSAL_REDIRECT_URI ||
        import.meta.env.VITE_AZURE_REDIRECT_URI ||
        clientConfig.azureRedirectUri ||
        `${window.location.origin}/login`

    return {
        auth: {
            clientId,
            authority: `https://login.microsoftonline.com/${tenantId}`,
            redirectUri,
            postLogoutRedirectUri: `${window.location.origin}/login`,
        },
        cache: {
            cacheLocation: 'sessionStorage',
        },
        system: {
            loggerOptions: {
                logLevel: LogLevel.Warning,
                loggerCallback: (_level, message) => {
                    if (import.meta.env.DEV && _level <= LogLevel.Warning) {
                        console.warn('[MSAL]', message)
                    }
                },
            },
        },
    }
}

/** Login scopes requested from Microsoft */
export const LOGIN_SCOPES = {
    scopes: ['User.Read', 'openid', 'profile', 'email'],
}

let _msalInstance: PublicClientApplication | null = null
let _initPromise: Promise<void> | null = null

/**
 * Get or create the MSAL PublicClientApplication instance.
 * Lazily initialized to ensure client config is ready.
 */
export async function getMsalInstance(): Promise<PublicClientApplication> {
    if (!_msalInstance) {
        const config = getMsalConfig()

        if (!config.auth.clientId) {
            throw new Error(
                'Azure Client ID not configured. Set VITE_MSAL_CLIENT_ID in .env or azureClientId in client config.'
            )
        }

        // Encrypt MSAL keys in sessionStorage before MSAL reads/writes
        installMsalEncryptedStorage()

        _msalInstance = new PublicClientApplication(config)
        _initPromise = _msalInstance.initialize()
    }
    await _initPromise
    return _msalInstance!
}

/**
 * Handle the redirect response after Microsoft redirects back to the app.
 * Returns the auth result if a redirect response is pending, null otherwise.
 */
export async function handleMsalRedirect() {
    const msalInstance = await getMsalInstance()
    return msalInstance.handleRedirectPromise()
}

/**
 * Check if Microsoft SSO is configured (client ID is available)
 */
export function isMicrosoftSsoConfigured(): boolean {
    const clientConfig = getClientConfig()
    return !!(
        import.meta.env.VITE_MSAL_CLIENT_ID ||
        import.meta.env.VITE_AZURE_CLIENT_ID ||
        clientConfig.azureClientId
    )
}
