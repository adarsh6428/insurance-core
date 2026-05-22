/**
 * WorkspaceHeader - Gradient header with icon, title, and action buttons
 *
 * Used by all workspace pages (Payout, NewBusiness, Claims, ServiceRequest)
 */
import React from 'react'
import { RefreshCw } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Button } from '@/components/ui/Button'
import type { WorkspaceHeaderProps } from './types'

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
    title,
    subtitle,
    icon,
    headerActions,
    onRefresh,
    isFetching = false,
    className,
}) => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'relative overflow-hidden rounded-2xl',
                'bg-linear-to-br from-primary-600 via-primary-700 to-primary-800',
                'dark:from-primary-800 dark:via-primary-900 dark:to-slate-900',
                'p-4 sm:p-6 md:p-8',
                className
            )}
        >
            {/* Decorative background elements */}
            <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/4" />
            <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-white/5 translate-y-1/2 -translate-x-1/4" />

            {/* Content */}
            <div className="relative flex items-start justify-between gap-4">
                {/* Left: Icon + Title */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    {/* Icon container */}
                    <div className="p-2.5 sm:p-3 rounded-xl bg-white/10 backdrop-blur-xs shrink-0">
                        <span className="text-white [&>svg]:w-5 [&>svg]:h-5 sm:[&>svg]:w-6 sm:[&>svg]:h-6">
                            {icon}
                        </span>
                    </div>
                    {/* Title + Subtitle */}
                    <div className="min-w-0">
                        <h1 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-white truncate">
                            {title}
                        </h1>
                        {subtitle && (
                            <p className="text-sm sm:text-base text-primary-100 dark:text-primary-200 mt-0.5 truncate">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>

                {/* Right: Action buttons - always top-right */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {/* Custom header actions (Test Mode, etc.) */}
                    {headerActions}

                    {/* Refresh button */}
                    <Button
                        variant="glass"
                        size="sm"
                        onClick={onRefresh}
                        disabled={isFetching}
                        icon={
                            <RefreshCw
                                className={clsx(
                                    'w-4 h-4',
                                    isFetching && 'animate-spin'
                                )}
                            />
                        }
                    >
                        <span className="hidden sm:inline">
                            {t('common.refresh', 'Refresh')}
                        </span>
                    </Button>
                </div>
            </div>
        </div>
    )
}
