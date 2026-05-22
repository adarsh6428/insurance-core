/**
 * LimitScopeBadge Component - Premium Redesign
 * Enhanced badge component for displaying financial account limit scope information
 * Features: Intelligent positioning, theme support, dark mode, full i18n, accessibility
 */
import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '@/context/LanguageContext'
import { Info, Layers } from 'lucide-react'
import { clsx } from 'clsx'
import type { FinancialAccountLimit } from '@/types/financialInstruments.types'

interface LimitScopeBadgeProps {
    limit: FinancialAccountLimit
    className?: string
    variant?: 'default' | 'compact' | 'detailed'
    size?: 'sm' | 'md' | 'lg'
}

export const LimitScopeBadge: React.FC<LimitScopeBadgeProps> = ({
    limit,
    className = '',
    variant = 'default',
    size = 'md',
}) => {
    const { t, language } = useLanguage()
    const containerRef = useRef<HTMLDivElement>(null)
    const popoverRef = useRef<HTMLDivElement>(null)
    const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const [popoverPosition, setPopoverPosition] = useState<{
        top?: number
        bottom?: number
        left: number
    } | null>(null)
    const [isHovered, setIsHovered] = useState(false)
    const [isFocused, setIsFocused] = useState(false)

    const { lob, sublob, productid, policyid } = limit

    // Determine specificity and primary label with full i18n support
    // Include language in dependencies to ensure re-render on language change
    const primaryScope = useMemo(() => {
        if (policyid) {
            return {
                label: `${t('finance.limits.policy')}: ${policyid}`,
                priority: 4,
                icon: 'policy' as const,
            }
        }
        if (productid) {
            return {
                label: `${t('finance.limits.product')}: ${productid}`,
                priority: 3,
                icon: 'product' as const,
            }
        }
        if (lob && sublob) {
            // Fallback to dot if translation fails or returns key
            const separatorKey = 'common.separator'
            const separatorVal = t(separatorKey)
            const separator =
                separatorVal && separatorVal !== separatorKey
                    ? separatorVal
                    : ' • '

            return {
                label: `${lob} ${separator} ${sublob}`,
                priority: 2,
                icon: 'lob' as const,
            }
        }
        if (lob) {
            return {
                label: lob,
                priority: 1,
                icon: 'lob' as const,
            }
        }
        return {
            label: t('finance.limits.allScopes'),
            priority: 0,
            icon: 'all' as const,
        }
    }, [lob, sublob, productid, policyid, t, language])

    // Count how many details are available
    const detailsCount = useMemo(() => {
        return [lob, sublob, productid, policyid].filter(Boolean).length
    }, [lob, sublob, productid, policyid])

    // Intelligent positioning: detect available space and adjust popover alignment
    const calculatePosition = useCallback(() => {
        if (!containerRef.current) return

        const rect = containerRef.current.getBoundingClientRect()
        const viewportWidth = window.innerWidth
        const viewportHeight = window.innerHeight

        // Dimensions
        const popoverWidth = 260 // as defined in render
        const popoverHeight = 300 // Estimated max height
        const gap = 8 // Gap between trigger and popover

        const newPos: { top?: number; bottom?: number; left: number } = {
            left: 0,
        }
        let left = 0

        // STRICTLY prefer bottom placement
        const spaceBelow = viewportHeight - rect.bottom

        if (spaceBelow >= popoverHeight || spaceBelow > 200) {
            // Place below if there's enough space or at least substantial space
            newPos.top = rect.bottom + gap
        } else {
            // Place above using bottom positioning (anchors to top of trigger)
            newPos.bottom = viewportHeight - rect.top + gap
        }

        // Horizontal positioning - Try to align left edges
        left = rect.left

        // Check right overflow
        if (left + popoverWidth > viewportWidth - 16) {
            // If overflowing right, align to right edge of view or trigger
            left = rect.right - popoverWidth
            // If that makes it go off-screen left, cap it
            if (left < 16) left = 16
        }

        newPos.left = left
        setPopoverPosition(newPos)
    }, [])

    const handleMouseEnter = useCallback(() => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current)
        }
        setIsHovered(true)
        calculatePosition()
    }, [calculatePosition])

    const handleMouseLeave = useCallback(() => {
        closeTimeoutRef.current = setTimeout(() => {
            setIsHovered(false)
        }, 150) // Small delay to allow bridging the gap
    }, [])

    const handleFocus = useCallback(() => {
        setIsFocused(true)
        calculatePosition()
    }, [calculatePosition])

    const handleBlur = useCallback((e: React.FocusEvent) => {
        // Don't close if focus moves to popover
        if (popoverRef.current?.contains(e.relatedTarget as Node)) {
            return
        }
        setIsFocused(false)
    }, [])

    // Update position on scroll/resize when visible
    useEffect(() => {
        if ((isHovered || isFocused) && containerRef.current) {
            const handleUpdate = () => setIsHovered(false)
            window.addEventListener('scroll', handleUpdate, true)
            window.addEventListener('resize', handleUpdate)

            // Initial calculation
            calculatePosition()

            return () => {
                window.removeEventListener('scroll', handleUpdate, true)
                window.removeEventListener('resize', handleUpdate)
            }
        }
    }, [isHovered, isFocused, calculatePosition])

    const showPopover = isHovered || isFocused

    // Size configurations with theme-aware styling
    const sizeConfig = useMemo(() => {
        const configs = {
            sm: {
                badge: 'px-2 py-1 text-xs',
                icon: 'w-3 h-3',
                count: 'h-4 px-1 text-2xs',
                popover: 'p-2.5',
            },
            md: {
                badge: 'px-3 py-1.5 text-sm',
                icon: 'w-3.5 h-3.5',
                count: 'h-5 px-1.5 text-2xs',
                popover: 'p-3',
            },
            lg: {
                badge: 'px-4 py-2 text-base',
                icon: 'w-4 h-4',
                count: 'h-6 px-2 text-xs',
                popover: 'p-4',
            },
        }
        return configs[size]
    }, [size])

    // Variant configurations
    const variantConfig = useMemo(() => {
        const configs = {
            default: {
                badge: 'rounded-lg',
                popover: 'rounded-xl',
            },
            compact: {
                badge: 'rounded-md',
                popover: 'rounded-lg',
            },
            detailed: {
                badge: 'rounded-xl',
                popover: 'rounded-2xl',
            },
        }
        return configs[variant]
    }, [variant])

    return (
        <div
            ref={containerRef}
            className={clsx('relative inline-block', className)}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onFocus={handleFocus}
            onBlur={handleBlur}
        >
            {/* Main Badge - Enhanced with theme support */}
            <div
                className={clsx(
                    'group relative flex items-center gap-2',
                    'bg-white dark:bg-slate-800', // Solid background instead of transparent
                    'text-slate-700 dark:text-slate-200',
                    'border border-slate-200 dark:border-slate-700',
                    'shadow-xs',
                    'transition-all duration-200 ease-out',
                    'hover:border-primary-500-50 dark:hover:border-slate-500',
                    'hover:shadow-md hover:shadow-primary-500-5',
                    'hover:bg-slate-50 dark:hover:bg-slate-700',
                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                    'cursor-default',
                    sizeConfig.badge,
                    variantConfig.badge
                )}
                role="button"
                tabIndex={detailsCount > 0 ? 0 : -1}
                aria-label={t('finance.limits.scopeDetails')}
                aria-expanded={showPopover}
                aria-haspopup="true"
            >
                {/* Badge Content */}
                <span className="font-semibold whitespace-nowrap overflow-hidden text-ellipsis max-w-[180px] font-body relative z-10">
                    {primaryScope.label}
                </span>

                {/* Count Badge - Enhanced styling */}
                {detailsCount > 1 && (
                    <span
                        className={clsx(
                            'flex items-center justify-center font-bold',
                            'bg-primary-50 dark:bg-slate-700',
                            'text-primary-600 dark:text-primary-400',
                            'rounded-md',
                            'transition-all duration-200',
                            sizeConfig.count
                        )}
                        aria-label={t('finance.limits.additionalDetails', {
                            count: detailsCount - 1,
                        })}
                    >
                        +{detailsCount - 1}
                    </span>
                )}

                {/* Icon */}
                {detailsCount > 0 && (
                    <span className="shrink-0 text-slate-400 dark:text-slate-500 group-hover:text-primary-500 dark:group-hover:text-primary-400 transition-colors">
                        {detailsCount > 1 ? (
                            <Layers
                                className={sizeConfig.icon}
                                aria-hidden="true"
                            />
                        ) : (
                            <Info
                                className={sizeConfig.icon}
                                aria-hidden="true"
                            />
                        )}
                    </span>
                )}
            </div>

            {/* Enhanced Popover - Cleaner, Premium Design - Using Portal */}
            {detailsCount > 0 &&
                showPopover &&
                popoverPosition &&
                createPortal(
                    <div
                        ref={popoverRef}
                        className={clsx(
                            'fixed z-[9999]',
                            'w-[260px] max-w-[calc(100vw-2rem)]',
                            'bg-white dark:bg-slate-800',
                            'rounded-xl',
                            'shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] dark:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)]',
                            'border border-slate-100 dark:border-slate-700',
                            'animate-in fade-in zoom-in-95 duration-200',
                            'overflow-hidden',
                            'flex flex-col'
                        )}
                        style={{
                            top: popoverPosition.top,
                            bottom: popoverPosition.bottom,
                            left: popoverPosition.left,
                            maxHeight: 'min(20rem, 50vh)',
                        }}
                        role="dialog"
                        aria-label={t('finance.limits.scopeDetails')}
                        onMouseEnter={handleMouseEnter}
                        onMouseLeave={handleMouseLeave}
                    >
                        {/* Header - Minimalist */}
                        <div className="px-4 py-3 bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                            <span className="text-2xs font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase">
                                {t(
                                    'finance.limits.scopeDetails',
                                    'Scope Details'
                                )}
                            </span>
                            <Layers className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        </div>

                        {/* Content - Clean List */}
                        <div className="p-2 space-y-0.5 overflow-y-auto scrollbar-thin">
                            {lob && (
                                <DetailRow
                                    label={t('finance.limits.lob', 'LOB')}
                                    value={lob}
                                    icon={
                                        <div className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                                    }
                                />
                            )}
                            {sublob && (
                                <DetailRow
                                    label={t(
                                        'finance.limits.sublob',
                                        'Sub-LOB'
                                    )}
                                    value={sublob}
                                    icon={
                                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                    }
                                />
                            )}
                            {productid && (
                                <DetailRow
                                    label={t(
                                        'finance.limits.productId',
                                        'Product ID'
                                    )}
                                    value={String(productid)}
                                    icon={
                                        <div className="w-1.5 h-1.5 rounded-full bg-violet-500" />
                                    }
                                />
                            )}
                            {policyid && (
                                <DetailRow
                                    label={t(
                                        'finance.limits.policyId',
                                        'Policy ID'
                                    )}
                                    value={policyid}
                                    icon={
                                        <div className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                                    }
                                />
                            )}
                        </div>

                        {/* Footer - Subtle Hint */}
                        <div className="px-4 py-2.5 bg-slate-50/50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-700">
                            <p className="text-2xs leading-relaxed text-slate-400 dark:text-slate-500 text-center font-medium">
                                {t(
                                    'finance.limits.scopeHint',
                                    'This limit applies to the scopes listed above.'
                                )}
                            </p>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    )
}

// Simplified Detail Row
const DetailRow: React.FC<{
    label: string
    value: string
    icon: React.ReactNode
}> = ({ label, value, icon }) => (
    <div className="flex flex-col px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group">
        <div className="flex items-center gap-2 mb-0.5">
            {icon}
            <span className="text-2xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {label}
            </span>
        </div>
        <div className="pl-3.5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {value}
            </span>
        </div>
    </div>
)

export default LimitScopeBadge
