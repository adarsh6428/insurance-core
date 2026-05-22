/**
 * InputGroup - Combines inputs with addons (prefix/suffix text or buttons)
 * Industry standard pattern for currency prefixes, URL prefixes, button suffixes
 */
import React from 'react'
import { clsx } from 'clsx'

type InputGroupSize = 'sm' | 'md' | 'lg'

interface InputGroupProps {
    children: React.ReactNode
    /** Size variant */
    size?: InputGroupSize
    /** Additional className */
    className?: string
}

interface InputAddonProps {
    children: React.ReactNode
    /** Position - automatically set by InputGroup */
    position?: 'left' | 'right'
    /** Size variant - inherited from InputGroup */
    size?: InputGroupSize
    /** Clickable addon (renders as button) */
    onClick?: () => void
    /** Additional className */
    className?: string
}

const sizeStyles: Record<InputGroupSize, { addon: string; text: string }> = {
    sm: {
        addon: 'px-2.5 py-1.5',
        text: 'text-xs',
    },
    md: {
        addon: 'px-3 py-2',
        text: 'text-sm',
    },
    lg: {
        addon: 'px-4 py-2.5',
        text: 'text-sm',
    },
}

/**
 * InputAddon - Prefix or suffix addon for InputGroup
 */
export const InputAddon: React.FC<InputAddonProps> = ({
    children,
    position = 'left',
    size = 'md',
    onClick,
    className,
}) => {
    const currentSize = sizeStyles[size]

    const baseStyles = clsx(
        'inline-flex items-center justify-center',
        'border border-slate-200 dark:border-slate-600',
        'bg-slate-50 dark:bg-slate-700',
        'text-slate-600 dark:text-slate-400',
        'font-medium whitespace-nowrap',
        currentSize.addon,
        currentSize.text,
        position === 'left'
            ? 'rounded-l-lg border-r-0'
            : 'rounded-r-lg border-l-0'
    )

    if (onClick) {
        return (
            <button
                type="button"
                onClick={onClick}
                className={clsx(
                    baseStyles,
                    'hover:bg-slate-100 dark:hover:bg-slate-600',
                    'hover:text-slate-700 dark:hover:text-slate-300',
                    'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-1',
                    'transition-colors',
                    className
                )}
            >
                {children}
            </button>
        )
    }

    return <span className={clsx(baseStyles, className)}>{children}</span>
}

/**
 * InputGroup - Container for input with addons
 *
 * @example
 * // URL prefix
 * <InputGroup>
 *   <InputAddon>https://</InputAddon>
 *   <Input placeholder="example.com" />
 * </InputGroup>
 *
 * // Currency suffix
 * <InputGroup>
 *   <Input placeholder="Amount" />
 *   <InputAddon>INR</InputAddon>
 * </InputGroup>
 *
 * // Button addon
 * <InputGroup>
 *   <Input placeholder="Search..." />
 *   <InputAddon onClick={handleSearch}>
 *     <Search className="w-4 h-4" />
 *   </InputAddon>
 * </InputGroup>
 */
export const InputGroup: React.FC<InputGroupProps> = ({
    children,
    size = 'md',
    className,
}) => {
    // Process children to add position and size props to addons
    // and adjust input border radius
    const processedChildren = React.Children.map(children, (child, index) => {
        if (!React.isValidElement(child)) return child

        const isFirst = index === 0
        const isLast = index === React.Children.count(children) - 1
        const childType =
            (child.type as React.FC & { displayName?: string })?.displayName ||
            (child.type as React.FC)?.name

        // Check if it's an InputAddon
        if (childType === 'InputAddon' || child.type === InputAddon) {
            return React.cloneElement(
                child as React.ReactElement<InputAddonProps>,
                {
                    position: isFirst ? 'left' : 'right',
                    size,
                }
            )
        }

        // For Input or other form elements, adjust border radius
        const inputClassName = clsx(
            (child.props as { className?: string }).className,
            !isFirst && !isLast && 'rounded-none',
            isFirst && !isLast && 'rounded-r-none',
            !isFirst && isLast && 'rounded-l-none'
        )

        return React.cloneElement(child as React.ReactElement, {
            className: inputClassName,
        })
    })

    return <div className={clsx('flex', className)}>{processedChildren}</div>
}

InputAddon.displayName = 'InputAddon'
InputGroup.displayName = 'InputGroup'

export default InputGroup
