/**
 * AccessibilityTab - Accessibility and comfort settings
 * Font size, animations, high contrast, reduce motion, large targets
 */
import React from 'react'
import { clsx } from 'clsx'
import { Accessibility, RotateCcw } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import {
    useUIPreferencesStore,
    type FontSize,
    type AnimationLevel,
} from '@/store/uiPreferencesStore'

const fontSizeOptions: Array<{ id: FontSize; label: string; preview: string }> =
    [
        { id: 'small', label: 'Small', preview: 'Aa' },
        { id: 'medium', label: 'Medium', preview: 'Aa' },
        { id: 'large', label: 'Large', preview: 'Aa' },
    ]

const animationOptions: Array<{
    id: AnimationLevel
    label: string
    description: string
}> = [
    { id: 'full', label: 'Full', description: 'All animations enabled' },
    { id: 'reduced', label: 'Reduced', description: 'Subtle animations only' },
    { id: 'none', label: 'None', description: 'No animations' },
]

export const AccessibilityTab: React.FC = () => {
    const { t } = useLanguage()
    const { preferences, setPreference } = useUIPreferencesStore()

    const handleResetAccessibility = () => {
        setPreference('fontSize', 'medium')
        setPreference('animationLevel', 'full')
        setPreference('highContrast', false)
        setPreference('reduceMotion', false)
        setPreference('largeClickTargets', false)
    }

    return (
        <div className="space-y-8">
            {/* Header with Reset */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200">
                    <Accessibility className="w-5 h-5" />
                    <div>
                        <h3 className="font-semibold">
                            {t('settings.accessibility', 'Accessibility')}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'settings.accessibilityDesc',
                                'Options for improved accessibility and comfort'
                            )}
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleResetAccessibility}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t('common.resetToDefaults', 'Reset to Defaults')}
                </button>
            </div>

            {/* Font Size */}
            <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                    {t('settings.fontSize', 'Font Size')}
                </p>
                <div className="grid grid-cols-3 gap-3">
                    {fontSizeOptions.map((option) => (
                        <button
                            key={option.id}
                            onClick={() => setPreference('fontSize', option.id)}
                            className={clsx(
                                'p-3 rounded-xl border-2 transition-all duration-200 flex items-center justify-between',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                                preferences.fontSize === option.id
                                    ? 'border-primary-500 bg-primary-50 dark:bg-slate-700'
                                    : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                            )}
                        >
                            <p
                                className={clsx(
                                    'text-sm font-medium',
                                    preferences.fontSize === option.id
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-700 dark:text-slate-300'
                                )}
                            >
                                {t(
                                    `settings.fontSize.${option.id}`,
                                    option.label
                                )}
                            </p>
                            <span
                                className={clsx(
                                    'font-serif',
                                    option.id === 'small' && 'text-sm',
                                    option.id === 'medium' && 'text-base',
                                    option.id === 'large' && 'text-lg',
                                    preferences.fontSize === option.id
                                        ? 'text-primary-600 dark:text-primary-400'
                                        : 'text-slate-400'
                                )}
                            >
                                {option.preview}
                            </span>
                        </button>
                    ))}
                </div>
            </section>

            {/* Animation Level */}
            <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                    {t('settings.animationLevel', 'Animation Level')}
                </p>
                <div className="grid grid-cols-3 gap-3">
                    {animationOptions.map((option) => (
                        <button
                            key={option.id}
                            onClick={() =>
                                setPreference('animationLevel', option.id)
                            }
                            className={clsx(
                                'p-3 rounded-xl border-2 transition-all duration-200 text-left',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                                preferences.animationLevel === option.id
                                    ? 'border-primary-500 bg-primary-50 dark:bg-slate-700'
                                    : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                            )}
                        >
                            <p
                                className={clsx(
                                    'text-sm font-medium',
                                    preferences.animationLevel === option.id
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-700 dark:text-slate-300'
                                )}
                            >
                                {t(
                                    `settings.animationLevel.${option.id}`,
                                    option.label
                                )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {option.description}
                            </p>
                        </button>
                    ))}
                </div>
            </section>

            {/* Toggle Options */}
            <section className="pt-6 border-t border-slate-100 dark:border-slate-700 space-y-4">
                {/* High Contrast */}
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('settings.highContrast', 'High Contrast')}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'settings.highContrastDesc',
                                'Increase contrast for better visibility'
                            )}
                        </p>
                    </div>
                    <button
                        onClick={() =>
                            setPreference(
                                'highContrast',
                                !preferences.highContrast
                            )
                        }
                        className={clsx(
                            'relative w-11 h-6 rounded-full transition-colors duration-300',
                            preferences.highContrast
                                ? 'bg-primary-600'
                                : 'bg-slate-300 dark:bg-slate-600'
                        )}
                    >
                        <span
                            className={clsx(
                                'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300',
                                preferences.highContrast ? 'left-5' : 'left-0.5'
                            )}
                        />
                    </button>
                </div>

                {/* Reduce Motion */}
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('settings.reduceMotion', 'Reduce Motion')}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'settings.reduceMotionDesc',
                                'Minimize animations and transitions'
                            )}
                        </p>
                    </div>
                    <button
                        onClick={() =>
                            setPreference(
                                'reduceMotion',
                                !preferences.reduceMotion
                            )
                        }
                        className={clsx(
                            'relative w-11 h-6 rounded-full transition-colors duration-300',
                            preferences.reduceMotion
                                ? 'bg-primary-600'
                                : 'bg-slate-300 dark:bg-slate-600'
                        )}
                    >
                        <span
                            className={clsx(
                                'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300',
                                preferences.reduceMotion ? 'left-5' : 'left-0.5'
                            )}
                        />
                    </button>
                </div>

                {/* Large Click Targets */}
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t(
                                'settings.largeClickTargets',
                                'Large Click Targets'
                            )}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t(
                                'settings.largeClickTargetsDesc',
                                'Increase button and link sizes'
                            )}
                        </p>
                    </div>
                    <button
                        onClick={() =>
                            setPreference(
                                'largeClickTargets',
                                !preferences.largeClickTargets
                            )
                        }
                        className={clsx(
                            'relative w-11 h-6 rounded-full transition-colors duration-300',
                            preferences.largeClickTargets
                                ? 'bg-primary-600'
                                : 'bg-slate-300 dark:bg-slate-600'
                        )}
                    >
                        <span
                            className={clsx(
                                'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300',
                                preferences.largeClickTargets
                                    ? 'left-5'
                                    : 'left-0.5'
                            )}
                        />
                    </button>
                </div>
            </section>
        </div>
    )
}
