/**
 * LayoutDisplaySection - Card and table layout settings
 */
import React from 'react'
import { clsx } from 'clsx'
import { LayoutGrid } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import {
    useUIPreferencesStore,
    type CardStyle,
    type TableDensity,
} from '@/store/uiPreferencesStore'

const cardStyleOptions: Array<{
    id: CardStyle
    label: string
    description: string
}> = [
    { id: 'elevated', label: 'Elevated', description: 'Cards with shadow' },
    { id: 'flat', label: 'Flat', description: 'No shadow or border' },
    { id: 'bordered', label: 'Bordered', description: 'Cards with border' },
    { id: 'glass', label: 'Glass', description: 'Glassmorphism effect' },
]

const tableDensityOptions: Array<{
    id: TableDensity
    label: string
    description: string
}> = [
    { id: 'compact', label: 'Compact', description: 'Less padding, more data' },
    { id: 'normal', label: 'Normal', description: 'Balanced spacing' },
    {
        id: 'comfortable',
        label: 'Comfortable',
        description: 'More padding, easier to read',
    },
]

export const LayoutDisplaySection: React.FC = () => {
    const { t } = useLanguage()
    const { preferences, setPreference } = useUIPreferencesStore()

    return (
        <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
                <LayoutGrid className="w-5 h-5" />
                <div>
                    <h3 className="font-semibold">
                        {t('settings.layoutDisplay', 'Layout')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'settings.layoutDisplayDesc',
                            'Customize card and table appearance'
                        )}
                    </p>
                </div>
            </div>

            {/* Card Style */}
            <div className="mb-6">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                    {t('settings.cardStyle', 'Card Style')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {cardStyleOptions.map((option) => (
                        <button
                            key={option.id}
                            onClick={() =>
                                setPreference('cardStyle', option.id)
                            }
                            className={clsx(
                                'p-3 rounded-xl border-2 transition-all duration-200 text-left',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                                preferences.cardStyle === option.id
                                    ? 'border-primary-500 bg-primary-50 dark:bg-slate-700'
                                    : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                            )}
                        >
                            <p
                                className={clsx(
                                    'text-sm font-medium',
                                    preferences.cardStyle === option.id
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-700 dark:text-slate-300'
                                )}
                            >
                                {t(
                                    `settings.cardStyle.${option.id}`,
                                    option.label
                                )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {option.description}
                            </p>
                        </button>
                    ))}
                </div>
            </div>

            {/* Table Density */}
            <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                    {t('settings.tableDensity', 'Table Density')}
                </p>
                <div className="grid grid-cols-3 gap-3">
                    {tableDensityOptions.map((option) => (
                        <button
                            key={option.id}
                            onClick={() =>
                                setPreference('tableDensity', option.id)
                            }
                            className={clsx(
                                'p-3 rounded-xl border-2 transition-all duration-200 text-left',
                                'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                                preferences.tableDensity === option.id
                                    ? 'border-primary-500 bg-primary-50 dark:bg-slate-700'
                                    : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                            )}
                        >
                            <p
                                className={clsx(
                                    'text-sm font-medium',
                                    preferences.tableDensity === option.id
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-700 dark:text-slate-300'
                                )}
                            >
                                {t(
                                    `settings.tableDensity.${option.id}`,
                                    option.label
                                )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {option.description}
                            </p>
                        </button>
                    ))}
                </div>
            </div>
        </section>
    )
}
