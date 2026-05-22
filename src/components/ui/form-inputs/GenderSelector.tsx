/**
 * GenderSelector - Premium segmented control for gender selection
 *
 * Design: Refined fintech aesthetic with smooth sliding indicator
 * Matches Input field height for perfect grid alignment
 */
import React, { useRef, useState, useEffect } from 'react'
import { clsx } from 'clsx'

// Minimalist gender icons - clean geometric style
const MaleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <circle cx="10" cy="14" r="5" />
        <path d="M19 5l-5.4 5.4" />
        <path d="M15 5h4v4" />
    </svg>
)

const FemaleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <circle cx="12" cy="8" r="5" />
        <path d="M12 13v8" />
        <path d="M9 18h6" />
    </svg>
)

const OtherIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <circle cx="10" cy="10" r="4" />
        <circle cx="14" cy="14" r="4" />
    </svg>
)

export interface GenderOption {
    value: string
    label: string
}

export interface GenderSelectorProps {
    /** Current selected value */
    value: string
    /** Change handler */
    onChange: (value: string) => void
    /** Available options from API */
    options?: GenderOption[]
    /** Field label */
    label?: string
    /** Show required indicator */
    required?: boolean
    /** Show tooltip icon - deprecated, kept for backwards compatibility */
    showTooltip?: boolean
    /** Tooltip text - deprecated */
    tooltipText?: string
    /** Disabled state */
    disabled?: boolean
    /** Error state */
    error?: boolean
    /** Read-only mode */
    readOnly?: boolean
}

// Default gender options if not provided from API
const DEFAULT_OPTIONS: GenderOption[] = [
    { value: 'M', label: 'Male' },
    { value: 'F', label: 'Female' },
]

// Map values to icons with smart detection
const getGenderIcon = (
    value: string,
    label: string
): React.FC<{ className?: string }> => {
    const v = value.toUpperCase()
    const l = label.toLowerCase()

    // Male detection
    if (
        v === 'M' ||
        v === 'MALE' ||
        (l.includes('male') && !l.includes('female'))
    ) {
        return MaleIcon
    }
    // Female detection
    if (v === 'F' || v === 'FEMALE' || l.includes('female')) {
        return FemaleIcon
    }
    // Transgender/Other/Non-binary
    return OtherIcon
}

export const GenderSelector: React.FC<GenderSelectorProps> = ({
    value,
    onChange,
    options = DEFAULT_OPTIONS,
    label,
    required = false,
    disabled = false,
    error = false,
    readOnly = false,
}) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 })
    const [isInitialized, setIsInitialized] = useState(false)

    // Calculate sliding indicator position
    // Dep: value + options.length (NOT the options array reference — that causes infinite loops
    // when callers pass a new array with the same content on every render)
    const optionsLength = options.length
    useEffect(() => {
        if (!containerRef.current || !value) {
            setIsInitialized(false)
            return
        }

        const selectedIndex = options.findIndex((opt) => opt.value === value)
        if (selectedIndex === -1) {
            setIsInitialized(false)
            return
        }

        const buttons = containerRef.current.querySelectorAll(
            '[data-gender-option]'
        )
        const selectedButton = buttons[selectedIndex] as HTMLElement

        if (selectedButton) {
            const containerRect = containerRef.current.getBoundingClientRect()
            const buttonRect = selectedButton.getBoundingClientRect()

            setIndicatorStyle({
                left: buttonRect.left - containerRect.left,
                width: buttonRect.width,
            })
            setIsInitialized(true)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value, optionsLength])

    const handleSelect = (optionValue: string) => {
        if (disabled || readOnly) return
        onChange(optionValue)
    }

    return (
        <div className="w-full @container">
            {/* Label - matches Input component style */}
            {label && (
                <label
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    style={{ fontFamily: 'var(--font-body)' }}
                >
                    {label}
                    {required && (
                        <span className="text-rose-500 ml-0.5">*</span>
                    )}
                </label>
            )}

            {/* Segmented Control Container */}
            <div
                ref={containerRef}
                className={clsx(
                    'relative flex items-center',
                    'h-[42px] p-1',
                    'bg-slate-100/80 dark:bg-slate-800/80',
                    'backdrop-blur-xs',
                    'border rounded-xl',
                    error
                        ? 'border-rose-300 dark:border-rose-700'
                        : 'border-slate-200/60 dark:border-slate-700/60',
                    disabled && 'opacity-50 cursor-not-allowed',
                    'transition-colors duration-200'
                )}
            >
                {/* Sliding Indicator */}
                {isInitialized && (
                    <div
                        className={clsx(
                            'absolute top-1 bottom-1 rounded-lg',
                            'bg-white dark:bg-slate-700',
                            'shadow-xs',
                            'border border-slate-200/80 dark:border-slate-600/80',
                            'transition-all duration-300 ease-out'
                        )}
                        style={{
                            left: indicatorStyle.left,
                            width: indicatorStyle.width,
                            transform: 'translateZ(0)', // GPU acceleration
                        }}
                    />
                )}

                {/* Option Buttons */}
                {options.map((option) => {
                    const isSelected = value === option.value
                    const Icon = getGenderIcon(option.value, option.label)

                    return (
                        <button
                            key={option.value}
                            type="button"
                            data-gender-option
                            onClick={() => handleSelect(option.value)}
                            disabled={disabled}
                            className={clsx(
                                'relative z-10 flex-1 min-w-0',
                                'flex items-center justify-center gap-1',
                                'h-full px-1.5',
                                'rounded-lg',
                                'text-sm font-medium',
                                'transition-colors duration-200',
                                'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
                                'whitespace-nowrap',
                                'select-none',
                                isSelected
                                    ? 'text-primary-700 dark:text-primary-300'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300',
                                disabled && 'cursor-not-allowed',
                                readOnly && 'cursor-default'
                            )}
                            style={{ fontFamily: 'var(--font-body)' }}
                        >
                            <Icon
                                className={clsx(
                                    'w-4 h-4 shrink-0',
                                    'transition-colors duration-200',
                                    isSelected
                                        ? 'text-primary-600 dark:text-primary-400'
                                        : 'text-slate-400 dark:text-slate-500'
                                )}
                            />
                            <span className="hidden @[200px]:inline truncate">
                                {option.label}
                            </span>
                        </button>
                    )
                })}
            </div>

            {/* Error indicator */}
            {error && (
                <p
                    className="mt-1 text-xs text-rose-600 dark:text-rose-400"
                    style={{ fontFamily: 'var(--font-body)' }}
                >
                    Please select an option
                </p>
            )}
        </div>
    )
}

export default GenderSelector
