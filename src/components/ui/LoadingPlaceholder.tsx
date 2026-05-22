/**
 * LoadingPlaceholder - Professional loading spinner for insurance/fintech applications
 *
 * Features:
 * - Professional insurance/fintech aesthetic with animated elements
 * - Full dark mode support
 * - i18n support via react-i18next
 * - Multiple size variants (sm, md, lg, xl)
 * - Multiple variants (spinner, dots, pulse, skeleton, themed)
 * - Smooth animations with reduced motion support
 * - Mobile responsive
 * - Accessibility: role="status", aria-live, aria-busy
 * - "themed" variant uses user's preferred loader style from Settings
 */
import React from 'react'
import { clsx } from 'clsx'
import { Loader2, Shield } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Loader } from './Loader'

interface LoadingPlaceholderProps {
    /** Loading message to display */
    message?: string
    /** Size variant */
    size?: 'sm' | 'md' | 'lg' | 'xl'
    /** Visual variant - 'themed' uses user's preferred style from Settings */
    variant?: 'spinner' | 'dots' | 'pulse' | 'shield' | 'themed'
    /** Additional CSS classes */
    className?: string
    /** Show message or not */
    showMessage?: boolean
    /** Full screen overlay mode */
    fullScreen?: boolean
}

// Size configurations
const sizeConfig = {
    sm: {
        spinner: 'w-4 h-4',
        shield: 'w-6 h-6',
        text: 'text-xs',
        gap: 'gap-2',
        container: 'py-4',
        dots: 'w-1.5 h-1.5',
    },
    md: {
        spinner: 'w-8 h-8',
        shield: 'w-10 h-10',
        text: 'text-sm',
        gap: 'gap-3',
        container: 'py-8',
        dots: 'w-2 h-2',
    },
    lg: {
        spinner: 'w-12 h-12',
        shield: 'w-14 h-14',
        text: 'text-base',
        gap: 'gap-4',
        container: 'py-12',
        dots: 'w-2.5 h-2.5',
    },
    xl: {
        spinner: 'w-16 h-16',
        shield: 'w-20 h-20',
        text: 'text-lg',
        gap: 'gap-5',
        container: 'py-16',
        dots: 'w-3 h-3',
    },
}

/**
 * LoadingPlaceholder - Reusable loading spinner component
 *
 * Used across wizard steps to indicate loading state.
 * Provides consistent loading UI with dark mode support.
 *
 * @param message - Optional loading message
 * @param size - Spinner size (sm: 16px, md: 32px, lg: 48px, xl: 64px)
 * @param variant - Visual variant (spinner, dots, pulse, shield)
 * @param className - Additional CSS classes
 * @param showMessage - Whether to show the message (default: true)
 * @param fullScreen - Full screen overlay mode
 */
export const LoadingPlaceholder: React.FC<LoadingPlaceholderProps> = ({
    message,
    size = 'md',
    variant = 'spinner',
    className,
    showMessage = true,
    fullScreen = false,
}) => {
    const { t } = useTranslation()
    const displayMessage = message ?? t('common.loading', 'Loading...')
    const config = sizeConfig[size]

    // Animated dots component
    const DotsLoader = () => (
        <div className={clsx('flex items-center', config.gap)}>
            {[0, 1, 2].map((i) => (
                <div
                    key={i}
                    className={clsx(
                        config.dots,
                        'rounded-full',
                        'bg-linear-to-br from-primary-500 to-primary-600',
                        'dark:from-primary-400 dark:to-primary-500',
                        'animate-bounce'
                    )}
                    style={{
                        animationDelay: `${i * 150}ms`,
                        animationDuration: '600ms',
                    }}
                />
            ))}
        </div>
    )

    // Pulse loader with rings
    const PulseLoader = () => (
        <div className="relative">
            <div
                className={clsx(
                    config.spinner,
                    'rounded-full',
                    'bg-linear-to-br from-primary-100 to-primary-200',
                    'dark:from-slate-700 dark:to-slate-600'
                )}
            />
            <div
                className={clsx(
                    'absolute inset-0 rounded-full',
                    'bg-linear-to-br from-primary-400-30 to-primary-500-30',
                    'dark:from-slate-600 dark:to-slate-700',
                    'animate-ping'
                )}
                style={{ animationDuration: '1.5s' }}
            />
            <div
                className={clsx(
                    'absolute inset-0 rounded-full',
                    'bg-linear-to-br from-primary-500-20 to-primary-600-20',
                    'dark:from-slate-600 dark:to-slate-700',
                    'animate-ping'
                )}
                style={{ animationDuration: '1.5s', animationDelay: '300ms' }}
            />
        </div>
    )

    // Shield loader - insurance-themed
    const ShieldLoader = () => (
        <div className="relative">
            <div
                className={clsx(
                    config.shield,
                    'flex items-center justify-center',
                    'text-primary-500 dark:text-primary-400'
                )}
            >
                <Shield
                    className={clsx('w-full h-full', 'animate-pulse')}
                    strokeWidth={1.5}
                />
            </div>
            <div
                className={clsx(
                    'absolute inset-0 rounded-full',
                    'border-2 border-primary-200 dark:border-primary-700',
                    'animate-[spin_3s_linear_infinite]'
                )}
                style={{
                    borderTopColor: 'transparent',
                    borderRightColor: 'transparent',
                }}
            />
        </div>
    )

    // Standard spinner
    const SpinnerLoader = () => (
        <div className="relative">
            {/* Outer glow ring */}
            <div
                className={clsx(
                    config.spinner,
                    'absolute inset-0 rounded-full',
                    'bg-linear-to-br from-primary-100 to-primary-50',
                    'dark:from-slate-700 dark:to-slate-800',
                    'blur-xs'
                )}
            />
            {/* Spinning loader */}
            <Loader2
                className={clsx(
                    config.spinner,
                    'relative',
                    'animate-spin',
                    'text-primary-600 dark:text-primary-400',
                    'drop-shadow-xs'
                )}
                strokeWidth={2.5}
            />
        </div>
    )

    // Map LoadingPlaceholder sizes to Loader sizes
    const getLoaderSize = (): 'sm' | 'md' | 'lg' => {
        if (size === 'sm') return 'sm'
        if (size === 'xl' || size === 'lg') return 'lg'
        return 'md'
    }

    // Select loader based on variant
    const renderLoader = () => {
        switch (variant) {
            case 'dots':
                return <DotsLoader />
            case 'pulse':
                return <PulseLoader />
            case 'shield':
                return <ShieldLoader />
            case 'themed':
                // Use theme-aware Loader that respects user's Settings preference
                return <Loader size={getLoaderSize()} />
            default:
                return <SpinnerLoader />
        }
    }

    const content = (
        <div
            className={clsx(
                'flex flex-col items-center justify-center',
                config.gap,
                !fullScreen && config.container,
                className
            )}
            role="status"
            aria-live="polite"
            aria-busy="true"
        >
            {renderLoader()}

            {showMessage && displayMessage && (
                <div className="text-center space-y-1">
                    <span
                        className={clsx(
                            config.text,
                            'font-medium',
                            'text-gray-700 dark:text-gray-300',
                            'animate-pulse'
                        )}
                    >
                        {displayMessage}
                    </span>

                    {/* Subtle animated dots after text for larger sizes */}
                    {(size === 'lg' || size === 'xl') && (
                        <div className="flex justify-center gap-0.5">
                            {[0, 1, 2].map((i) => (
                                <span
                                    key={i}
                                    className={clsx(
                                        'w-1 h-1 rounded-full',
                                        'bg-gray-400 dark:bg-slate-500',
                                        'animate-bounce'
                                    )}
                                    style={{
                                        animationDelay: `${i * 200}ms`,
                                        animationDuration: '1s',
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Screen reader text */}
            <span className="sr-only">
                {displayMessage || t('common.loading')}
            </span>
        </div>
    )

    // Full screen overlay mode
    if (fullScreen) {
        return (
            <div
                className={clsx(
                    'fixed inset-0 z-50',
                    'flex items-center justify-center',
                    'bg-white/80 dark:bg-slate-900',
                    'backdrop-blur-xs',
                    'animate-fade-in'
                )}
            >
                {content}
            </div>
        )
    }

    return content
}

export default LoadingPlaceholder
