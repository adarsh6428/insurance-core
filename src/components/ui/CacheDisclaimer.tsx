/**
 * CacheDisclaimer - Premium hint for users to clear cache if data issues occur
 *
 * Features:
 * - Refined fintech aesthetic with subtle animations
 * - Smart cache clearing (preserves auth, clears data cache)
 * - Two variants: inline (footer) and banner (error states)
 * - Full dark mode support
 * - Mid-journey detection: warns user they'll be redirected to dashboard
 *
 * Usage:
 * <CacheDisclaimer />
 * <CacheDisclaimer variant="banner" />
 */
import React, { useState } from 'react'
import {
    RefreshCw,
    Sparkles,
    AlertTriangle,
    Database,
    ArrowRight,
    Shield,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { useQueryClient } from '@tanstack/react-query'
import { clearAppCache, hasActiveJourney } from '@/utils/cacheUtils'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

interface CacheDisclaimerProps {
    /** Display variant */
    variant?: 'banner' | 'inline'
    /** Additional CSS classes */
    className?: string
}

export const CacheDisclaimer: React.FC<CacheDisclaimerProps> = ({
    variant = 'inline',
    className,
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [isClearing, setIsClearing] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)

    const performClear = async (redirectToDashboard: boolean) => {
        setIsClearing(true)
        setShowConfirm(false)
        await clearAppCache(queryClient, true, redirectToDashboard)
    }

    const handleClearCache = async () => {
        if (hasActiveJourney()) {
            setShowConfirm(true)
            return
        }
        await performClear(false)
    }

    const confirmModal = (
        <Modal
            isOpen={showConfirm}
            onClose={() => setShowConfirm(false)}
            size="md"
            variant="elevated"
            showCloseButton={false}
        >
            <div className="p-1">
                {/* Warning icon + title */}
                <div className="flex items-start gap-3.5 mb-4">
                    <div
                        className={clsx(
                            'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
                            'bg-amber-100 dark:bg-amber-900/30'
                        )}
                    >
                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                            {t(
                                'common.clearCacheWarningTitle',
                                'Active Journey in Progress'
                            )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            {t(
                                'common.clearCacheWarningSubtitle',
                                'A quotation or proposal session is currently active.'
                            )}
                        </p>
                    </div>
                </div>

                {/* What will happen */}
                <div className="space-y-2.5 mb-5">
                    <div
                        className={clsx(
                            'flex items-start gap-3 p-3 rounded-lg',
                            'bg-amber-50 dark:bg-amber-900/10',
                            'border border-amber-200/60 dark:border-amber-800/30'
                        )}
                    >
                        <Database className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                        <div className="text-sm text-amber-800 dark:text-amber-300">
                            {t(
                                'common.clearCacheEffect',
                                'Session data will be cleared and you will be redirected to the module home page.'
                            )}
                        </div>
                    </div>
                    <div
                        className={clsx(
                            'flex items-start gap-3 p-3 rounded-lg',
                            'bg-emerald-50 dark:bg-emerald-900/10',
                            'border border-emerald-200/60 dark:border-emerald-800/30'
                        )}
                    >
                        <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                        <div className="text-sm text-emerald-800 dark:text-emerald-300">
                            {t(
                                'common.clearCacheSafe',
                                'Your saved progress is safe on the server — resume anytime from the application list.'
                            )}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-700">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowConfirm(false)}
                        disabled={isClearing}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        size="sm"
                        onClick={() => performClear(true)}
                        loading={isClearing}
                        icon={<ArrowRight className="w-4 h-4" />}
                        className={clsx(
                            'bg-amber-600 hover:bg-amber-700',
                            'dark:bg-amber-500 dark:hover:bg-amber-600',
                            'text-white'
                        )}
                    >
                        {t('common.clearAndRedirect', 'Clear & Continue')}
                    </Button>
                </div>
            </div>
        </Modal>
    )

    // Banner variant - prominent, for error states
    if (variant === 'banner') {
        return (
            <>
                {confirmModal}
                <div
                    className={clsx(
                        'group relative overflow-hidden',
                        'flex items-center gap-4 px-5 py-4 rounded-xl',
                        'bg-linear-to-r from-secondary-50 via-amber-50/80 to-secondary-50',
                        'dark:from-slate-700 dark:via-slate-700 dark:to-slate-700',
                        'border border-secondary-200-60 dark:border-secondary-700-40',
                        'shadow-xs',
                        className
                    )}
                >
                    {/* Subtle animated gradient overlay */}
                    <div
                        className={clsx(
                            'absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500',
                            'bg-linear-to-r from-transparent via-white/40 to-transparent dark:via-white/5',
                            'pointer-events-none'
                        )}
                        style={{
                            transform: 'translateX(-100%)',
                            animation: 'shimmer 2s infinite',
                        }}
                    />

                    {/* Icon with glow effect */}
                    <div className="relative shrink-0">
                        <div className="absolute inset-0 bg-secondary-400-20 dark:bg-secondary-500-10 rounded-full blur-md" />
                        <div
                            className={clsx(
                                'relative w-10 h-10 rounded-full flex items-center justify-center',
                                'bg-linear-to-br from-secondary-100 to-amber-100',
                                'dark:from-slate-600 dark:to-slate-700',
                                'border border-secondary-200-60 dark:border-secondary-700-40'
                            )}
                        >
                            <Sparkles className="w-5 h-5 text-secondary-600 dark:text-secondary-400" />
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {t(
                                'common.cacheDisclaimer',
                                'If data appears incorrect or outdated, try refreshing the cache.'
                            )}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {t(
                                'common.cacheHint',
                                'This clears temporary data while keeping you signed in.'
                            )}
                        </p>
                    </div>

                    {/* Action button */}
                    <Button
                        onClick={handleClearCache}
                        disabled={isClearing}
                        loading={isClearing}
                        icon={
                            <RefreshCw
                                className={clsx(
                                    'w-4 h-4 transition-transform duration-500',
                                    isClearing && 'animate-spin'
                                )}
                            />
                        }
                        className={clsx(
                            'relative rounded-lg',
                            'bg-linear-to-r from-secondary-500 to-amber-500',
                            'dark:from-secondary-600 dark:to-amber-600',
                            'hover:from-secondary-600 hover:to-amber-600',
                            'dark:hover:from-secondary-500 dark:hover:to-amber-500',
                            'active:scale-[0.98]',
                            'disabled:opacity-60',
                            'focus:ring-2 focus:ring-secondary-500-50 focus:ring-offset-2 dark:focus:ring-offset-slate-900'
                        )}
                    >
                        {isClearing
                            ? t('common.clearing', 'Clearing...')
                            : t('common.refreshData', 'Refresh Data')}
                    </Button>
                </div>
            </>
        )
    }

    // Inline variant - subtle, for footer (ultra-compact)
    return (
        <>
            {confirmModal}
            <Button
                variant="ghost"
                size="xs"
                onClick={handleClearCache}
                disabled={isClearing}
                icon={
                    <RefreshCw
                        className={clsx(
                            'w-2.5 h-2.5 transition-transform duration-300',
                            'group-hover:rotate-180',
                            isClearing && 'animate-spin'
                        )}
                    />
                }
                className={clsx(
                    'group rounded-full',
                    'text-[10px] font-body text-slate-400 dark:text-slate-500',
                    'hover:text-primary-600 dark:hover:text-primary-400',
                    'hover:bg-slate-100/80 dark:hover:bg-slate-800/50',
                    'disabled:opacity-60',
                    className
                )}
            >
                {isClearing ? '...' : t('common.clearCache', 'Clear Cache')}
            </Button>
        </>
    )
}

export default CacheDisclaimer
