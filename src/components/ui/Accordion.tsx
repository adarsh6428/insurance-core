/**
 * Accordion - Generic collapsible section component
 * Supports single or multiple open panels with smooth animation.
 */
import React, { useState, useCallback } from 'react'
import { clsx } from 'clsx'
import { ChevronDown } from 'lucide-react'

interface AccordionItemProps {
    /** Unique key for this item */
    id: string
    /** Content rendered in the always-visible header */
    header: React.ReactNode
    /** Content rendered in the collapsible body */
    children: React.ReactNode
    /** Whether this item is currently open (controlled) */
    isOpen?: boolean
    /** Toggle callback (controlled) */
    onToggle?: () => void
    /** Extra classes on the outer wrapper */
    className?: string
    /** Extra classes on the header button */
    headerClassName?: string
    /** Extra classes on the body wrapper */
    bodyClassName?: string
}

export const AccordionItem: React.FC<AccordionItemProps> = ({
    id,
    header,
    children,
    isOpen = false,
    onToggle,
    className,
    headerClassName,
    bodyClassName,
}) => (
    <div className={className}>
        <button
            type="button"
            onClick={onToggle}
            className={clsx(
                'w-full flex items-center justify-between gap-2 text-left cursor-pointer',
                headerClassName
            )}
            aria-expanded={isOpen}
            aria-controls={`accordion-body-${id}`}
        >
            <div className="flex-1 min-w-0">{header}</div>
            <ChevronDown
                className={clsx(
                    'w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200',
                    isOpen && 'rotate-180'
                )}
            />
        </button>
        <div
            id={`accordion-body-${id}`}
            className={clsx(
                'grid transition-[grid-template-rows] duration-200',
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
            )}
            aria-hidden={!isOpen}
        >
            <div className="overflow-hidden">
                <div className={bodyClassName}>{children}</div>
            </div>
        </div>
    </div>
)

interface AccordionProps {
    /** IDs of items open by default */
    defaultOpen?: string[]
    /** Allow multiple items open at once (default true) */
    multiple?: boolean
    /** Render function receiving open state helpers */
    children: (helpers: {
        isOpen: (id: string) => boolean
        toggle: (id: string) => void
    }) => React.ReactNode
    /** Extra classes on the wrapper */
    className?: string
}

export const Accordion: React.FC<AccordionProps> = ({
    defaultOpen = [],
    multiple = true,
    children,
    className,
}) => {
    const [openIds, setOpenIds] = useState<Set<string>>(new Set(defaultOpen))

    const toggle = useCallback(
        (id: string) => {
            setOpenIds((prev) => {
                const next = new Set(prev)
                if (next.has(id)) {
                    next.delete(id)
                } else {
                    if (!multiple) next.clear()
                    next.add(id)
                }
                return next
            })
        },
        [multiple]
    )

    const isOpen = useCallback((id: string) => openIds.has(id), [openIds])

    return <div className={className}>{children({ isOpen, toggle })}</div>
}
