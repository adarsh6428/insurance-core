import React, { useState, useRef, useEffect } from 'react'
import { clsx } from 'clsx'
import { MoreHorizontal } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { Button, IconButton } from '@/components/ui/Button'

// ============================================================================
// Types
// ============================================================================

export interface IOverflowAction {
    key: string
    label: string
    icon: LucideIcon
    onClick: () => void
    disabled?: boolean
}

export interface IOverflowActionsMenuProps {
    actions: IOverflowAction[]
    tooltipLabel?: string
    /** Override the trigger icon (defaults to MoreHorizontal) */
    icon?: LucideIcon
}

// ============================================================================
// Component
// ============================================================================

export const OverflowActionsMenu: React.FC<IOverflowActionsMenuProps> =
    React.memo(
        ({
            actions,
            tooltipLabel = 'More actions',
            icon: TriggerIcon = MoreHorizontal,
        }) => {
            const [isOpen, setIsOpen] = useState(false)
            const menuRef = useRef<HTMLDivElement>(null)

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

                const handleEscape = (e: KeyboardEvent) => {
                    if (e.key === 'Escape') setIsOpen(false)
                }

                document.addEventListener('mousedown', handleClickOutside)
                document.addEventListener('keydown', handleEscape)
                return () => {
                    document.removeEventListener(
                        'mousedown',
                        handleClickOutside
                    )
                    document.removeEventListener('keydown', handleEscape)
                }
            }, [isOpen])

            return (
                <div className="relative" ref={menuRef}>
                    <Tooltip content={tooltipLabel}>
                        <IconButton
                            variant="ghost"
                            size="xs"
                            icon={<TriggerIcon className="w-4 h-4" />}
                            onClick={() => setIsOpen((p) => !p)}
                            aria-label={tooltipLabel}
                            className="w-8! h-8! rounded-lg! border! border-slate-200! dark:border-slate-600!"
                        />
                    </Tooltip>

                    {isOpen && (
                        <div
                            className={clsx(
                                'absolute top-full right-0 mt-1.5 z-50 min-w-[160px]',
                                'bg-white dark:bg-slate-800 rounded-lg shadow-lg',
                                'border border-slate-200 dark:border-slate-700 py-1 max-h-[70vh] overflow-y-auto'
                            )}
                        >
                            {actions.map((action) => {
                                const Icon = action.icon
                                return (
                                    <Button
                                        key={action.key}
                                        variant="ghost"
                                        size="xs"
                                        disabled={action.disabled}
                                        icon={
                                            <Icon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                                        }
                                        onClick={() => {
                                            action.onClick()
                                            setIsOpen(false)
                                        }}
                                        className={clsx(
                                            'w-full! justify-start! rounded-none! px-3! py-2! text-xs! font-medium!',
                                            action.disabled
                                                ? 'text-slate-400! dark:text-slate-600!'
                                                : 'text-slate-600! dark:text-slate-300! hover:bg-slate-50! dark:hover:bg-slate-700!'
                                        )}
                                    >
                                        {action.label}
                                    </Button>
                                )
                            })}
                        </div>
                    )}
                </div>
            )
        }
    )

OverflowActionsMenu.displayName = 'OverflowActionsMenu'
