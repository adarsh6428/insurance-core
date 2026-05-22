/**
 * DisplayTab - Visual appearance settings
 * Theme colors, background patterns, loader styles, dark mode
 */
import React from 'react'
import { Palette, RotateCcw } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { useDarkMode } from '@/hooks/useDarkMode'
import { useThemeStore, type LoaderStyle } from '@/store/themeStore'
import { useUIPreferencesStore } from '@/store/uiPreferencesStore'
import { ThemeSwitcher, useTheme } from '@/components/ui/ThemeSwitcher'
import { useApiTheme } from '@/hooks/useApiTheme'
import {
    LoaderPreview,
    BackgroundPatternSection,
    LoaderStyleSection,
    DarkModeSection,
    LayoutDisplaySection,
} from '../components'

export const DisplayTab: React.FC = () => {
    const { t } = useLanguage()
    const [previewingLoader, setPreviewingLoader] =
        React.useState<LoaderStyle | null>(null)
    const { resetAppearanceToDefaults } = useThemeStore()
    const { setPreference } = useUIPreferencesStore()
    const { setDarkMode } = useDarkMode()
    const { resetToDefault } = useTheme()
    const apiTheme = useApiTheme()

    const handleResetDisplay = () => {
        // Reset theme color to client's default
        resetToDefault()
        // Reset theme appearance (pattern, loader)
        resetAppearanceToDefaults()
        // Reset layout preferences
        setPreference('cardStyle', 'elevated')
        setPreference('tableDensity', 'normal')
        // Reset to light mode
        setDarkMode(false)
    }

    const handleLoaderPreview = (loaderId: LoaderStyle) => {
        setPreviewingLoader(loaderId)
        setTimeout(() => setPreviewingLoader(null), 2000)
    }

    return (
        <>
            {/* Full-page loader preview overlay */}
            {previewingLoader && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-50/95 dark:bg-slate-900/95 backdrop-blur-xs">
                    <div className="flex flex-col items-center justify-center">
                        <LoaderPreview style={previewingLoader} size="lg" />
                        <p className="mt-6 text-base text-slate-600 dark:text-slate-300">
                            {t('common.loading')}...
                        </p>
                    </div>
                </div>
            )}

            <div className="space-y-8">
                {/* Header with Reset */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200">
                        <Palette className="w-5 h-5" />
                        <div>
                            <h3 className="font-semibold">
                                {t('settings.display', 'Display')}
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {t(
                                    'settings.displayDesc',
                                    'Customize theme, patterns, and visual appearance'
                                )}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleResetDisplay}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t('common.resetToDefaults', 'Reset to Defaults')}
                    </button>
                </div>

                <ThemeSwitcher apiTheme={apiTheme} />
                <BackgroundPatternSection />
                <LoaderStyleSection onPreview={handleLoaderPreview} />
                <DarkModeSection />
                <LayoutDisplaySection />
            </div>
        </>
    )
}
