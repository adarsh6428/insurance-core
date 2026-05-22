/**
 * ProductSelector Component
 * Shared dropdown for selecting a product across config module pages
 */

import { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Package, Search, ChevronDown, Check } from 'lucide-react'
import { clsx } from 'clsx'
import { useProductList } from '../../hooks'
import type { ProductMaster } from '../../types'

export interface ProductSelectorProps {
    /** Currently selected product ID */
    selectedProductId: number | null
    /** Callback when a product is selected */
    onSelect: (productId: number) => void
    /** Optional label text (defaults to 'Selected Product') */
    label?: string
    /** Optional placeholder text (defaults to 'Select a product...') */
    placeholder?: string
    /** Optional search placeholder (defaults to 'Search products...') */
    searchPlaceholder?: string
    /** Optional className for custom styling */
    className?: string
}

export default function ProductSelector({
    selectedProductId,
    onSelect,
    label,
    placeholder,
    searchPlaceholder,
    className,
}: ProductSelectorProps) {
    const { t } = useTranslation()
    const [isOpen, setIsOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')

    const { data: productsData } = useProductList({
        page: 1,
        pageSize: 100,
    })

    const products: ProductMaster[] = productsData?.data || []
    const selectedProduct = products.find(
        (p: ProductMaster) => p.productid === selectedProductId
    )

    const filteredProducts = useMemo(() => {
        if (!searchTerm) return products
        const lower = searchTerm.toLowerCase()
        return products.filter(
            (p: ProductMaster) =>
                p.productname.toLowerCase().includes(lower) ||
                p.productcode.toLowerCase().includes(lower)
        )
    }, [products, searchTerm])

    const displayLabel =
        label || t('config.common.selectedProduct', 'Selected Product')
    const displayPlaceholder =
        placeholder || t('config.common.selectProduct', 'Select a product...')
    const displaySearchPlaceholder =
        searchPlaceholder ||
        t('config.common.searchProducts', 'Search products...')

    return (
        <div className={clsx('relative', className)}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={clsx(
                    'flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all min-w-[300px]',
                    selectedProductId
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900-20'
                        : 'border-gray-200 dark:border-slate-600 hover:border-gray-300'
                )}
            >
                <div
                    className={clsx(
                        'w-10 h-10 rounded-lg flex items-center justify-center',
                        selectedProductId
                            ? 'bg-primary-500 text-white'
                            : 'bg-gray-100 dark:bg-slate-700 text-gray-500'
                    )}
                >
                    <Package className="w-5 h-5" />
                </div>
                <div className="flex-1 text-left">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                        {displayLabel}
                    </div>
                    <div className="font-medium text-gray-900 dark:text-white truncate">
                        {selectedProduct?.productname || displayPlaceholder}
                    </div>
                </div>
                <ChevronDown
                    className={clsx(
                        'w-5 h-5 text-gray-400 transition-transform',
                        isOpen && 'rotate-180'
                    )}
                />
            </button>

            {isOpen && (
                <>
                    <div
                        className="fixed inset-0 z-10"
                        onClick={() => setIsOpen(false)}
                    />
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-xl z-20 overflow-hidden">
                        <div className="p-3 border-b border-gray-100 dark:border-slate-700">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                    placeholder={displaySearchPlaceholder}
                                    className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50"
                                    autoFocus
                                />
                            </div>
                        </div>
                        <div className="max-h-64 overflow-y-auto">
                            {filteredProducts.length === 0 ? (
                                <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
                                    {t(
                                        'config.common.noProductsFound',
                                        'No products found'
                                    )}
                                </div>
                            ) : (
                                filteredProducts.map(
                                    (product: ProductMaster) => (
                                        <button
                                            key={product.productid}
                                            onClick={() => {
                                                onSelect(product.productid)
                                                setIsOpen(false)
                                                setSearchTerm('')
                                            }}
                                            className={clsx(
                                                'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors',
                                                product.productid ===
                                                    selectedProductId
                                                    ? 'bg-primary-50 dark:bg-primary-900-20'
                                                    : 'hover:bg-gray-50 dark:hover:bg-slate-700/50'
                                            )}
                                        >
                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium text-gray-900 dark:text-white truncate">
                                                    {product.productname}
                                                </div>
                                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                                    {product.productcode} •{' '}
                                                    {product.lobname}
                                                </div>
                                            </div>
                                            {product.productid ===
                                                selectedProductId && (
                                                <div className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center">
                                                    <Check className="w-3 h-3 text-white" />
                                                </div>
                                            )}
                                        </button>
                                    )
                                )
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
