import React from 'react'
import { Package } from 'lucide-react'
import { clsx } from 'clsx'
import { Card, CardHeader } from '../ui/Card'
import { useTranslation } from '@/context/LanguageContext'
import { ProductSummaryItem } from '../../types/dashboard.types'

interface ProductSummaryCardProps {
    products: ProductSummaryItem[]
    totalCount?: number
    /** Full width mode - renders products in a grid */
    fullWidth?: boolean
}

export const ProductSummaryCard: React.FC<ProductSummaryCardProps> = React.memo(
    ({ products, totalCount, fullWidth = false }) => {
        const { t } = useTranslation()
        const calculatedTotal =
            totalCount || products.reduce((sum, p) => sum + p.count, 0)

        return (
            <Card variant="default" padding="lg">
                <CardHeader
                    title={t('dashboard.productSummary')}
                    icon={<Package className="w-5 h-5" />}
                    iconBgColor="bg-linear-to-br from-violet-100 to-violet-50 dark:from-slate-700 dark:to-slate-800"
                    iconColor="text-violet-600 dark:text-violet-400"
                    action={
                        <span className="text-lg font-bold text-slate-800 dark:text-slate-200 font-display">
                            {calculatedTotal} {t('dashboard.totalProducts')}
                        </span>
                    }
                />
                <div
                    className={
                        fullWidth
                            ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4'
                            : 'space-y-4'
                    }
                >
                    {products.map((product) =>
                        fullWidth ? (
                            // Grid card layout for full width
                            <div
                                key={product.name}
                                className="p-4 rounded-xl border border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:shadow-md transition-shadow"
                            >
                                <div className="flex items-center gap-2 mb-2">
                                    <div
                                        className={clsx(
                                            'w-3 h-3 rounded-full shadow-xs',
                                            product.color
                                        )}
                                    />
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                                        {product.name}
                                    </span>
                                </div>
                                <p className="text-2xl font-bold text-slate-800 dark:text-slate-200 font-display">
                                    {product.count}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {t('dashboard.products')}
                                </p>
                            </div>
                        ) : (
                            // List layout for sidebar
                            <div key={product.name} className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div
                                            className={clsx(
                                                'w-2.5 h-2.5 rounded-full shadow-xs',
                                                product.color
                                            )}
                                        />
                                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            {product.name}
                                        </span>
                                    </div>
                                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                        {t('dashboard.productsCount', {
                                            count: product.count,
                                        })}
                                    </span>
                                </div>
                                {/* Progress bar */}
                                <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div
                                        className={clsx(
                                            'h-full rounded-full transition-all duration-700',
                                            product.color
                                        )}
                                        style={{
                                            width: `${product.percentage}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        )
                    )}
                </div>

                {/* Total - only show in sidebar mode */}
                {!fullWidth && (
                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                {t('dashboard.totalProducts')}
                            </span>
                            <span className="text-lg font-bold text-slate-800 dark:text-slate-200 font-display">
                                {calculatedTotal}
                            </span>
                        </div>
                    </div>
                )}
            </Card>
        )
    }
)

ProductSummaryCard.displayName = 'ProductSummaryCard'
