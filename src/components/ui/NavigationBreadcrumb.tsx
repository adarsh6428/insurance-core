import { clsx } from 'clsx'
import { Home, MoreHorizontal } from 'lucide-react'
import React, { useEffect, useMemo, useRef, useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { useNavigationBreadcrumb } from '@/context/NavigationBreadcrumbContext'
import type { BreadcrumbEntry } from '@/context/NavigationBreadcrumbContext'
import { useModuleStore } from '@/store'

// Shared components from Breadcrumb
import { BREADCRUMB_SIZE_CLASSES, BreadcrumbSeparator } from './Breadcrumb'

// =============================================================================
// TYPES
// =============================================================================

export interface NavigationBreadcrumbProps {
    /** Custom class name */
    className?: string
    /** Separator style @default 'chevron' */
    separator?: 'chevron' | 'slash' | 'dot'
    /** Size variant @default 'default' */
    size?: 'sm' | 'default' | 'lg'
    /** Show home icon as first item @default true */
    showHome?: boolean
    /** Maximum items to show before truncating @default 6 */
    maxItems?: number
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export const NavigationBreadcrumb: React.FC<NavigationBreadcrumbProps> = ({
    className,
    separator = 'chevron',
    size = 'default',
    showHome = true,
    maxItems = 6,
}) => {
    const { breadcrumbStack, navigateTo } = useNavigationBreadcrumb()
    const { t } = useTranslation()
    const { selectedModule } = useModuleStore()
    const sizeClass = BREADCRUMB_SIZE_CLASSES[size]

    const homeHref = useMemo(
        () => (selectedModule ? `/${selectedModule}/dashboard` : '/modules'),
        [selectedModule]
    )

    // Smart truncation: keep first item, last 2 items, hide middle
    const { visibleItems, truncatedItems } = useMemo(() => {
        if (breadcrumbStack.length <= maxItems) {
            return { visibleItems: breadcrumbStack, truncatedItems: [] }
        }

        const first = breadcrumbStack.slice(0, 1)
        const hidden = breadcrumbStack.slice(1, -2)
        const last = breadcrumbStack.slice(-2)

        return {
            visibleItems: [
                ...first,
                { path: '__truncated__', title: '...' } as BreadcrumbEntry,
                ...last,
            ],
            truncatedItems: hidden,
        }
    }, [breadcrumbStack, maxItems])
    // Don't render if stack has 1 or fewer items (no trail to show)
    if (breadcrumbStack.length <= 1) return null

    return (
        <nav
            aria-label={t('common.navigationHistory', 'Navigation history')}
            className={clsx('flex items-center', className)}
        >
            <ol
                className={clsx(
                    'flex items-center',
                    sizeClass.gap,
                    sizeClass.text
                )}
            >
                {/* Home icon */}
                {showHome ? (
                    <>
                        <li className="shrink-0">
                            <button
                                onClick={() => navigateTo(homeHref)}
                                className={clsx(
                                    'flex items-center justify-center',
                                    'text-slate-400 dark:text-slate-500',
                                    'hover:text-primary-600 dark:hover:text-primary-400',
                                    'focus:outline-none focus-visible:text-primary-600',
                                    'transition-colors duration-150'
                                )}
                                aria-label={t('common.home', 'Home')}
                            >
                                <Home className={sizeClass.homeIcon} />
                            </button>
                        </li>
                        <li className="shrink-0" aria-hidden="true">
                            <BreadcrumbSeparator
                                variant={separator}
                                size={size}
                            />
                        </li>
                    </>
                ) : null}

                {/* Breadcrumb items */}
                {visibleItems.map((entry, index) => {
                    const isLast = index === visibleItems.length - 1
                    const isTruncated = entry.path === '__truncated__'

                    return (
                        <React.Fragment key={`${entry.path}-${index}`}>
                            <li className="flex items-center min-w-0">
                                {isTruncated ? (
                                    <TruncatedMenu
                                        items={truncatedItems}
                                        onNavigate={navigateTo}
                                        size={size}
                                    />
                                ) : isLast ? (
                                    <span
                                        className={clsx(
                                            'font-medium text-slate-700 dark:text-slate-200',
                                            'max-w-50 truncate'
                                        )}
                                        aria-current="page"
                                        title={entry.title}
                                    >
                                        {entry.title}
                                    </span>
                                ) : (
                                    <button
                                        onClick={() => navigateTo(entry.path)}
                                        className={clsx(
                                            'max-w-45 truncate',
                                            'text-slate-500 dark:text-slate-400',
                                            'hover:text-primary-600 dark:hover:text-primary-400',
                                            'hover:underline',
                                            'focus:outline-none focus-visible:underline',
                                            'transition-colors duration-150'
                                        )}
                                        title={entry.title}
                                    >
                                        {entry.title}
                                    </button>
                                )}
                            </li>

                            {isLast ? null : (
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
// TRUNCATED MENU
// Note: Cannot reuse Breadcrumb's TruncatedMenu because it uses a different
// data model (BreadcrumbItem with label/href + <Link>) vs our BreadcrumbEntry
// (title/path + onNavigate callback). The dropdown shell is similar but the
// item rendering and navigation mechanism differ fundamentally.
// =============================================================================

const TruncatedMenu: React.FC<{
    items: BreadcrumbEntry[]
    onNavigate: (path: string) => void
    size: 'sm' | 'default' | 'lg'
}> = ({ items, onNavigate, size }) => {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)
    const sizeClass = BREADCRUMB_SIZE_CLASSES[size]

    // Close on outside click
    useEffect(() => {
        if (!isOpen) return
        const handleClickOutside = (e: MouseEvent) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [isOpen])

    // Close on escape
    useEffect(() => {
        if (!isOpen) return
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false)
        }
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [isOpen])

    return (
        <div ref={menuRef} className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={clsx(
                    'px-1.5 py-0.5 rounded-lg flex items-center justify-center',
                    'text-slate-400 dark:text-slate-500',
                    'hover:text-slate-600 dark:hover:text-slate-300',
                    'hover:bg-slate-100 dark:hover:bg-slate-800',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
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

            {isOpen ? (
                <div
                    className={clsx(
                        'absolute left-0 top-full mt-1 z-50',
                        'min-w-40 py-1.5',
                        'bg-white dark:bg-slate-800',
                        'rounded-xl shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50',
                        'border border-slate-200 dark:border-slate-700',
                        'animate-in fade-in-0 zoom-in-95 duration-150'
                    )}
                    role="menu"
                >
                    {items.map((item, idx) => (
                        <button
                            key={idx}
                            className={clsx(
                                'block w-full text-left px-3 py-2 text-sm',
                                'text-slate-600 dark:text-slate-300',
                                'hover:bg-slate-100 dark:hover:bg-slate-700',
                                'hover:text-primary-600 dark:hover:text-primary-400',
                                'transition-colors'
                            )}
                            role="menuitem"
                            onClick={() => {
                                setIsOpen(false)
                                onNavigate(item.path)
                            }}
                        >
                            {item.title}
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    )
}

export default NavigationBreadcrumb
