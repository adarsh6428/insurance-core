import { Eye, Package } from 'lucide-react'
import clsx from 'clsx'

import { Badge } from '@/components/ui/Badge'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'

import type { IProductTableProps } from '../../../../types/UW/uwRates.types'

export function ProductList({
    products,
    lobValue,
    subLobValue,
    activeSelection,
    onViewItem,
}: IProductTableProps) {
    const { t } = useTranslation()
    return (
        <div className="flex flex-wrap gap-2 pl-16 pr-4 pb-3 pt-1.5">
            {products?.map((product) => {
                const isActive =
                    activeSelection?.lob === lobValue &&
                    activeSelection?.sublob === subLobValue &&
                    activeSelection?.productid === product?.productid

                return (
                    <div
                        key={product?.productid}
                        className={clsx(
                            'group inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-lg border transition-all',
                            isActive
                                ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-300 dark:border-primary-600/50 shadow-sm ring-1 ring-primary-200 dark:ring-primary-700/30'
                                : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600/50 hover:shadow-xs'
                        )}
                    >
                        <div
                            className={clsx(
                                'w-5 h-5 rounded flex items-center justify-center shrink-0',
                                isActive
                                    ? 'bg-primary-100 dark:bg-primary-800/40'
                                    : 'bg-gray-100 dark:bg-slate-700 group-hover:bg-primary-50 dark:group-hover:bg-primary-900/20'
                            )}
                        >
                            <Package
                                className={clsx(
                                    'w-3 h-3',
                                    isActive
                                        ? 'text-primary-600 dark:text-primary-400'
                                        : 'text-gray-400 dark:text-gray-500 group-hover:text-primary-500 dark:group-hover:text-primary-400'
                                )}
                            />
                        </div>
                        <div className="flex flex-col min-w-0">
                            <span
                                className={clsx(
                                    'text-[13px] font-medium leading-tight truncate transition-colors',
                                    isActive
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white'
                                )}
                            >
                                {product?.productname}
                            </span>
                            <span className="text-[10px] text-gray-400 dark:text-gray-500 leading-tight">
                                {product?.productcode}
                            </span>
                        </div>
                        <Badge
                            variant={isActive ? 'primary' : 'info'}
                            size="xs"
                        >
                            {t('config.uw.product', 'Product')}
                        </Badge>
                        <TooltipIconButton
                            icon={<Eye className="w-3 h-3" />}
                            tooltip={t('config.uw.viewProduct', 'View Product')}
                            tooltipPosition="top"
                            onClick={() =>
                                onViewItem(
                                    lobValue,
                                    subLobValue,
                                    product?.productid,
                                    product?.productname,
                                    product?.transactioncode ?? null,
                                    product?.calcstep ?? null
                                )
                            }
                            className={clsx(
                                'p-1 rounded-md transition-colors',
                                isActive
                                    ? 'text-primary-600 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-primary-800/40'
                                    : 'text-gray-300 dark:text-gray-500 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20'
                            )}
                        />
                    </div>
                )
            })}
        </div>
    )
}
