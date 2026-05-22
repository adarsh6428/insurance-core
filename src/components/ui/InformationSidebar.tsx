import React, { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, ChevronDown } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { IInformationSidebarProps } from '@/types/global.types'

interface ExtendedSidebarProps extends IInformationSidebarProps {
    /** Position of the sidebar: "right" (default) or "bottom" */
    position?: 'right' | 'bottom'
    /** Height for bottom drawer (default: "60vh") */
    drawerHeight?: string
    /** Optional badge count to show in header */
    badgeCount?: number
    /** Optional subtitle text */
    subtitle?: string
    /** Width variant for right-side sidebar */
    size?: 'default' | 'lg' | 'xl' | '2xl'
}

const SIDEBAR_SIZES = {
    default: 'w-full sm:w-[400px] md:w-[440px]',
    lg: 'w-full sm:w-[560px] md:w-[640px]',
    xl: 'w-full sm:w-[720px] md:w-[800px]',
    '2xl': 'w-full sm:w-[1000px] md:w-[1200px]',
} as const

const InformationSidebar: React.FC<ExtendedSidebarProps> = ({
    isOpen,
    onClose,
    title,
    children,
    headerClasses = '',
    headerIcon = false,
    position = 'right',
    drawerHeight = '60vh',
    badgeCount,
    subtitle,
    size = 'default',
}) => {
    const { t } = useTranslation()

    // Use i18n for default title
    const displayTitle = title || t('common.information')

    // Ref for onClose to avoid effect re-runs when parent passes unstable callback
    const onCloseRef = useRef(onClose)
    useLayoutEffect(() => {
        onCloseRef.current = onClose
    })

    // Prevent body scroll when sidebar is open
    useEffect(() => {
        if (isOpen) {
            const scrollY = window.scrollY
            document.body.style.position = 'fixed'
            document.body.style.top = `-${scrollY}px`
            document.body.style.left = '0'
            document.body.style.right = '0'
        } else {
            const scrollY = document.body.style.top
            document.body.style.position = ''
            document.body.style.top = ''
            document.body.style.left = ''
            document.body.style.right = ''
            if (scrollY) {
                window.scrollTo(0, parseInt(scrollY || '0', 10) * -1)
            }
        }
        return () => {
            const scrollY = document.body.style.top
            document.body.style.position = ''
            document.body.style.top = ''
            document.body.style.left = ''
            document.body.style.right = ''
            if (scrollY) {
                window.scrollTo(0, parseInt(scrollY || '0', 10) * -1)
            }
        }
    }, [isOpen])

    // Handle escape key to close
    useEffect(() => {
        if (!isOpen) return

        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onCloseRef.current()
            }
        }
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [isOpen])

    const isBottomDrawer = position === 'bottom'

    return createPortal(
        <>
            {/* Backdrop - Premium blur effect */}
            <div
                className={clsx(
                    'fixed inset-0 z-40',
                    'transition-all duration-400 ease-out',
                    isOpen
                        ? 'bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs opacity-100'
                        : 'opacity-0 pointer-events-none'
                )}
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Panel */}
            <aside
                role="dialog"
                aria-modal="true"
                aria-label={displayTitle}
                className={clsx(
                    'fixed z-50 flex flex-col',
                    // Premium glassmorphism surface
                    'bg-white/95 dark:bg-slate-900/95',
                    'backdrop-blur-xl',
                    // Refined shadow with color tint
                    'shadow-2xl shadow-primary-500-5 dark:shadow-black/40',
                    // Smooth spring animation
                    'transition-all duration-400 ease-[cubic-bezier(0.32,0.72,0,1)]',
                    // Position-specific styles
                    isBottomDrawer
                        ? [
                              'bottom-0 left-0 right-0',
                              'rounded-t-2xl',
                              'border-t border-slate-200/60 dark:border-slate-700/40',
                              isOpen ? 'translate-y-0' : 'translate-y-full',
                          ]
                        : [
                              'top-0 right-0 h-full',
                              SIDEBAR_SIZES[size],
                              'border-l border-slate-200/60 dark:border-slate-700/40',
                              isOpen ? 'translate-x-0' : 'translate-x-full',
                          ]
                )}
                style={
                    isBottomDrawer
                        ? { height: drawerHeight, maxHeight: '85vh' }
                        : undefined
                }
            >
                {/* Premium Header with Gradient */}
                <header className="relative shrink-0 overflow-hidden">
                    {/* Gradient background */}
                    <div
                        className={clsx(
                            'absolute inset-0',
                            'bg-linear-to-br from-primary-50 via-white to-secondary-50-30',
                            'dark:from-slate-800 dark:via-slate-850 dark:to-slate-900'
                        )}
                    />

                    {/* Decorative accent line */}
                    <div className="absolute top-0 inset-x-0 h-0.5 bg-linear-to-r from-primary-400 via-secondary-400 to-primary-500" />

                    {/* Decorative orb */}
                    <div className="absolute -top-8 -right-8 w-24 h-24 bg-linear-to-br from-secondary-400-20 to-transparent rounded-full blur-2xl pointer-events-none" />

                    {/* Subtle pattern overlay */}
                    <div
                        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
                        style={{
                            backgroundImage:
                                'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                            backgroundSize: '16px 16px',
                        }}
                    />

                    {/* Drag handle for bottom drawer */}
                    {isBottomDrawer && (
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10">
                            <div className="w-10 h-1 rounded-full bg-slate-300/80 dark:bg-slate-600/80" />
                        </div>
                    )}

                    {/* Header content */}
                    <div
                        className={clsx(
                            'relative flex items-center justify-between',
                            'px-5 py-4',
                            isBottomDrawer && 'pt-6'
                        )}
                    >
                        {/* Title section */}
                        <div className="flex items-center gap-3">
                            {headerIcon && (
                                <div className="relative">
                                    {/* Glow effect */}
                                    <div className="absolute -inset-1 bg-linear-to-br from-primary-400-30 to-secondary-400-20 rounded-xl blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <span
                                        className={clsx(
                                            'relative flex items-center justify-center w-10 h-10 rounded-xl',
                                            'bg-linear-to-br from-primary-500 to-primary-600',
                                            'text-white shadow-lg shadow-primary-500-30',
                                            'ring-2 ring-white/20'
                                        )}
                                    >
                                        {headerIcon}
                                    </span>
                                </div>
                            )}
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2
                                        className={clsx(
                                            'text-base font-display font-semibold tracking-tight',
                                            'text-slate-800 dark:text-slate-100',
                                            headerClasses
                                        )}
                                    >
                                        {displayTitle}
                                    </h2>
                                    {typeof badgeCount === 'number' &&
                                        badgeCount > 0 && (
                                            <span
                                                className={clsx(
                                                    'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5',
                                                    'text-[10px] font-bold',
                                                    'bg-linear-to-r from-secondary-400 to-secondary-500',
                                                    'text-white rounded-full',
                                                    'shadow-xs shadow-secondary-500-30'
                                                )}
                                            >
                                                {badgeCount > 99
                                                    ? '99+'
                                                    : badgeCount}
                                            </span>
                                        )}
                                </div>
                                {subtitle && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {subtitle}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Close button - Premium style */}
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={t('common.close')}
                            className={clsx(
                                'relative flex items-center justify-center w-9 h-9 rounded-xl',
                                'bg-white/80 dark:bg-slate-800/80',
                                'text-slate-600 dark:text-slate-300',
                                'ring-1 ring-slate-200/80 dark:ring-slate-700/60',
                                'hover:bg-red-50 dark:hover:bg-red-900/30',
                                'hover:text-red-600 dark:hover:text-red-400',
                                'hover:ring-red-300 dark:hover:ring-red-700',
                                'shadow-xs hover:shadow-md',
                                'transition-all duration-200'
                            )}
                        >
                            {isBottomDrawer ? (
                                <ChevronDown
                                    className="w-5 h-5"
                                    aria-hidden="true"
                                />
                            ) : (
                                <X className="w-5 h-5" aria-hidden="true" />
                            )}
                        </button>
                    </div>

                    {/* Bottom border with gradient fade */}
                    <div className="absolute bottom-0 inset-x-0 h-px bg-linear-to-r from-transparent via-slate-200 to-transparent dark:via-slate-700" />
                </header>

                {/* Body - Clean scrollable area */}
                <div
                    className={clsx(
                        'relative flex-1 overflow-y-auto overflow-x-hidden font-body',
                        'bg-slate-50/50 dark:bg-slate-900/50',
                        // Custom scrollbar
                        'scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-600',
                        'scrollbar-track-transparent'
                    )}
                >
                    {children}
                </div>
            </aside>
        </>,
        document.body
    )
}

export default InformationSidebar
