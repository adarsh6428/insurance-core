/**
 * Toast - Professional notification component for insurance/fintech applications
 *
 * Features:
 * - Professional insurance/fintech aesthetic with gradient accents
 * - Full dark mode support
 * - i18n support via react-i18next
 * - Smooth slide-in animations with progress indicator
 * - Mobile responsive design
 * - Accessibility: role="alert", aria-live
 * - Keyboard accessible dismiss button
 */
import React, { useEffect, useState, useCallback } from 'react'
import { clsx } from 'clsx'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useUIStore, type MessageType } from '../../../store'

// Toast duration in milliseconds
const TOAST_DURATION = 3000

// Type configuration with professional insurance/fintech styling
const typeConfig: Record<
    MessageType,
    {
        icon: React.ReactNode
        containerStyles: string
        iconContainerStyles: string
        progressStyles: string
        ariaLabel: string
    }
> = {
    success: {
        icon: <CheckCircle className="w-5 h-5" strokeWidth={2} />,
        containerStyles: clsx(
            'bg-linear-to-r from-emerald-50 to-emerald-100/80',
            'dark:from-slate-700 dark:to-slate-800',
            'border-emerald-200/80 dark:border-emerald-700/60',
            'text-emerald-800 dark:text-emerald-100'
        ),
        iconContainerStyles: clsx(
            'bg-linear-to-br from-emerald-500 to-emerald-600',
            'dark:from-emerald-500 dark:to-emerald-600',
            'text-white shadow-xs shadow-emerald-500/30'
        ),
        progressStyles: 'bg-emerald-500 dark:bg-emerald-400',
        ariaLabel: 'Success notification',
    },
    error: {
        icon: <XCircle className="w-5 h-5" strokeWidth={2} />,
        containerStyles: clsx(
            'bg-linear-to-r from-rose-50 to-rose-100/80',
            'dark:from-slate-700 dark:to-slate-800',
            'border-rose-200/80 dark:border-rose-700/60',
            'text-rose-800 dark:text-rose-100'
        ),
        iconContainerStyles: clsx(
            'bg-linear-to-br from-rose-500 to-rose-600',
            'dark:from-rose-500 dark:to-rose-600',
            'text-white shadow-xs shadow-rose-500/30'
        ),
        progressStyles: 'bg-rose-500 dark:bg-rose-400',
        ariaLabel: 'Error notification',
    },
    warning: {
        icon: <AlertTriangle className="w-5 h-5" strokeWidth={2} />,
        containerStyles: clsx(
            'bg-linear-to-r from-amber-50 to-amber-100/80',
            'dark:from-slate-700 dark:to-slate-800',
            'border-amber-200/80 dark:border-amber-700/60',
            'text-amber-800 dark:text-amber-100'
        ),
        iconContainerStyles: clsx(
            'bg-linear-to-br from-amber-500 to-amber-600',
            'dark:from-amber-500 dark:to-amber-600',
            'text-white shadow-xs shadow-amber-500/30'
        ),
        progressStyles: 'bg-amber-500 dark:bg-amber-400',
        ariaLabel: 'Warning notification',
    },
    info: {
        icon: <Info className="w-5 h-5" strokeWidth={2} />,
        containerStyles: clsx(
            'bg-linear-to-r from-blue-50 to-blue-100/80',
            'dark:from-slate-700 dark:to-slate-800',
            'border-blue-200/80 dark:border-blue-700/60',
            'text-blue-800 dark:text-blue-100'
        ),
        iconContainerStyles: clsx(
            'bg-linear-to-br from-blue-500 to-blue-600',
            'dark:from-blue-500 dark:to-blue-600',
            'text-white shadow-xs shadow-blue-500/30'
        ),
        progressStyles: 'bg-blue-500 dark:bg-blue-400',
        ariaLabel: 'Information notification',
    },
}

export const Toast: React.FC = () => {
    const { toast, hideToast } = useUIStore()
    const { t } = useTranslation()
    const [isVisible, setIsVisible] = useState(false)
    const [isLeaving, setIsLeaving] = useState(false)

    // Handle dismiss with animation
    const handleDismiss = useCallback(() => {
        setIsLeaving(true)
        setTimeout(() => {
            hideToast()
            setIsLeaving(false)
            setIsVisible(false)
        }, 200)
    }, [hideToast])

    // Animate in when toast appears
    useEffect(() => {
        if (toast) {
            setIsVisible(true)
            setIsLeaving(false)
        }
    }, [toast])

    // Handle keyboard events
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && toast) {
                handleDismiss()
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [toast, handleDismiss])

    if (!toast) return null

    const config = typeConfig[toast.type]

    return (
        <div
            className={clsx(
                'fixed top-4 right-4 z-[10001]',
                'max-w-[calc(100vw-2rem)] sm:max-w-md',
                // RTL support
                'rtl:right-auto rtl:left-4'
            )}
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
            aria-label={config.ariaLabel}
        >
            <div
                className={clsx(
                    // Base styles
                    'relative overflow-hidden rounded-xl border',
                    'backdrop-blur-xs',
                    'shadow-lg shadow-black/5 dark:shadow-black/20',
                    // Animation
                    'transition-all duration-200 ease-out',
                    isVisible && !isLeaving && 'animate-fade-in-scale',
                    isLeaving && 'opacity-0 translate-x-4 rtl:-translate-x-4',
                    // Type-specific styles
                    config.containerStyles
                )}
            >
                {/* Progress bar - visual timer indication */}
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-black/5 dark:bg-white/10">
                    <div
                        className={clsx(
                            'h-full origin-left',
                            config.progressStyles,
                            'animate-[shrink_3s_linear_forwards]'
                        )}
                        style={{
                            animation: `shrink ${TOAST_DURATION}ms linear forwards`,
                        }}
                    />
                </div>

                <div className="flex items-start gap-3 p-4">
                    {/* Icon container with gradient background */}
                    <div
                        className={clsx(
                            'shrink-0 w-9 h-9 rounded-lg',
                            'flex items-center justify-center',
                            'transition-transform duration-200',
                            config.iconContainerStyles
                        )}
                    >
                        {config.icon}
                    </div>

                    {/* Message content */}
                    <div className="flex-1 min-w-0 pt-0.5">
                        <p className="text-sm font-medium leading-snug break-words">
                            {toast.message}
                        </p>
                    </div>

                    {/* Dismiss button - plain button for full style control */}
                    <button
                        type="button"
                        onClick={handleDismiss}
                        aria-label={t('common.close')}
                        className={clsx(
                            'shrink-0 p-1.5 -m-1 rounded-lg',
                            'hover:bg-black/5 dark:hover:bg-white/10',
                            'focus:outline-hidden focus:ring-2 focus:ring-current focus:ring-offset-1',
                            'focus:ring-offset-transparent',
                            'text-current opacity-60 hover:opacity-100',
                            'transition-all duration-200'
                        )}
                    >
                        <X className="w-4 h-4" strokeWidth={2} />
                    </button>
                </div>
            </div>

            {/* CSS for progress bar animation */}
            <style>{`
        @keyframes shrink {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>
        </div>
    )
}

export default Toast
