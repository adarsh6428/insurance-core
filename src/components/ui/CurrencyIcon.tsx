/**
 * CurrencyIcon Component
 * Professional insurance/fintech currency symbol with smooth animations
 * Supports multiple sizes, variants, and full dark mode support
 */
import React, { useMemo } from 'react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import {
    CURRENCY_CONFIG,
    getCurrentCurrencySymbol,
} from '../../constants/currency'

interface CurrencyIconProps {
    /** Size variant */
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
    /** Visual variant */
    variant?: 'default' | 'badge' | 'circle' | 'glass' | 'gradient'
    /** Optional custom className */
    className?: string
    /** Show with background container */
    showBackground?: boolean
    /** Animated pulse effect */
    animated?: boolean
    /** Color scheme */
    color?: 'primary' | 'success' | 'warning' | 'slate'
}

// Size configurations for different size variants
const sizeConfig = {
    xs: {
        wrapper: 'w-4 h-4',
        text: 'text-[10px]',
        iconSize: 'w-4 h-4',
    },
    sm: {
        wrapper: 'w-5 h-5',
        text: 'text-xs',
        iconSize: 'w-5 h-5',
    },
    md: {
        wrapper: 'w-6 h-6',
        text: 'text-sm',
        iconSize: 'w-6 h-6',
    },
    lg: {
        wrapper: 'w-8 h-8',
        text: 'text-base',
        iconSize: 'w-8 h-8',
    },
    xl: {
        wrapper: 'w-10 h-10',
        text: 'text-xl',
        iconSize: 'w-10 h-10',
    },
    '2xl': {
        wrapper: 'w-14 h-14',
        text: 'text-3xl',
        iconSize: 'w-14 h-14',
    },
}

// Color configurations
const colorConfig = {
    primary: {
        text: 'text-primary-600 dark:text-primary-400',
        bg: 'bg-primary-50 dark:bg-slate-800',
        border: 'border-primary-200-60 dark:border-primary-700',
        gradient:
            'from-primary-500 to-primary-600 dark:from-primary-400 dark:to-primary-500',
        glassBg: 'bg-primary-500-10 dark:bg-slate-700',
        badgeBg: 'bg-primary-100 dark:bg-slate-700',
    },
    success: {
        text: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-slate-800',
        border: 'border-emerald-200/60 dark:border-emerald-700',
        gradient:
            'from-emerald-500 to-emerald-600 dark:from-emerald-400 dark:to-emerald-500',
        glassBg: 'bg-emerald-500/10 dark:bg-slate-700',
        badgeBg: 'bg-emerald-100 dark:bg-slate-700',
    },
    warning: {
        text: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-slate-800',
        border: 'border-amber-200/60 dark:border-amber-700',
        gradient:
            'from-amber-500 to-amber-600 dark:from-amber-400 dark:to-amber-500',
        glassBg: 'bg-amber-500/10 dark:bg-slate-700',
        badgeBg: 'bg-amber-100 dark:bg-slate-700',
    },
    slate: {
        text: 'text-slate-600 dark:text-slate-400',
        bg: 'bg-slate-100 dark:bg-slate-800',
        border: 'border-slate-200/60 dark:border-slate-700',
        gradient:
            'from-slate-500 to-slate-600 dark:from-slate-400 dark:to-slate-500',
        glassBg: 'bg-slate-500/10 dark:bg-slate-700',
        badgeBg: 'bg-slate-100 dark:bg-slate-700',
    },
}

const CurrencyIconComponent: React.FC<CurrencyIconProps> = ({
    size = 'md',
    variant = 'default',
    className = '',
    showBackground = false,
    animated = false,
    color = 'primary',
}) => {
    const { t } = useTranslation()

    const config = useMemo(() => sizeConfig[size], [size])
    const colors = useMemo(() => colorConfig[color], [color])

    // Default variant - just the symbol
    if (variant === 'default' && !showBackground) {
        return (
            <span
                className={clsx(
                    config.iconSize,
                    'inline-flex items-center justify-center',
                    'font-bold tracking-tight',
                    config.text,
                    colors.text,
                    'transition-colors duration-200',
                    animated && 'animate-pulse',
                    className
                )}
                aria-label={t('currency.symbol', CURRENCY_CONFIG.name)}
                role="img"
            >
                {getCurrentCurrencySymbol()}
            </span>
        )
    }

    // Badge variant - pill shaped background
    if (variant === 'badge') {
        return (
            <span
                className={clsx(
                    'inline-flex items-center justify-center',
                    'px-2 py-0.5 rounded-full',
                    config.text,
                    'font-bold tracking-tight',
                    colors.badgeBg,
                    colors.text,
                    'border',
                    colors.border,
                    'transition-all duration-200',
                    'hover:scale-105',
                    animated && 'animate-pulse',
                    className
                )}
                aria-label={t('currency.symbol', CURRENCY_CONFIG.name)}
                role="img"
            >
                {getCurrentCurrencySymbol()}
            </span>
        )
    }

    // Circle variant - circular container
    if (variant === 'circle') {
        return (
            <span
                className={clsx(
                    config.wrapper,
                    'inline-flex items-center justify-center',
                    'rounded-full',
                    config.text,
                    'font-bold tracking-tight',
                    colors.bg,
                    colors.text,
                    'border',
                    colors.border,
                    'shadow-xs',
                    'transition-all duration-200',
                    'hover:shadow-md hover:scale-105',
                    animated && 'animate-pulse',
                    className
                )}
                aria-label={t('currency.symbol', CURRENCY_CONFIG.name)}
                role="img"
            >
                {getCurrentCurrencySymbol()}
            </span>
        )
    }

    // Glass variant - glassmorphism effect
    if (variant === 'glass') {
        return (
            <span
                className={clsx(
                    config.wrapper,
                    'inline-flex items-center justify-center',
                    'rounded-lg',
                    config.text,
                    'font-bold tracking-tight',
                    colors.glassBg,
                    colors.text,
                    'backdrop-blur-md',
                    'border border-white/20 dark:border-slate-700/30',
                    'shadow-[0_4px_16px_rgba(0,0,0,0.08)]',
                    'dark:shadow-[0_4px_16px_rgba(0,0,0,0.2)]',
                    'transition-all duration-200',
                    'hover:shadow-lg hover:scale-105',
                    animated && 'animate-pulse',
                    className
                )}
                aria-label={t('currency.symbol', CURRENCY_CONFIG.name)}
                role="img"
            >
                {getCurrentCurrencySymbol()}
            </span>
        )
    }

    // Gradient variant - gradient background
    if (variant === 'gradient') {
        return (
            <span
                className={clsx(
                    config.wrapper,
                    'inline-flex items-center justify-center',
                    'rounded-lg',
                    config.text,
                    'font-bold tracking-tight',
                    'text-white',
                    'bg-linear-to-br',
                    colors.gradient,
                    'shadow-md',
                    'transition-all duration-200',
                    'hover:shadow-lg hover:scale-105 hover:brightness-110',
                    animated && 'animate-pulse',
                    // Shine effect
                    'relative overflow-hidden',
                    'before:absolute before:inset-0',
                    'before:bg-linear-to-r before:from-transparent before:via-white/20 before:to-transparent',
                    'before:translate-x-[-100%] hover:before:translate-x-[100%]',
                    'before:transition-transform before:duration-700',
                    className
                )}
                aria-label={t('currency.symbol', CURRENCY_CONFIG.name)}
                role="img"
            >
                <span className="relative z-10">
                    {getCurrentCurrencySymbol()}
                </span>
            </span>
        )
    }

    // Default with background
    return (
        <span
            className={clsx(
                config.wrapper,
                'inline-flex items-center justify-center',
                'rounded-lg',
                config.text,
                'font-bold tracking-tight',
                colors.bg,
                colors.text,
                'border',
                colors.border,
                'shadow-xs',
                'transition-all duration-200',
                'hover:shadow-md hover:scale-105',
                animated && 'animate-pulse',
                className
            )}
            aria-label={t('currency.symbol', CURRENCY_CONFIG.name)}
            role="img"
        >
            {getCurrentCurrencySymbol()}
        </span>
    )
}

// Memoize CurrencyIcon for performance
export const CurrencyIcon = React.memo(CurrencyIconComponent)
CurrencyIcon.displayName = 'CurrencyIcon'

// Compound component for displaying amount with currency
interface CurrencyAmountProps {
    amount: number | string
    size?: CurrencyIconProps['size']
    color?: CurrencyIconProps['color']
    className?: string
    showSign?: 'positive' | 'negative' | 'auto' | 'none'
    compact?: boolean
}

const CurrencyAmountComponent: React.FC<CurrencyAmountProps> = ({
    amount,
    size = 'md',
    color = 'primary',
    className = '',
    showSign = 'none',
    compact = false,
}) => {
    const numAmount =
        typeof amount === 'string' ? parseFloat(amount) || 0 : amount

    const formattedAmount = useMemo(() => {
        if (compact) {
            // Short format (1K, 1L, 1Cr)
            if (numAmount >= 10000000) {
                return `${(numAmount / 10000000).toFixed(1)}Cr`
            } else if (numAmount >= 100000) {
                return `${(numAmount / 100000).toFixed(1)}L`
            } else if (numAmount >= 1000) {
                return `${(numAmount / 1000).toFixed(1)}K`
            }
        }
        return numAmount.toLocaleString(CURRENCY_CONFIG.locale, {
            minimumFractionDigits: 0,
            maximumFractionDigits: CURRENCY_CONFIG.decimalPlaces,
        })
    }, [numAmount, compact])

    const sign = useMemo(() => {
        if (showSign === 'none') return ''
        if (showSign === 'positive') return '+'
        if (showSign === 'negative') return '-'
        if (showSign === 'auto') {
            if (numAmount > 0) return '+'
            if (numAmount < 0) return '-'
        }
        return ''
    }, [showSign, numAmount])

    const signColor = useMemo(() => {
        if (numAmount > 0) return 'text-emerald-600 dark:text-emerald-400'
        if (numAmount < 0) return 'text-rose-600 dark:text-rose-400'
        return 'text-slate-600 dark:text-slate-400'
    }, [numAmount])

    const config = sizeConfig[size]
    const colors = colorConfig[color]

    return (
        <span
            className={clsx(
                'inline-flex items-center gap-0.5',
                'font-semibold tabular-nums',
                config.text,
                showSign !== 'none' ? signColor : colors.text,
                className
            )}
        >
            {sign && <span>{sign}</span>}
            <CurrencyIcon size={size} color={color} />
            <span>{formattedAmount}</span>
        </span>
    )
}

export const CurrencyAmount = React.memo(CurrencyAmountComponent)
CurrencyAmount.displayName = 'CurrencyAmount'

export default CurrencyIcon
