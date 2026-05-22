/**
 * DataDisplaySection - Currency and date format settings
 */
import React from 'react'
import { clsx } from 'clsx'
import { Calendar } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import {
    useUIPreferencesStore,
    type DateFormat,
} from '@/store/uiPreferencesStore'
import { CURRENCY_OPTIONS, getCurrencySymbol } from '@/constants/currency'

const dateFormatOptions: Array<{
    id: DateFormat
    label: string
    example: string
}> = [
    { id: 'DD/MM/YYYY', label: 'DD/MM/YYYY', example: '29/01/2026' },
    { id: 'MM/DD/YYYY', label: 'MM/DD/YYYY', example: '01/29/2026' },
    { id: 'YYYY-MM-DD', label: 'YYYY-MM-DD', example: '2026-01-29' },
    { id: 'DD-MMM-YYYY', label: 'DD-MMM-YYYY', example: '29-Jan-2026' },
]

export const DataDisplaySection: React.FC = () => {
    const { t } = useLanguage()
    const { preferences, setPreference } = useUIPreferencesStore()

    return (
        <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
                <Calendar className="w-5 h-5" />
                <div>
                    <h3 className="font-semibold">
                        {t('settings.dataDisplay', 'Data Display')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'settings.dataDisplayDesc',
                            'Configure currency and date formats'
                        )}
                    </p>
                </div>
            </div>

            {/* Currency */}
            <div className="mb-6">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                    {t('settings.currency', 'Currency')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {CURRENCY_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            onClick={() =>
                                setPreference('currency', option.value)
                            }
                            className={clsx(
                                'p-3 rounded-xl border-2 transition-all duration-200 text-left',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                                preferences.currency === option.value
                                    ? 'border-primary-500 bg-primary-50 dark:bg-slate-700'
                                    : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <span
                                    className={clsx(
                                        'text-lg font-medium',
                                        preferences.currency === option.value
                                            ? 'text-primary-600 dark:text-primary-400'
                                            : 'text-slate-500'
                                    )}
                                >
                                    {getCurrencySymbol(option.value)}
                                </span>
                                <p
                                    className={clsx(
                                        'text-sm font-medium',
                                        preferences.currency === option.value
                                            ? 'text-primary-700 dark:text-primary-300'
                                            : 'text-slate-700 dark:text-slate-300'
                                    )}
                                >
                                    {option.value}
                                </p>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {option.label.split(' - ')[1]}
                            </p>
                        </button>
                    ))}
                </div>
            </div>

            {/* Date Format */}
            <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                    {t('settings.dateFormat', 'Date Format')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {dateFormatOptions.map((option) => (
                        <button
                            key={option.id}
                            onClick={() =>
                                setPreference('dateFormat', option.id)
                            }
                            className={clsx(
                                'p-3 rounded-xl border-2 transition-all duration-200 text-left',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                                preferences.dateFormat === option.id
                                    ? 'border-primary-500 bg-primary-50 dark:bg-slate-700'
                                    : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                            )}
                        >
                            <p
                                className={clsx(
                                    'text-sm font-medium',
                                    preferences.dateFormat === option.id
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-700 dark:text-slate-300'
                                )}
                            >
                                {option.label}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                                {option.example}
                            </p>
                        </button>
                    ))}
                </div>
            </div>
        </section>
    )
}
