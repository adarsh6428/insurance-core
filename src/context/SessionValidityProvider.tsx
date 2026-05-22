/**
 * SessionValidityProvider - Global session validity monitoring
 *
 * Industry standard pattern for session management:
 * 1. Listens for session expiry events from API interceptor
 * 2. Monitors tab visibility to check session on return
 * 3. Validates auth context on mount
 * 4. Shows non-dismissible modal when session is invalid
 *
 * Place this high in the component tree, inside BrowserRouter but
 * wrapping all authenticated routes.
 */
import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useRef,
} from 'react'
import { useLocation } from 'react-router-dom'

import { clearDeniedModules } from '@/components/layout/TemplateRouteGuard'
import { SessionExpiredModal } from '@/components/ui/SessionExpiredModal'
import { onSessionExpired, onSessionInvalid } from '@/lib/sessionEvents'
import { useAuthStore, useHasHydrated } from '@/store/authStore'
import {
    getSecureSessionItem,
    SECURE_STORAGE_KEYS,
} from '@/utils/secureStorage'

// Public routes that don't require session validation
const PUBLIC_ROUTES = [
    '/login',
    '/forgot-password',
    '/reset-password',
    '/register',
]

interface SessionValidityContextValue {
    isSessionValid: boolean
    invalidateSession: (
        reason: 'expired' | 'missing_context' | 'unauthorized'
    ) => void
}

const SessionValidityContext =
    createContext<SessionValidityContextValue | null>(null)

export const useSessionValidity = () => {
    const context = useContext(SessionValidityContext)
    if (!context) {
        throw new Error(
            'useSessionValidity must be used within SessionValidityProvider'
        )
    }
    return context
}

interface SessionValidityProviderProps {
    children: React.ReactNode
    /**
     * Time in ms to wait before checking session after tab becomes visible
     * Allows for any pending refresh to complete
     * Default: 500ms
     */
    visibilityCheckDelay?: number
}

export const SessionValidityProvider: React.FC<
    SessionValidityProviderProps
> = ({ children, visibilityCheckDelay = 500 }) => {
    const location = useLocation()
    const hasHydrated = useHasHydrated()
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
    const isLoggingOut = useAuthStore((s) => s.isLoggingOut)
    const clearLoggingOutFlag = useAuthStore((s) => s.clearLoggingOutFlag)
    const user = useAuthStore((s) => s.user)

    const [showModal, setShowModal] = useState(false)
    const [modalReason, setModalReason] = useState<
        'expired' | 'missing_context' | 'unauthorized'
    >('expired')

    // Track if we've already shown the modal to prevent duplicates
    const modalShownRef = useRef(false)

    // Check if current route is public (doesn't need auth)
    const isPublicRoute = PUBLIC_ROUTES.some((route) =>
        location.pathname.startsWith(route)
    )

    /**
     * Validate session state
     * Returns true if session is valid, false otherwise
     */
    const validateSession = useCallback((): {
        valid: boolean
        reason?: 'expired' | 'missing_context' | 'unauthorized'
    } => {
        // Skip validation on public routes
        if (isPublicRoute) {
            return { valid: true }
        }

        // Skip validation during intentional logout
        if (isLoggingOut) {
            return { valid: true }
        }

        // Wait for hydration
        if (!hasHydrated) {
            return { valid: true } // Assume valid until hydrated
        }

        // Check if authenticated
        if (!isAuthenticated) {
            return { valid: false, reason: 'expired' }
        }

        // Check if user data exists
        if (!user || !user.id) {
            return { valid: false, reason: 'missing_context' }
        }

        // Check if token exists in secure storage
        // NOTE: Demo users may not have tokens - skip token validation if user is authenticated
        // This will be tightened when real auth is implemented for all users
        const token = getSecureSessionItem<string>(
            SECURE_STORAGE_KEYS.ACCESS_TOKEN
        )
        if (!token) {
            // If authenticated with user data but no token, assume demo user - allow access
            return { valid: true }
        }

        // Token exists - validate expiry (JWT decode)
        // This is a lightweight client-side check - server is source of truth
        try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            const expiry = payload.exp * 1000 // Convert to milliseconds
            if (Date.now() > expiry) {
                return { valid: false, reason: 'expired' }
            }
        } catch {
            // If we can't decode the token, let the server validate it
        }

        return { valid: true }
    }, [isPublicRoute, isLoggingOut, hasHydrated, isAuthenticated, user])

    /**
     * Invalidate session and show modal
     */
    const invalidateSession = useCallback(
        (reason: 'expired' | 'missing_context' | 'unauthorized') => {
            if (modalShownRef.current) return // Prevent duplicate modals

            modalShownRef.current = true
            setModalReason(reason)
            setShowModal(true)
        },
        []
    )

    /**
     * Handle modal close (after redirect initiated)
     */
    const handleModalClose = useCallback(() => {
        setShowModal(false)
        modalShownRef.current = false
    }, [])

    // Listen for session expiry events from API interceptor
    useEffect(() => {
        const unsubExpired = onSessionExpired((detail) => {
            const reason =
                detail.reason === 'unauthorized'
                    ? 'unauthorized'
                    : detail.reason === 'missing_context'
                      ? 'missing_context'
                      : 'expired'
            invalidateSession(reason)
        })

        const unsubInvalid = onSessionInvalid((detail) => {
            const reason =
                detail.reason === 'unauthorized'
                    ? 'unauthorized'
                    : detail.reason === 'missing_context'
                      ? 'missing_context'
                      : 'expired'
            invalidateSession(reason)
        })

        return () => {
            unsubExpired()
            unsubInvalid()
        }
    }, [invalidateSession])

    // Validate on mount and route change (for protected routes)
    useEffect(() => {
        if (isPublicRoute) return

        const result = validateSession()
        if (!result.valid && result.reason) {
            invalidateSession(result.reason)
        }
    }, [location.pathname, isPublicRoute, validateSession, invalidateSession])

    // Tab visibility check - validate session when user returns to tab
    useEffect(() => {
        if (isPublicRoute) return

        let timeoutId: ReturnType<typeof setTimeout>

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                // Delay check to allow any pending refresh to complete
                timeoutId = setTimeout(() => {
                    const result = validateSession()
                    if (!result.valid && result.reason) {
                        invalidateSession(result.reason)
                    }
                }, visibilityCheckDelay)
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)

        return () => {
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange
            )
            if (timeoutId) clearTimeout(timeoutId)
        }
    }, [
        isPublicRoute,
        validateSession,
        invalidateSession,
        visibilityCheckDelay,
    ])

    // Reset flags when navigating to login
    useEffect(() => {
        if (location.pathname === '/login') {
            modalShownRef.current = false
            setShowModal(false)
            // Clear logging out flag so next login works properly
            clearLoggingOutFlag()
            // Clear denied modules for fresh start
            clearDeniedModules()
        }
    }, [location.pathname, clearLoggingOutFlag])

    const contextValue: SessionValidityContextValue = {
        isSessionValid: !showModal,
        invalidateSession,
    }

    return (
        <SessionValidityContext.Provider value={contextValue}>
            {children}
            <SessionExpiredModal
                isOpen={showModal}
                reason={modalReason}
                onClose={handleModalClose}
            />
        </SessionValidityContext.Provider>
    )
}

export default SessionValidityProvider
