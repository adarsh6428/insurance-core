import { Button } from '../ui/Button'
import { ShieldCheck, type LucideIcon } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

export interface ProductCardProps {
    imageUrl?: string
    productName: string
    description: string
    buttons?: { label: string; onClick?: () => void }[]
    onBenefitClick?: () => void
    gradient?: string
    /** LOB-specific icon component */
    lobIcon?: LucideIcon
    /** Icon background color class */
    iconBgClass?: string
    /** Icon color class */
    iconColorClass?: string
}

const ProductCard = ({
    imageUrl,
    productName,
    description,
    buttons,
    onBenefitClick,
    lobIcon: LobIcon,
    iconBgClass = 'from-primary-100 to-primary-200 dark:from-slate-700 dark:to-slate-800',
    iconColorClass = 'text-primary-600 dark:text-primary-400',
}: ProductCardProps) => {
    const { t } = useTranslation()
    const buttonList = buttons || [
        { label: t('products.createApplication'), onClick: onBenefitClick },
    ]
    const IconComponent = LobIcon || ShieldCheck

    return (
        <div className="group relative mb-4 rounded-xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs hover:shadow-lg hover:shadow-primary-500-5 hover:-translate-y-0.5 hover:border-primary-200 dark:hover:border-primary-700-50 transition-all duration-300 ease-out">
            <div className="flex flex-col sm:flex-row items-center">
                {/* Icon / Image */}
                <div className="w-full sm:w-[96px] p-5 flex items-center justify-center bg-linear-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 transition-colors duration-200">
                    {imageUrl && !LobIcon ? (
                        <img
                            src={imageUrl}
                            alt={productName}
                            className="max-w-[56px] h-auto object-contain transition-transform duration-200 group-hover:scale-105"
                        />
                    ) : (
                        <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center bg-linear-to-br ${iconBgClass} shadow-xs transition-all duration-200 group-hover:scale-105 group-hover:shadow-md`}
                        >
                            <IconComponent
                                className={`w-6 h-6 ${iconColorClass}`}
                            />
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 tracking-tight">
                            {productName}
                        </h3>
                        {description && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                                {description}
                            </p>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 shrink-0">
                        {buttonList.map((btn, index) => (
                            <Button
                                key={index}
                                onClick={btn.onClick}
                                className="px-4 py-2 text-xs font-medium rounded-lg bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white shadow-xs hover:shadow transition-all duration-200 active:scale-[0.97]"
                            >
                                {btn.label}
                            </Button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ProductCard
