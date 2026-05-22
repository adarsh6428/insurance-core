/**
 * Google reCAPTCHA v3 Component
 * Invisible score-based CAPTCHA verification
 */
import {
    useEffect,
    useRef,
    useCallback,
    forwardRef,
    useImperativeHandle,
    useState,
} from 'react'
import type {
    CaptchaProviderProps,
    CaptchaVerification,
    CaptchaRef,
    CaptchaStatus,
} from './types'

// reCAPTCHA v3 specific interface (different from v2)
interface GrecaptchaV3 {
    ready: (callback: () => void) => void
    execute: (siteKey: string, options: { action: string }) => Promise<string>
}

declare global {
    interface Window {
        grecaptchaV3?: GrecaptchaV3
        onRecaptchaV3Loaded?: () => void
    }
}

const RECAPTCHA_V3_SCRIPT_ID = 'recaptcha-v3-script'

// Get grecaptcha as v3 type (the loaded script exposes the v3 interface)
const getGrecaptchaV3 = (): GrecaptchaV3 | undefined => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (window as any).grecaptcha as GrecaptchaV3 | undefined
}

const loadRecaptchaV3Script = (siteKey: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        // Check if already loaded
        const existing = getGrecaptchaV3()
        if (typeof existing?.execute === 'function') {
            resolve()
            return
        }

        // Check if script already exists
        const existingScript = document.getElementById(RECAPTCHA_V3_SCRIPT_ID)
        if (existingScript) {
            window.onRecaptchaV3Loaded = () => resolve()
            return
        }

        // Create and load script
        const script = document.createElement('script')
        script.id = RECAPTCHA_V3_SCRIPT_ID
        script.src = `https://www.google.com/recaptcha/api.js?render=${siteKey}`
        script.async = true

        script.onload = () => {
            const grecaptcha = getGrecaptchaV3()
            if (grecaptcha) {
                grecaptcha.ready(() => {
                    window.onRecaptchaV3Loaded?.()
                    resolve()
                })
            } else {
                reject(new Error('grecaptcha not available'))
            }
        }

        script.onerror = () =>
            reject(new Error('Failed to load reCAPTCHA v3 script'))

        document.head.appendChild(script)
    })
}

interface RecaptchaV3Props extends CaptchaProviderProps {
    /** Action name for scoring context */
    action?: string
    /** Auto-execute on mount */
    autoExecute?: boolean
}

export const RecaptchaV3 = forwardRef<CaptchaRef, RecaptchaV3Props>(
    (
        {
            siteKey,
            onVerify,
            onError,
            action = 'login',
            autoExecute = false,
            className = '',
            disabled = false,
        },
        ref
    ) => {
        const [status, setStatus] = useState<CaptchaStatus>('idle')
        const [token, setToken] = useState<string | null>(null)
        const siteKeyRef = useRef(siteKey)
        const actionRef = useRef(action)

        // Keep refs updated
        useEffect(() => {
            siteKeyRef.current = siteKey
            actionRef.current = action
        }, [siteKey, action])

        // Execute reCAPTCHA
        const executeRecaptcha =
            useCallback(async (): Promise<CaptchaVerification | null> => {
                if (disabled || !siteKeyRef.current) return null

                try {
                    setStatus('verifying')

                    await loadRecaptchaV3Script(siteKeyRef.current)

                    const grecaptcha = getGrecaptchaV3()
                    if (!grecaptcha) {
                        throw new Error('grecaptcha not available')
                    }

                    const responseToken = await grecaptcha.execute(
                        siteKeyRef.current,
                        {
                            action: actionRef.current,
                        }
                    )

                    setToken(responseToken)
                    setStatus('verified')

                    const verification: CaptchaVerification = {
                        token: responseToken,
                        type: 'recaptcha-v3',
                        timestamp: Date.now(),
                        // Note: Score is only available on server-side verification
                    }

                    onVerify(verification)
                    return verification
                } catch (error) {
                    setStatus('error')
                    const err =
                        error instanceof Error
                            ? error
                            : new Error('reCAPTCHA v3 execution failed')
                    onError?.(err)
                    return null
                }
            }, [disabled, onVerify, onError])

        // Initialize and optionally auto-execute
        useEffect(() => {
            if (!siteKey || disabled) return

            let mounted = true
            setStatus('loading')

            const init = async () => {
                try {
                    await loadRecaptchaV3Script(siteKey)
                    if (mounted) {
                        setStatus('ready')
                        if (autoExecute) {
                            await executeRecaptcha()
                        }
                    }
                } catch (error) {
                    if (mounted) {
                        setStatus('error')
                        onError?.(
                            error instanceof Error
                                ? error
                                : new Error('Failed to initialize reCAPTCHA v3')
                        )
                    }
                }
            }

            init()

            return () => {
                mounted = false
            }
        }, [siteKey, disabled, autoExecute, onError, executeRecaptcha])

        // Reset function
        const reset = useCallback(() => {
            setToken(null)
            setStatus('ready')
        }, [])

        // Get token function
        const getToken = useCallback((): string | null => token, [token])

        // Expose methods via ref
        useImperativeHandle(
            ref,
            () => ({
                reset,
                execute: executeRecaptcha,
                getToken,
                verify: () => !!getToken(),
            }),
            [reset, executeRecaptcha, getToken]
        )

        // v3 is invisible, render minimal UI for loading/error states only
        if (disabled) {
            return null
        }

        return (
            <div className={`recaptcha-v3-container ${className}`}>
                {status === 'loading' && (
                    <div className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
                        <svg
                            className="animate-spin w-3 h-3"
                            viewBox="0 0 24 24"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                                fill="none"
                            />
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                        </svg>
                        Initializing security...
                    </div>
                )}
                {status === 'error' && (
                    <div className="text-xs text-rose-500">
                        Security check failed. Please refresh.
                    </div>
                )}
                {/* reCAPTCHA v3 badge is rendered by Google in bottom-right corner */}
            </div>
        )
    }
)

RecaptchaV3.displayName = 'RecaptchaV3'

export default RecaptchaV3
