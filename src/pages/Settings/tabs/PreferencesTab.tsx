/**
 * PreferencesTab - Regional and display format preferences
 * Language, currency, date format
 */
import React from 'react'
import { Globe, RotateCcw } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { useUIPreferencesStore } from '@/store/uiPreferencesStore'
import { LanguageSection, DataDisplaySection } from '../components'

export const PreferencesTab: React.FC = () => {
    const { t } = useLanguage()
    const { setPreference } = useUIPreferencesStore()

    const handleResetPreferences = () => {
        setPreference('currency', 'KES')
        setPreference('dateFormat', 'DD-MMM-YYYY')
    }

    return (
        <div className="space-y-8">
            {/* Header with Reset */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200">
                    <Globe className="w-5 h-5" />
                    <div>
                        <h3 className="font-semibold">
                            {t('settings.preferences', 'Preferences')}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'settings.preferencesDesc',
                                'Language, currency, and date format settings'
                            )}
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleResetPreferences}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t('common.resetToDefaults', 'Reset to Defaults')}
                </button>
            </div>

            <LanguageSection />
            <DataDisplaySection />
        </div>
    )
}
