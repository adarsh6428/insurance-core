/**
 * ScrollNavigation - Minimal scroll navigation pill
 * Ultra-compact up/down arrows with theme support
 */
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { ArrowUp, ArrowDown } from 'lucide-react'
import clsx from 'clsx'

interface ScrollNavigationProps {
    /** Scroll threshold (px) before showing the component */
    threshold?: number
    /** Auto-hide after inactivity (ms). Set to 0 to disable */
    autoHideDelay?: number
    /** Z-index for layering */
    zIndex?: number
}

export const ScrollNavigation: React.FC<ScrollNavigationProps> = ({
    threshold = 200,
    autoHideDelay = 2500,
    zIndex = 40,
}) => {
    const { t } = useTranslation()
    const [isVisible, setIsVisible] = useState(false)
    const [isActive, setIsActive] = useState(false)
    const [canScrollUp, setCanScrollUp] = useState(false)
    const [canScrollDown, setCanScrollDown] = useState(false)
    const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const lastScrollY = useRef(0)

    // Calculate scroll state
    const calculateScrollState = useCallback(() => {
        const scrollTop = window.scrollY
        const docHeight = document.documentElement.scrollHeight
        const winHeight = window.innerHeight
        const scrollableHeight = docHeight - winHeight
        const isScrollable = scrollableHeight > 50

        return {
            canUp: scrollTop > threshold,
            canDown: isScrollable && scrollTop < scrollableHeight - 20,
            scrollTop,
        }
    }, [threshold])

    // Handle scroll
    const handleScroll = useCallback(() => {
        const { canUp, canDown, scrollTop } = calculateScrollState()

        setCanScrollUp(canUp)
        setCanScrollDown(canDown)

        const hasScrolled = Math.abs(scrollTop - lastScrollY.current) > 10
        lastScrollY.current = scrollTop

        if (canUp || canDown) {
            setIsVisible(true)
            if (hasScrolled) {
                setIsActive(true)
                if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
                if (autoHideDelay > 0) {
                    hideTimeoutRef.current = setTimeout(
                        () => setIsActive(false),
                        autoHideDelay
                    )
                }
            }
        } else {
            setIsVisible(false)
        }
    }, [calculateScrollState, autoHideDelay])

    // Scroll listener
    useEffect(() => {
        let ticking = false
        const onScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    handleScroll()
                    ticking = false
                })
                ticking = true
            }
        }

        handleScroll()
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', handleScroll, { passive: true })

        return () => {
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', handleScroll)
            if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
        }
    }, [handleScroll])

    const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })
    const scrollToBottom = () =>
        window.scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: 'smooth',
        })

    if (!isVisible) return null

    return (
        <div
            className={clsx(
                'fixed bottom-16 right-3 transition-opacity duration-200',
                isActive ? 'opacity-90' : 'opacity-40 hover:opacity-90'
            )}
            style={{ zIndex }}
            onMouseEnter={() => setIsActive(true)}
            onMouseLeave={() => {
                if (autoHideDelay > 0) {
                    hideTimeoutRef.current = setTimeout(
                        () => setIsActive(false),
                        autoHideDelay
                    )
                }
            }}
        >
            <div className="flex flex-col bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md shadow-xs overflow-hidden">
                {/* Up */}
                <button
                    onClick={scrollToTop}
                    disabled={!canScrollUp}
                    aria-label={t(
                        'scrollNavigation.scrollToTop',
                        'Scroll to top'
                    )}
                    className={clsx(
                        'w-7 h-6 flex items-center justify-center transition-colors',
                        canScrollUp
                            ? 'text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-50 dark:hover:bg-slate-700'
                            : 'text-gray-300 dark:text-slate-600 cursor-not-allowed'
                    )}
                >
                    <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
                </button>

                {/* Divider */}
                <div className="h-px bg-gray-200 dark:bg-slate-700" />

                {/* Down */}
                <button
                    onClick={scrollToBottom}
                    disabled={!canScrollDown}
                    aria-label={t(
                        'scrollNavigation.scrollToBottom',
                        'Scroll to bottom'
                    )}
                    className={clsx(
                        'w-7 h-6 flex items-center justify-center transition-colors',
                        canScrollDown
                            ? 'text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-50 dark:hover:bg-slate-700'
                            : 'text-gray-300 dark:text-slate-600 cursor-not-allowed'
                    )}
                >
                    <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
            </div>
        </div>
    )
}

export default ScrollNavigation
