/**
 * ToastStack - Stacked notification system
 *
 * Features:
 * - Multiple simultaneous toast notifications
 * - Configurable max visible toasts
 * - Queue system for overflow
 * - Individual dismiss with animations
 * - Auto-dismiss with configurable duration
 * - Action buttons support
 * - Pause on hover
 */
import React, { useEffect, useState, useCallback, useRef } from 'react'
import { clsx } from 'clsx'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { create } from 'zustand'
import { IconButton } from '../Button'

// Toast types
export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastAction {
    label: string
    onClick: () => void
}

export interface ToastItem {
    id: string
    type: ToastType
    message: string
    duration?: number
    action?: ToastAction
    dismissible?: boolean
}

interface ToastStackState {
    toasts: ToastItem[]
    addToast: (toast: Omit<ToastItem, 'id'>) => string
    removeToast: (id: string) => void
    clearAll: () => void
}

// Toast store for global access
export const useToastStack = create<ToastStackState>((set) => ({
    toasts: [],
    addToast: (toast) => {
        const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        const newToast: ToastItem = {
            id,
            duration: 4000,
            dismissible: true,
            ...toast,
        }
        set((state) => ({
            toasts: [...state.toasts, newToast],
        }))
        return id
    },
    removeToast: (id) => {
        set((state) => ({
            toasts: state.toasts.filter((t) => t.id !== id),
        }))
    },
    clearAll: () => set({ toasts: [] }),
}))

// Convenience functions
export const toastStack = {
    success: (
        message: string,
        options?: Partial<Omit<ToastItem, 'id' | 'type' | 'message'>>
    ) =>
        useToastStack
            .getState()
            .addToast({ type: 'success', message, ...options }),
    error: (
        message: string,
        options?: Partial<Omit<ToastItem, 'id' | 'type' | 'message'>>
    ) =>
        useToastStack
            .getState()
            .addToast({ type: 'error', message, duration: 6000, ...options }),
    warning: (
        message: string,
        options?: Partial<Omit<ToastItem, 'id' | 'type' | 'message'>>
    ) =>
        useToastStack
            .getState()
            .addToast({ type: 'warning', message, ...options }),
    info: (
        message: string,
        options?: Partial<Omit<ToastItem, 'id' | 'type' | 'message'>>
    ) =>
        useToastStack
            .getState()
            .addToast({ type: 'info', message, ...options }),
    dismiss: (id: string) => useToastStack.getState().removeToast(id),
    clearAll: () => useToastStack.getState().clearAll(),
}

// Type configuration
const typeConfig: Record<
    ToastType,
    {
        icon: React.ReactNode
        containerStyles: string
        iconContainerStyles: string
        progressStyles: string
    }
> = {
    success: {
        icon: <CheckCircle className="w-5 h-5" strokeWidth={2} />,
        containerStyles: clsx(
            'bg-linear-to-r from-emerald-50 to-emerald-100/80',
            'dark:from-slate-800 dark:to-slate-800/95',
            'border-emerald-200/80 dark:border-emerald-700/50',
            'text-emerald-800 dark:text-emerald-100'
        ),
        iconContainerStyles: clsx(
            'bg-linear-to-br from-emerald-500 to-emerald-600',
            'text-white shadow-xs shadow-emerald-500/30'
        ),
        progressStyles: 'bg-emerald-500 dark:bg-emerald-400',
    },
    error: {
        icon: <XCircle className="w-5 h-5" strokeWidth={2} />,
        containerStyles: clsx(
            'bg-linear-to-r from-rose-50 to-rose-100/80',
            'dark:from-slate-800 dark:to-slate-800/95',
            'border-rose-200/80 dark:border-rose-700/50',
            'text-rose-800 dark:text-rose-100'
        ),
        iconContainerStyles: clsx(
            'bg-linear-to-br from-rose-500 to-rose-600',
            'text-white shadow-xs shadow-rose-500/30'
        ),
        progressStyles: 'bg-rose-500 dark:bg-rose-400',
    },
    warning: {
        icon: <AlertTriangle className="w-5 h-5" strokeWidth={2} />,
        containerStyles: clsx(
            'bg-linear-to-r from-amber-50 to-amber-100/80',
            'dark:from-slate-800 dark:to-slate-800/95',
            'border-amber-200/80 dark:border-amber-700/50',
            'text-amber-800 dark:text-amber-100'
        ),
        iconContainerStyles: clsx(
            'bg-linear-to-br from-amber-500 to-amber-600',
            'text-white shadow-xs shadow-amber-500/30'
        ),
        progressStyles: 'bg-amber-500 dark:bg-amber-400',
    },
    info: {
        icon: <Info className="w-5 h-5" strokeWidth={2} />,
        containerStyles: clsx(
            'bg-linear-to-r from-blue-50 to-blue-100/80',
            'dark:from-slate-800 dark:to-slate-800/95',
            'border-blue-200/80 dark:border-blue-700/50',
            'text-blue-800 dark:text-blue-100'
        ),
        iconContainerStyles: clsx(
            'bg-linear-to-br from-blue-500 to-blue-600',
            'text-white shadow-xs shadow-blue-500/30'
        ),
        progressStyles: 'bg-blue-500 dark:bg-blue-400',
    },
}

// Individual toast item component
const ToastItemComponent: React.FC<{
    toast: ToastItem
    onDismiss: () => void
    index: number
}> = ({ toast, onDismiss, index }) => {
    const { t } = useTranslation()
    const [isLeaving, setIsLeaving] = useState(false)
    const [isPaused, setIsPaused] = useState(false)
    const [progress, setProgress] = useState(100)
    const startTimeRef = useRef(Date.now())
    const remainingTimeRef = useRef(toast.duration || 4000)

    const config = typeConfig[toast.type]

    const handleDismiss = useCallback(() => {
        setIsLeaving(true)
        setTimeout(onDismiss, 200)
    }, [onDismiss])

    // Auto-dismiss timer with pause support
    useEffect(() => {
        if (!toast.duration || isPaused) return

        const updateProgress = () => {
            const elapsed = Date.now() - startTimeRef.current
            const remaining = remainingTimeRef.current - elapsed
            const newProgress = (remaining / (toast.duration || 4000)) * 100

            if (remaining <= 0) {
                handleDismiss()
            } else {
                setProgress(Math.max(0, newProgress))
                requestAnimationFrame(updateProgress)
            }
        }

        const animationId = requestAnimationFrame(updateProgress)
        return () => cancelAnimationFrame(animationId)
    }, [toast.duration, isPaused, handleDismiss])

    // Handle pause/resume
    const handleMouseEnter = () => {
        setIsPaused(true)
        remainingTimeRef.current = (progress / 100) * (toast.duration || 4000)
    }

    const handleMouseLeave = () => {
        setIsPaused(false)
        startTimeRef.current = Date.now()
    }

    return (
        <div
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={clsx(
                'relative overflow-hidden rounded-xl border',
                'backdrop-blur-xs',
                'shadow-lg shadow-black/5 dark:shadow-black/20',
                'transition-all duration-200 ease-out',
                !isLeaving && 'animate-slide-in-right',
                isLeaving && 'opacity-0 translate-x-4 scale-95',
                config.containerStyles
            )}
            style={{
                animationDelay: `${index * 50}ms`,
            }}
        >
            {/* Progress bar */}
            {toast.duration && (
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-black/5 dark:bg-white/10">
                    <div
                        className={clsx(
                            'h-full transition-all',
                            config.progressStyles
                        )}
                        style={{ width: `${progress}%` }}
                    />
                </div>
            )}

            <div className="flex items-start gap-3 p-4">
                {/* Icon */}
                <div
                    className={clsx(
                        'shrink-0 w-9 h-9 rounded-lg',
                        'flex items-center justify-center',
                        config.iconContainerStyles
                    )}
                >
                    {config.icon}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 pt-0.5">
                    <p className="text-sm font-medium leading-snug break-words">
                        {toast.message}
                    </p>

                    {/* Action button */}
                    {toast.action && (
                        <button
                            onClick={() => {
                                toast.action?.onClick()
                                handleDismiss()
                            }}
                            className={clsx(
                                'mt-2 text-xs font-semibold',
                                'hover:underline focus:underline',
                                'focus:outline-hidden'
                            )}
                        >
                            {toast.action.label}
                        </button>
                    )}
                </div>

                {/* Dismiss button */}
                {toast.dismissible && (
                    <IconButton
                        variant="ghost"
                        onClick={handleDismiss}
                        aria-label={t('common.close')}
                        className={clsx(
                            'shrink-0 p-1.5 -m-1 rounded-lg',
                            'hover:bg-black/5 dark:hover:bg-white/10',
                            'focus:outline-hidden focus:ring-2 focus:ring-current',
                            'text-current opacity-60 hover:opacity-100'
                        )}
                    >
                        <X className="w-4 h-4" strokeWidth={2} />
                    </IconButton>
                )}
            </div>
        </div>
    )
}

// Main ToastStack component
export interface ToastStackProps {
    /** Maximum visible toasts */
    maxVisible?: number
    /** Position on screen */
    position?:
        | 'top-right'
        | 'top-left'
        | 'bottom-right'
        | 'bottom-left'
        | 'top-center'
        | 'bottom-center'
}

export const ToastStack: React.FC<ToastStackProps> = ({
    maxVisible = 5,
    position = 'top-right',
}) => {
    const { toasts, removeToast } = useToastStack()

    const visibleToasts = toasts.slice(-maxVisible)

    const positionClasses = {
        'top-right': 'top-4 right-4',
        'top-left': 'top-4 left-4',
        'bottom-right': 'bottom-4 right-4',
        'bottom-left': 'bottom-4 left-4',
        'top-center': 'top-4 left-1/2 -translate-x-1/2',
        'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
    }

    if (visibleToasts.length === 0) return null

    return (
        <div
            className={clsx(
                'fixed z-[10001]',
                'max-w-[calc(100vw-2rem)] w-full sm:w-96',
                'flex flex-col gap-2',
                positionClasses[position],
                position.includes('bottom') && 'flex-col-reverse'
            )}
        >
            {visibleToasts.map((toast, index) => (
                <ToastItemComponent
                    key={toast.id}
                    toast={toast}
                    onDismiss={() => removeToast(toast.id)}
                    index={index}
                />
            ))}

            {/* Hidden count indicator */}
            {toasts.length > maxVisible && (
                <div className="text-center text-xs text-slate-500 dark:text-slate-400">
                    +{toasts.length - maxVisible} more
                </div>
            )}
        </div>
    )
}

export default ToastStack
