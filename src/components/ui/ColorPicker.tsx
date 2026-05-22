/**
 * ColorPicker Component
 *
 * A premium color picker for theme customization with:
 * - Native color input with custom styling
 * - Hex input with validation
 * - Preset color swatches
 * - Live shade preview (50-900 palette)
 */

import React, { useRef, useState, useMemo, useCallback } from 'react'
import { Pipette, Check, AlertCircle } from 'lucide-react'
import { clsx } from 'clsx'
import {
    isValidHex,
    normalizeHex,
    generateColorShades,
    getContrastColor,
    type ColorShades,
} from '@/utils/colorUtils'
import { useTranslation } from '@/context/LanguageContext'

export interface ColorPickerProps {
    /** Field label */
    label: string
    /** Current hex color value */
    value: string
    /** Callback when color changes */
    onChange: (color: string) => void
    /** Optional preset colors for quick selection */
    presetColors?: string[]
    /** Validation error message */
    error?: string
    /** Additional CSS classes */
    className?: string
    /** Unique ID for accessibility */
    id?: string
}

const SHADE_KEYS: (keyof ColorShades)[] = [
    50, 100, 200, 300, 400, 500, 600, 700, 800, 900,
]

export const ColorPicker: React.FC<ColorPickerProps> = ({
    label,
    value,
    onChange,
    presetColors,
    error,
    className,
    id,
}) => {
    const { t } = useTranslation()
    const colorInputRef = useRef<HTMLInputElement>(null)
    const [hexInput, setHexInput] = useState(value)
    const [isFocused, setIsFocused] = useState(false)

    // Generate shades from current value
    const shades = useMemo(() => {
        if (isValidHex(value)) {
            return generateColorShades(value)
        }
        return generateColorShades('#3b82f6') // Fallback blue
    }, [value])

    // Normalized display value
    const normalizedValue = useMemo(() => {
        if (isValidHex(value)) {
            return normalizeHex(value)
        }
        return '#3b82f6'
    }, [value])

    // Contrast color for text on the color swatch
    const contrastColor = useMemo(
        () => getContrastColor(normalizedValue),
        [normalizedValue]
    )

    // Handle native color picker change
    const handleColorInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const newColor = e.target.value
            setHexInput(newColor)
            onChange(newColor)
        },
        [onChange]
    )

    // Handle hex input change
    const handleHexInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            let inputValue = e.target.value

            // Auto-add # prefix if user types without it
            if (inputValue && !inputValue.startsWith('#')) {
                inputValue = '#' + inputValue
            }

            setHexInput(inputValue)

            // Only update parent if valid
            if (isValidHex(inputValue)) {
                onChange(normalizeHex(inputValue))
            }
        },
        [onChange]
    )

    // Handle hex input blur - validate and normalize
    const handleHexInputBlur = useCallback(() => {
        setIsFocused(false)
        if (isValidHex(hexInput)) {
            const normalized = normalizeHex(hexInput)
            setHexInput(normalized)
            onChange(normalized)
        } else {
            // Reset to current valid value
            setHexInput(normalizedValue)
        }
    }, [hexInput, normalizedValue, onChange])

    // Handle preset color selection
    const handlePresetSelect = useCallback(
        (color: string) => {
            const normalized = normalizeHex(color)
            setHexInput(normalized)
            onChange(normalized)
        },
        [onChange]
    )

    // Open native color picker
    const openColorPicker = useCallback(() => {
        colorInputRef.current?.click()
    }, [])

    const inputId =
        id || `color-picker-${label.toLowerCase().replace(/\s+/g, '-')}`

    return (
        <div className={clsx('space-y-3', className)}>
            {/* Label */}
            <label
                htmlFor={inputId}
                className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
            >
                {label}
            </label>

            {/* Main Controls Row */}
            <div className="flex items-center gap-3">
                {/* Color Trigger Button */}
                <button
                    type="button"
                    onClick={openColorPicker}
                    className={clsx(
                        'relative shrink-0 w-12 h-12 rounded-xl',
                        'border-2 border-slate-200 dark:border-slate-600',
                        'shadow-xs hover:shadow-md',
                        'transition-all duration-200 ease-out',
                        'hover:scale-105 active:scale-95',
                        'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                        'dark:focus:ring-offset-slate-800',
                        'overflow-hidden group'
                    )}
                    style={{ backgroundColor: normalizedValue }}
                    aria-label={t('ui.colorPicker.selectColor', 'Select color')}
                >
                    {/* Hover overlay with pipette icon */}
                    <span
                        className={clsx(
                            'absolute inset-0 flex items-center justify-center',
                            'bg-black/0 group-hover:bg-black/20',
                            'transition-colors duration-200'
                        )}
                    >
                        <Pipette
                            className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                            style={{ color: contrastColor }}
                        />
                    </span>

                    {/* Hidden native color input */}
                    <input
                        ref={colorInputRef}
                        type="color"
                        value={normalizedValue}
                        onChange={handleColorInputChange}
                        className="sr-only"
                        tabIndex={-1}
                        aria-hidden="true"
                    />
                </button>

                {/* Hex Input */}
                <div className="flex-1 relative">
                    <input
                        id={inputId}
                        type="text"
                        value={hexInput}
                        onChange={handleHexInputChange}
                        onFocus={() => setIsFocused(true)}
                        onBlur={handleHexInputBlur}
                        placeholder="#000000"
                        maxLength={7}
                        className={clsx(
                            'w-full px-4 py-2.5 rounded-xl',
                            'bg-white dark:bg-slate-800',
                            'border-2 transition-all duration-200',
                            'text-sm font-mono font-medium',
                            'text-slate-800 dark:text-slate-200',
                            'placeholder:text-slate-400 dark:placeholder:text-slate-500',
                            'focus:outline-hidden',
                            error
                                ? 'border-red-300 dark:border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                                : isFocused
                                  ? 'border-primary-500 ring-2 ring-primary-500-20'
                                  : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
                        )}
                        aria-invalid={!!error}
                        aria-describedby={
                            error ? `${inputId}-error` : undefined
                        }
                    />

                    {/* Validation indicator */}
                    {hexInput && !isFocused && (
                        <span
                            className={clsx(
                                'absolute right-3 top-1/2 -translate-y-1/2',
                                'transition-all duration-200'
                            )}
                        >
                            {isValidHex(hexInput) ? (
                                <Check className="w-4 h-4 text-emerald-500" />
                            ) : (
                                <AlertCircle className="w-4 h-4 text-red-500" />
                            )}
                        </span>
                    )}
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <p
                    id={`${inputId}-error`}
                    className="flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400"
                >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {error}
                </p>
            )}

            {/* Preset Colors */}
            {presetColors && presetColors.length > 0 && (
                <div className="space-y-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Presets
                    </span>
                    <div
                        className="flex flex-wrap gap-2"
                        role="listbox"
                        aria-label={t(
                            'ui.colorPicker.presetColors',
                            'Preset colors'
                        )}
                    >
                        {presetColors.map((color) => {
                            const normalized = normalizeHex(color)
                            const isSelected = normalized === normalizedValue
                            const contrast = getContrastColor(normalized)

                            return (
                                <button
                                    key={color}
                                    type="button"
                                    onClick={() => handlePresetSelect(color)}
                                    role="option"
                                    aria-selected={isSelected}
                                    className={clsx(
                                        'relative w-8 h-8 rounded-lg',
                                        'border-2 transition-all duration-200',
                                        'hover:scale-110 active:scale-95',
                                        'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                                        'dark:focus:ring-offset-slate-800',
                                        isSelected
                                            ? 'border-slate-800 dark:border-white shadow-md'
                                            : 'border-transparent hover:border-slate-300 dark:hover:border-slate-500'
                                    )}
                                    style={{ backgroundColor: normalized }}
                                    aria-label={t(
                                        'ui.colorPicker.colorOption',
                                        `Color ${normalized}`
                                    )}
                                >
                                    {isSelected && (
                                        <Check
                                            className="absolute inset-0 m-auto w-4 h-4"
                                            style={{ color: contrast }}
                                        />
                                    )}
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Shade Preview Strip */}
            <div className="space-y-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Generated Palette
                </span>
                <div
                    className={clsx(
                        'flex rounded-xl overflow-hidden',
                        'border border-slate-200 dark:border-slate-700',
                        'shadow-inner'
                    )}
                    role="img"
                    aria-label={t(
                        'ui.colorPicker.generatedShades',
                        'Generated color shades from 50 to 900'
                    )}
                >
                    {SHADE_KEYS.map((shade, index) => {
                        const shadeColor = shades[shade]
                        const isFirst = index === 0
                        const isLast = index === SHADE_KEYS.length - 1

                        return (
                            <div
                                key={shade}
                                className={clsx(
                                    'flex-1 h-10 flex items-center justify-center',
                                    'transition-all duration-300',
                                    'hover:flex-[1.5] group cursor-default',
                                    isFirst && 'rounded-l-[10px]',
                                    isLast && 'rounded-r-[10px]'
                                )}
                                style={{ backgroundColor: shadeColor }}
                                title={`${shade}: ${shadeColor}`}
                            >
                                <span
                                    className={clsx(
                                        'text-[10px] font-bold opacity-0 group-hover:opacity-100',
                                        'transition-opacity duration-200',
                                        'select-none'
                                    )}
                                    style={{
                                        color: getContrastColor(shadeColor),
                                    }}
                                >
                                    {shade}
                                </span>
                            </div>
                        )
                    })}
                </div>

                {/* Shade value display on hover - now shows the base 500 value */}
                <div className="flex justify-between px-1">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        50
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        Base: {shades[500]}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        900
                    </span>
                </div>
            </div>
        </div>
    )
}

ColorPicker.displayName = 'ColorPicker'

export default ColorPicker
