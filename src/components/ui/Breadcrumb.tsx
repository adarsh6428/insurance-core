/**
 * Breadcrumb - Premium navigation hierarchy component
 *
 * Production-grade features:
 * - Automatic route-based breadcrumb generation
 * - Manual override for custom breadcrumbs
 * - Responsive design with smart truncation
 * - Full dark mode & theme support
 * - Keyboard accessible (WCAG 2.1 AA)
 * - Schema.org structured data for SEO
 * - i18n ready with translation keys
 * - Subtle animations and micro-interactions
 *
 * @example
 * // Auto-generated from route
 * <Breadcrumb />
 *
 * // Custom items
 * <Breadcrumb items={[
 *   { label: 'Home', href: '/' },
 *   { label: 'Products', href: '/products' },
 *   { label: 'Details' }
 * ]} />
 */
import { clsx } from 'clsx'
import { ChevronRight, Home, MoreHorizontal } from 'lucide-react'
import React, { useMemo, useCallback, useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { useTranslation } from '@/context/LanguageContext'
import { useModuleStore } from '@/store'
import {
    ROUTE_TRANSLATION_MAP,
    FALLBACK_LABELS,
    isEncryptedId,
    toTitleCase,
} from '@/utils/breadcrumbLabels'

// =============================================================================
// TYPES
// =============================================================================

export interface BreadcrumbItem {
    /** Display label for the breadcrumb item */
    label: string
    /** Navigation href (omit for current page) */
    href?: string
    /** Optional icon to display before label */
    icon?: React.ReactNode
    /** Translation key override */
    translationKey?: string
}

export interface BreadcrumbProps {
    /** Custom breadcrumb items (overrides auto-generation) */
    items?: BreadcrumbItem[]
    /** Show home icon as first item @default true */
    showHome?: boolean
    /** Maximum items to show before truncating @default 4 */
    maxItems?: number
    /** Custom class name */
    className?: string
    /** Separator style @default 'chevron' */
    separator?: 'chevron' | 'slash' | 'dot'
    /** Size variant @default 'default' */
    size?: 'sm' | 'default' | 'lg'
}

// =============================================================================
// CONSTANTS
// =============================================================================

// Size variants - compact by default
export const BREADCRUMB_SIZE_CLASSES = {
    sm: {
        text: 'text-xs',
        homeButton: 'w-5 h-5',
        homeIcon: 'w-3 h-3',
        separator: 'w-3 h-3',
        padding: 'px-1 py-0.5',
        gap: 'gap-0.5',
    },
    default: {
        text: 'text-sm',
        homeButton: 'w-6 h-6',
        homeIcon: 'w-3.5 h-3.5',
        separator: 'w-3.5 h-3.5',
        padding: 'px-1.5 py-0.5',
        gap: 'gap-0.5',
    },
    lg: {
        text: 'text-sm',
        homeButton: 'w-7 h-7',
        homeIcon: 'w-4 h-4',
        separator: 'w-4 h-4',
        padding: 'px-2 py-1',
        gap: 'gap-1',
    },
} as const

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

export interface BreadcrumbSeparatorProps {
    variant: 'chevron' | 'slash' | 'dot'
    size: 'sm' | 'default' | 'lg'
}

export const BreadcrumbSeparator: React.FC<BreadcrumbSeparatorProps> = ({
    variant,
    size,
}) => {
    const sizeClass = BREADCRUMB_SIZE_CLASSES[size]

    if (variant === 'slash') {
        return (
            <span
                className="text-slate-300 dark:text-slate-600 select-none"
                aria-hidden="true"
            >
                /
            </span>
        )
    }

    if (variant === 'dot') {
        return (
            <span
                className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"
                aria-hidden="true"
            />
        )
    }

    return (
        <ChevronRight
            className={clsx(
                sizeClass.separator,
                'text-slate-300 dark:text-slate-600 shrink-0'
            )}
            aria-hidden="true"
        />
    )
}

interface TruncatedMenuProps {
    items: BreadcrumbItem[]
    size: 'sm' | 'default' | 'lg'
}

const TruncatedMenu: React.FC<TruncatedMenuProps> = ({ items, size }) => {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)
    const sizeClass = BREADCRUMB_SIZE_CLASSES[size]

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false)
            }
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside)
            return () =>
                document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [isOpen])

    // Close on escape
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false)
        }
        if (isOpen) {
            document.addEventListener('keydown', handleEscape)
            return () => document.removeEventListener('keydown', handleEscape)
        }
    }, [isOpen])

    return (
        <div ref={menuRef} className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={clsx(
                    sizeClass.padding,
                    'rounded-lg flex items-center justify-center',
                    'text-slate-400 dark:text-slate-500',
                    'hover:text-slate-600 dark:hover:text-slate-300',
                    'hover:bg-slate-100 dark:hover:bg-slate-800',
                    'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                    'transition-all duration-200'
                )}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                aria-label={t(
                    'ui.breadcrumb.showHidden',
                    'Show hidden breadcrumbs'
                )}
            >
                <MoreHorizontal className={sizeClass.homeIcon} />
            </button>

            {isOpen && (
                <div
                    className={clsx(
                        'absolute left-0 top-full mt-1 z-50',
                        'min-w-[160px] py-1.5',
                        'bg-white dark:bg-slate-800',
                        'rounded-xl shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50',
                        'border border-slate-200 dark:border-slate-700',
                        'animate-in fade-in-0 zoom-in-95 duration-150'
                    )}
                    role="menu"
                >
                    {items.map((item, idx) =>
                        item.href ? (
                            <Link
                                key={idx}
                                to={item.href}
                                className={clsx(
                                    'block px-3 py-2 text-sm',
                                    'text-slate-600 dark:text-slate-300',
                                    'hover:bg-slate-100 dark:hover:bg-slate-700',
                                    'hover:text-primary-600 dark:hover:text-primary-400',
                                    'transition-colors'
                                )}
                                role="menuitem"
                                onClick={() => setIsOpen(false)}
                            >
                                {item.label}
                            </Link>
                        ) : (
                            <span
                                key={idx}
                                className="block px-3 py-2 text-sm text-slate-400 dark:text-slate-500"
                                role="menuitem"
                            >
                                {item.label}
                            </span>
                        )
                    )}
                </div>
            )}
        </div>
    )
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
    items,
    showHome = true,
    maxItems = 4,
    className,
    separator = 'chevron',
    size = 'default',
}) => {
    const { t } = useTranslation()
    const location = useLocation()
    const { selectedModule } = useModuleStore()
    const sizeClass = BREADCRUMB_SIZE_CLASSES[size]

    /**
     * Get translated label for a route segment
     */
    const getTranslatedLabel = useCallback(
        (segment: string, customKey?: string): string => {
            // Use custom translation key if provided
            if (customKey) {
                const translated = t(customKey, '')
                if (translated) return translated
            }

            // Try mapped translation key
            const mappedKey = ROUTE_TRANSLATION_MAP[segment]
            if (mappedKey) {
                const translated = t(mappedKey, '')
                if (translated) return translated
            }

            // Try fallback label
            if (FALLBACK_LABELS[segment]) {
                return FALLBACK_LABELS[segment]
            }

            // Convert to title case as last resort
            return toTitleCase(segment)
        },
        [t]
    )

    /**
     * Auto-generate breadcrumbs from current path
     */
    const autoItems = useMemo((): BreadcrumbItem[] => {
        const pathSegments = location.pathname.split('/').filter(Boolean)
        const breadcrumbs: BreadcrumbItem[] = []
        let currentPath = ''

        for (const segment of pathSegments) {
            currentPath += `/${segment}`

            // Handle encrypted/dynamic IDs
            if (isEncryptedId(segment)) {
                breadcrumbs.push({
                    label: getTranslatedLabel('details'),
                })
                continue
            }

            // Handle numeric IDs
            if (/^\d+$/.test(segment)) {
                breadcrumbs.push({
                    label: `#${segment}`,
                })
                continue
            }

            breadcrumbs.push({
                label: getTranslatedLabel(segment),
                href: currentPath,
            })
        }

        // Remove href from last item (current page)
        if (breadcrumbs.length > 0) {
            breadcrumbs[breadcrumbs.length - 1].href = undefined
        }

        return breadcrumbs
    }, [location.pathname, getTranslatedLabel])

    const displayItems = items || autoItems

    /**
     * Smart truncation - keeps first and last items visible
     */
    const { visibleItems, hiddenItems } = useMemo(() => {
        if (displayItems.length <= maxItems) {
            return { visibleItems: displayItems, hiddenItems: [] }
        }

        // Keep first item, last 2 items, hide middle ones
        const first = displayItems.slice(0, 1)
        const hidden = displayItems.slice(1, -2)
        const last = displayItems.slice(-2)

        return {
            visibleItems: [
                ...first,
                { label: '...', href: undefined },
                ...last,
            ],
            hiddenItems: hidden,
        }
    }, [displayItems, maxItems])

    // Get home href based on selected module
    const homeHref = useMemo(() => {
        return selectedModule ? `/${selectedModule}/dashboard` : '/modules'
    }, [selectedModule])

    // Don't render if no items
    if (displayItems.length === 0) return null

    return (
        <nav
            aria-label={t('common.breadcrumb', 'Breadcrumb navigation')}
            className={clsx('flex items-center', className)}
        >
            {/* Schema.org structured data for SEO */}
            <script type="application/ld+json" suppressHydrationWarning>
                {JSON.stringify({
                    '@context': 'https://schema.org',
                    '@type': 'BreadcrumbList',
                    itemListElement: displayItems
                        .filter((item) => item.label !== '...')
                        .map((item, index) => ({
                            '@type': 'ListItem',
                            position: index + 1,
                            name: item.label,
                            item: item.href
                                ? `${window.location.origin}${item.href}`
                                : undefined,
                        })),
                })}
            </script>

            <ol
                className={clsx(
                    'flex items-center',
                    sizeClass.gap,
                    sizeClass.text
                )}
            >
                {/* Home button */}
                {showHome && (
                    <>
                        <li className="shrink-0">
                            <Link
                                to={homeHref}
                                className={clsx(
                                    'flex items-center justify-center',
                                    'text-slate-400 dark:text-slate-500',
                                    'hover:text-primary-600 dark:hover:text-primary-400',
                                    'focus:outline-hidden focus-visible:text-primary-600',
                                    'transition-colors duration-150'
                                )}
                                aria-label={t('common.home', 'Home')}
                            >
                                <Home className={sizeClass.homeIcon} />
                            </Link>
                        </li>
                        <li className="shrink-0" aria-hidden="true">
                            <BreadcrumbSeparator
                                variant={separator}
                                size={size}
                            />
                        </li>
                    </>
                )}

                {/* Breadcrumb items */}
                {visibleItems.map((item, index) => {
                    const isLast = index === visibleItems.length - 1
                    const isEllipsis = item.label === '...'

                    return (
                        <React.Fragment key={`${item.label}-${index}`}>
                            <li className="flex items-center min-w-0">
                                {isEllipsis ? (
                                    <TruncatedMenu
                                        items={hiddenItems}
                                        size={size}
                                    />
                                ) : item.href ? (
                                    <Link
                                        to={item.href}
                                        className={clsx(
                                            'group flex items-center gap-1 max-w-[180px]',
                                            'text-slate-500 dark:text-slate-400',
                                            'hover:text-primary-600 dark:hover:text-primary-400',
                                            'focus:outline-hidden focus-visible:underline',
                                            'transition-colors duration-150'
                                        )}
                                        title={item.label}
                                    >
                                        {item.icon && (
                                            <span className="shrink-0 opacity-70 group-hover:opacity-100 transition-opacity">
                                                {item.icon}
                                            </span>
                                        )}
                                        <span className="truncate hover:underline">
                                            {item.label}
                                        </span>
                                    </Link>
                                ) : (
                                    <span
                                        className={clsx(
                                            'flex items-center gap-1 max-w-[200px]',
                                            isLast
                                                ? 'font-medium text-slate-700 dark:text-slate-200'
                                                : 'text-slate-400 dark:text-slate-500'
                                        )}
                                        aria-current={
                                            isLast ? 'page' : undefined
                                        }
                                        title={item.label}
                                    >
                                        {item.icon && (
                                            <span className="shrink-0 opacity-70">
                                                {item.icon}
                                            </span>
                                        )}
                                        <span className="truncate">
                                            {item.label}
                                        </span>
                                    </span>
                                )}
                            </li>

                            {!isLast && (
                                <li className="shrink-0" aria-hidden="true">
                                    <BreadcrumbSeparator
                                        variant={separator}
                                        size={size}
                                    />
                                </li>
                            )}
                        </React.Fragment>
                    )
                })}
            </ol>
        </nav>
    )
}

// =============================================================================
// COMPOUND COMPONENTS FOR ADVANCED USAGE
// =============================================================================

export interface BreadcrumbPageProps {
    /** Page title */
    title: string
    /** Optional subtitle/description */
    subtitle?: string
    /** Custom breadcrumb items */
    items?: BreadcrumbItem[]
    /** Actions to render on the right */
    actions?: React.ReactNode
    /** Additional class name */
    className?: string
}

/**
 * BreadcrumbPage - Combined breadcrumb + page header component
 * Use this for consistent page headers across the application
 */
export const BreadcrumbPage: React.FC<BreadcrumbPageProps> = ({
    title,
    subtitle,
    items,
    actions,
    className,
}) => {
    return (
        <div className={clsx('space-y-2', className)}>
            <Breadcrumb items={items} />
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50 tracking-tight truncate">
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                            {subtitle}
                        </p>
                    )}
                </div>
                {actions && (
                    <div className="flex items-center gap-2 shrink-0">
                        {actions}
                    </div>
                )}
            </div>
        </div>
    )
}

export default Breadcrumb
