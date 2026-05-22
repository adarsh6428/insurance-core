import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import { X } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

export type SlidePanelSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'wide' | 'full'
export type SlidePanelPosition = 'left' | 'right'
export type SlidePanelAnimation = 'fade' | 'slide-left' | 'slide-right'

export interface SlidePanelProps {
    /** Whether the panel is open */
    isOpen: boolean
    /** Callback when panel should close */
    onClose: () => void
    /** Panel title */
    title?: string
    /** Optional subtitle below title */
    subtitle?: string
    /** Icon to show in header */
    headerIcon?: React.ReactNode
    /** Optional custom content rendered below title row in header */
    headerContent?: React.ReactNode
    /** Panel content */
    children: React.ReactNode
    /** Footer content (fixed at bottom) */
    footer?: React.ReactNode
    /** Panel size */
    size?: SlidePanelSize
    /** Slide from left or right */
    position?: SlidePanelPosition
    /** Panel entrance animation (independent of position) */
    animation?: SlidePanelAnimation
    /** Show backdrop overlay */
    showBackdrop?: boolean
    /** Close on backdrop click */
    closeOnBackdropClick?: boolean
    /** Close on escape key */
    closeOnEscape?: boolean
    /** Additional class name for the panel */
    className?: string
    /** Additional class name for the content area */
    contentClassName?: string
    /** Show the default close button */
    showCloseButton?: boolean
    /** Prevent body scroll when open */
    preventBodyScroll?: boolean
    /** Aria label for accessibility */
    ariaLabel?: string
}

const sizeClasses: Record<SlidePanelSize, string> = {
    sm: 'w-80 max-w-[90vw]',
    md: 'w-96 max-w-[90vw]',
    lg: 'w-[480px] max-w-[90vw]',
    xl: 'w-[640px] max-w-[90vw]',
    '2xl': 'w-[800px] max-w-[90vw]',
    wide: 'w-[80vw] max-w-[95vw]',
    full: 'w-full',
}

/** Duration must match the CSS transition-duration below (650ms) */
const TRANSITION_DURATION = 650

/**
 * SlidePanel - A reusable slide-in panel component with enter/exit animations.
 * Uses React Portal to render directly in document.body for proper fixed positioning.
 */
export const SlidePanel: React.FC<SlidePanelProps> = ({
    isOpen,
    onClose,
    title,
    subtitle,
    headerIcon,
    headerContent,
    children,
    footer,
    size = 'md',
    position = 'right',
    showBackdrop = true,
    closeOnBackdropClick = true,
    closeOnEscape = true,
    className,
    contentClassName,
    showCloseButton = true,
    preventBodyScroll = true,
    ariaLabel,
}) => {
    const { t } = useTranslation()
    const panelRef = useRef<HTMLDivElement>(null)

    /**
     * `isMounted` — keeps the DOM node alive during the exit transition.
     * `isVisible`  — drives the CSS translateX (true = slid in, false = slid out).
     */
    const [isMounted, setIsMounted] = useState(false)
    const [isVisible, setIsVisible] = useState(false)

    // Ref for onClose to avoid effect re-runs
    const onCloseRef = useRef(onClose)
    useLayoutEffect(() => {
        onCloseRef.current = onClose
    })

    useEffect(() => {
        if (isOpen) {
            // Mount first, then delay slightly so the browser paints the
            // off-screen initial position before starting the slide-in transition.
            setIsMounted(true)
            const timer = setTimeout(() => setIsVisible(true), 16)
            return () => clearTimeout(timer)
        } else {
            // Slide out, then unmount after the transition finishes.
            setIsVisible(false)
            const timer = setTimeout(
                () => setIsMounted(false),
                TRANSITION_DURATION
            )
            return () => clearTimeout(timer)
        }
    }, [isOpen])

    // Handle escape key
    useEffect(() => {
        if (!closeOnEscape || !isOpen) return
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onCloseRef.current()
        }
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [isOpen, closeOnEscape])

    // Prevent body scroll when open
    useEffect(() => {
        if (!preventBodyScroll || !isOpen) return
        const scrollY = window.scrollY
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = ''
            window.scrollTo(0, scrollY)
        }
    }, [isOpen, preventBodyScroll])

    // Focus panel when it becomes visible
    useEffect(() => {
        if (isVisible && panelRef.current) {
            panelRef.current.focus({ preventScroll: true })
        }
    }, [isVisible])

    if (!isMounted) return null

    // Slide offset for the panel
    const translateOut =
        position === 'right' ? 'translateX(100%)' : 'translateX(-100%)'
    const translateIn = 'translateX(0)'

    const panelContent = (
        <div
            className="slide-panel-root"
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                pointerEvents: 'none',
            }}
        >
            {/* Backdrop */}
            {showBackdrop && (
                <div
                    className="absolute inset-0 bg-slate-900/30 dark:bg-black/50 backdrop-blur-[2px]"
                    style={{
                        pointerEvents: 'auto',
                        transition: `opacity ${TRANSITION_DURATION}ms ease`,
                        opacity: isVisible ? 1 : 0,
                    }}
                    onClick={closeOnBackdropClick ? onClose : undefined}
                    aria-hidden="true"
                />
            )}

            {/* Panel */}
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={ariaLabel || title || t('common.panel')}
                tabIndex={-1}
                className={clsx(
                    'absolute top-0 bottom-0',
                    position === 'right' ? 'right-0' : 'left-0',
                    sizeClasses[size],
                    'bg-white dark:bg-slate-900',
                    position === 'right' ? 'border-l' : 'border-r',
                    'border-slate-200 dark:border-slate-700',
                    'shadow-2xl',
                    'flex flex-col',
                    'focus:outline-hidden',
                    className
                )}
                style={{
                    pointerEvents: 'auto',
                    transform: isVisible ? translateIn : translateOut,
                    transition: `transform ${TRANSITION_DURATION}ms cubic-bezier(0.16, 1, 0.3, 1)`,
                    willChange: 'transform',
                }}
            >
                {/* Header */}
                {(title || showCloseButton || headerContent) && (
                    <div className="border-b border-slate-200 dark:border-slate-700 shrink-0">
                        <div className="flex items-center justify-between px-5 py-4">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                {headerIcon && (
                                    <div className="w-9 h-9 rounded-xl bg-primary-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                                        <span className="text-primary-600 dark:text-primary-400">
                                            {headerIcon}
                                        </span>
                                    </div>
                                )}
                                {title && (
                                    <div className="min-w-0 flex-1">
                                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                                            {title}
                                        </h2>
                                        {subtitle && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                {subtitle}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                            {showCloseButton && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className={clsx(
                                        'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                                        'text-slate-400 hover:text-rose-500 dark:hover:text-rose-400',
                                        'hover:bg-rose-50 dark:hover:bg-rose-500/10',
                                        'transition-colors duration-200',
                                        'focus:outline-hidden focus:ring-2 focus:ring-rose-400'
                                    )}
                                    aria-label={t('common.close')}
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                        {headerContent && (
                            <div className="px-5 pb-4">{headerContent}</div>
                        )}
                    </div>
                )}

                {/* Content - scrollable */}
                <div
                    className={clsx(
                        'flex-1 overflow-y-auto min-h-0',
                        contentClassName
                    )}
                >
                    {children}
                </div>

                {/* Footer - fixed at bottom */}
                {footer && (
                    <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 shrink-0">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    )

    return createPortal(panelContent, document.body)
}

export default SlidePanel
