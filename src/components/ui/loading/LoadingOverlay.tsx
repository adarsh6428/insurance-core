/**
 * LoadingOverlay - Overlay content while loading
 *
 * Use for:
 * - Overlaying existing content during updates
 * - Form submission loading states
 * - Blocking UI during async operations
 *
 * Respects user's loader style preference from settings.
 */
import React from 'react'
import { clsx } from 'clsx'
import { Loader } from '../Loader'

interface LoadingOverlayProps {
    /** Whether the overlay is visible */
    isLoading: boolean
    /** Content to overlay */
    children: React.ReactNode
    /** Optional loading message */
    message?: string
    /** Blur the background content */
    blur?: boolean
    /** Container className */
    className?: string
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
    isLoading,
    children,
    message,
    blur = true,
    className,
}) => {
    return (
        <div className={clsx('relative', className)}>
            {children}
            {isLoading && (
                <div
                    className={clsx(
                        'absolute inset-0 flex flex-col items-center justify-center',
                        'bg-white/80 dark:bg-slate-900/80',
                        'z-10 rounded-inherit',
                        blur && 'backdrop-blur-xs'
                    )}
                    role="status"
                    aria-busy="true"
                >
                    <Loader size="lg" />
                    {message && (
                        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                            {message}
                        </p>
                    )}
                </div>
            )}
        </div>
    )
}

export default LoadingOverlay
