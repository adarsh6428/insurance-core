/**
 * SessionExpiredModal - Non-dismissible modal for session expiry/invalid context
 *
 * Shown when:
 * - Session has expired (401 from API after refresh token fails)
 * - User data is missing but route requires auth
 * - Template access data is stale/missing
 * - Browser tab returns after long inactivity
 *
 * Key features:
 * - Cannot be dismissed by clicking outside
 * - Cannot be closed with Escape key
 * - Single action: redirect to login
 * - Preserves intended URL for post-login redirect
 */
import React, { useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/store/authStore'
import { LogOut, AlertTriangle } from 'lucide-react'

export interface SessionExpiredModalProps {
    isOpen: boolean
    reason?: 'expired' | 'missing_context' | 'unauthorized'
    onClose?: () => void // Optional - only used after redirect initiated
}

export const SessionExpiredModal: React.FC<SessionExpiredModalProps> = ({
    isOpen,
    reason = 'expired',
    onClose,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const logout = useAuthStore((s) => s.logout)

    // Block escape key
    useEffect(() => {
        if (!isOpen) return

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
            }
        }

        document.addEventListener('keydown', handleKeyDown, true)
        return () =>
            document.removeEventListener('keydown', handleKeyDown, true)
    }, [isOpen])

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => {
            document.body.style.overflow = ''
        }
    }, [isOpen])

    const handleReturnToLogin = useCallback(() => {
        // Clear auth state
        logout()

        // Navigate to login with return URL
        navigate('/login', {
            replace: true,
            state: { from: location.pathname, reason },
        })

        onClose?.()
    }, [logout, navigate, location.pathname, reason, onClose])

    if (!isOpen) return null

    const getMessage = () => {
        switch (reason) {
            case 'unauthorized':
                return t(
                    'session.unauthorized',
                    'You are not authorized to access this page. Please log in again.'
                )
            case 'missing_context':
                return t(
                    'session.missingContext',
                    'Your session context is invalid. Please log in again to continue.'
                )
            case 'expired':
            default:
                return t(
                    'session.expired',
                    'Your session has expired. Please log in again to continue.'
                )
        }
    }

    const getTitle = () => {
        switch (reason) {
            case 'unauthorized':
                return t('session.unauthorizedTitle', 'Access Denied')
            case 'missing_context':
                return t('session.missingContextTitle', 'Session Invalid')
            case 'expired':
            default:
                return t('session.expiredTitle', 'Session Expired')
        }
    }

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="session-modal-title"
            aria-describedby="session-modal-description"
        >
            {/* Backdrop - no click handler, purely visual */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" />

            {/* Modal content */}
            <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md mx-4 p-6 animate-in fade-in zoom-in-95 duration-200">
                {/* Icon */}
                <div className="flex justify-center mb-4">
                    <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                        <AlertTriangle className="w-8 h-8 text-amber-600 dark:text-amber-400" />
                    </div>
                </div>

                {/* Title */}
                <h2
                    id="session-modal-title"
                    className="text-xl font-semibold text-center text-slate-800 dark:text-slate-200 mb-2"
                >
                    {getTitle()}
                </h2>

                {/* Message */}
                <p
                    id="session-modal-description"
                    className="text-center text-slate-600 dark:text-slate-400 mb-6"
                >
                    {getMessage()}
                </p>

                {/* Single action button */}
                <button
                    onClick={handleReturnToLogin}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800"
                    autoFocus
                >
                    <LogOut className="w-5 h-5" />
                    {t('session.returnToLogin', 'Return to Login')}
                </button>

                {/* Subtle note about preserving work */}
                <p className="mt-4 text-xs text-center text-slate-500 dark:text-slate-500">
                    {t(
                        'session.redirectNote',
                        'You will be redirected to the login page. Any unsaved changes may be lost.'
                    )}
                </p>
            </div>
        </div>
    )
}

export default SessionExpiredModal
