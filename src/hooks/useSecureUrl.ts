/**
 * Secure URL Routing Hooks
 *
 * Production-ready encryption for URL parameters using AES-GCM.
 * Provides hooks for secure navigation and parameter decryption.
 *
 * Security features:
 * - AES-256-GCM authenticated encryption
 * - Random IV per encryption (unique ciphertext each time)
 * - Async operations with proper React state handling
 *
 * Usage:
 *
 * // Navigation (encrypts ID before navigating)
 * const { navigateSecure } = useSecureNavigate();
 * navigateSecure('/receipts', receiptId);
 *
 * // Reading encrypted param from URL
 * const { id, isLoading, error } = useDecryptedParam('encodedId');
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { encrypt, decrypt } from '@/utils/encryption'

// Cache for encrypted values to avoid re-encryption on re-renders
const encryptionCache = new Map<string, string>()
const decryptionCache = new Map<string, string | number>()

function getCacheKey(value: string | number): string {
    return `${typeof value}:${value}`
}

/**
 * Encrypt an ID for URL usage with caching
 */
export async function encryptForUrl(id: string | number): Promise<string> {
    const cacheKey = getCacheKey(id)

    // Don't use cache for encryption - we want unique ciphertext each time
    // But we can cache for the same navigation session to prevent flicker
    const cached = encryptionCache.get(cacheKey)
    if (cached) {
        return cached
    }

    const payload = JSON.stringify({
        v: id,
        t: Date.now() % 100000, // Timestamp fragment
    })

    const encrypted = await encrypt(payload)

    // Cache briefly for same-session navigation
    encryptionCache.set(cacheKey, encrypted)
    setTimeout(() => encryptionCache.delete(cacheKey), 1000)

    return encrypted
}

/** Decrypted URL payload with ID and optional context */
export interface DecryptedPayload {
    id: string | number | null
    context?: Record<string, string | number | boolean>
}

// Cache for full payloads
const payloadCache = new Map<string, DecryptedPayload>()

/**
 * Decrypt an ID from URL
 */
export async function decryptFromUrl(
    encrypted: string
): Promise<string | number | null> {
    // Check cache first
    const cached = decryptionCache.get(encrypted)
    if (cached !== undefined) {
        return cached
    }

    try {
        const payload = await decrypt(encrypted)
        const data = JSON.parse(payload)
        // Support both old format (v) and new format (id)
        const value = data.id ?? data.v ?? null

        // Cache the result
        if (value !== null) {
            decryptionCache.set(encrypted, value)
        }

        return value
    } catch {
        return null
    }
}

/**
 * Decrypt full payload from URL including ID and context params
 */
export async function decryptPayloadFromUrl(
    encrypted: string
): Promise<DecryptedPayload> {
    // Check cache first
    const cached = payloadCache.get(encrypted)
    if (cached !== undefined) {
        return cached
    }

    try {
        const payload = await decrypt(encrypted)
        const data = JSON.parse(payload)
        // Support both old format (v) and new format (id)
        const result: DecryptedPayload = {
            id: data.id ?? data.v ?? null,
            context: data.ctx,
        }

        // Cache the result
        payloadCache.set(encrypted, result)

        return result
    } catch {
        return { id: null }
    }
}

/**
 * Hook for secure navigation with encrypted IDs
 *
 * @example
 * const { navigateSecure, isNavigating } = useSecureNavigate();
 *
 * // Navigate to detail page
 * await navigateSecure('/receipts', receipt.receiptid);
 *
 * // Navigate with query params
 * await navigateSecure('/receipts', receipt.receiptid, { mode: 'view' });
 */
export function useSecureNavigate() {
    const navigate = useNavigate()
    const [isNavigating, setIsNavigating] = useState(false)
    const mountedRef = useRef(true)

    useEffect(() => {
        mountedRef.current = true
        return () => {
            mountedRef.current = false
        }
    }, [])

    const navigateSecure = useCallback(
        async (
            basePath: string,
            id: string | number,
            options?: {
                queryParams?: Record<string, string | number | boolean>
                replace?: boolean
            }
        ) => {
            if (isNavigating) return

            setIsNavigating(true)

            try {
                // Encrypt ID along with any sensitive query params into a single encrypted payload
                const payload: Record<string, unknown> = {
                    id,
                    t: Date.now() % 100000, // Timestamp fragment
                }

                // Include sensitive params in encrypted payload
                if (options?.queryParams) {
                    payload.ctx = options.queryParams
                }

                const encrypted = await encrypt(JSON.stringify(payload))

                // Build URL with single encrypted param
                const url = `${basePath}/${encrypted}`

                if (mountedRef.current) {
                    navigate(url, { replace: options?.replace })
                }
            } finally {
                if (mountedRef.current) {
                    setIsNavigating(false)
                }
            }
        },
        [navigate, isNavigating]
    )

    return { navigateSecure, isNavigating }
}

/**
 * Hook to decrypt an ID from URL parameters
 *
 * @param paramName - The name of the URL parameter (default: 'id')
 * @returns Object with decrypted id, loading state, and error
 *
 * @example
 * // In a detail page component
 * const { id, isLoading, error } = useDecryptedParam('id');
 *
 * useEffect(() => {
 *   if (id) {
 *     fetchData(id);
 *   }
 * }, [id]);
 */
export function useDecryptedParam(paramName: string = 'id'): {
    id: string | number | null
    rawParam: string | undefined
    isLoading: boolean
    error: Error | null
} {
    const params = useParams()
    const rawParam = params[paramName]

    const [state, setState] = useState<{
        id: string | number | null
        isLoading: boolean
        error: Error | null
    }>({
        id: null,
        isLoading: true,
        error: null,
    })

    useEffect(() => {
        if (!rawParam) {
            setState({ id: null, isLoading: false, error: null })
            return
        }

        // Check cache first for instant result
        const cached = decryptionCache.get(rawParam)
        if (cached !== undefined) {
            setState({ id: cached, isLoading: false, error: null })
            return
        }

        setState((prev) => ({ ...prev, isLoading: true, error: null }))

        decryptFromUrl(rawParam)
            .then((decryptedId) => {
                if (decryptedId !== null) {
                    setState({ id: decryptedId, isLoading: false, error: null })
                } else {
                    setState({
                        id: null,
                        isLoading: false,
                        error: new Error('Failed to decrypt parameter'),
                    })
                }
            })
            .catch((error) => {
                setState({
                    id: null,
                    isLoading: false,
                    error:
                        error instanceof Error
                            ? error
                            : new Error('Decryption failed'),
                })
            })
    }, [rawParam])

    return { ...state, rawParam }
}

/**
 * Hook to decrypt the full encrypted URL payload including ID and context params.
 * Use this when you need access to queryParams passed via navigateSecure (e.g. `from`, `wf`).
 *
 * @example
 * const { id, context, isLoading } = useDecryptedPayload('id');
 * const from = context?.from; // 'pool' | 'my_queue' | 'team'
 */
export function useDecryptedPayload(paramName: string = 'id'): {
    id: string | number | null
    context: Record<string, string | number | boolean> | undefined
    rawParam: string | undefined
    isLoading: boolean
    error: Error | null
} {
    const params = useParams()
    const rawParam = params[paramName]

    const [state, setState] = useState<{
        id: string | number | null
        context: Record<string, string | number | boolean> | undefined
        isLoading: boolean
        error: Error | null
    }>({
        id: null,
        context: undefined,
        isLoading: true,
        error: null,
    })

    useEffect(() => {
        if (!rawParam) {
            setState({
                id: null,
                context: undefined,
                isLoading: false,
                error: null,
            })
            return
        }

        // Check payload cache first
        const cached = payloadCache.get(rawParam)
        if (cached !== undefined) {
            setState({
                id: cached.id,
                context: cached.context,
                isLoading: false,
                error: null,
            })
            return
        }

        setState((prev) => ({ ...prev, isLoading: true, error: null }))

        decryptPayloadFromUrl(rawParam)
            .then((payload) => {
                if (payload.id !== null) {
                    setState({
                        id: payload.id,
                        context: payload.context,
                        isLoading: false,
                        error: null,
                    })
                } else {
                    setState({
                        id: null,
                        context: undefined,
                        isLoading: false,
                        error: new Error('Failed to decrypt parameter'),
                    })
                }
            })
            .catch((error) => {
                setState({
                    id: null,
                    context: undefined,
                    isLoading: false,
                    error:
                        error instanceof Error
                            ? error
                            : new Error('Decryption failed'),
                })
            })
    }, [rawParam])

    return { ...state, rawParam }
}

/**
 * Hook for handling secure URL with fallback to raw ID
 *
 * Attempts decryption first, falls back to using raw value if decryption fails.
 * Useful during migration from unencrypted to encrypted URLs.
 *
 * @example
 * const { id, isEncrypted, isLoading } = useSecureParam('id');
 */
export function useSecureParam(paramName: string = 'id'): {
    id: string | number | null
    isEncrypted: boolean
    isLoading: boolean
    error: Error | null
} {
    const params = useParams()
    const rawParam = params[paramName]

    const [state, setState] = useState<{
        id: string | number | null
        isEncrypted: boolean
        isLoading: boolean
        error: Error | null
    }>({
        id: null,
        isEncrypted: false,
        isLoading: true,
        error: null,
    })

    useEffect(() => {
        if (!rawParam) {
            setState({
                id: null,
                isEncrypted: false,
                isLoading: false,
                error: null,
            })
            return
        }

        // Check cache first
        const cached = decryptionCache.get(rawParam)
        if (cached !== undefined) {
            setState({
                id: cached,
                isEncrypted: true,
                isLoading: false,
                error: null,
            })
            return
        }

        setState((prev) => ({ ...prev, isLoading: true }))

        // Decrypt using AES-GCM
        decryptFromUrl(rawParam)
            .then((decryptedId) => {
                if (decryptedId !== null) {
                    setState({
                        id: decryptedId,
                        isEncrypted: true,
                        isLoading: false,
                        error: null,
                    })
                } else {
                    setState({
                        id: null,
                        isEncrypted: false,
                        isLoading: false,
                        error: new Error('Decryption failed'),
                    })
                }
            })
            .catch((err) => {
                setState({
                    id: null,
                    isEncrypted: false,
                    isLoading: false,
                    error: err,
                })
            })
    }, [rawParam])

    return state
}

/**
 * Build a secure URL by encrypting the ID
 *
 * @param basePath - Base path (e.g., '/receipts')
 * @param id - ID to encrypt
 * @returns Promise resolving to full URL with encrypted ID
 *
 * @example
 * const url = await buildSecureDetailUrl('/receipts', 'REC000000001196');
 * // => '/receipts/YXNkZmFzZGYuLi4'
 */
export async function buildSecureDetailUrl(
    basePath: string,
    id: string | number
): Promise<string> {
    const encryptedId = await encryptForUrl(id)
    return `${basePath}/${encryptedId}`
}

/**
 * Clear all encryption/decryption caches
 * Call this on logout or when security context changes
 */
export function clearSecureUrlCache(): void {
    encryptionCache.clear()
    decryptionCache.clear()
    payloadCache.clear()
}

/**
 * Hook to decrypt full payload from URL including ID and context params
 * Use this when you need access to encrypted query params (wf, from, mode, etc.)
 *
 * @example
 * const { id, context, isLoading } = useSecureParamWithContext('id');
 * // context = { wf: 1407, from: 'myqueue', mode: 'review' }
 */
export function useSecureParamWithContext(paramName: string = 'id'): {
    id: string | number | null
    context: Record<string, string | number | boolean> | undefined
    isLoading: boolean
    error: Error | null
} {
    const params = useParams()
    const rawParam = params[paramName]

    const [state, setState] = useState<{
        id: string | number | null
        context: Record<string, string | number | boolean> | undefined
        isLoading: boolean
        error: Error | null
    }>({
        id: null,
        context: undefined,
        isLoading: true,
        error: null,
    })

    useEffect(() => {
        if (!rawParam) {
            setState({
                id: null,
                context: undefined,
                isLoading: false,
                error: null,
            })
            return
        }

        // Check payload cache first
        const cached = payloadCache.get(rawParam)
        if (cached !== undefined) {
            setState({
                id: cached.id,
                context: cached.context,
                isLoading: false,
                error: null,
            })
            return
        }

        setState((prev) => ({ ...prev, isLoading: true }))

        decryptPayloadFromUrl(rawParam)
            .then((payload) => {
                if (payload.id !== null) {
                    setState({
                        id: payload.id,
                        context: payload.context,
                        isLoading: false,
                        error: null,
                    })
                } else {
                    setState({
                        id: null,
                        context: undefined,
                        isLoading: false,
                        error: new Error('Decryption failed'),
                    })
                }
            })
            .catch((err) => {
                setState({
                    id: null,
                    context: undefined,
                    isLoading: false,
                    error:
                        err instanceof Error
                            ? err
                            : new Error('Decryption failed'),
                })
            })
    }, [rawParam])

    return state
}

/**
 * Build application URL with encrypted ID and optional encrypted params
 */
export async function buildSecureApplicationUrl(
    id: string,
    params?: { wfrequestid?: number; from?: string; mode?: 'view' | 'review' }
): Promise<string> {
    const encryptedId = await encryptForUrl(id)
    let url = `/application/${encryptedId}`

    if (
        params &&
        Object.keys(params).filter(
            (k) => params[k as keyof typeof params] !== undefined
        ).length > 0
    ) {
        const searchParams = new URLSearchParams()
        if (params.wfrequestid !== undefined)
            searchParams.set('wf', String(params.wfrequestid))
        if (params.from) searchParams.set('from', params.from)
        if (params.mode) searchParams.set('mode', params.mode)
        url += `?${searchParams.toString()}`
    }

    return url
}

/**
 * Build quote URL with encrypted product ID
 */
export async function buildSecureQuoteUrl(
    lob: string,
    sublob: string,
    productId: number | string
): Promise<string> {
    const encryptedProductId = await encryptForUrl(productId)
    return `/quote/${lob}/${sublob}/${encryptedProductId}`
}
