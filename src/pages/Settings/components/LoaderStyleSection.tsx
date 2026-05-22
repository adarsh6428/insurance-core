/**
 * LoaderStyleSection - Loading animation style selection
 */
import React from 'react'
import { clsx } from 'clsx'
import { Loader2, Check } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { useThemeStore, type LoaderStyle } from '@/store/themeStore'
import { loaderStyles } from '../config'
import { LoaderPreview } from './LoaderPreview'

interface LoaderStyleSectionProps {
    onPreview?: (style: LoaderStyle) => void
}

export const LoaderStyleSection: React.FC<LoaderStyleSectionProps> = ({
    onPreview,
}) => {
    const { t } = useLanguage()
    const { appearance, setLoaderStyle } = useThemeStore()

    const handleSelect = (loaderId: LoaderStyle) => {
        setLoaderStyle(loaderId)
        onPreview?.(loaderId)
    }

    return (
        <section className="pt-6 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2 text-primary-800 dark:text-primary-200 mb-4">
                <Loader2 className="w-5 h-5" />
                <div>
                    <h3 className="font-semibold">
                        {t('settings.loaderStyle', 'Loading Animation')}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t(
                            'settings.loaderStyleDesc',
                            'Choose your preferred loading indicator'
                        )}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {loaderStyles.map((loader) => (
                    <button
                        key={loader.id}
                        onClick={() => handleSelect(loader.id)}
                        className={clsx(
                            'group relative rounded-xl border-2 p-4 transition-all duration-200',
                            'focus:outline-hidden focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                            'flex flex-col items-center gap-3',
                            appearance.loaderStyle === loader.id
                                ? 'border-primary-500 bg-primary-50 dark:bg-slate-700'
                                : 'border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-700'
                        )}
                    >
                        <div className="h-8 flex items-center justify-center">
                            <LoaderPreview style={loader.id} />
                        </div>
                        <p
                            className={clsx(
                                'text-xs font-medium',
                                appearance.loaderStyle === loader.id
                                    ? 'text-primary-700 dark:text-primary-300'
                                    : 'text-slate-600 dark:text-slate-400'
                            )}
                        >
                            {t(loader.labelKey, loader.fallback)}
                        </p>
                        {appearance.loaderStyle === loader.id && (
                            <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-primary-500 flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 text-white" />
                            </div>
                        )}
                    </button>
                ))}
            </div>
        </section>
    )
}
