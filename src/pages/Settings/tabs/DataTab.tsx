/**
 * DataTab - Cache management and storage information
 */
import React, { useState } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import {
    AlertTriangle,
    ArrowRight,
    Database,
    RefreshCw,
    Shield,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { queryClient } from '@/lib/queryClient'
import { useUIStore } from '@/store'
import {
    clearAppCache,
    getCacheSize,
    hasActiveJourney,
} from '@/utils/cacheUtils'
import { resetEnvironmentToDefault } from '@/store/authStore'

export const DataTab: React.FC = () => {
    const { t } = useTranslation()
    const { showToast } = useUIStore()
    const [isClearing, setIsClearing] = useState(false)
    const [showConfirm, setShowConfirm] = useState(false)
    const cacheSize = getCacheSize()

    const performClear = async (redirectToDashboard: boolean) => {
        setIsClearing(true)
        setShowConfirm(false)
        try {
            resetEnvironmentToDefault()
            await clearAppCache(queryClient, true, redirectToDashboard)
        } catch {
            showToast(
                t('settings.cacheClearFailed', 'Failed to clear cache'),
                'error'
            )
            setIsClearing(false)
        }
    }

    const handleClearCache = async () => {
        if (hasActiveJourney()) {
            setShowConfirm(true)
            return
        }
        await performClear(false)
    }

    return (
        <div className="space-y-6">
            <Modal
                isOpen={showConfirm}
                onClose={() => setShowConfirm(false)}
                size="md"
                variant="elevated"
            >
                <div className="p-1">
                    <div className="flex items-start gap-3.5 mb-4">
                        <div className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center bg-amber-100 dark:bg-amber-900/30">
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
                    <div className="space-y-2.5 mb-5">
                        <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200/60 dark:border-amber-800/30">
                            <Database className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                            <div className="text-sm text-amber-800 dark:text-amber-300">
                                {t(
                                    'common.clearCacheEffect',
                                    'Session data will be cleared and you will be redirected to the dashboard.'
                                )}
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200/60 dark:border-emerald-800/30">
                            <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                            <div className="text-sm text-emerald-800 dark:text-emerald-300">
                                {t(
                                    'common.clearCacheSafe',
                                    'Your saved progress is safe on the server — resume anytime from the application list.'
                                )}
                            </div>
                        </div>
                    </div>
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
                            className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white"
                        >
                            {t(
                                'common.clearAndRedirect',
                                'Clear & Go to Dashboard'
                            )}
                        </Button>
                    </div>
                </div>
            </Modal>
            <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
                <Database className="w-5 h-5" />
                <h3 className="font-semibold">
                    {t('settings.dataCache', 'Data & Cache')}
                </h3>
            </div>

            {/* Cache Management Section */}
            <section className="space-y-4">
                <div>
                    <h4 className="font-medium text-slate-700 dark:text-slate-200 mb-2">
                        {t('settings.cacheManagement', 'Cache Management')}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'settings.cacheDescription',
                            'Clear cached data to refresh product configurations and terms'
                        )}
                    </p>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium text-slate-700 dark:text-slate-200">
                                {t(
                                    'settings.clearAllCache',
                                    'Clear All Cached Data'
                                )}
                            </p>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                {t(
                                    'settings.clearCacheNote',
                                    'This will clear product configs, terms & conditions, and wizard data'
                                )}
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleClearCache}
                            disabled={isClearing}
                            className="flex items-center gap-2 text-secondary-600 border-secondary-200 hover:bg-secondary-50 dark:text-secondary-400 dark:border-secondary-700 dark:hover:bg-secondary-900-30"
                        >
                            <RefreshCw
                                className={clsx(
                                    'w-4 h-4',
                                    isClearing && 'animate-spin'
                                )}
                            />
                            {isClearing
                                ? t('common.clearing', 'Clearing...')
                                : t('settings.refreshData', 'Refresh Data')}
                        </Button>
                    </div>
                </div>
            </section>

            {/* Storage Info Section */}
            <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
                <h4 className="font-medium text-slate-700 dark:text-slate-200 mb-4">
                    {t('settings.storageInfo', 'Storage Information')}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'settings.currentCacheSize',
                                'Current Cache Size'
                            )}
                        </p>
                        <p className="text-lg font-semibold text-slate-700 dark:text-slate-200 mt-1">
                            {cacheSize}
                        </p>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t('settings.cachedData', 'Cached Data')}
                        </p>
                        <p className="text-lg font-semibold text-slate-700 dark:text-slate-200 mt-1">
                            {t(
                                'settings.configsAndForms',
                                'Configs, Forms & Responses'
                            )}
                        </p>
                    </div>
                </div>
            </section>
        </div>
    )
}
