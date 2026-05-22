/**
 * Google reCAPTCHA v2 Component
 * Checkbox-based CAPTCHA verification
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

declare global {
    interface Window {
        grecaptcha: {
            render: (
                container: HTMLElement,
                options: {
                    sitekey: string
                    callback: (token: string) => void
                    'expired-callback'?: () => void
                    'error-callback'?: () => void
                    theme?: 'light' | 'dark'
                    size?: 'normal' | 'compact' | 'invisible'
                    tabindex?: number
                }
            ) => number
            reset: (widgetId?: number) => void
            execute: (widgetId?: number) => void
            getResponse: (widgetId?: number) => string
            ready: (callback: () => void) => void
        }
        onRecaptchaLoaded?: () => void
    }
}

const RECAPTCHA_SCRIPT_ID = 'recaptcha-v2-script'

const loadRecaptchaScript = (language?: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        // Check if already loaded
        if (typeof window.grecaptcha?.render === 'function') {
            resolve()
            return
        }

        // Check if script already exists
        const existingScript = document.getElementById(RECAPTCHA_SCRIPT_ID)
        if (existingScript) {
            // Wait for it to load
            window.onRecaptchaLoaded = () => resolve()
            return
        }

        // Create and load script
        const script = document.createElement('script')
        script.id = RECAPTCHA_SCRIPT_ID
        script.src = `https://www.google.com/recaptcha/api.js?onload=onRecaptchaLoaded&render=explicit${language ? `&hl=${language}` : ''}`
        script.async = true
        script.defer = true

        window.onRecaptchaLoaded = () => resolve()

        script.onerror = () =>
            reject(new Error('Failed to load reCAPTCHA script'))

        document.head.appendChild(script)
    })
}

export const RecaptchaV2 = forwardRef<CaptchaRef, CaptchaProviderProps>(
    (
        {
            siteKey,
            onVerify,
            onError,
            onExpire,
            theme = 'light',
            size = 'normal',
            language,
            className = '',
            disabled = false,
            tabIndex = 0,
        },
        ref
    ) => {
        const containerRef = useRef<HTMLDivElement>(null)
        const widgetIdRef = useRef<number | null>(null)
        const [status, setStatus] = useState<CaptchaStatus>('idle')
        const [token, setToken] = useState<string | null>(null)

        // Handle verification callback
        const handleVerify = useCallback(
            (responseToken: string) => {
                setToken(responseToken)
                setStatus('verified')

                const verification: CaptchaVerification = {
                    token: responseToken,
                    type: 'recaptcha-v2',
                    timestamp: Date.now(),
                }

                onVerify(verification)
            },
            [onVerify]
        )

        // Handle expiry
        const handleExpire = useCallback(() => {
            setToken(null)
            setStatus('expired')
            onExpire?.()
        }, [onExpire])

        // Handle error
        const handleError = useCallback(() => {
            setToken(null)
            setStatus('error')
            onError?.(new Error('reCAPTCHA verification failed'))
        }, [onError])

        // Initialize reCAPTCHA
        useEffect(() => {
            if (!siteKey || disabled) return

            let mounted = true
            setStatus('loading')

            const initRecaptcha = async () => {
                try {
                    await loadRecaptchaScript(language)

                    if (!mounted || !containerRef.current) return

                    // Wait for grecaptcha to be ready
                    window.grecaptcha.ready(() => {
                        if (!mounted || !containerRef.current) return

                        // Clear any existing widget
                        containerRef.current.innerHTML = ''

                        // Render the widget
                        widgetIdRef.current = window.grecaptcha.render(
                            containerRef.current,
                            {
                                sitekey: siteKey,
                                callback: handleVerify,
                                'expired-callback': handleExpire,
                                'error-callback': handleError,
                                theme,
                                size,
                                tabindex: tabIndex,
                            }
                        )

                        setStatus('ready')
                    })
                } catch (error) {
                    if (mounted) {
                        setStatus('error')
                        onError?.(
                            error instanceof Error
                                ? error
                                : new Error('Failed to initialize reCAPTCHA')
                        )
                    }
                }
            }

            initRecaptcha()

            return () => {
                mounted = false
            }
        }, [
            siteKey,
            language,
            theme,
            size,
            tabIndex,
            disabled,
            handleVerify,
            handleExpire,
            handleError,
            onError,
        ])

        // Reset function
        const reset = useCallback(() => {
            if (widgetIdRef.current !== null && window.grecaptcha?.reset) {
                window.grecaptcha.reset(widgetIdRef.current)
                setToken(null)
                setStatus('ready')
            }
        }, [])

        // Execute function (for invisible reCAPTCHA)
        const execute =
            useCallback(async (): Promise<CaptchaVerification | null> => {
                if (
                    size === 'invisible' &&
                    widgetIdRef.current !== null &&
                    window.grecaptcha?.execute
                ) {
                    return new Promise((resolve) => {
                        const originalCallback = handleVerify

                        // Temporarily override callback
                        const tempCallback = (responseToken: string) => {
                            originalCallback(responseToken)
                            resolve({
                                token: responseToken,
                                type: 'recaptcha-v2',
                                timestamp: Date.now(),
                            })
                        }

                        // Execute invisible captcha
                        window.grecaptcha.execute(widgetIdRef.current!)

                        // If already verified, return immediately
                        const existingToken = window.grecaptcha.getResponse(
                            widgetIdRef.current!
                        )
                        if (existingToken) {
                            tempCallback(existingToken)
                        }
                    })
                }

                // For visible captcha, return current token if verified
                if (token) {
                    return {
                        token,
                        type: 'recaptcha-v2',
                        timestamp: Date.now(),
                    }
                }

                return null
            }, [size, token, handleVerify])

        // Get token function
        const getToken = useCallback((): string | null => {
            if (
                widgetIdRef.current !== null &&
                window.grecaptcha?.getResponse
            ) {
                return (
                    window.grecaptcha.getResponse(widgetIdRef.current) || null
                )
            }
            return token
        }, [token])

        // Expose methods via ref
        useImperativeHandle(
            ref,
            () => ({
                reset,
                execute,
                getToken,
                verify: () => !!getToken(),
            }),
            [reset, execute, getToken]
        )

        if (disabled) {
            return null
        }

        return (
            <div className={`recaptcha-v2-container ${className}`}>
                {status === 'loading' && (
                    <div className="flex items-center justify-center p-4 text-gray-500 dark:text-gray-400">
                        <svg
                            className="animate-spin w-5 h-5 mr-2"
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
                        Loading CAPTCHA...
                    </div>
                )}
                {status === 'error' && (
                    <div className="text-rose-500 text-sm p-2">
                        Failed to load CAPTCHA. Please refresh the page.
                    </div>
                )}
                <div
                    ref={containerRef}
                    className={status === 'loading' ? 'hidden' : ''}
                />
            </div>
        )
    }
)

RecaptchaV2.displayName = 'RecaptchaV2'

export default RecaptchaV2
