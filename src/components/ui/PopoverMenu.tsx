import React, {
    useState,
    useRef,
    useEffect,
    useCallback,
    memo,
    cloneElement,
} from 'react'
import { createPortal } from 'react-dom'
import { clsx } from 'clsx'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'

// ============================================================================
// Types
// ============================================================================

export interface IPopoverMenuItem {
    key: string
    label: string
    description?: string
    icon?: LucideIcon
    onClick: () => void
    disabled?: boolean
    variant?: 'default' | 'danger'
}

type PopoverPlacement = 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start'

export interface IPopoverMenuProps {
    /** The trigger element — rendered as-is, receives onClick to toggle */
    trigger: React.ReactElement<{ onClick?: React.MouseEventHandler }>
    /** Menu items to display (ignored when children is provided) */
    items?: IPopoverMenuItem[]
    /** Optional title shown above items */
    title?: string
    /** Optional icon displayed before the title */
    titleIcon?: React.ReactNode
    /** Custom content — when provided, renders this instead of default item buttons */
    children?: React.ReactNode
    /** Placement relative to trigger (default: bottom-end) */
    placement?: PopoverPlacement
    /** Menu min-width in px (default: 180) */
    minWidth?: number
    /** Additional className for the menu panel */
    className?: string
}

// ============================================================================
// Helpers
// ============================================================================

function computePosition(
    rect: DOMRect,
    placement: PopoverPlacement,
    menuWidth: number
) {
    const gap = 6
    let top: number
    let left: number

    switch (placement) {
        case 'bottom-start':
            top = rect.bottom + gap
            left = rect.left
            break
        case 'top-end':
            top = rect.top - gap
            left = rect.right - menuWidth
            break
        case 'top-start':
            top = rect.top - gap
            left = rect.left
            break
        case 'bottom-end':
        default:
            top = rect.bottom + gap
            left = rect.right - menuWidth
            break
    }

    return { top, left }
}

// ============================================================================
// Component
// ============================================================================

export const PopoverMenu: React.FC<IPopoverMenuProps> = memo(
    ({
        trigger,
        items = [],
        title,
        titleIcon,
        children,
        placement = 'bottom-end',
        minWidth = 180,
        className,
    }) => {
        const [isOpen, setIsOpen] = useState(false)
        const triggerRef = useRef<HTMLDivElement>(null)
        const menuRef = useRef<HTMLDivElement>(null)
        const [pos, setPos] = useState({ top: 0, left: 0 })

        const updatePosition = useCallback(() => {
            if (!triggerRef.current) return
            const rect = triggerRef.current.getBoundingClientRect()
            setPos(computePosition(rect, placement, minWidth))
        }, [placement, minWidth])

        useEffect(() => {
            if (!isOpen) return
            updatePosition()

            const handleClickOutside = (e: MouseEvent) => {
                const target = e.target as Node
                if (
                    triggerRef.current?.contains(target) ||
                    menuRef.current?.contains(target)
                )
                    return
                setIsOpen(false)
            }

            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === 'Escape') setIsOpen(false)
            }

            document.addEventListener('mousedown', handleClickOutside)
            document.addEventListener('keydown', handleEscape)
            window.addEventListener('scroll', updatePosition, true)
            window.addEventListener('resize', updatePosition)
            return () => {
                document.removeEventListener('mousedown', handleClickOutside)
                document.removeEventListener('keydown', handleEscape)
                window.removeEventListener('scroll', updatePosition, true)
                window.removeEventListener('resize', updatePosition)
            }
        }, [isOpen, updatePosition])

        const clonedTrigger = cloneElement(trigger, {
            onClick: (e: React.MouseEvent) => {
                trigger.props.onClick?.(e)
                setIsOpen((p) => !p)
            },
        })

        return (
            <>
                <div ref={triggerRef} className="inline-flex">
                    {clonedTrigger}
                </div>

                {isOpen
                    ? createPortal(
                          <div
                              ref={menuRef}
                              style={{
                                  top: pos.top,
                                  left: pos.left,
                                  minWidth,
                              }}
                              className={clsx(
                                  'fixed z-9999',
                                  'bg-white dark:bg-slate-800',
                                  'rounded-xl shadow-xl',
                                  'border border-slate-200/80 dark:border-slate-700',
                                  'py-1.5 max-h-[70vh] overflow-y-auto',
                                  className
                              )}
                          >
                              {title ? (
                                  <div className="flex items-center gap-1.5 px-3 pt-1 pb-2 mb-1 border-b border-slate-100 dark:border-slate-700">
                                      {titleIcon ? (
                                          <span className="shrink-0 text-primary-500 dark:text-primary-400 [&>svg]:w-3 [&>svg]:h-3">
                                              {titleIcon}
                                          </span>
                                      ) : null}
                                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                          {title}
                                      </span>
                                  </div>
                              ) : null}
                              {children
                                  ? children
                                  : items.map((item) => {
                                        const Icon = item.icon
                                        const isDanger =
                                            item.variant === 'danger'
                                        return (
                                            <Button
                                                key={item.key}
                                                variant="ghost"
                                                size="xs"
                                                disabled={item.disabled}
                                                onClick={() => {
                                                    item.onClick()
                                                    setIsOpen(false)
                                                }}
                                                aria-label={item.label}
                                                className={clsx(
                                                    'w-full! justify-start! rounded-none! px-3! py-2! h-auto!',
                                                    item.disabled
                                                        ? 'opacity-40! cursor-not-allowed!'
                                                        : isDanger
                                                          ? 'hover:bg-rose-50! dark:hover:bg-rose-950/30!'
                                                          : 'hover:bg-slate-50! dark:hover:bg-slate-700/60!'
                                                )}
                                            >
                                                <div className="flex items-center gap-2.5 w-full">
                                                    {Icon ? (
                                                        <span
                                                            className={clsx(
                                                                'shrink-0 w-7 h-7 rounded-lg flex items-center justify-center',
                                                                isDanger
                                                                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400'
                                                                    : 'bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400'
                                                            )}
                                                        >
                                                            <Icon className="w-3.5 h-3.5" />
                                                        </span>
                                                    ) : null}
                                                    <div className="flex flex-col min-w-0">
                                                        <span
                                                            className={clsx(
                                                                'text-xs font-medium leading-tight',
                                                                isDanger
                                                                    ? 'text-rose-600! dark:text-rose-400!'
                                                                    : 'text-slate-700! dark:text-slate-200!'
                                                            )}
                                                        >
                                                            {item.label}
                                                        </span>
                                                        {item.description ? (
                                                            <span className="text-xs text-slate-400 dark:text-slate-500 leading-tight mt-0.5">
                                                                {
                                                                    item.description
                                                                }
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </Button>
                                        )
                                    })}
                          </div>,
                          document.body
                      )
                    : null}
            </>
        )
    }
)

PopoverMenu.displayName = 'PopoverMenu'
