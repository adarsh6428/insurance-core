/**
 * hCaptcha Component
 * Privacy-focused CAPTCHA alternative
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
        hcaptcha: {
            render: (
                container: HTMLElement | string,
                options: {
                    sitekey: string
                    callback: (token: string) => void
                    'expired-callback'?: () => void
                    'error-callback'?: (err: Error) => void
                    'chalexpired-callback'?: () => void
                    theme?: 'light' | 'dark'
                    size?: 'normal' | 'compact' | 'invisible'
                    tabindex?: number
                    hl?: string
                }
            ) => string
            reset: (widgetId?: string) => void
            execute: (widgetId?: string) => void
            getResponse: (widgetId?: string) => string
            remove: (widgetId?: string) => void
        }
        onHcaptchaLoaded?: () => void
    }
}

const HCAPTCHA_SCRIPT_ID = 'hcaptcha-script'

const loadHcaptchaScript = (language?: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        // Check if already loaded
        if (typeof window.hcaptcha?.render === 'function') {
            resolve()
            return
        }

        // Check if script already exists
        const existingScript = document.getElementById(HCAPTCHA_SCRIPT_ID)
        if (existingScript) {
            window.onHcaptchaLoaded = () => resolve()
            return
        }

        // Create and load script
        const script = document.createElement('script')
        script.id = HCAPTCHA_SCRIPT_ID
        script.src = `https://js.hcaptcha.com/1/api.js?onload=onHcaptchaLoaded&render=explicit${language ? `&hl=${language}` : ''}`
        script.async = true
        script.defer = true

        window.onHcaptchaLoaded = () => resolve()

        script.onerror = () =>
            reject(new Error('Failed to load hCaptcha script'))

        document.head.appendChild(script)
    })
}

export const HCaptcha = forwardRef<CaptchaRef, CaptchaProviderProps>(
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
                    type: 'hcaptcha',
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

        // Initialize hCaptcha
        useEffect(() => {
            if (!siteKey || disabled) return

            let mounted = true
            setStatus('loading')

            const initHcaptcha = async () => {
                try {
                    await loadHcaptchaScript(language)

                    if (!mounted || !containerRef.current) return

                    // Clear any existing widget
                    if (widgetIdRef.current) {
                        try {
                            window.hcaptcha.remove(widgetIdRef.current)
                        } catch {
                            // Ignore removal errors
                        }
                    }
                    containerRef.current.innerHTML = ''

                    // Render the widget
                    widgetIdRef.current = window.hcaptcha.render(
                        containerRef.current,
                        {
                            sitekey: siteKey,
                            callback: handleVerify,
                            'expired-callback': handleExpire,
                            'error-callback': handleError,
                            'chalexpired-callback': handleExpire,
                            theme,
                            size,
                            tabindex: tabIndex,
                            hl: language,
                        }
                    )

                    setStatus('ready')
                } catch (error) {
                    if (mounted) {
                        setStatus('error')
                        onError?.(
                            error instanceof Error
                                ? error
                                : new Error('Failed to initialize hCaptcha')
                        )
                    }
                }
            }

            initHcaptcha()

            return () => {
                mounted = false
                // Clean up widget on unmount
                if (widgetIdRef.current) {
                    try {
                        window.hcaptcha.remove(widgetIdRef.current)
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
            handleVerify,
            handleExpire,
            handleError,
            onError,
        ])

        // Reset function
        const reset = useCallback(() => {
            if (widgetIdRef.current && window.hcaptcha?.reset) {
                window.hcaptcha.reset(widgetIdRef.current)
                setToken(null)
                setStatus('ready')
            }
        }, [])

        // Execute function (for invisible hCaptcha)
        const execute =
            useCallback(async (): Promise<CaptchaVerification | null> => {
                if (
                    size === 'invisible' &&
                    widgetIdRef.current &&
                    window.hcaptcha?.execute
                ) {
                    return new Promise((resolve) => {
                        // hCaptcha triggers the callback when executed
                        window.hcaptcha.execute(widgetIdRef.current!)

                        // Check for existing response
                        const existingToken = window.hcaptcha.getResponse(
                            widgetIdRef.current!
                        )
                        if (existingToken) {
                            resolve({
                                token: existingToken,
                                type: 'hcaptcha',
                                timestamp: Date.now(),
                            })
                        }
                        // Otherwise the callback will handle it
                    })
                }

                // For visible captcha, return current token if verified
                if (token) {
                    return {
                        token,
                        type: 'hcaptcha',
                        timestamp: Date.now(),
                    }
                }

                return null
            }, [size, token])

        // Get token function
        const getToken = useCallback((): string | null => {
            if (widgetIdRef.current && window.hcaptcha?.getResponse) {
                return window.hcaptcha.getResponse(widgetIdRef.current) || null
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
            <div className={`hcaptcha-container ${className}`}>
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

HCaptcha.displayName = 'HCaptcha'

export default HCaptcha
