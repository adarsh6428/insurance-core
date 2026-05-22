/**
 * Modal - Premium fintech modal component
 *
 * Design: Swiss banking aesthetic - clean, precise, trustworthy
 * Features: Glassmorphism, smooth animations, focus trap, multiple sizes
 */
import React, {
    useEffect,
    useLayoutEffect,
    useCallback,
    useState,
    useRef,
} from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import { X, Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Input } from '@/components/ui/form-inputs/Input'

/** Config for auto-generated gradient header (finance modal pattern) */
export interface ModalGradientHeader {
    icon: React.ReactNode
    title: string
    subtitle?: string
    /** Tailwind gradient classes, default: 'from-primary-500 to-primary-600' */
    gradient?: string
}

interface ModalProps {
    isOpen: boolean
    onClose: () => void
    title?: string
    subtitle?: string
    icon?: React.ReactNode
    children: React.ReactNode
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | 'full' | 'fullscreen'
    variant?: 'default' | 'glass' | 'elevated'
    /** Header style variant */
    headerVariant?: 'default' | 'gradient'
    showCloseButton?: boolean
    closable?: boolean
    /** Whether clicking outside the modal closes it (defaults to true) */
    closeOnBackdropClick?: boolean
    autoCloseDelay?: number
    onAutoClose?: () => void
    showCountdown?: boolean
    countdownText?: string
    footer?: React.ReactNode
    stickyHeader?: boolean
    stickyFooter?: boolean
    /** Custom header content (replaces default title/subtitle) */
    customHeader?: React.ReactNode
    /** Auto-generated gradient header matching finance modal pattern */
    gradientHeader?: ModalGradientHeader
    /** Add padding around modal content creating a bordered/inset effect for gradient headers */
    bordered?: boolean
    /** Hide the default footer border/padding wrapper - use when footer needs full control */
    rawFooter?: boolean
    /** Custom className applied to the modal container (useful for per-instance height overrides) */
    className?: string
    /** Remove bottom padding from content area — use when children provide their own sticky footer */
    noPaddingBottom?: boolean
    'aria-label'?: string
    'aria-describedby'?: string
}

export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    subtitle,
    icon,
    children,
    size = 'md',
    variant = 'default',
    headerVariant = 'default',
    showCloseButton = true,
    closable = true,
    closeOnBackdropClick = false,
    autoCloseDelay,
    onAutoClose,
    showCountdown = true,
    countdownText,
    footer,
    stickyHeader = true,
    stickyFooter = true,
    customHeader,
    gradientHeader,
    bordered = false,
    rawFooter = false,
    className,
    noPaddingBottom = false,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
}) => {
    const { t } = useTranslation()
    const [countdown, setCountdown] = useState(autoCloseDelay || 0)
    const modalRef = useRef<HTMLDivElement>(null)

    // Auto-generate customHeader from gradientHeader config
    const resolvedCustomHeader =
        customHeader ||
        (gradientHeader ? (
            <div
                className={clsx(
                    'relative overflow-hidden rounded-xl p-3',
                    `bg-linear-to-br ${gradientHeader.gradient || 'from-primary-500 to-primary-600'}`
                )}
            >
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="relative flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center shadow-lg">
                            <span className="text-white [&>svg]:w-5 [&>svg]:h-5">
                                {gradientHeader.icon}
                            </span>
                        </div>
                        <div>
                            <h4 className="font-display text-base font-semibold text-white">
                                {gradientHeader.title}
                            </h4>
                            {gradientHeader.subtitle && (
                                <p className="text-xs text-white/80 font-body">
                                    {gradientHeader.subtitle}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all duration-200 shrink-0 group"
                    >
                        <X className="w-4 h-4 text-white transition-transform duration-200 group-hover:rotate-90" />
                    </button>
                </div>
            </div>
        ) : null)
    const previousFocusRef = useRef<HTMLElement | null>(null)
    const prevIsOpenRef = useRef(false)

    /**
     * Ref pattern for callbacks - prevents effect re-runs when parent passes
     * unstable callbacks (inline functions). This is defensive - callers should
     * ideally memoize callbacks, but Modal shouldn't break if they don't.
     */
    const onAutoCloseRef = useRef(onAutoClose)
    const onCloseRef = useRef(onClose)
    useLayoutEffect(() => {
        onAutoCloseRef.current = onAutoClose
        onCloseRef.current = onClose
    })

    const titleId = title ? 'modal-title' : undefined

    // Focus trap - get all focusable elements
    const getFocusableElements = useCallback(() => {
        if (!modalRef.current) return []
        return Array.from(
            modalRef.current.querySelectorAll<HTMLElement>(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            )
        ).filter((el) => !el.hasAttribute('disabled'))
    }, [])

    // Handle tab key for focus trap
    const handleTabKey = useCallback(
        (e: KeyboardEvent) => {
            const focusableElements = getFocusableElements()
            if (focusableElements.length === 0) return

            const firstElement = focusableElements[0]
            const lastElement = focusableElements[focusableElements.length - 1]

            if (e.shiftKey && document.activeElement === firstElement) {
                e.preventDefault()
                lastElement.focus()
            } else if (!e.shiftKey && document.activeElement === lastElement) {
                e.preventDefault()
                firstElement.focus()
            }
        },
        [getFocusableElements]
    )

    // Handle escape key - uses refs to avoid recreating on every render
    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape' && closable) {
                onCloseRef.current()
            } else if (e.key === 'Tab') {
                handleTabKey(e)
            }
        },
        [closable, handleTabKey]
    )

    // Set up keydown listener (separate from initial focus)
    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown)
        }
        return () => {
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [isOpen, handleKeyDown])

    // Focus management - runs on isOpen transition, not on every render
    useEffect(() => {
        const justOpened = isOpen && !prevIsOpenRef.current
        const justClosed = !isOpen && prevIsOpenRef.current

        if (justOpened) {
            // Save current focus to restore later
            previousFocusRef.current = document.activeElement as HTMLElement

            // Focus first focusable element after animation
            const timeoutId = setTimeout(() => {
                const focusableElements = getFocusableElements()
                if (focusableElements.length > 0) {
                    focusableElements[0].focus()
                }
            }, 100)

            // Update ref after handling
            prevIsOpenRef.current = true

            return () => clearTimeout(timeoutId)
        }

        if (justClosed) {
            // Restore focus to previously focused element
            previousFocusRef.current?.focus()
            prevIsOpenRef.current = false
        }
    }, [isOpen, getFocusableElements])

    /**
     * Auto-close feature - consolidated lifecycle management
     *
     * Architecture:
     * - setTimeout: Fires exactly once after delay to trigger onAutoClose (deterministic)
     * - setInterval: Updates countdown state purely for UI display
     * - Single effect ensures coordinated setup/cleanup
     *
     * Why this design:
     * 1. setTimeout is deterministic - fires exactly when expected, not dependent on state
     * 2. Countdown state is purely visual - doesn't affect auto-close timing
     * 3. No countdown in dependencies = no effect re-runs every second
     * 4. Callback ref pattern = no re-runs when parent re-renders
     */
    useEffect(() => {
        if (!isOpen || !autoCloseDelay) {
            // Reset countdown when modal closes (for next open)
            if (!isOpen) setCountdown(autoCloseDelay || 0)
            return
        }

        // Initialize countdown display
        setCountdown(autoCloseDelay)

        // Schedule auto-close action (fires exactly once after delay)
        const autoCloseTimer = setTimeout(() => {
            onAutoCloseRef.current?.()
        }, autoCloseDelay * 1000)

        // Update countdown display every second (visual only)
        const countdownTimer = setInterval(() => {
            setCountdown((prev) => Math.max(0, prev - 1))
        }, 1000)

        // Coordinated cleanup
        return () => {
            clearTimeout(autoCloseTimer)
            clearInterval(countdownTimer)
        }
    }, [isOpen, autoCloseDelay])

    // Prevent body scroll when modal is open
    // Note: scrollbar-gutter: stable in CSS ensures no layout shift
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

    // Size configurations
    const sizes = {
        sm: 'max-w-[95vw] sm:max-w-md',
        md: 'max-w-[95vw] sm:max-w-lg',
        lg: 'max-w-[95vw] sm:max-w-xl lg:max-w-2xl',
        xl: 'max-w-[95vw] sm:max-w-2xl lg:max-w-4xl',
        '2xl': 'max-w-[95vw] sm:max-w-3xl lg:max-w-5xl',
        '3xl': 'max-w-[95vw] sm:max-w-4xl lg:max-w-6xl',
        full: 'max-w-[95vw] sm:max-w-[90vw] lg:max-w-[85vw]',
        fullscreen: 'w-screen h-screen max-w-none',
    }

    const isFullscreen = size === 'fullscreen'

    // Variant styles
    const variants = {
        default: clsx(
            'bg-white dark:bg-slate-800',
            'border border-slate-200/80 dark:border-slate-700',
            'shadow-2xl shadow-slate-900/10 dark:shadow-black/30'
        ),
        glass: clsx(
            'bg-white/95 dark:bg-slate-800/95',
            '',
            'border border-white/30 dark:border-slate-700/50',
            'shadow-2xl shadow-slate-900/15 dark:shadow-black/40'
        ),
        elevated: clsx(
            'bg-white dark:bg-slate-800',
            'border border-slate-100 dark:border-slate-700',
            'shadow-[0_25px_50px_-12px_rgba(15,23,42,0.25)]',
            'dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]'
        ),
    }

    if (!isOpen) return null

    const shouldShowCloseButton = showCloseButton && closable

    return createPortal(
        <div
            className={clsx(
                'fixed inset-0 z-10000 flex items-center justify-center',
                !isFullscreen && 'p-4'
            )}
            role="presentation"
        >
            {/* Backdrop - CSS animation, no JS timing needed */}
            <div
                className={clsx(
                    'absolute inset-0',
                    'bg-slate-900/60 dark:bg-black/70',
                    '',
                    'animate-modal-backdrop',
                    !closeOnBackdropClick && 'cursor-default'
                )}
                onClick={closable && closeOnBackdropClick ? onClose : undefined}
                aria-hidden="true"
            />

            {/* Modal - CSS animation, no JS timing needed */}
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-label={!title ? ariaLabel : undefined}
                aria-describedby={ariaDescribedBy}
                className={clsx(
                    'relative w-full flex flex-col',
                    !isFullscreen && 'max-h-[90vh]',
                    sizes[size],
                    variants[variant],
                    !isFullscreen && 'rounded-2xl',
                    'overflow-hidden',
                    'animate-modal-content',
                    bordered && 'p-4',
                    className
                )}
            >
                {/* Decorative gradient accent - only show when no customHeader */}
                {!resolvedCustomHeader && (
                    <div
                        className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary-500-50 to-transparent"
                        aria-hidden="true"
                    />
                )}

                {/* Custom Header - renders with minimal wrapper, controls its own styling */}
                {resolvedCustomHeader && (
                    <div
                        className={clsx(
                            'shrink-0',
                            !bordered && 'px-3 pt-3',
                            stickyHeader && 'sticky top-0 z-10',
                            stickyHeader &&
                                !bordered &&
                                'bg-white dark:bg-slate-800'
                        )}
                    >
                        {resolvedCustomHeader}
                    </div>
                )}

                {/* Default Header - standard styling with padding, border, close button */}
                {!resolvedCustomHeader && (title || shouldShowCloseButton) && (
                    <div
                        className={clsx(
                            'flex items-start justify-between gap-3',
                            isFullscreen ? 'px-4 py-2' : 'px-5 py-3.5',
                            // Only show border when there's a title - allows gradient to blend seamlessly for feedback modals
                            title &&
                                'border-b border-slate-100 dark:border-slate-700/80',
                            headerVariant === 'gradient' &&
                                'bg-linear-to-r from-primary-50 to-secondary-50 dark:from-slate-800 dark:to-slate-700',
                            stickyHeader && 'sticky top-0 bg-inherit z-10',
                            !isFullscreen && stickyHeader && 'rounded-t-2xl'
                        )}
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            {icon && (
                                <div
                                    className={clsx(
                                        'shrink-0 w-9 h-9 rounded-lg',
                                        'bg-linear-to-br from-primary-100 to-primary-50',
                                        'dark:from-slate-700 dark:to-slate-800',
                                        'flex items-center justify-center',
                                        'text-primary-600 dark:text-primary-400',
                                        'border border-primary-200-50 dark:border-primary-700-50',
                                        'shadow-xs'
                                    )}
                                >
                                    {icon}
                                </div>
                            )}
                            {title && (
                                <div className="min-w-0">
                                    <h2
                                        id={titleId}
                                        className={clsx(
                                            headerVariant === 'gradient'
                                                ? 'text-lg font-semibold'
                                                : 'heading-section',
                                            'truncate text-slate-900 dark:text-slate-100'
                                        )}
                                    >
                                        {title}
                                    </h2>
                                    {subtitle && (
                                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 truncate">
                                            {subtitle}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                        {shouldShowCloseButton && (
                            <button
                                onClick={onClose}
                                aria-label={t('common.close')}
                                className={clsx(
                                    'shrink-0 flex items-center justify-center w-7 h-7 rounded-lg',
                                    'text-slate-400 dark:text-slate-500',
                                    'hover:bg-rose-50 dark:hover:bg-rose-900/30',
                                    'hover:text-rose-500 dark:hover:text-rose-400',
                                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                                    'focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800',
                                    'transition-colors duration-200',
                                    'group'
                                )}
                            >
                                <X
                                    className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90"
                                    aria-hidden="true"
                                />
                            </button>
                        )}
                    </div>
                )}

                {/* Content */}
                <div
                    className={clsx(
                        'flex-1 overflow-y-auto',
                        isFullscreen ? 'px-4 py-2' : 'px-5',
                        // Reduce top padding when customHeader is present (header provides visual separation)
                        !isFullscreen &&
                            (resolvedCustomHeader ? 'pt-3' : 'pt-4'),
                        !isFullscreen && !noPaddingBottom && 'pb-4',
                        // Custom scrollbar
                        'scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-600',
                        'scrollbar-track-transparent'
                    )}
                >
                    {children}

                    {/* Auto-close countdown */}
                    {autoCloseDelay && showCountdown && countdown > 0 && (
                        <div className="flex items-center justify-center gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60">
                            <div className="relative">
                                <Loader2 className="w-3.5 h-3.5 text-primary-500 animate-spin" />
                                <div className="absolute inset-0 w-3.5 h-3.5 rounded-full bg-primary-500-20 animate-ping pointer-events-none" />
                            </div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {countdownText
                                    ? countdownText.replace(
                                          '{{seconds}}',
                                          countdown.toString()
                                      )
                                    : t(
                                          'modal.redirectingIn',
                                          'Redirecting in {{seconds}}s...',
                                          { seconds: countdown }
                                      )}
                            </span>
                        </div>
                    )}
                </div>

                {/* Footer */}
                {footer &&
                    (rawFooter ? (
                        <div
                            className={clsx(
                                'shrink-0',
                                stickyFooter && 'sticky bottom-0 z-10'
                            )}
                        >
                            {footer}
                        </div>
                    ) : (
                        <div
                            className={clsx(
                                'px-5',
                                stickyFooter &&
                                    'sticky bottom-0 z-10 bg-white dark:bg-slate-800'
                            )}
                        >
                            <div className="pt-4 pb-3 border-t border-slate-200/60 dark:border-slate-700/60">
                                {footer}
                            </div>
                        </div>
                    ))}
            </div>
        </div>,
        document.body
    )
}

interface ConfirmModalProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: () => void
    title: string
    message: string
    confirmText?: string
    cancelText?: string
    variant?: 'danger' | 'warning' | 'info'
    icon?: React.ReactNode
    loading?: boolean
    closeOnBackdropClick?: boolean
    /** When provided, shows a text input requiring the user to type this exact name to enable the confirm button (like GitHub repo deletion) */
    confirmationName?: string
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText,
    cancelText,
    variant = 'danger',
    icon,
    loading = false,
    closeOnBackdropClick = false,
    confirmationName,
}) => {
    const { t } = useTranslation()
    const [typedName, setTypedName] = React.useState('')

    // Reset typed name when modal opens/closes
    React.useEffect(() => {
        if (!isOpen) setTypedName('')
    }, [isOpen])

    const isConfirmDisabled = confirmationName
        ? typedName !== confirmationName || loading
        : loading
    const defaultConfirmText = confirmText || t('common.confirm')
    const defaultCancelText = cancelText || t('common.cancel')

    const variantConfig = {
        danger: {
            iconBg: 'bg-rose-100 dark:bg-rose-900/30',
            iconColor: 'text-rose-600 dark:text-rose-400',
            button: clsx(
                'bg-rose-600 hover:bg-rose-700',
                'dark:bg-rose-500 dark:hover:bg-rose-600',
                'focus-visible:ring-rose-500'
            ),
        },
        warning: {
            iconBg: 'bg-amber-100 dark:bg-amber-900/30',
            iconColor: 'text-amber-600 dark:text-amber-400',
            button: clsx(
                'bg-amber-600 hover:bg-amber-700',
                'dark:bg-amber-500 dark:hover:bg-amber-600',
                'focus-visible:ring-amber-500'
            ),
        },
        info: {
            iconBg: 'bg-primary-100 dark:bg-primary-900-30',
            iconColor: 'text-primary-600 dark:text-primary-400',
            button: clsx(
                'bg-primary-600 hover:bg-primary-700',
                'dark:bg-primary-500 dark:hover:bg-primary-600',
                'focus-visible:ring-primary-500'
            ),
        },
    }

    const config = variantConfig[variant]

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="sm"
            variant="elevated"
            showCloseButton={false}
            closeOnBackdropClick={closeOnBackdropClick}
        >
            <div className="text-center">
                {icon && (
                    <div
                        className={clsx(
                            'w-11 h-11 rounded-xl mx-auto mb-3',
                            'flex items-center justify-center',
                            config.iconBg,
                            config.iconColor
                        )}
                    >
                        {icon}
                    </div>
                )}
                <h3 className="heading-section text-slate-900 dark:text-slate-100 mb-1.5">
                    {title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-5 leading-relaxed">
                    {message}
                </p>
                {confirmationName && (
                    <div className="mb-5 text-left">
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                            {t('common.typeToConfirm', 'Type')}{' '}
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                                {confirmationName}
                            </span>{' '}
                            {t('common.toConfirm', 'to confirm')}
                        </label>
                        <Input
                            name="confirmationName"
                            value={typedName}
                            onChange={(e) => setTypedName(e.target.value)}
                            placeholder={confirmationName}
                            size="sm"
                            autoComplete="off"
                        />
                    </div>
                )}
                <div className="flex gap-2.5 justify-center">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className={clsx(
                            'px-4 py-2 text-sm font-medium rounded-lg',
                            'text-slate-700 dark:text-slate-300',
                            'bg-slate-100 dark:bg-slate-700',
                            'hover:bg-slate-200 dark:hover:bg-slate-600',
                            'border border-slate-200 dark:border-slate-600',
                            'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-500',
                            'focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800',
                            'transition-colors duration-200',
                            loading && 'opacity-50 cursor-not-allowed'
                        )}
                    >
                        {defaultCancelText}
                    </button>
                    <button
                        onClick={() => {
                            onConfirm()
                            if (!loading) onClose()
                        }}
                        disabled={isConfirmDisabled}
                        className={clsx(
                            'px-4 py-2 text-sm font-medium text-white rounded-lg',
                            'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2',
                            'dark:focus-visible:ring-offset-slate-800',
                            'transition-colors duration-200',
                            'shadow-xs hover:shadow-md',
                            config.button,
                            isConfirmDisabled && 'opacity-50 cursor-not-allowed'
                        )}
                    >
                        {loading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" />
                        ) : (
                            defaultConfirmText
                        )}
                    </button>
                </div>
            </div>
        </Modal>
    )
}
