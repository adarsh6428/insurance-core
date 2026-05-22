import { useState } from 'react'
import { clsx } from 'clsx'
import { Package, Search } from 'lucide-react'

import { Input } from '@/components/ui'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Radio } from '@/components/ui/form-inputs/Radio'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'

import type { IProductsStepProps } from '../../../../types/STPRules/stpRuleDetail.types'

export function ProductsStep({
    products,
    isLoading,
    selectedId,
    onSelect,
}: IProductsStepProps) {
    const { t } = useTranslation()
    const [search, setSearch] = useState('')

    const filtered = search.trim()
        ? products.filter(
              (p) =>
                  p.productname.toLowerCase().includes(search.toLowerCase()) ||
                  String(p.productid).includes(search)
          )
        : products

    if (isLoading) return <SectionLoader />

    return (
        <div className="space-y-3">
            <ListingHeader
                icon={Package}
                title={t('config.stp.mapping.selectProducts', 'Select Product')}
                subtitle={t(
                    'config.stp.mapping.selectProductsDesc',
                    'Choose a product for this mapping'
                )}
            />

            <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(
                    'config.stp.mapping.searchProducts',
                    'Search products...'
                )}
                leftIcon={<Search />}
                size="sm"
            />

            {filtered.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-400">
                    {t('config.stp.mapping.noProducts', 'No products found')}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {filtered.map((product) => {
                        const isSelected = selectedId === product.productid
                        return (
                            <label
                                key={product.productid}
                                className={clsx(
                                    'flex items-center gap-2.5 rounded-md border px-2.5 py-1.5 min-h-10 cursor-pointer transition-all',
                                    isSelected
                                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 dark:border-primary-400 ring-1 ring-primary-500/20'
                                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800'
                                )}
                            >
                                <Radio
                                    label=""
                                    checked={isSelected}
                                    onChange={() => onSelect(product.productid)}
                                />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200 flex-1 truncate">
                                    {product.productname}
                                </span>
                                <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                                    {product.productid}
                                </span>
                            </label>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
