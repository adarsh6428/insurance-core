/**
 * ConfigLoadingSpinner - Loading state for wizard steps
 *
 * Replaces repeated loading patterns across step components.
 * Use this when waiting for product configuration to load.
 */
import React from 'react'
import { Loader2 } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'

interface ConfigLoadingSpinnerProps {
    message?: string
    size?: 'sm' | 'md' | 'lg'
    className?: string
}

export const ConfigLoadingSpinner: React.FC<ConfigLoadingSpinnerProps> = ({
    message,
    size = 'md',
    className,
}) => {
    const { t } = useTranslation()
    const displayMessage = message ?? t('common.loadingFields')
    const sizeClasses = {
        sm: 'w-5 h-5',
        md: 'w-8 h-8',
        lg: 'w-12 h-12',
    }

    return (
        <div
            className={clsx(
                'flex flex-col items-center justify-center py-12 gap-3',
                className
            )}
        >
            <div className="relative">
                {/* Glow effect */}
                <div
                    className={clsx(
                        sizeClasses[size],
                        'absolute inset-0 rounded-full',
                        'bg-linear-to-br from-primary-100 to-primary-50',
                        'dark:from-slate-700 dark:to-slate-800',
                        'blur-xs'
                    )}
                />
                <Loader2
                    className={clsx(
                        sizeClasses[size],
                        'relative animate-spin',
                        'text-primary-600 dark:text-primary-400'
                    )}
                />
            </div>
            {displayMessage && (
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {displayMessage}
                </span>
            )}
        </div>
    )
}

export default ConfigLoadingSpinner
