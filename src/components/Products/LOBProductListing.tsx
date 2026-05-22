import { useState } from 'react'
import { Loader2, Package } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import LOBListItem from './LOBListItem.tsx'
import ProductCard, { type ProductCardProps } from './ProductCard.tsx'

export interface LOB {
    id: string
    name: string
    products: ProductCardProps[]
}

export interface LOBProductListingProps {
    lobs: LOB[]
    defaultSelectedLOB?: string
    onLOBClick?: (lobId: string) => void | Promise<void>
    isLoading?: boolean
}

const LOBProductListing = ({
    lobs,
    defaultSelectedLOB,
    onLOBClick,
    isLoading = false,
}: LOBProductListingProps) => {
    const { t } = useTranslation()
    const [selectedLOB, setSelectedLOB] = useState(
        defaultSelectedLOB || lobs[0]?.id
    )

    const selectedLOBData = lobs.find((lob) => lob.id === selectedLOB)

    const handleLOBClick = (lobId: string) => {
        setSelectedLOB(lobId)
        // Call the API when LOB is clicked
        if (onLOBClick) {
            onLOBClick(lobId)
        }
    }

    return (
        <div className="flex gap-6 p-0 md:flex-row flex-col">
            {/* Left Sidebar - LOB Listing */}
            <div className="w-full md:w-[15%] md:min-w-[150px] md:sticky md:top-6 md:self-start">
                {lobs.map((lob) => (
                    <LOBListItem
                        key={lob.id}
                        name={lob.name}
                        isSelected={selectedLOB === lob.id}
                        onClick={() => handleLOBClick(lob.id)}
                    />
                ))}
            </div>

            {/* Right Side - Product List */}
            <div key={selectedLOB} className="w-full md:w-[85%] flex flex-col">
                {isLoading ? (
                    <div className="flex justify-center items-center min-h-[200px]">
                        <Loader2 className="w-8 h-8 animate-spin text-primary-600 dark:text-primary-400" />
                    </div>
                ) : !selectedLOBData?.products ||
                  selectedLOBData?.products.length === 0 ? (
                    <div className="flex flex-col justify-center items-center min-h-[400px] p-8 animate-fade-in">
                        <div className="bg-linear-to-br from-primary-50 to-primary-100 dark:from-slate-700 dark:to-slate-800 rounded-full p-6 mb-4">
                            <Package className="w-12 h-12 text-primary-400 dark:text-primary-500" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                            {t('products.noProductsAvailable')}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm">
                            {t('products.noProductsMessage')}
                        </p>
                    </div>
                ) : (
                    selectedLOBData.products.map((product, index) => (
                        <ProductCard key={index} {...product} />
                    ))
                )}
            </div>
        </div>
    )
}

export default LOBProductListing
