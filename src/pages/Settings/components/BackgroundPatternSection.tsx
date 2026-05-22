/**
 * BackgroundPatternSection - Background pattern selection
 */
import React from 'react'
import { clsx } from 'clsx'
import { Layers, Check } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { useThemeStore, getBackgroundPatternClass } from '@/store/themeStore'
import { backgroundPatterns } from '../config'

export const BackgroundPatternSection: React.FC = () => {
    const { t } = useLanguage()
    const { appearance, setBackgroundPattern } = useThemeStore()

    return (
        <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
                <Layers className="w-5 h-5" />
                <div>
                    <h3 className="font-semibold">
                        {t('settings.backgroundPattern', 'Background Pattern')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'settings.backgroundPatternDesc',
                            'Choose a decorative background style'
                        )}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {backgroundPatterns.map((pattern) => (
                    <button
                        key={pattern.id}
                        onClick={() => setBackgroundPattern(pattern.id)}
                        className={clsx(
                            'group relative overflow-hidden rounded-xl border-2 transition-all duration-200',
                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                            appearance.backgroundPattern === pattern.id
                                ? 'border-primary-500 ring-2 ring-primary-500-20'
                                : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                        )}
                    >
                        <div
                            className={clsx(
                                'h-20 bg-slate-50 dark:bg-slate-800 relative',
                                getBackgroundPatternClass(pattern.id),
                                pattern.id !== 'none' && 'bg-pattern-preview'
                            )}
                        >
                            {appearance.backgroundPattern === pattern.id && (
                                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center">
                                    <Check className="w-3 h-3 text-white" />
                                </div>
                            )}
                        </div>
                        <div className="p-2 bg-white dark:bg-slate-900">
                            <p
                                className={clsx(
                                    'text-xs font-medium truncate',
                                    appearance.backgroundPattern === pattern.id
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-600 dark:text-slate-400'
                                )}
                            >
                                {t(pattern.labelKey, pattern.fallback)}
                            </p>
                        </div>
                    </button>
                ))}
            </div>
        </section>
    )
}
