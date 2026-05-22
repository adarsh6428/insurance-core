/**
 * GlobalLoadingBar - Top progress bar for API loading states
 *
 * Shows a thin animated progress bar at the top of the viewport when:
 * - React Query has pending queries (isFetching)
 *
 * Features:
 * - Slim, non-intrusive design
 * - Smooth animations with indeterminate progress
 * - Auto-hides when loading completes
 * - Dark mode support
 */
import React from 'react'
import { useIsFetching } from '@tanstack/react-query'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'

export const GlobalLoadingBar: React.FC = () => {
    const { t } = useTranslation()
    const isFetching = useIsFetching()

    const isLoading = isFetching > 0

    if (!isLoading) return null

    return (
        <div
            className={clsx(
                'fixed top-0 left-0 right-0 z-[9999]',
                'h-0.5 bg-transparent',
                'overflow-hidden'
            )}
            role="progressbar"
            aria-label={t('ui.globalLoadingBar.loading', 'Loading')}
            aria-busy="true"
        >
            {/* Animated gradient bar */}
            <div
                className={clsx(
                    'h-full w-full',
                    'bg-linear-to-r from-primary-400 via-primary-600 to-primary-400',
                    'dark:from-primary-500 dark:via-primary-400 dark:to-primary-500',
                    'animate-loading-bar'
                )}
                style={{
                    backgroundSize: '200% 100%',
                }}
            />

            {/* Glow effect */}
            <div
                className={clsx(
                    'absolute top-0 left-0 right-0 h-1',
                    'bg-linear-to-r from-transparent via-primary-400-50 to-transparent',
                    'dark:via-slate-400/30',
                    'blur-xs',
                    'animate-loading-bar'
                )}
                style={{
                    backgroundSize: '200% 100%',
                }}
            />
        </div>
    )
}

export default GlobalLoadingBar
