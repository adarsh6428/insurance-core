/**
 * LanguageSection - Language selection
 */
import React from 'react'
import { clsx } from 'clsx'
import { Globe, Check } from 'lucide-react'
import { useLanguage, languages } from '@/context/LanguageContext'

export const LanguageSection: React.FC = () => {
    const { language, changeLanguage, t } = useLanguage()
    const currentLang =
        languages.find((l) => l.code === language) || languages[0]

    return (
        <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
                <Globe className="w-5 h-5" />
                <div>
                    <h3 className="font-semibold">{t('language.select')}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t('settings.chooseLanguage')}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {languages.map((lang) => (
                    <button
                        key={lang.code}
                        onClick={() => changeLanguage(lang.code)}
                        className={clsx(
                            'flex items-center justify-between p-4 rounded-xl border-2 transition-all duration-200',
                            currentLang.code === lang.code
                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-30'
                                : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                        )}
                    >
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">{lang.flag}</span>
                            <div className="text-left">
                                <p
                                    className={clsx(
                                        'font-medium',
                                        currentLang.code === lang.code
                                            ? 'text-primary-700 dark:text-primary-300'
                                            : 'text-slate-700 dark:text-slate-300'
                                    )}
                                >
                                    {lang.name}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {lang.dir === 'rtl'
                                        ? 'Right-to-Left'
                                        : 'Left-to-Right'}
                                </p>
                            </div>
                        </div>
                        {currentLang.code === lang.code && (
                            <Check className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        )}
                    </button>
                ))}
            </div>
        </section>
    )
}
