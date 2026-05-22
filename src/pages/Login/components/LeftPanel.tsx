import { useTranslation } from '@/context/LanguageContext'
import { useThemeStore } from '@/store/themeStore'
import { Calculator, ClipboardCheck, FileCheck, Landmark } from 'lucide-react'

export const LeftPanel = () => {
    const { theme } = useThemeStore()
    const { t } = useTranslation()

    return (
        <div className="hidden lg:flex lg:w-1/2 bg-linear-to-br from-primary-600 via-primary-700 to-primary-800 p-8 flex-col justify-between relative overflow-hidden">
            {/* Background decorative elements */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary-400/20 rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary-300/10 rounded-full translate-y-1/2 -translate-x-1/2 pointer-events-none" />

            <div className="relative z-10">
                <div className="flex items-center gap-2.5 mb-6">
                    <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center">
                        <Landmark className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xl font-bold text-white">
                        {theme.companyName}
                    </span>
                </div>
                <h1 className="text-3xl font-bold text-white mb-3 leading-tight">
                    {t('login.platformTitle')}
                </h1>
                <p className="text-primary-200 text-base">
                    {t('login.platformDescription')}
                </p>
            </div>

            {/* Features list */}
            <div className="relative z-10 space-y-3">
                <div className="flex items-center gap-2.5 text-primary-100 text-sm">
                    <div className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center">
                        <FileCheck className="w-3.5 h-3.5" />
                    </div>
                    <span>{t('login.featureQuote')}</span>
                </div>
                <div className="flex items-center gap-2.5 text-primary-100 text-sm">
                    <div className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center">
                        <ClipboardCheck className="w-3.5 h-3.5" />
                    </div>
                    <span>{t('login.featureUnderwriting')}</span>
                </div>
                <div className="flex items-center gap-2.5 text-primary-100 text-sm">
                    <div className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center">
                        <Calculator className="w-3.5 h-3.5" />
                    </div>
                    <span>{t('login.featurePremium')}</span>
                </div>
            </div>
        </div>
    )
}
