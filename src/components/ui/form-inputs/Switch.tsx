/**
 * Switch - Toggle switch component (distinct from checkbox)
 * Used for boolean on/off settings
 */
import React from 'react'
import { clsx } from 'clsx'

type SwitchSize = 'sm' | 'md' | 'lg'

interface SwitchProps {
    /** Controlled checked state */
    checked?: boolean
    /** Default checked state for uncontrolled usage */
    defaultChecked?: boolean
    /** Change handler */
    onChange?: (checked: boolean) => void
    /** Label text */
    label?: string
    /** Description text below label */
    description?: string
    /** Size variant */
    size?: SwitchSize
    /** Disabled state */
    disabled?: boolean
    /** Name attribute for forms */
    name?: string
    /** ID for accessibility */
    id?: string
    /** Additional className for wrapper */
    className?: string
    /** Label position */
    labelPosition?: 'left' | 'right'
}

const sizeStyles: Record<
    SwitchSize,
    {
        track: string
        thumb: string
        translate: string
        label: string
        description: string
    }
> = {
    sm: {
        track: 'w-8 h-4',
        thumb: 'w-3 h-3',
        translate: 'translate-x-4',
        label: 'text-sm',
        description: 'text-xs',
    },
    md: {
        track: 'w-11 h-6',
        thumb: 'w-5 h-5',
        translate: 'translate-x-5',
        label: 'text-sm',
        description: 'text-xs',
    },
    lg: {
        track: 'w-14 h-7',
        thumb: 'w-6 h-6',
        translate: 'translate-x-7',
        label: 'text-base',
        description: 'text-sm',
    },
}

/**
 * Switch - Toggle switch for boolean settings
 *
 * @example
 * // Basic usage
 * <Switch checked={enabled} onChange={setEnabled} label="Enable notifications" />
 *
 * // With description
 * <Switch
 *   checked={darkMode}
 *   onChange={setDarkMode}
 *   label="Dark Mode"
 *   description="Use dark theme across the application"
 * />
 *
 * // Different sizes
 * <Switch size="sm" label="Compact" />
 * <Switch size="lg" label="Large toggle" />
 */
export const Switch: React.FC<SwitchProps> = ({
    checked,
    defaultChecked = false,
    onChange,
    label,
    description,
    size = 'md',
    disabled = false,
    name,
    id,
    className,
    labelPosition = 'right',
}) => {
    const [internalChecked, setInternalChecked] = React.useState(defaultChecked)
    const isControlled = checked !== undefined
    const isChecked = isControlled ? checked : internalChecked

    const switchId =
        id ||
        (label
            ? `switch-${label.toLowerCase().replace(/\s+/g, '-')}`
            : undefined)
    const currentSize = sizeStyles[size]

    const handleChange = () => {
        if (disabled) return

        const newValue = !isChecked
        if (!isControlled) {
            setInternalChecked(newValue)
        }
        onChange?.(newValue)
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            handleChange()
        }
    }

    const switchElement = (
        <button
            type="button"
            role="switch"
            id={switchId}
            name={name}
            aria-checked={isChecked}
            aria-label={!label ? 'Toggle' : undefined}
            disabled={disabled}
            onClick={handleChange}
            onKeyDown={handleKeyDown}
            className={clsx(
                'relative inline-flex shrink-0 cursor-pointer rounded-full border-2 border-transparent',
                'transition-colors duration-200 ease-in-out',
                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
                'dark:focus-visible:ring-offset-slate-900',
                currentSize.track,
                isChecked
                    ? 'bg-primary-600 dark:bg-primary-500'
                    : 'bg-slate-200 dark:bg-slate-600',
                disabled && 'opacity-50 cursor-not-allowed'
            )}
        >
            <span
                aria-hidden="true"
                className={clsx(
                    'pointer-events-none inline-block rounded-full bg-white shadow-lg ring-0',
                    'transform transition duration-200 ease-in-out',
                    currentSize.thumb,
                    isChecked ? currentSize.translate : 'translate-x-0'
                )}
            />
        </button>
    )

    const labelElement = label && (
        <div
            className={clsx(
                'flex flex-col',
                labelPosition === 'left' ? 'mr-3 text-right' : 'ml-3'
            )}
        >
            <label
                htmlFor={switchId}
                className={clsx(
                    'font-medium text-slate-700 dark:text-slate-300',
                    currentSize.label,
                    disabled && 'opacity-50',
                    !disabled && 'cursor-pointer'
                )}
            >
                {label}
            </label>
            {description && (
                <span
                    className={clsx(
                        'text-slate-500 dark:text-slate-400 mt-0.5',
                        currentSize.description,
                        disabled && 'opacity-50'
                    )}
                >
                    {description}
                </span>
            )}
        </div>
    )

    return (
        <div className={clsx('inline-flex items-start', className)}>
            {labelPosition === 'left' && labelElement}
            {switchElement}
            {labelPosition === 'right' && labelElement}
        </div>
    )
}

Switch.displayName = 'Switch'

export default Switch
