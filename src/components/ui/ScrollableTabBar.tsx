/**
 * ScrollableTabBar - Horizontal tab container with scroll arrows
 *
 * Replaces raw overflow-x-auto scrollbar with:
 * - Hidden native scrollbar
 * - Gradient fade hints on overflowing edges
 * - Clickable chevron arrow buttons with press-and-hold continuous scrolling
 * - Transparent when all tabs fit (no arrows, no gradients)
 */
import React, { useState, useCallback, useEffect, useRef } from 'react'
import { clsx } from 'clsx'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

/** Pixels per scroll tick while holding an arrow button */
const HOLD_SCROLL_STEP = 3
/** Milliseconds between scroll ticks while holding */
const HOLD_SCROLL_INTERVAL = 16 // ~60fps

interface ScrollableTabBarProps {
    children: React.ReactNode
    className?: string
    /** Scroll distance in pixels per arrow click (default: 200) */
    scrollAmount?: number
}

export const ScrollableTabBar: React.FC<ScrollableTabBarProps> = ({
    children,
    className,
    scrollAmount = 200,
}) => {
    const { t } = useTranslation()
    const scrollRef = useRef<HTMLDivElement>(null)
    const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
    const [canScrollLeft, setCanScrollLeft] = useState(false)
    const [canScrollRight, setCanScrollRight] = useState(false)
    const [hasOverflow, setHasOverflow] = useState(false)

    const updateScrollState = useCallback(() => {
        const el = scrollRef.current
        if (!el) return

        const { scrollLeft, scrollWidth, clientWidth } = el
        const isOverflowing = scrollWidth > clientWidth + 1
        const isRtl = getComputedStyle(el).direction === 'rtl'

        setHasOverflow(isOverflowing)

        if (isRtl) {
            setCanScrollLeft(
                Math.abs(scrollLeft) + clientWidth < scrollWidth - 1
            )
            setCanScrollRight(Math.abs(scrollLeft) > 1)
        } else {
            setCanScrollLeft(scrollLeft > 1)
            setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1)
        }
    }, [])

    useEffect(() => {
        const el = scrollRef.current
        if (!el) return

        updateScrollState()
        el.addEventListener('scroll', updateScrollState, { passive: true })

        const observer = new ResizeObserver(() => updateScrollState())
        observer.observe(el)

        return () => {
            el.removeEventListener('scroll', updateScrollState)
            observer.disconnect()
        }
    }, [updateScrollState])

    // Clean up hold timer on unmount
    useEffect(() => {
        return () => {
            if (holdTimerRef.current) clearInterval(holdTimerRef.current)
        }
    }, [])

    const stopHoldScroll = useCallback(() => {
        if (holdTimerRef.current) {
            clearInterval(holdTimerRef.current)
            holdTimerRef.current = null
        }
    }, [])

    const startHoldScroll = useCallback(
        (direction: 'left' | 'right') => {
            stopHoldScroll()
            holdTimerRef.current = setInterval(() => {
                const el = scrollRef.current
                if (!el) return
                const isRtl = getComputedStyle(el).direction === 'rtl'
                const step =
                    direction === 'left'
                        ? isRtl
                            ? HOLD_SCROLL_STEP
                            : -HOLD_SCROLL_STEP
                        : isRtl
                          ? -HOLD_SCROLL_STEP
                          : HOLD_SCROLL_STEP
                el.scrollLeft += step
            }, HOLD_SCROLL_INTERVAL)
        },
        [stopHoldScroll]
    )

    const handleScrollLeft = useCallback(() => {
        const el = scrollRef.current
        if (!el) return
        const isRtl = getComputedStyle(el).direction === 'rtl'
        el.scrollBy({
            left: isRtl ? scrollAmount : -scrollAmount,
            behavior: 'smooth',
        })
    }, [scrollAmount])

    const handleScrollRight = useCallback(() => {
        const el = scrollRef.current
        if (!el) return
        const isRtl = getComputedStyle(el).direction === 'rtl'
        el.scrollBy({
            left: isRtl ? -scrollAmount : scrollAmount,
            behavior: 'smooth',
        })
    }, [scrollAmount])

    const arrowBtnClass = clsx(
        'relative z-10 w-7 h-7 flex items-center justify-center',
        'rounded-full bg-white dark:bg-slate-800',
        'border border-slate-200/60 dark:border-slate-700/60',
        'text-slate-500 dark:text-slate-400',
        'hover:text-slate-700 dark:hover:text-slate-300',
        'hover:bg-slate-50 dark:hover:bg-slate-700',
        'shadow-xs transition-colors'
    )

    return (
        <div className={clsx('relative', className)}>
            {/* Left arrow + gradient */}
            {hasOverflow && canScrollLeft && (
                <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center">
                    <div className="absolute inset-y-0 left-0 w-8 bg-linear-to-r from-white dark:from-slate-800 to-transparent pointer-events-none" />
                    <button
                        onClick={handleScrollLeft}
                        onPointerDown={() => startHoldScroll('left')}
                        onPointerUp={stopHoldScroll}
                        onPointerLeave={stopHoldScroll}
                        aria-label={t(
                            'ui.scrollableTabBar.scrollLeft',
                            'Scroll left'
                        )}
                        className={clsx(arrowBtnClass, 'ml-0.5')}
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Scrollable tab container */}
            <div
                ref={scrollRef}
                className={clsx(
                    'flex gap-1 overflow-x-auto scrollbar-hide [&>*]:shrink-0',
                    hasOverflow && 'mx-9'
                )}
            >
                {children}
            </div>

            {/* Right arrow + gradient */}
            {hasOverflow && canScrollRight && (
                <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center">
                    <div className="absolute inset-y-0 right-0 w-8 bg-linear-to-l from-white dark:from-slate-800 to-transparent pointer-events-none" />
                    <button
                        onClick={handleScrollRight}
                        onPointerDown={() => startHoldScroll('right')}
                        onPointerUp={stopHoldScroll}
                        onPointerLeave={stopHoldScroll}
                        aria-label={t(
                            'ui.scrollableTabBar.scrollRight',
                            'Scroll right'
                        )}
                        className={clsx(arrowBtnClass, 'mr-0.5')}
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    )
}

export default ScrollableTabBar
