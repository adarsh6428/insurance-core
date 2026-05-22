import { ArrowRight, CheckCircle2, type LucideIcon } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface CatalogInfo {
    minPremium?: string
    termRange?: string
    features?: string[]
}

export interface ProductCatalogCardProps {
    productName: string
    description: string
    lobLabel: string
    sublobLabel?: string
    imageUrl?: string
    lobIcon?: LucideIcon
    iconBgClass?: string
    iconColorClass?: string
    catalogInfo?: CatalogInfo
    onGetQuote?: () => void
}

export const ProductCatalogCard = ({
    productName,
    description,
    lobLabel,
    sublobLabel,
    imageUrl,
    lobIcon: LobIcon,
    iconBgClass = 'bg-blue-100 dark:bg-blue-900/40',
    iconColorClass = 'text-blue-600 dark:text-blue-400',
    catalogInfo,
    onGetQuote,
}: ProductCatalogCardProps) => {
    const { t } = useTranslation()
    const IconComponent = LobIcon || ArrowRight
    const hasStats =
        catalogInfo && (catalogInfo.minPremium || catalogInfo.termRange)
    const hasFeatures = catalogInfo?.features && catalogInfo.features.length > 0

    return (
        <div className="group relative flex flex-col h-full bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
            {/* Top Section - Icon + Badge */}
            <div className="p-5 pb-0 flex items-start justify-between">
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={productName}
                        className="w-12 h-12 rounded-xl object-contain"
                    />
                ) : (
                    <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBgClass} transition-transform duration-200 group-hover:scale-110`}
                    >
                        <IconComponent
                            className={`w-6 h-6 ${iconColorClass}`}
                        />
                    </div>
                )}
                <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        {lobLabel}
                    </span>
                    {sublobLabel && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400">
                            {sublobLabel}
                        </span>
                    )}
                </div>
            </div>

            {/* Product Name + Description */}
            <div className="px-5 pt-4 pb-3">
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-tight mb-2 line-clamp-2">
                    {productName}
                </h3>
                {description && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {description}
                    </p>
                )}
            </div>

            {/* Stats Row */}
            {hasStats && (
                <div className="px-5 pb-3 flex gap-2">
                    {catalogInfo.minPremium && (
                        <div className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-600">
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider leading-none">
                                {t('products.minPremium', 'Min Premium')}
                            </p>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1 leading-none truncate">
                                ₹{catalogInfo.minPremium}
                            </p>
                        </div>
                    )}
                    {catalogInfo.termRange && (
                        <div className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-700/50 border border-slate-100 dark:border-slate-600">
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider leading-none">
                                {t('products.termRange', 'Term Range')}
                            </p>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1 leading-none truncate">
                                {catalogInfo.termRange}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Features */}
            {hasFeatures && (
                <div className="px-5 pb-3 space-y-1.5 flex-1">
                    {catalogInfo.features!.map((feature, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 mt-[3px] shrink-0" />
                            <span className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                {feature}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            {/* CTA Button */}
            <div className="px-5 pb-5 pt-2 mt-auto">
                <button
                    onClick={onGetQuote}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white font-semibold text-sm shadow-sm hover:shadow-md transition-all duration-200 active:scale-[0.98]"
                >
                    {t('products.getQuote', 'Get Quote')}
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
            </div>
        </div>
    )
}
