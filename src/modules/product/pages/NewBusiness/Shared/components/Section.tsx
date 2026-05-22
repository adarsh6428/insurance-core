/**
 * Section - Reusable section wrapper for wizard steps
 * Optimized with React.memo to prevent unnecessary re-renders
 *
 * Design: Premium fintech aesthetic with subtle gradients and refined borders
 * Dark Mode: Full support via dark: variants
 * Theme: Uses primary/secondary CSS variables for brand consistency
 */
import { clsx } from 'clsx'
import React, { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/Button'

/** Theme color variants (kept for backward-compat type exports) */
export type SectionTheme =
    | 'primary'
    | 'blue'
    | 'emerald'
    | 'amber'
    | 'violet'
    | 'rose'
    | 'indigo'
    | 'teal'

interface SectionProps {
    title: string
    subtitle?: string
    icon?: React.ReactNode
    iconColor?: string
    children: React.ReactNode
    className?: string
    variant?: 'default' | 'elevated' | 'bordered'
    /** Optional action element rendered on the right side of the header */
    action?: React.ReactNode
    /** Make the section collapsible as an accordion */
    collapsible?: boolean
    /** Initial collapsed state (default: false = expanded) */
    defaultCollapsed?: boolean
    /** @deprecated No visual effect — kept for backward compatibility */
    theme?: SectionTheme
    /** @deprecated No visual effect — kept for backward compatibility */
    sectionNumber?: number
}

const SectionComponent: React.FC<SectionProps> = ({
    title,
    subtitle,
    icon,
    iconColor = 'text-primary-600 dark:text-primary-400',
    children,
    className = '',
    variant = 'default',
    action,
    collapsible = false,
    defaultCollapsed = false,
    theme,
    sectionNumber,
}) => {
    const [collapsed, setCollapsed] = useState(defaultCollapsed)
    const variantStyles = {
        default: clsx(
            // Light mode - elevated card with visible shadow
            'bg-white dark:bg-slate-800/90',
            'border border-slate-200 dark:border-slate-700',
            'shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1),0_2px_8px_-2px_rgba(0,0,0,0.06)]',
            'dark:shadow-[0_4px_20px_-4px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.05)]'
        ),
        elevated: clsx(
            // Light mode - more prominent shadow
            'bg-white dark:bg-slate-800/90',
            'border border-slate-200 dark:border-slate-700',
            'shadow-[0_8px_30px_-6px_rgba(0,0,0,0.15),0_4px_12px_-4px_rgba(0,0,0,0.08)]',
            'hover:shadow-[0_12px_40px_-8px_rgba(0,0,0,0.2),0_6px_16px_-6px_rgba(0,0,0,0.1)] transition-shadow duration-300',
            'dark:shadow-[0_8px_30px_-6px_rgba(0,0,0,0.5)]',
            'dark:hover:shadow-[0_12px_40px_-8px_rgba(0,0,0,0.6)]'
        ),
        bordered: clsx(
            // Light mode - bordered with subtle shadow
            'bg-white dark:bg-slate-800/80',
            'border-2 border-slate-200 dark:border-slate-600',
            'shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08)]',
            'dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]'
        ),
    }

    return (
        <div
            className={clsx(
                'rounded-lg p-4 relative overflow-hidden',
                variantStyles[variant],
                className
            )}
        >
            {/* Header with icon and title */}
            <div
                className={clsx(
                    'flex items-center gap-2.5',
                    !collapsed && 'mb-3',
                    collapsible && 'cursor-pointer select-none'
                )}
                onClick={
                    collapsible ? () => setCollapsed((p) => !p) : undefined
                }
                role={collapsible ? 'button' : undefined}
                aria-expanded={collapsible ? !collapsed : undefined}
            >
                {icon && (
                    <div
                        className={clsx(
                            'shrink-0 flex items-center justify-center',
                            'w-7 h-7 rounded-md',
                            'bg-linear-to-br from-primary-100 to-primary-50',
                            'dark:from-slate-700 dark:to-slate-800',
                            'border border-primary-200-50 dark:border-primary-700',
                            iconColor
                        )}
                    >
                        {React.isValidElement(icon) &&
                            React.cloneElement(
                                icon as React.ReactElement<{
                                    className?: string
                                }>,
                                { className: 'w-4 h-4' }
                            )}
                    </div>
                )}
                <div className="flex-1 min-w-0">
                    <h4
                        className={clsx(
                            'text-sm font-semibold tracking-tight',
                            'text-slate-800 dark:text-slate-100'
                        )}
                    >
                        {title}
                    </h4>
                    {subtitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {subtitle}
                        </p>
                    )}
                </div>
                {action && <div className="shrink-0">{action}</div>}
                {collapsible && (
                    <ChevronDown
                        className={clsx(
                            'shrink-0 w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-300',
                            !collapsed && 'rotate-180'
                        )}
                    />
                )}
            </div>

            {/* Content */}
            <div
                className={clsx(
                    'relative',
                    collapsible &&
                        'overflow-hidden transition-all duration-300 ease-out',
                    collapsible && collapsed && 'max-h-0 opacity-0',
                    collapsible && !collapsed && 'max-h-[10000px] opacity-100'
                )}
            >
                {children}
            </div>
        </div>
    )
}

export const Section = React.memo(SectionComponent)

/**
 * StepHeader - Header for each wizard step
 * Optimized with React.memo to prevent unnecessary re-renders
 *
 * Design: Clean typography with display font for titles
 * Dark Mode: Full support via dark: variants
 */
interface StepHeaderProps {
    title: string
    subtitle?: React.ReactNode
    icon?: React.ReactNode
    /** Theme color for icon background (consistent with Section theme) */
    theme?: SectionTheme
}

const StepHeaderComponent: React.FC<StepHeaderProps> = ({
    title,
    subtitle,
    icon,
}) => {
    return (
        <div className="mb-4">
            <div className="flex items-center gap-2.5">
                {icon && (
                    <div
                        className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center',
                            'bg-linear-to-br from-primary-100 to-primary-50',
                            'dark:from-slate-700 dark:to-slate-800',
                            'border border-primary-200-50 dark:border-primary-700',
                            'text-primary-600 dark:text-primary-400'
                        )}
                    >
                        {icon}
                    </div>
                )}
                <div>
                    <h3
                        className={clsx(
                            'text-base font-semibold tracking-tight font-display',
                            'text-slate-900 dark:text-slate-100'
                        )}
                    >
                        {title}
                    </h3>
                    {subtitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}

export const StepHeader = React.memo(StepHeaderComponent)

/**
 * YesNoToggle - Inline Yes/No toggle with conditional content
 * Optimized with React.memo to prevent unnecessary re-renders
 *
 * Design: Premium toggle buttons with smooth transitions
 * Dark Mode: Full support via dark: variants
 * Uses options from database to determine values
 */
interface YesNoOption {
    keywordvalue: string
    keyworddisplay: string
}

interface YesNoToggleProps {
    label: string
    /** Optional subtitle shown below the label in muted text */
    subtitle?: string
    value: string
    onChange: (value: string) => void
    options?: YesNoOption[]
    children?: React.ReactNode
    required?: boolean
    readOnly?: boolean
    id?: string // For accessibility
    /** Label for required badge when only Y option exists (e.g., "Required") */
    requiredLabel?: string
}

const YesNoToggleComponent: React.FC<YesNoToggleProps> = ({
    label,
    subtitle,
    value,
    onChange,
    options = [],
    children,
    required = false,
    readOnly = false,
    id,
    requiredLabel,
}) => {
    // Generate unique ID if not provided
    const toggleId = id || `toggle-${label.replace(/\s+/g, '-').toLowerCase()}`

    // Find Yes and No options from database options
    const yesOption = options.find(
        (o) =>
            o.keywordvalue === 'Y' ||
            o.keywordvalue === 'YES' ||
            o.keyworddisplay?.toUpperCase() === 'YES'
    )
    const noOption = options.find(
        (o) =>
            o.keywordvalue === 'N' ||
            o.keywordvalue === 'NO' ||
            o.keyworddisplay?.toUpperCase() === 'NO'
    )

    // Non-standard options: options exist but none match Y/N patterns
    // Render actual productkeywordvalue labels/values as toggle buttons
    const isNonStandardOptions = options.length > 0 && !yesOption && !noOption

    const yesValue = yesOption?.keywordvalue || 'Y'
    const noValue = noOption?.keywordvalue || 'N'
    const yesLabel = yesOption?.keyworddisplay || 'Yes'
    const noLabel = noOption?.keyworddisplay || 'No'

    // Only Y option exists = required field (no toggle needed)
    const isRequiredOnly =
        !isNonStandardOptions && options.length > 0 && !!yesOption && !noOption

    // Check current state
    const isYes = isNonStandardOptions
        ? false
        : value === yesValue ||
          value === 'true' ||
          value === 'Y' ||
          value === 'YES'
    const isNo = isNonStandardOptions
        ? false
        : value === noValue ||
          value === 'false' ||
          value === 'N' ||
          value === 'NO'

    // Read-only mode - show as text
    if (readOnly) {
        return (
            <div className="space-y-2">
                <div
                    className={clsx(
                        'flex items-center justify-between p-2.5',
                        'bg-white dark:bg-slate-800/80',
                        'rounded-lg border border-slate-200 dark:border-slate-700'
                    )}
                >
                    <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {label}
                        </span>
                        {subtitle && (
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                                {subtitle}
                            </p>
                        )}
                    </div>
                    <span
                        className={clsx(
                            'shrink-0 px-2.5 py-1 text-xs font-semibold rounded-md',
                            isNonStandardOptions
                                ? value
                                    ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-400'
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                : isYes
                                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                                  : isNo
                                    ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-400'
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                        )}
                    >
                        {isNonStandardOptions
                            ? options.find((o) => o.keywordvalue === value)
                                  ?.keyworddisplay || '-'
                            : isYes
                              ? yesLabel
                              : isNo
                                ? noLabel
                                : '-'}
                    </span>
                </div>
                {(isNonStandardOptions ? !!value : isYes) && children && (
                    <div
                        className={clsx(
                            'pl-3 ml-2 border-l-2',
                            'border-emerald-300 dark:border-emerald-700/70'
                        )}
                    >
                        {children}
                    </div>
                )}
            </div>
        )
    }

    return (
        <div
            className="space-y-2"
            role="group"
            aria-labelledby={`${toggleId}-label`}
        >
            <div
                className={clsx(
                    'flex items-center justify-between p-2.5',
                    'bg-white dark:bg-slate-800/80',
                    'rounded-lg border border-slate-200 dark:border-slate-700'
                )}
            >
                <div className="flex-1 min-w-0" id={`${toggleId}-label`}>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {label}
                        {required && (
                            <span
                                className="text-rose-500 ml-1 font-semibold"
                                aria-hidden="true"
                            >
                                *
                            </span>
                        )}
                        {required && (
                            <span className="sr-only">(required)</span>
                        )}
                    </span>
                    {subtitle && (
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                            {subtitle}
                        </p>
                    )}
                </div>
                {isRequiredOnly ? (
                    <span className="flex-shrink-0 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500 dark:bg-emerald-600 text-white">
                        {requiredLabel || 'Required'}
                    </span>
                ) : isNonStandardOptions ? (
                    <div
                        className="flex gap-1 p-0.5 bg-slate-100/80 dark:bg-slate-900/50 rounded-md"
                        role="radiogroup"
                        aria-label={label}
                    >
                        {options.map((opt) => {
                            const isSelected = value === opt.keywordvalue
                            return (
                                <Button
                                    key={opt.keywordvalue}
                                    variant={isSelected ? 'primary' : 'ghost'}
                                    size="sm"
                                    role="radio"
                                    aria-checked={isSelected}
                                    onClick={() => onChange(opt.keywordvalue)}
                                    aria-pressed={isSelected}
                                    className={clsx(
                                        'px-3 py-1 text-xs font-medium rounded',
                                        'transition-all duration-200 ease-out',
                                        !isSelected &&
                                            'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                    )}
                                >
                                    {opt.keyworddisplay}
                                </Button>
                            )
                        })}
                    </div>
                ) : (
                    <div
                        className="flex gap-1 p-0.5 bg-slate-100/80 dark:bg-slate-900/50 rounded-md"
                        role="radiogroup"
                        aria-label={label}
                    >
                        <button
                            type="button"
                            role="radio"
                            aria-checked={isYes}
                            onClick={() => onChange(yesValue)}
                            aria-pressed={isYes}
                            className={clsx(
                                'px-3 py-1 text-xs font-medium rounded',
                                'transition-all duration-200 ease-out',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-1',
                                isYes
                                    ? 'bg-emerald-500 dark:bg-emerald-600 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            )}
                        >
                            {yesLabel}
                        </button>
                        <button
                            type="button"
                            role="radio"
                            aria-checked={isNo}
                            onClick={() => onChange(noValue)}
                            aria-pressed={isNo}
                            className={clsx(
                                'px-3 py-1 text-xs font-medium rounded',
                                'transition-all duration-200 ease-out',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-1',
                                isNo
                                    ? 'bg-rose-500 dark:bg-rose-600 text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            )}
                        >
                            {noLabel}
                        </button>
                    </div>
                )}
            </div>
            {(isNonStandardOptions ? !!value : isYes) && children && (
                <div
                    className={clsx(
                        'pl-3 ml-2 border-l-2',
                        'border-emerald-300 dark:border-emerald-700/70',
                        'animate-fade-in'
                    )}
                >
                    {children}
                </div>
            )}
        </div>
    )
}

export const YesNoToggle = React.memo(YesNoToggleComponent)

export default Section
