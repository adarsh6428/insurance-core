import React, { useState, useMemo, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { storage } from '@/hooks/useStorage'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import {
    Shield,
    Search,
    ChevronRight,
    Loader2,
    AlertCircle,
} from 'lucide-react'
import { Card, Input, Badge } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { useLobSubLobMaster } from '../hooks/queries/useLobSubLobMaster'
import { getUniqueLobs } from '@/services/lobService'
import { getLobUI } from '@/constants/lobConstants'
import type { LobOption } from '@/services/lobService'
import type { ILobUIConfig } from '@/constants/lobConstants'

// Types for LOB and Product data
interface Product {
    id: number
    code: string
    name: string
    description: string
    icon: React.FC<{ className?: string }>
    isActive: boolean
    features: string[]
}

interface LOB extends ILobUIConfig {
    code: string
    name: string
    products: Product[]
}

const mergeLobWithUIProperties = (lob: LobOption): LOB => {
    const uiProps = getLobUI(lob.value)

    return {
        code: lob.value,
        name: lob.label || lob.value,
        ...uiProps,
        products: [],
    }
}

export const Products: React.FC = () => {
    const { t } = useTranslation()
    const { navigateSecure } = useSecureNavigate()
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedLob, setSelectedLob] = useState<string | null>(null)

    // Fetch LOB/SubLOB master with React Query caching
    const {
        data: lobSubLobData = [],
        isLoading,
        error: lobError,
    } = useLobSubLobMaster()

    // Navigate to create new quote - clears storage to ensure fresh start
    const handleCreateQuote = useCallback(
        (lobCode: string, productCode: string, productId: number) => {
            // Clear quotationid/proposalid to indicate NEW quote (not resuming existing)
            storage.setData('selectedConfig', {
                lob: lobCode,
                sublob: productCode,
                productid: productId,
                quotationid: null,
                proposalid: null,
                forceReviewStep: false,
            })
            navigateSecure(
                `/product/quote/${lobCode}/${productCode}`,
                productId
            )
        },
        [navigateSecure]
    )

    // Derive unique LOBs and merge with UI properties
    const lobs = useMemo(() => {
        if (!lobSubLobData.length) return []
        return getUniqueLobs(lobSubLobData).map(mergeLobWithUIProperties)
    }, [lobSubLobData])

    // Determine if we have an error or empty state
    const hasError = !!lobError
    const isEmpty = !hasError && !isLoading && lobs.length === 0

    const filteredLobs = lobs.filter((lob) => {
        if (!searchTerm) return true
        const searchLower = searchTerm.toLowerCase()
        return (
            (lob.name ?? '').toLowerCase().includes(searchLower) ||
            (lob.products ?? []).some(
                (p) =>
                    (p.name ?? '').toLowerCase().includes(searchLower) ||
                    (p.code ?? '').toLowerCase().includes(searchLower)
            )
        )
    })

    // Loading state
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 animate-fade-in">
                <div className="relative">
                    <div className="absolute inset-0 bg-primary-500-20 rounded-full blur-xl animate-pulse pointer-events-none" />
                    <Loader2 className="relative w-12 h-12 text-primary-600 dark:text-primary-400 animate-spin" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {t('common.loading')}
                </p>
            </div>
        )
    }

    // Error state - show full-page error when API fails
    if (hasError) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-6 animate-fade-in">
                <div className="relative">
                    <div className="absolute inset-0 bg-red-500/20 rounded-full blur-xl animate-pulse pointer-events-none" />
                    <AlertCircle className="relative w-16 h-16 text-red-500 dark:text-red-400" />
                </div>
                <div className="text-center space-y-2">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                        {t('common.error', 'Unable to Load Products')}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
                        {t(
                            'products.loadError',
                            'We encountered an error while loading the product catalog. Please check your connection and try again.'
                        )}
                    </p>
                </div>
                <Button
                    variant="primary"
                    size="md"
                    onClick={() => window.location.reload()}
                >
                    {t('common.retry', 'Try Again')}
                </Button>
            </div>
        )
    }

    // Empty state - show when API returns no data
    if (isEmpty) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-6 animate-fade-in">
                <div className="relative">
                    <div className="absolute inset-0 bg-slate-500/10 rounded-full blur-xl pointer-events-none" />
                    <Shield className="relative w-16 h-16 text-slate-400 dark:text-slate-500" />
                </div>
                <div className="text-center space-y-2">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                        {t('products.noProducts', 'No Products Available')}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
                        {t(
                            'products.noProductsDescription',
                            'There are currently no insurance products configured. Please contact your administrator.'
                        )}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                    <h1 className="text-xl font-display font-bold text-gray-900 dark:text-gray-100">
                        {t('products.title')}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {t('products.subtitle')}
                    </p>
                </div>
                <div className="w-full md:w-72">
                    <Input
                        placeholder={t('products.searchProducts')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        leftIcon={<Search className="w-4 h-4" />}
                        size="sm"
                    />
                </div>
            </div>

            {/* LOB Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                <button
                    onClick={() => setSelectedLob(null)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                        selectedLob === null
                            ? 'bg-primary-600 dark:bg-primary-500 text-white shadow-md'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                >
                    {t('products.allProducts')}
                </button>
                {lobs.map((lob) => (
                    <button
                        key={lob.code}
                        onClick={() => setSelectedLob(lob.code)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 flex items-center gap-1.5 ${
                            selectedLob === lob.code
                                ? 'bg-primary-600 dark:bg-primary-500 text-white shadow-md'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        <lob.icon className="w-3.5 h-3.5" />
                        {lob.name}
                    </button>
                ))}
            </div>

            {/* Products Grid */}
            <div className="space-y-6">
                {filteredLobs
                    .filter((lob) => !selectedLob || lob.code === selectedLob)
                    .map((lob) => (
                        <div key={lob.code}>
                            <div className="flex items-center gap-2 mb-3">
                                <div
                                    className={`p-1.5 rounded-md ${lob.bgColor}`}
                                >
                                    <lob.icon
                                        className={`w-5 h-5 ${lob.iconColor}`}
                                    />
                                </div>
                                <div>
                                    <h2 className="text-base font-display font-semibold text-gray-900 dark:text-gray-100">
                                        {lob.name}
                                    </h2>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {lob.description}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                {lob.products.map((product) => (
                                    <Card
                                        key={product.id}
                                        padding="sm"
                                        className={`transition-all duration-200 ${
                                            product.isActive
                                                ? 'cursor-pointer hover:shadow-lg hover:-translate-y-0.5 hover:border-primary-300 dark:hover:border-primary-600'
                                                : 'opacity-60'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between mb-2">
                                            <div
                                                className={`p-2 rounded-md ${lob.bgColor}`}
                                            >
                                                <product.icon
                                                    className={`w-5 h-5 ${lob.iconColor}`}
                                                />
                                            </div>
                                            {!product.isActive && (
                                                <Badge
                                                    variant="default"
                                                    size="sm"
                                                >
                                                    {t('products.comingSoon')}
                                                </Badge>
                                            )}
                                        </div>

                                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-0.5">
                                            {product.name}
                                        </h3>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">
                                            {product.description}
                                        </p>

                                        <div className="flex flex-wrap gap-1 mb-3">
                                            {product.features
                                                .slice(0, 3)
                                                .map((feature, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full"
                                                    >
                                                        {feature}
                                                    </span>
                                                ))}
                                        </div>

                                        {product.isActive ? (
                                            <button
                                                onClick={() =>
                                                    handleCreateQuote(
                                                        lob.code,
                                                        product.code,
                                                        product.id
                                                    )
                                                }
                                                className="flex items-center justify-between w-full px-3 py-2 bg-primary-50 dark:bg-slate-700 text-primary-700 dark:text-primary-400 rounded-md hover:bg-primary-100 dark:hover:bg-slate-600 transition-colors group text-sm"
                                            >
                                                <span className="font-medium">
                                                    {t(
                                                        'products.createApplication'
                                                    )}
                                                </span>
                                                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                                            </button>
                                        ) : (
                                            <div className="px-3 py-2 bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400 rounded-md text-center text-sm">
                                                {t('products.notAvailable')}
                                            </div>
                                        )}
                                    </Card>
                                ))}
                            </div>
                        </div>
                    ))}
            </div>
        </div>
    )
}
