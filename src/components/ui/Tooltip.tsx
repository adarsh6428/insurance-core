/**
 * Tooltip Component - Refined Fintech Aesthetic
 *
 * A premium tooltip with proper measurement-first positioning.
 * No hacks - measures invisibly, then animates into view.
 */

import React, { useState, useRef, useEffect, useCallback, useId } from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right'
type TooltipVariant = 'default' | 'primary' | 'secondary' | 'info'

interface TooltipProps {
    /** Tooltip content - can be string or React node */
    content: React.ReactNode
    /** Trigger element */
    children: React.ReactNode
    /** Position relative to trigger */
    position?: TooltipPosition
    /** Show delay in ms */
    delay?: number
    /** Hide delay in ms */
    hideDelay?: number
    /** Show arrow pointing to trigger */
    arrow?: boolean
    /** Visual variant */
    variant?: TooltipVariant
    /** Additional class for trigger wrapper */
    className?: string
    /** Disable tooltip */
    disabled?: boolean
    /** Max width of tooltip */
    maxWidth?: number
}

const ARROW_SIZE = 6
const TOOLTIP_GAP = 8

// Tooltip state machine: closed -> measuring -> open -> closed
type TooltipState = 'closed' | 'measuring' | 'open'

const VARIANT_STYLES: Record<TooltipVariant, string> = {
    default:
        'bg-slate-800 text-white dark:bg-slate-900 dark:text-slate-100 shadow-lg shadow-slate-900/20 dark:shadow-black/40',
    primary:
        'bg-primary-600 text-white dark:bg-primary-700 shadow-lg shadow-primary-900-30',
    secondary:
        'bg-secondary-600 text-white dark:bg-secondary-700 dark:text-slate-900 shadow-lg shadow-secondary-900-30',
    info: 'bg-primary-50 text-primary-900 border border-primary-200 dark:bg-primary-950 dark:text-primary-100 dark:border-primary-800 shadow-lg shadow-primary-900/10',
}

const ARROW_BASE_STYLES: Record<TooltipPosition, string> = {
    top: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-[5px] border-l-transparent border-r-transparent border-b-0',
    bottom: 'top-0 left-1/2 -translate-x-1/2 -translate-y-[5px] border-l-transparent border-r-transparent border-t-0',
    left: 'right-0 top-1/2 -translate-y-1/2 translate-x-[5px] border-t-transparent border-b-transparent border-r-0',
    right: 'left-0 top-1/2 -translate-y-1/2 -translate-x-[5px] border-t-transparent border-b-transparent border-l-0',
}

const ARROW_COLOR_STYLES: Record<
    TooltipVariant,
    Record<TooltipPosition, string>
> = {
    default: {
        top: 'border-t-slate-800 dark:border-t-slate-900',
        bottom: 'border-b-slate-800 dark:border-b-slate-900',
        left: 'border-l-slate-800 dark:border-l-slate-900',
        right: 'border-r-slate-800 dark:border-r-slate-900',
    },
    primary: {
        top: 'border-t-primary-600 dark:border-t-primary-700',
        bottom: 'border-b-primary-600 dark:border-b-primary-700',
        left: 'border-l-primary-600 dark:border-l-primary-700',
        right: 'border-r-primary-600 dark:border-r-primary-700',
    },
    secondary: {
        top: 'border-t-secondary-600 dark:border-t-secondary-700',
        bottom: 'border-b-secondary-600 dark:border-b-secondary-700',
        left: 'border-l-secondary-600 dark:border-l-secondary-700',
        right: 'border-r-secondary-600 dark:border-r-secondary-700',
    },
    info: {
        top: 'border-t-primary-200 dark:border-t-primary-800',
        bottom: 'border-b-primary-200 dark:border-b-primary-800',
        left: 'border-l-primary-200 dark:border-l-primary-800',
        right: 'border-r-primary-200 dark:border-r-primary-800',
    },
}

const TRANSFORM_ORIGINS: Record<TooltipPosition, string> = {
    top: 'origin-bottom',
    bottom: 'origin-top',
    left: 'origin-right',
    right: 'origin-left',
}

export const Tooltip: React.FC<TooltipProps> = ({
    content,
    children,
    position = 'top',
    delay = 400,
    hideDelay = 0,
    arrow = true,
    variant = 'default',
    className,
    disabled = false,
    maxWidth = 280,
}) => {
    const [state, setState] = useState<TooltipState>('closed')
    const [coords, setCoords] = useState<{ x: number; y: number } | null>(null)
    const [finalPosition, setFinalPosition] =
        useState<TooltipPosition>(position)

    const triggerRef = useRef<HTMLDivElement>(null)
    const tooltipRef = useRef<HTMLDivElement>(null)
    const showTimeoutRef = useRef<ReturnType<typeof setTimeout>>()
    const hideTimeoutRef = useRef<ReturnType<typeof setTimeout>>()

    const tooltipId = useId()

    // Calculate position based on trigger and tooltip dimensions
    const calculatePosition = useCallback(() => {
        const trigger = triggerRef.current
        const tooltip = tooltipRef.current
        if (!trigger || !tooltip) return null

        const triggerRect = trigger.getBoundingClientRect()
        const tooltipRect = tooltip.getBoundingClientRect()
        const offset = arrow ? TOOLTIP_GAP + ARROW_SIZE : TOOLTIP_GAP
        const viewport = {
            width: window.innerWidth,
            height: window.innerHeight,
        }

        // Calculate all possible positions
        const positions: Record<
            TooltipPosition,
            { x: number; y: number; fits: boolean }
        > = {
            top: {
                x:
                    triggerRect.left +
                    (triggerRect.width - tooltipRect.width) / 2,
                y: triggerRect.top - tooltipRect.height - offset,
                fits: triggerRect.top - tooltipRect.height - offset > 8,
            },
            bottom: {
                x:
                    triggerRect.left +
                    (triggerRect.width - tooltipRect.width) / 2,
                y: triggerRect.bottom + offset,
                fits:
                    triggerRect.bottom + tooltipRect.height + offset <
                    viewport.height - 8,
            },
            left: {
                x: triggerRect.left - tooltipRect.width - offset,
                y:
                    triggerRect.top +
                    (triggerRect.height - tooltipRect.height) / 2,
                fits: triggerRect.left - tooltipRect.width - offset > 8,
            },
            right: {
                x: triggerRect.right + offset,
                y:
                    triggerRect.top +
                    (triggerRect.height - tooltipRect.height) / 2,
                fits:
                    triggerRect.right + tooltipRect.width + offset <
                    viewport.width - 8,
            },
        }

        // Use preferred position if it fits, otherwise find one that does
        let chosen = position
        if (!positions[position].fits) {
            const fallbackOrder: Record<TooltipPosition, TooltipPosition[]> = {
                top: ['bottom', 'left', 'right'],
                bottom: ['top', 'left', 'right'],
                left: ['right', 'top', 'bottom'],
                right: ['left', 'top', 'bottom'],
            }
            chosen =
                fallbackOrder[position].find((p) => positions[p].fits) ||
                position
        }

        // Clamp to viewport bounds
        let { x, y } = positions[chosen]
        x = Math.max(8, Math.min(x, viewport.width - tooltipRect.width - 8))
        y = Math.max(8, Math.min(y, viewport.height - tooltipRect.height - 8))

        return { x, y, position: chosen }
    }, [position, arrow])

    // Transition: measuring -> open (after position calculated)
    useEffect(() => {
        if (state === 'measuring') {
            // Use rAF to ensure tooltip is rendered and measurable
            const frameId = requestAnimationFrame(() => {
                const result = calculatePosition()
                if (result) {
                    setCoords({ x: result.x, y: result.y })
                    setFinalPosition(result.position)
                    setState('open')
                } else {
                    setState('closed')
                }
            })
            return () => cancelAnimationFrame(frameId)
        }
    }, [state, calculatePosition])

    // Check if trigger element is visible (not behind an overlay/backdrop)
    const isTriggerVisible = useCallback(() => {
        const trigger = triggerRef.current
        if (!trigger) return false
        const rect = trigger.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        const topElement = document.elementFromPoint(centerX, centerY)
        if (!topElement) return false
        return trigger.contains(topElement) || topElement.contains(trigger)
    }, [])

    // Show tooltip (with delay)
    const show = useCallback(() => {
        if (disabled || !content) return

        if (hideTimeoutRef.current) {
            clearTimeout(hideTimeoutRef.current)
            hideTimeoutRef.current = undefined
        }

        showTimeoutRef.current = setTimeout(() => {
            // Only show if trigger is not obscured by an overlay
            if (!isTriggerVisible()) return
            setState('measuring')
        }, delay)
    }, [delay, disabled, content, isTriggerVisible])

    // Hide tooltip (with delay)
    const hide = useCallback(() => {
        if (showTimeoutRef.current) {
            clearTimeout(showTimeoutRef.current)
            showTimeoutRef.current = undefined
        }

        if (hideDelay > 0) {
            hideTimeoutRef.current = setTimeout(() => {
                setState('closed')
                setCoords(null)
            }, hideDelay)
        } else {
            setState('closed')
            setCoords(null)
        }
    }, [hideDelay])

    // Cleanup
    useEffect(() => {
        return () => {
            if (showTimeoutRef.current) clearTimeout(showTimeoutRef.current)
            if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
        }
    }, [])

    // Keyboard support
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape' && state !== 'closed') {
                hide()
            }
        },
        [state, hide]
    )

    // Styles (static maps defined outside render — see module-level constants)

    if (!content) return <>{children}</>

    const renderTooltip = () => {
        // Measuring state: render invisibly to get dimensions
        if (state === 'measuring') {
            return (
                <div
                    ref={tooltipRef}
                    className="fixed z-[10001] px-2.5 py-1.5 rounded-lg text-[11px] font-body font-medium leading-tight pointer-events-none"
                    style={{
                        visibility: 'hidden',
                        top: 0,
                        left: 0,
                        maxWidth,
                    }}
                    aria-hidden="true"
                >
                    {content}
                </div>
            )
        }

        // Open state: render at calculated position with animation
        if (state === 'open' && coords) {
            return (
                <div
                    ref={tooltipRef}
                    id={tooltipId}
                    role="tooltip"
                    className={clsx(
                        'fixed z-[10001] pointer-events-none',
                        'px-2.5 py-1.5 rounded-lg',
                        'text-[11px] font-body font-medium leading-tight',
                        VARIANT_STYLES[variant],
                        TRANSFORM_ORIGINS[finalPosition],
                        'animate-tooltip-in'
                    )}
                    style={{
                        left: coords.x,
                        top: coords.y,
                        maxWidth,
                    }}
                >
                    {content}
                    {arrow && (
                        <span
                            className={clsx(
                                'absolute w-0 h-0 border-[6px]',
                                ARROW_BASE_STYLES[finalPosition],
                                ARROW_COLOR_STYLES[variant][finalPosition]
                            )}
                            aria-hidden="true"
                        />
                    )}
                </div>
            )
        }

        return null
    }

    return (
        <>
            <div
                ref={triggerRef}
                onMouseEnter={show}
                onMouseLeave={hide}
                onClick={hide}
                onFocus={show}
                onBlur={hide}
                onKeyDown={handleKeyDown}
                className={clsx('inline-flex', className)}
                aria-describedby={state === 'open' ? tooltipId : undefined}
            >
                {children}
            </div>
            {typeof document !== 'undefined' &&
                state !== 'closed' &&
                createPortal(renderTooltip(), document.body)}
        </>
    )
}

// Convenience wrapper for icon buttons
interface TooltipIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    tooltip: string
    tooltipPosition?: TooltipPosition
    icon: React.ReactNode
}

export const TooltipIconButton: React.FC<TooltipIconButtonProps> = ({
    tooltip,
    tooltipPosition = 'top',
    icon,
    className,
    ...props
}) => (
    <Tooltip content={tooltip} position={tooltipPosition}>
        <button
            type="button"
            className={clsx(
                'p-1.5 rounded-md transition-colors',
                'text-slate-500 hover:text-slate-700 hover:bg-slate-100',
                'dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700',
                'focus:outline-hidden focus:ring-2 focus:ring-primary-500-50',
                className
            )}
            {...props}
        >
            {icon}
        </button>
    </Tooltip>
)
