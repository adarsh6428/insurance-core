/**
 * CAPTCHA Component Types
 * Supports multiple CAPTCHA providers with a unified interface
 */

/** Supported CAPTCHA provider types */
export type CaptchaType =
    | 'recaptcha-v2' // Google reCAPTCHA v2 checkbox
    | 'recaptcha-v3' // Google reCAPTCHA v3 invisible
    | 'hcaptcha' // hCaptcha (privacy-focused)
    | 'turnstile' // Cloudflare Turnstile
    | 'math' // Simple math challenge (fallback)

/** CAPTCHA verification result */
export interface CaptchaVerification {
    token: string
    type: CaptchaType
    timestamp: number
    /** For reCAPTCHA v3 - score from 0.0 to 1.0 */
    score?: number
}

/** CAPTCHA component props */
export interface CaptchaProps {
    /** CAPTCHA provider type */
    type: CaptchaType
    /** Site key for the CAPTCHA provider (not needed for 'math' type) */
    siteKey?: string
    /** Callback when CAPTCHA is verified */
    onVerify: (verification: CaptchaVerification) => void
    /** Callback when CAPTCHA verification fails */
    onError?: (error: Error) => void
    /** Callback when CAPTCHA token expires */
    onExpire?: () => void
    /** Theme for the CAPTCHA widget */
    theme?: 'light' | 'dark'
    /** Size of the CAPTCHA widget */
    size?: 'normal' | 'compact' | 'invisible'
    /** Action name for reCAPTCHA v3 (helps identify where the CAPTCHA was triggered) */
    action?: string
    /** Language code (e.g., 'en', 'hi', 'es') */
    language?: string
    /** Additional CSS class names */
    className?: string
    /** Whether the CAPTCHA is disabled */
    disabled?: boolean
    /** Tab index for accessibility */
    tabIndex?: number
}

/** Props for individual CAPTCHA provider components */
export interface CaptchaProviderProps extends Omit<CaptchaProps, 'type'> {
    siteKey: string
}

/** Math CAPTCHA specific props */
export interface MathCaptchaProps extends Omit<
    CaptchaProps,
    'type' | 'siteKey'
> {
    /** Difficulty level */
    difficulty?: 'easy' | 'medium' | 'hard'
    /** Custom label text */
    label?: string
}

/** CAPTCHA ref methods for imperative control */
export interface CaptchaRef {
    /** Reset the CAPTCHA */
    reset: () => void
    /** Execute the CAPTCHA (for invisible types) */
    execute: () => Promise<CaptchaVerification | null>
    /** Get the current token if available */
    getToken: () => string | null
    /** Verify the user's answer. Returns true if correct, false otherwise. */
    verify: () => boolean
}

/** CAPTCHA status */
export type CaptchaStatus =
    | 'idle'
    | 'loading'
    | 'ready'
    | 'verifying'
    | 'verified'
    | 'expired'
    | 'error'

/** Environment configuration for CAPTCHA keys */
export interface CaptchaConfig {
    recaptchaV2SiteKey?: string
    recaptchaV3SiteKey?: string
    hcaptchaSiteKey?: string
    turnstileSiteKey?: string
}

/** Get CAPTCHA configuration from environment variables */
export const getCaptchaConfig = (): CaptchaConfig => ({
    recaptchaV2SiteKey: import.meta.env.VITE_RECAPTCHA_V2_SITE_KEY,
    recaptchaV3SiteKey: import.meta.env.VITE_RECAPTCHA_V3_SITE_KEY,
    hcaptchaSiteKey: import.meta.env.VITE_HCAPTCHA_SITE_KEY,
    turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
})

/** Default CAPTCHA type based on available configuration */
export const getDefaultCaptchaType = (config: CaptchaConfig): CaptchaType => {
    if (config.recaptchaV2SiteKey) return 'recaptcha-v2'
    if (config.recaptchaV3SiteKey) return 'recaptcha-v3'
    if (config.hcaptchaSiteKey) return 'hcaptcha'
    if (config.turnstileSiteKey) return 'turnstile'
    return 'math' // Fallback
}
