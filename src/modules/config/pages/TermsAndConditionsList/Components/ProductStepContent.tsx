import { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Select } from '@/components/ui'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { useProductList } from '../../../hooks/useProducts'
import type { StepContentProps } from '../types'
import { TypeGroupedSections } from './TypeGroupedSections'
import { filterBySearchText, groupByType } from '../utils'

export const ProductStepContent = ({
    items,
    searchText,
    onView,
    onEdit,
    onDelete,
    onAdd,
}: StepContentProps) => {
    const { t } = useTranslation()
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const { data: productsData } = useProductList({
        page: 1,
        pageSize: 100,
        status: 'ACTV',
    })

    const [selectedProduct, setSelectedProduct] = useState<string>('')

    // Derive product IDs present in items
    const availableProductIds = useMemo(() => {
        const seen = new Set<number>()
        for (const item of items) {
            if (item.productid != null) {
                seen.add(item.productid)
            }
        }
        return seen
    }, [items])

    // Merge items' product IDs with product master for display labels
    const productOptions = useMemo(() => {
        const products = productsData?.data ?? []
        return products
            .filter((p) => availableProductIds.has(p.productid))
            .map((p) => ({
                value: String(p.productid),
                label: p.productname
                    ? `${p.productname} (${p.productcode})`
                    : p.productcode,
            }))
    }, [productsData, availableProductIds])

    const filtered = useMemo(() => {
        let result = items

        if (selectedProduct) {
            const pid = Number(selectedProduct)
            result = result.filter((item) => item.productid === pid)
        }

        return filterBySearchText(result, searchText)
    }, [items, selectedProduct, searchText])

    const grouped = useMemo(() => groupByType(filtered), [filtered])

    const handleProductChange = (
        value: string | number | boolean | (string | number | boolean)[]
    ) => {
        const val = Array.isArray(value)
            ? String(value[0] ?? '')
            : String(value)
        setSelectedProduct(val)
    }

    return (
        <div className="space-y-4">
            {/* Filter */}
            <div className="w-72">
                <Select
                    name="product-filter"
                    label={t(
                        'config.termsConditions.filterByProduct',
                        'Product'
                    )}
                    value={selectedProduct}
                    onChange={handleProductChange}
                    options={productOptions}
                    placeholder={t(
                        'config.termsConditions.allProducts',
                        'All Products'
                    )}
                    clearable
                />
            </div>

            {/* Results */}
            <TypeGroupedSections
                grouped={grouped}
                filtered={filtered}
                items={items}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
                onAdd={onAdd}
                view="product"
                lobSubLobData={lobSubLobData}
            />
        </div>
    )
}
