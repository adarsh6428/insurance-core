/**
 * Tabs - Premium fintech tabs component
 *
 * Design: Refined navigation with smooth animated indicator
 * Features: Multiple variants, keyboard navigation, badges, responsive with overflow menu
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clsx } from 'clsx'
import { ChevronDown } from 'lucide-react'

interface Tab {
    id: string
    label: string
    icon?: React.ReactNode
    badge?: number | string
    disabled?: boolean
}

interface TabsProps {
    tabs: Tab[]
    activeTab: string
    onChange: (tabId: string) => void
    variant?: 'default' | 'pills' | 'underline' | 'boxed'
    size?: 'sm' | 'md' | 'lg'
    fullWidth?: boolean
    orientation?: 'horizontal' | 'vertical'
    className?: string
    /** Enable overflow menu for tabs that don't fit */
    enableOverflowMenu?: boolean
    /** Max visible tabs before showing "More" menu (default: 8) */
    maxVisibleTabs?: number
}

export const Tabs: React.FC<TabsProps> = ({
    tabs,
    activeTab,
    onChange,
    variant = 'default',
    size = 'md',
    fullWidth = false,
    orientation = 'horizontal',
    className,
    enableOverflowMenu = true,
    maxVisibleTabs = 8,
}) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const scrollContainerRef = useRef<HTMLDivElement>(null)
    const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
    const [indicatorStyle, setIndicatorStyle] = useState<React.CSSProperties>(
        {}
    )
    const [visibleCount, setVisibleCount] = useState(tabs.length)
    const [showOverflowMenu, setShowOverflowMenu] = useState(false)
    const overflowMenuRef = useRef<HTMLDivElement>(null)

    // Calculate and update the sliding indicator position
    const updateIndicator = useCallback(() => {
        if (!scrollContainerRef.current) return
        if (variant === 'pills' || variant === 'boxed') return

        const activeButton = scrollContainerRef.current.querySelector(
            `[data-tab-id="${activeTab}"]`
        ) as HTMLButtonElement | null

        if (activeButton) {
            const containerRect =
                scrollContainerRef.current.getBoundingClientRect()
            const buttonRect = activeButton.getBoundingClientRect()

            if (orientation === 'horizontal') {
                // Account for scroll position
                const scrollLeft = scrollContainerRef.current.scrollLeft
                setIndicatorStyle({
                    left: buttonRect.left - containerRect.left + scrollLeft,
                    width: buttonRect.width,
                })
            } else {
                const scrollTop = scrollContainerRef.current.scrollTop
                setIndicatorStyle({
                    top: buttonRect.top - containerRect.top + scrollTop,
                    height: buttonRect.height,
                })
            }
        } else {
            // Active tab is in overflow menu — hide the indicator
            setIndicatorStyle(
                orientation === 'horizontal' ? { width: 0 } : { height: 0 }
            )
        }
    }, [activeTab, variant, orientation])

    // Calculate how many tabs fit in the container
    const calculateVisibleTabs = useCallback(() => {
        // If overflow menu is disabled or vertical orientation, show all tabs up to maxVisibleTabs
        if (!enableOverflowMenu || orientation === 'vertical') {
            setVisibleCount(Math.min(tabs.length, maxVisibleTabs))
            return
        }

        // Key rule: If total tabs <= maxVisibleTabs, show ALL tabs (no overflow menu needed)
        if (tabs.length <= maxVisibleTabs) {
            setVisibleCount(tabs.length)
            return
        }

        // When tabs.length > maxVisibleTabs, use maxVisibleTabs as the visible count
        // This ensures "+more" only appears when there are actually more tabs than the limit
        setVisibleCount(maxVisibleTabs)
    }, [tabs, enableOverflowMenu, orientation, maxVisibleTabs])

    useEffect(() => {
        updateIndicator()
        calculateVisibleTabs()

        const handleResize = () => {
            updateIndicator()
            calculateVisibleTabs()
        }

        window.addEventListener('resize', handleResize)
        return () => {
            window.removeEventListener('resize', handleResize)
        }
    }, [updateIndicator, calculateVisibleTabs])

    // Close overflow menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                overflowMenuRef.current &&
                !overflowMenuRef.current.contains(e.target as Node)
            ) {
                setShowOverflowMenu(false)
            }
        }

        if (showOverflowMenu) {
            document.addEventListener('mousedown', handleClickOutside)
            return () =>
                document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [showOverflowMenu])

    // Keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
        const enabledTabs = tabs.filter((t) => !t.disabled)
        const currentEnabledIndex = enabledTabs.findIndex(
            (t) => t.id === tabs[currentIndex].id
        )

        let newIndex = -1

        const isHorizontal = orientation === 'horizontal'
        const nextKey = isHorizontal ? 'ArrowRight' : 'ArrowDown'
        const prevKey = isHorizontal ? 'ArrowLeft' : 'ArrowUp'

        switch (e.key) {
            case nextKey:
                e.preventDefault()
                newIndex = (currentEnabledIndex + 1) % enabledTabs.length
                break
            case prevKey:
                e.preventDefault()
                newIndex =
                    currentEnabledIndex === 0
                        ? enabledTabs.length - 1
                        : currentEnabledIndex - 1
                break
            case 'Home':
                e.preventDefault()
                newIndex = 0
                break
            case 'End':
                e.preventDefault()
                newIndex = enabledTabs.length - 1
                break
            default:
                return
        }

        if (newIndex >= 0 && enabledTabs[newIndex]) {
            onChange(enabledTabs[newIndex].id)
            const newButton = containerRef.current?.querySelector(
                `[data-tab-id="${enabledTabs[newIndex].id}"]`
            ) as HTMLButtonElement | null
            newButton?.focus()
        }
    }

    // Size configurations
    const sizeStyles = {
        sm: {
            tab: 'px-3 py-1.5 text-xs',
            badge: 'px-1.5 py-0.5 text-[10px] min-w-[18px]',
            icon: 'w-3.5 h-3.5',
            gap: 'gap-1.5',
        },
        md: {
            tab: 'px-4 py-2.5 text-sm',
            badge: 'px-2 py-0.5 text-xs min-w-[20px]',
            icon: 'w-4 h-4',
            gap: 'gap-2',
        },
        lg: {
            tab: 'px-5 py-3 text-base',
            badge: 'px-2.5 py-0.5 text-xs min-w-[22px]',
            icon: 'w-5 h-5',
            gap: 'gap-2.5',
        },
    }

    // Variant configurations
    const variantStyles = {
        default: {
            container: clsx(
                'relative',
                orientation === 'horizontal'
                    ? 'border-b border-slate-200 dark:border-slate-700'
                    : 'border-r border-slate-200 dark:border-slate-700'
            ),
            tab: 'relative z-10 font-medium transition-all duration-200',
            active: 'text-primary-600 dark:text-primary-400',
            inactive: clsx(
                'text-slate-500 dark:text-slate-400',
                'hover:text-slate-700 dark:hover:text-slate-300',
                'hover:bg-slate-50 dark:hover:bg-slate-800/50'
            ),
            disabled: 'text-slate-300 dark:text-slate-600 cursor-not-allowed',
            indicator:
                orientation === 'horizontal'
                    ? 'bottom-0 h-0.5'
                    : 'right-0 w-0.5',
        },
        pills: {
            container: 'bg-slate-100 dark:bg-slate-800 p-1 rounded-xl',
            tab: 'relative font-medium rounded-lg transition-all duration-200',
            active: clsx(
                'bg-white dark:bg-slate-700',
                'text-primary-600 dark:text-primary-400',
                'shadow-xs',
                'ring-1 ring-slate-200/60 dark:ring-slate-600/60'
            ),
            inactive: clsx(
                'text-slate-600 dark:text-slate-400',
                'hover:text-slate-900 dark:hover:text-slate-200',
                'hover:bg-slate-50 dark:hover:bg-slate-700/50'
            ),
            disabled: 'text-slate-300 dark:text-slate-600 cursor-not-allowed',
            indicator: '',
        },
        underline: {
            container: 'relative',
            tab: 'relative z-10 font-medium transition-all duration-200 border-b-2 border-transparent',
            active: 'text-primary-600 dark:text-primary-400 border-primary-500',
            inactive: clsx(
                'text-slate-500 dark:text-slate-400',
                'hover:text-slate-700 dark:hover:text-slate-300',
                'hover:border-slate-300 dark:hover:border-slate-600'
            ),
            disabled: 'text-slate-300 dark:text-slate-600 cursor-not-allowed',
            indicator: '',
        },
        boxed: {
            container: clsx(
                'bg-slate-50 dark:bg-slate-800/50 p-1.5 rounded-xl',
                'border border-slate-200/60 dark:border-slate-700/60'
            ),
            tab: clsx(
                'relative font-medium rounded-lg transition-all duration-200',
                'border border-transparent'
            ),
            active: clsx(
                'bg-white dark:bg-slate-700',
                'text-slate-900 dark:text-slate-100',
                'shadow-xs',
                'border-slate-200/80 dark:border-slate-600/80'
            ),
            inactive: clsx(
                'text-slate-600 dark:text-slate-400',
                'hover:text-slate-900 dark:hover:text-slate-200',
                'hover:bg-white/50 dark:hover:bg-slate-700/30'
            ),
            disabled: 'text-slate-300 dark:text-slate-600 cursor-not-allowed',
            indicator: '',
        },
    }

    const styles = variantStyles[variant]
    const sizes = sizeStyles[size]

    // Ensure the active tab is always visible — if it would be in overflow,
    // swap it with the last visible tab so the selected tab stays in the bar.
    const computedTabs = useMemo(() => {
        const visible = tabs.slice(0, visibleCount)
        const overflow = tabs.slice(visibleCount)
        const activeOverflowIndex = overflow.findIndex(
            (t) => t.id === activeTab
        )
        if (activeOverflowIndex === -1 || visible.length === 0) {
            return { visible, overflow }
        }
        // Swap the active overflow tab with the last visible tab
        const swapped = [...visible]
        const displaced = swapped[swapped.length - 1]
        swapped[swapped.length - 1] = overflow[activeOverflowIndex]
        const newOverflow = [...overflow]
        newOverflow[activeOverflowIndex] = displaced
        return { visible: swapped, overflow: newOverflow }
    }, [tabs, visibleCount, activeTab])

    const visibleTabs = computedTabs.visible
    const overflowTabs = computedTabs.overflow
    const hasOverflow = overflowTabs.length > 0
    const isActiveInOverflow = false // Active tab is always swapped into visible

    return (
        <div
            ref={containerRef}
            role="tablist"
            aria-orientation={orientation}
            className={clsx(
                'flex items-center',
                orientation === 'vertical' ? 'flex-col' : 'flex-row',
                fullWidth ? 'w-full' : 'w-fit max-w-full',
                styles.container,
                className
            )}
        >
            {/* Scrollable visible tabs area */}
            <div
                ref={scrollContainerRef}
                className={clsx(
                    'relative flex items-center flex-1 min-w-0',
                    orientation === 'vertical' ? 'flex-col' : 'flex-row',
                    // Enable horizontal scrolling when tabs overflow (hide scrollbar)
                    'overflow-x-auto scrollbar-hide'
                )}
            >
                {visibleTabs.map((tab, index) => {
                    const isActive = activeTab === tab.id
                    const isDisabled = tab.disabled

                    return (
                        <button
                            key={tab.id}
                            ref={(el) => {
                                if (el) tabRefs.current.set(tab.id, el)
                            }}
                            data-tab-id={tab.id}
                            role="tab"
                            aria-selected={isActive}
                            aria-controls={`tabpanel-${tab.id}`}
                            aria-disabled={isDisabled}
                            tabIndex={isActive ? 0 : -1}
                            onClick={() => !isDisabled && onChange(tab.id)}
                            onKeyDown={(e) => handleKeyDown(e, index)}
                            className={clsx(
                                sizes.tab,
                                sizes.gap,
                                styles.tab,
                                'flex items-center justify-center outline-hidden whitespace-nowrap shrink-0',
                                'focus-visible:ring-2 focus-visible:ring-primary-500-50 focus-visible:ring-offset-1',
                                'dark:focus-visible:ring-offset-slate-900',
                                fullWidth && 'flex-1',
                                isDisabled
                                    ? styles.disabled
                                    : isActive
                                      ? styles.active
                                      : styles.inactive
                            )}
                        >
                            {tab.icon && (
                                <span
                                    className={clsx(
                                        sizes.icon,
                                        'shrink-0 [&>svg]:w-full [&>svg]:h-full'
                                    )}
                                    aria-hidden="true"
                                >
                                    {tab.icon}
                                </span>
                            )}
                            <span>{tab.label}</span>
                            {tab.badge !== undefined && (
                                <span
                                    className={clsx(
                                        sizes.badge,
                                        'font-semibold rounded-full text-center transition-colors duration-200',
                                        isActive
                                            ? 'bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-300'
                                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                                    )}
                                >
                                    {tab.badge}
                                </span>
                            )}
                        </button>
                    )
                })}

                {/* Animated sliding indicator for default variant */}
                {variant === 'default' && (
                    <div
                        className={clsx(
                            'absolute',
                            'bg-linear-to-r from-primary-500 via-primary-600 to-primary-500',
                            'dark:from-primary-400 dark:via-primary-500 dark:to-primary-400',
                            'rounded-full transition-all duration-300 ease-out',
                            styles.indicator
                        )}
                        style={indicatorStyle}
                        aria-hidden="true"
                    />
                )}
            </div>

            {/* Overflow "More" menu */}
            {hasOverflow && (
                <div className="relative shrink-0 ml-1" ref={overflowMenuRef}>
                    <button
                        onClick={() => setShowOverflowMenu(!showOverflowMenu)}
                        className={clsx(
                            sizes.tab,
                            'gap-1.5',
                            styles.tab,
                            'flex items-center justify-center outline-hidden whitespace-nowrap',
                            'focus-visible:ring-2 focus-visible:ring-primary-500/50 focus-visible:ring-offset-1',
                            'dark:focus-visible:ring-offset-slate-900',
                            isActiveInOverflow ? styles.active : styles.inactive
                        )}
                        aria-haspopup="true"
                        aria-expanded={showOverflowMenu}
                    >
                        <span className="font-medium">
                            +{overflowTabs.length} more
                        </span>
                        <ChevronDown
                            className={clsx(
                                'w-3.5 h-3.5 transition-transform duration-200',
                                showOverflowMenu && 'rotate-180'
                            )}
                        />
                    </button>

                    {/* Dropdown menu */}
                    {showOverflowMenu && (
                        <div
                            className={clsx(
                                'absolute right-0 top-full mt-1 z-50',
                                'min-w-[160px] py-1',
                                'bg-white dark:bg-slate-800',
                                'border border-slate-200 dark:border-slate-700',
                                'rounded-lg shadow-lg',
                                'animate-fade-in'
                            )}
                        >
                            {overflowTabs.map((tab) => {
                                const isActive = activeTab === tab.id
                                const isDisabled = tab.disabled

                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => {
                                            if (!isDisabled) {
                                                onChange(tab.id)
                                                setShowOverflowMenu(false)
                                            }
                                        }}
                                        disabled={isDisabled}
                                        className={clsx(
                                            'w-full px-4 py-2 text-sm text-left',
                                            'flex items-center gap-2',
                                            'transition-colors duration-150',
                                            isDisabled
                                                ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                                : isActive
                                                  ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-slate-700'
                                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                                        )}
                                    >
                                        {tab.icon && (
                                            <span
                                                className={clsx(
                                                    sizes.icon,
                                                    'shrink-0 [&>svg]:w-full [&>svg]:h-full'
                                                )}
                                            >
                                                {tab.icon}
                                            </span>
                                        )}
                                        <span className="flex-1">
                                            {tab.label}
                                        </span>
                                        {tab.badge !== undefined && (
                                            <span
                                                className={clsx(
                                                    'px-1.5 py-0.5 text-xs font-medium rounded-full',
                                                    isActive
                                                        ? 'bg-secondary-100 text-secondary-700 dark:bg-slate-700 dark:text-secondary-300'
                                                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                                                )}
                                            >
                                                {tab.badge}
                                            </span>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

interface TabPanelProps {
    children: React.ReactNode
    tabId: string
    activeTab: string
    keepMounted?: boolean
    className?: string
}

export const TabPanel: React.FC<TabPanelProps> = ({
    children,
    tabId,
    activeTab,
    keepMounted = false,
    className,
}) => {
    const isActive = tabId === activeTab

    if (!keepMounted && !isActive) {
        return null
    }

    return (
        <div
            id={`tabpanel-${tabId}`}
            role="tabpanel"
            aria-labelledby={tabId}
            aria-hidden={!isActive}
            tabIndex={isActive ? 0 : -1}
            className={clsx(
                isActive ? 'animate-fade-in focus:outline-hidden' : 'hidden',
                className
            )}
        >
            {children}
        </div>
    )
}

/**
 * TabsContainer - Wrapper for tabs with panel content
 */
interface TabsContainerProps {
    children: React.ReactNode
    className?: string
}

export const TabsContainer: React.FC<TabsContainerProps> = ({
    children,
    className,
}) => {
    return <div className={clsx('flex flex-col', className)}>{children}</div>
}
