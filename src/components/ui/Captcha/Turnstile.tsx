/**
 * Cloudflare Turnstile Component
 * Privacy-friendly, user-friendly CAPTCHA alternative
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
        turnstile: {
            render: (
                container: HTMLElement | string,
                options: {
                    sitekey: string
                    callback: (token: string) => void
                    'expired-callback'?: () => void
                    'error-callback'?: (error: Error) => void
                    'timeout-callback'?: () => void
                    theme?: 'light' | 'dark' | 'auto'
                    size?: 'normal' | 'compact' | 'flexible'
                    tabindex?: number
                    language?: string
                    action?: string
                    appearance?: 'always' | 'execute' | 'interaction-only'
                    retry?: 'auto' | 'never'
                    'retry-interval'?: number
                    'refresh-expired'?: 'auto' | 'manual' | 'never'
                }
            ) => string
            reset: (widgetId?: string) => void
            remove: (widgetId?: string) => void
            getResponse: (widgetId?: string) => string | undefined
            execute: (
                container?: HTMLElement | string,
                options?: object
            ) => void
        }
        onTurnstileLoaded?: () => void
    }
}

const TURNSTILE_SCRIPT_ID = 'turnstile-script'

const loadTurnstileScript = (): Promise<void> => {
    return new Promise((resolve, reject) => {
        // Check if already loaded
        if (typeof window.turnstile?.render === 'function') {
            resolve()
            return
        }

        // Check if script already exists
        const existingScript = document.getElementById(TURNSTILE_SCRIPT_ID)
        if (existingScript) {
            window.onTurnstileLoaded = () => resolve()
            return
        }

        // Create and load script
        const script = document.createElement('script')
        script.id = TURNSTILE_SCRIPT_ID
        script.src =
            'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoaded&render=explicit'
        script.async = true
        script.defer = true

        window.onTurnstileLoaded = () => resolve()

        script.onerror = () =>
            reject(new Error('Failed to load Turnstile script'))

        document.head.appendChild(script)
    })
}

interface TurnstileProps extends CaptchaProviderProps {
    /** Action identifier for analytics */
    action?: string
    /** When to show the widget */
    appearance?: 'always' | 'execute' | 'interaction-only'
}

export const Turnstile = forwardRef<CaptchaRef, TurnstileProps>(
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
            action,
            appearance = 'always',
        },
        ref
    ) => {
        const containerRef = useRef<HTMLDivElement>(null)
        const widgetIdRef = useRef<string | null>(null)
        const [status, setStatus] = useState<CaptchaStatus>('idle')
        const [token, setToken] = useState<string | null>(null)

        // Handle verification callback
        const handleVerify = useCallback(
            (responseToken: string) => {
                setToken(responseToken)
                setStatus('verified')

                const verification: CaptchaVerification = {
                    token: responseToken,
                    type: 'turnstile',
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
        const handleError = useCallback(
            (err: Error) => {
                setToken(null)
                setStatus('error')
                onError?.(err)
            },
            [onError]
        )

        // Initialize Turnstile
        useEffect(() => {
            if (!siteKey || disabled) return

            let mounted = true
            setStatus('loading')

            const initTurnstile = async () => {
                try {
                    await loadTurnstileScript()

                    if (!mounted || !containerRef.current) return

                    // Clear any existing widget
                    if (widgetIdRef.current) {
                        try {
                            window.turnstile.remove(widgetIdRef.current)
                        } catch {
                            // Ignore removal errors
                        }
                    }
                    containerRef.current.innerHTML = ''

                    // Map size to Turnstile format
                    const turnstileSize =
                        size === 'invisible'
                            ? 'compact'
                            : size === 'compact'
                              ? 'compact'
                              : 'normal'

                    // Render the widget
                    widgetIdRef.current = window.turnstile.render(
                        containerRef.current,
                        {
                            sitekey: siteKey,
                            callback: handleVerify,
                            'expired-callback': handleExpire,
                            'error-callback': handleError,
                            'timeout-callback': handleExpire,
                            theme:
                                theme === 'light' || theme === 'dark'
                                    ? theme
                                    : 'auto',
                            size: turnstileSize,
                            tabindex: tabIndex,
                            language,
                            action,
                            appearance,
                            retry: 'auto',
                            'retry-interval': 3000,
                            'refresh-expired': 'auto',
                        }
                    )

                    setStatus('ready')
                } catch (error) {
                    if (mounted) {
                        setStatus('error')
                        onError?.(
                            error instanceof Error
                                ? error
                                : new Error('Failed to initialize Turnstile')
                        )
                    }
                }
            }

            initTurnstile()

            return () => {
                mounted = false
                // Clean up widget on unmount
                if (widgetIdRef.current) {
                    try {
                        window.turnstile.remove(widgetIdRef.current)
                    } catch {
                        // Ignore removal errors
                    }
                }
            }
        }, [
            siteKey,
            language,
            theme,
            size,
            tabIndex,
            disabled,
            action,
            appearance,
            handleVerify,
            handleExpire,
            handleError,
            onError,
        ])

        // Reset function
        const reset = useCallback(() => {
            if (widgetIdRef.current && window.turnstile?.reset) {
                window.turnstile.reset(widgetIdRef.current)
                setToken(null)
                setStatus('ready')
            }
        }, [])

        // Execute function
        const execute =
            useCallback(async (): Promise<CaptchaVerification | null> => {
                if (widgetIdRef.current && window.turnstile?.execute) {
                    window.turnstile.execute(containerRef.current!, {})
                }

                // Return current token if verified
                if (token) {
                    return {
                        token,
                        type: 'turnstile',
                        timestamp: Date.now(),
                    }
                }

                // For invisible/execute modes, wait for callback
                return new Promise((resolve) => {
                    const checkToken = setInterval(() => {
                        const currentToken = window.turnstile.getResponse(
                            widgetIdRef.current!
                        )
                        if (currentToken) {
                            clearInterval(checkToken)
                            resolve({
                                token: currentToken,
                                type: 'turnstile',
                                timestamp: Date.now(),
                            })
                        }
                    }, 100)

                    // Timeout after 30 seconds
                    setTimeout(() => {
                        clearInterval(checkToken)
                        resolve(null)
                    }, 30000)
                })
            }, [token])

        // Get token function
        const getToken = useCallback((): string | null => {
            if (widgetIdRef.current && window.turnstile?.getResponse) {
                return window.turnstile.getResponse(widgetIdRef.current) || null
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
            <div className={`turnstile-container ${className}`}>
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
                        Loading security check...
                    </div>
                )}
                {status === 'error' && (
                    <div className="text-rose-500 text-sm p-2">
                        Security check failed. Please refresh the page.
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

Turnstile.displayName = 'Turnstile'

export default Turnstile
