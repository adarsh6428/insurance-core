/**
 * DarkModeSection - Dark mode toggle
 */
import React from 'react'
import { clsx } from 'clsx'
import { Moon, Sun } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { useDarkMode } from '@/hooks'

export const DarkModeSection: React.FC = () => {
    const { t } = useLanguage()
    const { isDark, toggle: toggleDarkMode } = useDarkMode()

    return (
        <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-primary-800 dark:text-primary-200">
                    {isDark ? (
                        <Moon className="w-5 h-5" />
                    ) : (
                        <Sun className="w-5 h-5" />
                    )}
                    <div>
                        <h3 className="font-semibold">
                            {t('settings.darkMode', 'Dark Mode')}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {isDark
                                ? t(
                                      'settings.switchToLight',
                                      'Switch to light theme'
                                  )
                                : t(
                                      'settings.switchToDark',
                                      'Switch to dark theme'
                                  )}
                        </p>
                    </div>
                </div>
                <button
                    onClick={toggleDarkMode}
                    className={clsx(
                        'relative w-14 h-7 rounded-full transition-colors duration-300',
                        isDark ? 'bg-primary-600' : 'bg-slate-300'
                    )}
                >
                    <span
                        className={clsx(
                            'absolute top-1 w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300',
                            'flex items-center justify-center',
                            isDark ? 'left-8' : 'left-1'
                        )}
                    >
                        {isDark ? (
                            <Moon className="w-3 h-3 text-primary-600" />
                        ) : (
                            <Sun className="w-3 h-3 text-amber-500" />
                        )}
                    </span>
                </button>
            </div>
        </section>
    )
}
