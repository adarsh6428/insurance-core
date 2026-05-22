import { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Search,
    Loader2,
    AlertCircle,
    Flame,
    Building2,
    Ship,
    Car,
    Heart,
    Shield,
    Package,
    ChevronDown,
    Sparkles,
    LayoutGrid,
    List,
    Star,
    type LucideIcon,
} from 'lucide-react'
import { useLobSubLobMaster } from '../../hooks/queries/useLobSubLobMaster'
import { useProductsList } from '../../hooks/queries/useProductsList'
import { Input } from '@/components/ui'
import ProductCard, { type ProductCardProps } from './ProductCard'
import { ProductCatalogCard } from './ProductCatalogCard'
import { storage } from '@/hooks/useStorage'
import { useSecureNavigate } from '@/hooks/useSecureUrl'
import { getUniqueLobs, getSubLobsByLob } from '@/services/lobService'
import type { LobOption, SubLobOption } from '@/services/lobService'

type ViewMode = 'list' | 'catalog'

// LOB icon and color mapping with refined color palette
const LOB_CONFIG: Record<
    string,
    {
        icon: LucideIcon
        gradient: string
        iconColor: string
        accentColor: string
    }
> = {
    FIRE: {
        icon: Flame,
        gradient:
            'from-amber-500/10 via-orange-500/5 to-red-500/10 dark:from-amber-500/20 dark:via-orange-500/10 dark:to-red-500/20',
        iconColor: 'text-amber-600 dark:text-amber-400',
        accentColor: 'bg-amber-500',
    },
    ENGR: {
        icon: Building2,
        gradient:
            'from-blue-500/10 via-indigo-500/5 to-violet-500/10 dark:from-blue-500/20 dark:via-indigo-500/10 dark:to-violet-500/20',
        iconColor: 'text-blue-600 dark:text-blue-400',
        accentColor: 'bg-blue-500',
    },
    MARI: {
        icon: Ship,
        gradient:
            'from-cyan-500/10 via-teal-500/5 to-blue-500/10 dark:from-cyan-500/20 dark:via-teal-500/10 dark:to-blue-500/20',
        iconColor: 'text-cyan-600 dark:text-cyan-400',
        accentColor: 'bg-cyan-500',
    },
    MOTO: {
        icon: Car,
        gradient:
            'from-emerald-500/10 via-green-500/5 to-teal-500/10 dark:from-emerald-500/20 dark:via-green-500/10 dark:to-teal-500/20',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        accentColor: 'bg-emerald-500',
    },
    HLTH: {
        icon: Heart,
        gradient:
            'from-rose-500/10 via-pink-500/5 to-red-500/10 dark:from-rose-500/20 dark:via-pink-500/10 dark:to-red-500/20',
        iconColor: 'text-rose-600 dark:text-rose-400',
        accentColor: 'bg-rose-500',
    },
    GHI: {
        icon: Heart,
        gradient:
            'from-pink-500/10 via-rose-500/5 to-red-500/10 dark:from-pink-500/20 dark:via-rose-500/10 dark:to-red-500/20',
        iconColor: 'text-pink-600 dark:text-pink-400',
        accentColor: 'bg-pink-500',
    },
    LIFE: {
        icon: Shield,
        gradient:
            'from-emerald-500/10 via-teal-500/5 to-cyan-500/10 dark:from-emerald-500/20 dark:via-teal-500/10 dark:to-cyan-500/20',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        accentColor: 'bg-emerald-500',
    },
    PCKG: {
        icon: Package,
        gradient:
            'from-violet-500/10 via-purple-500/5 to-indigo-500/10 dark:from-violet-500/20 dark:via-purple-500/10 dark:to-indigo-500/20',
        iconColor: 'text-violet-600 dark:text-violet-400',
        accentColor: 'bg-violet-500',
    },
    OTHR: {
        icon: Shield,
        gradient:
            'from-slate-500/10 via-gray-500/5 to-zinc-500/10 dark:from-slate-500/20 dark:via-gray-500/10 dark:to-zinc-500/20',
        iconColor: 'text-slate-600 dark:text-slate-400',
        accentColor: 'bg-slate-500',
    },
}

// Default config for unknown LOBs
const DEFAULT_LOB_CONFIG = {
    icon: Shield,
    gradient:
        'from-primary-500-10 via-primary-400-5 to-primary-600-10 dark:from-slate-700 dark:via-slate-700 dark:to-slate-700',
    iconColor: 'text-primary-600 dark:text-primary-400',
    accentColor: 'bg-primary-500',
}

interface CatalogInfo {
    minPremium?: string
    termRange?: string
    features?: string[]
}

interface ProductResponseItem {
    lob: string
    sublob: string
    productid: number | string
    productname: string
    productdesc: string
    description?: string
    imageurl?: string
    prodtype?: string
    metadata?: string | null
}

interface SubLOBWithProducts {
    code: string
    name: string
    products: ProductCardProps[]
}

interface LOBWithSubLOBs {
    id: string
    name: string
    icon: LucideIcon
    gradient: string
    iconColor: string
    accentColor: string
    sublobs: SubLOBWithProducts[]
}

const LOBPage = () => {
    const { t } = useTranslation()
    const { navigateSecure } = useSecureNavigate()
    const [searchTerm, setSearchTerm] = useState('')
    const [expandedLOBs, setExpandedLOBs] = useState<Set<string>>(new Set())
    const [selectedLOB, setSelectedLOB] = useState<string | null>(null)
    const [selectedSubLOB, setSelectedSubLOB] = useState<string | null>(null)
    const [viewMode, setViewMode] = useState<ViewMode>('catalog')
    const [catalogLobFilter, setCatalogLobFilter] = useState<string | null>(
        null
    )

    // Fetch LOB/SubLOB master (exclude riders) and Products using React Query
    const {
        data: lobSubLobData = [],
        isLoading: isLoadingLobSubLob,
        error: lobSubLobError,
    } = useLobSubLobMaster({ producttype: 'PRODUCT' })
    const {
        data: productsResponse,
        isLoading: isLoadingProducts,
        error: productError,
    } = useProductsList({ prodtype: 'PRODUCT' })

    const isLoading = isLoadingLobSubLob || isLoadingProducts
    const error = lobSubLobError || productError

    // Transform API response to LOB > SubLOB > Products structure
    const lobs = useMemo((): LOBWithSubLOBs[] => {
        if (!lobSubLobData.length || !productsResponse) return []

        const uniqueLobs = getUniqueLobs(lobSubLobData)

        return uniqueLobs.map((lob: LobOption) => {
            const lobConfig = LOB_CONFIG[lob.value] || DEFAULT_LOB_CONFIG
            const lobSublobs = getSubLobsByLob(lobSubLobData, lob.value)

            const sublobsWithProducts: SubLOBWithProducts[] = lobSublobs.map(
                (sublob: SubLobOption) => {
                    const sublobProducts: ProductCardProps[] = productsResponse
                        .filter(
                            (product: ProductResponseItem) =>
                                product.lob === lob.value &&
                                product.sublob === sublob.value
                        )
                        .map((product: ProductResponseItem) => {
                            const hasValidImage =
                                product.imageurl &&
                                product.imageurl.trim() !== ''

                            return {
                                productName: product.productname,
                                description:
                                    product.description ||
                                    product.productdesc ||
                                    '',
                                imageUrl: hasValidImage
                                    ? product.imageurl
                                    : undefined,
                                lobIcon: hasValidImage
                                    ? undefined
                                    : lobConfig.icon,
                                iconBgClass: hasValidImage
                                    ? undefined
                                    : `bg-linear-to-br ${lobConfig.gradient}`,
                                iconColorClass: hasValidImage
                                    ? undefined
                                    : lobConfig.iconColor,
                                onBenefitClick: () => {
                                    storage.setData('selectedConfig', {
                                        lob: product.lob,
                                        sublob: product.sublob,
                                        productid: product.productid,
                                        quotationid: null,
                                        proposalid: null,
                                        forceReviewStep: false,
                                    })
                                    navigateSecure(
                                        `/product/quote/${product.lob}/${product.sublob}`,
                                        product.productid
                                    )
                                },
                            }
                        })

                    return {
                        code: sublob.value,
                        name: sublob.label,
                        products: sublobProducts,
                    }
                }
            )

            return {
                id: lob.value,
                name: lob.label,
                icon: lobConfig.icon,
                gradient: lobConfig.gradient,
                iconColor: lobConfig.iconColor,
                accentColor: lobConfig.accentColor,
                sublobs: sublobsWithProducts,
            }
        })
    }, [lobSubLobData, productsResponse, navigateSecure])

    // Filter LOBs based on search term
    const filteredLobs = useMemo((): LOBWithSubLOBs[] => {
        if (!searchTerm.trim()) return lobs

        const searchLower = searchTerm.toLowerCase()

        return lobs
            .map((lob) => {
                const lobMatches = lob.name.toLowerCase().includes(searchLower)

                const filteredSublobs = lob.sublobs
                    .map((sublob) => {
                        const sublobMatches = sublob.name
                            .toLowerCase()
                            .includes(searchLower)
                        const matchingProducts = sublob.products.filter(
                            (product: ProductCardProps) =>
                                product.productName
                                    .toLowerCase()
                                    .includes(searchLower) ||
                                product.description
                                    .toLowerCase()
                                    .includes(searchLower)
                        )

                        return {
                            ...sublob,
                            products:
                                lobMatches || sublobMatches
                                    ? sublob.products
                                    : matchingProducts,
                        }
                    })
                    .filter(
                        (sublob) => lobMatches || sublob.products.length > 0
                    )

                return { ...lob, sublobs: filteredSublobs }
            })
            .filter((lob) => lob.sublobs.length > 0)
    }, [lobs, searchTerm])

    const handleLOBClick = (lobId: string) => {
        setExpandedLOBs((prev) => {
            const newSet = new Set(prev)
            if (newSet.has(lobId)) {
                newSet.delete(lobId)
            } else {
                newSet.add(lobId)
            }
            return newSet
        })
        setSelectedLOB(lobId)
        setSelectedSubLOB(null)
    }

    const handleSubLOBClick = (lobId: string, sublobCode: string) => {
        setSelectedLOB(lobId)
        setSelectedSubLOB(sublobCode)
    }

    const selectedLOBData = useMemo(() => {
        if (!selectedLOB) return null
        return filteredLobs.find((l) => l.id === selectedLOB)
    }, [filteredLobs, selectedLOB])

    const productsToDisplay = useMemo(() => {
        if (!selectedLOBData) return null

        if (selectedSubLOB) {
            const sublob = selectedLOBData.sublobs.find(
                (s) => s.code === selectedSubLOB
            )
            return sublob
                ? { name: sublob.name, products: sublob.products }
                : null
        } else {
            const allProducts = selectedLOBData.sublobs.flatMap(
                (s) => s.products
            )
            return { name: selectedLOBData.name, products: allProducts }
        }
    }, [selectedLOBData, selectedSubLOB])

    // ============ CATALOG VIEW DATA ============
    interface CatalogProduct {
        productName: string
        description: string
        lobCode: string
        lobLabel: string
        sublobLabel: string
        imageUrl?: string
        lobIcon?: LucideIcon
        iconBgClass?: string
        iconColorClass?: string
        catalogInfo?: CatalogInfo
        onGetQuote: () => void
    }

    const catalogProducts = useMemo((): CatalogProduct[] => {
        if (!productsResponse || !lobs.length) return []

        return lobs.flatMap((lob) =>
            lob.sublobs.flatMap((sublob) => {
                // Find the raw product data to get metadata
                const rawProducts = productsResponse.filter(
                    (p: ProductResponseItem) =>
                        p.lob === lob.id && p.sublob === sublob.code
                )

                return sublob.products.map((product, i) => {
                    const raw = rawProducts[i]
                    let catalogInfo: CatalogInfo | undefined
                    if (raw?.metadata) {
                        try {
                            const meta =
                                typeof raw.metadata === 'string'
                                    ? JSON.parse(raw.metadata)
                                    : raw.metadata
                            if (meta?.catalogInfo)
                                catalogInfo = meta.catalogInfo
                        } catch {
                            // ignore parse errors
                        }
                    }

                    return {
                        productName: product.productName,
                        description: product.description,
                        lobCode: lob.id,
                        lobLabel: lob.name,
                        sublobLabel: sublob.name,
                        imageUrl: product.imageUrl,
                        lobIcon: product.lobIcon,
                        iconBgClass: product.iconBgClass,
                        iconColorClass: product.iconColorClass,
                        catalogInfo,
                        onGetQuote: product.onBenefitClick || (() => {}),
                    }
                })
            })
        )
    }, [lobs, productsResponse])

    const filteredCatalogProducts = useMemo(() => {
        let products = catalogProducts

        // Filter by LOB
        if (catalogLobFilter) {
            products = products.filter((p) => p.lobCode === catalogLobFilter)
        }

        // Filter by search
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase()
            products = products.filter(
                (p) =>
                    p.productName.toLowerCase().includes(searchLower) ||
                    p.description.toLowerCase().includes(searchLower) ||
                    p.lobLabel.toLowerCase().includes(searchLower) ||
                    p.sublobLabel.toLowerCase().includes(searchLower)
            )
        }

        return products
    }, [catalogProducts, catalogLobFilter, searchTerm])

    if (error) {
        return (
            <div className="min-h-[400px] flex items-center justify-center">
                <div className="text-center p-8 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                    <AlertCircle className="w-12 h-12 text-red-500 dark:text-red-400 mx-auto mb-4" />
                    <h3 className="font-display text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                        {t('common.error')}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 font-body">
                        {(error as Error).message || t('common.fetchError')}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-2.5 animate-fade-in">
            {/* Header: Title + Toggle — single compact row */}
            <div className="flex items-center justify-between -mt-1">
                <div>
                    <h1 className="font-display text-lg font-bold text-gray-900 dark:text-gray-50 tracking-tight leading-tight">
                        {t('products.catalog')}
                    </h1>
                    <p className="font-body text-gray-500 dark:text-gray-400 text-xs">
                        {t('products.selectProduct')}
                    </p>
                </div>
                <div className="flex items-center bg-slate-100 dark:bg-slate-700 rounded-lg p-0.5">
                    <button
                        onClick={() => setViewMode('catalog')}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${
                            viewMode === 'catalog'
                                ? 'bg-white dark:bg-slate-600 text-primary-600 dark:text-primary-400 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                            {t('products.cardView', 'Cards')}
                        </span>
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${
                            viewMode === 'list'
                                ? 'bg-white dark:bg-slate-600 text-primary-600 dark:text-primary-400 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                    >
                        <List className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                            {t('products.listView', 'List')}
                        </span>
                    </button>
                </div>
            </div>

            {/* Catalog View: Filters + Search + Grid */}
            {viewMode === 'catalog' && !isLoading && !error && (
                <>
                    {/* Filter pills + search in one row */}
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={() => setCatalogLobFilter(null)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                                catalogLobFilter === null
                                    ? 'bg-primary-600 dark:bg-primary-500 text-white shadow-sm'
                                    : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-primary-300 hover:text-primary-600'
                            }`}
                        >
                            <Star className="w-3 h-3" />
                            {t('products.allProducts', 'All')}
                            <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                    catalogLobFilter === null
                                        ? 'bg-white/20'
                                        : 'bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-400'
                                }`}
                            >
                                {catalogProducts.length}
                            </span>
                        </button>
                        {lobs.map((lob) => {
                            const LobIconComp = lob.icon
                            const isActive = catalogLobFilter === lob.id
                            const count = catalogProducts.filter(
                                (p) => p.lobCode === lob.id
                            ).length
                            return (
                                <button
                                    key={lob.id}
                                    onClick={() =>
                                        setCatalogLobFilter(
                                            isActive ? null : lob.id
                                        )
                                    }
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                                        isActive
                                            ? 'bg-primary-600 dark:bg-primary-500 text-white shadow-sm'
                                            : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-primary-300 hover:text-primary-600'
                                    }`}
                                >
                                    <LobIconComp className="w-3 h-3" />
                                    {lob.name}
                                    <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                            isActive
                                                ? 'bg-white/20'
                                                : 'bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-400'
                                        }`}
                                    >
                                        {count}
                                    </span>
                                </button>
                            )
                        })}
                        {/* Inline search */}
                        <div className="w-full sm:w-64 sm:ml-auto">
                            <Input
                                placeholder={t('products.searchProducts')}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                leftIcon={<Search className="w-3.5 h-3.5" />}
                            />
                        </div>
                    </div>

                    {filteredCatalogProducts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center min-h-[300px] p-12 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700">
                            <Package className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4" />
                            <h3 className="font-display text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
                                {t('products.noProductsAvailable')}
                            </h3>
                            <p className="font-body text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'products.tryDifferentFilter',
                                    'Try a different filter or search term'
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {filteredCatalogProducts.map((product, index) => (
                                <div
                                    key={`${product.lobCode}-${product.productName}-${index}`}
                                    className="animate-fade-in h-full"
                                    style={{
                                        animationDelay: `${index * 30}ms`,
                                    }}
                                >
                                    <ProductCatalogCard
                                        productName={product.productName}
                                        description={product.description}
                                        lobLabel={product.lobLabel}
                                        sublobLabel={product.sublobLabel}
                                        imageUrl={product.imageUrl}
                                        lobIcon={product.lobIcon}
                                        iconBgClass={product.iconBgClass}
                                        iconColorClass={product.iconColorClass}
                                        catalogInfo={product.catalogInfo}
                                        onGetQuote={product.onGetQuote}
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Loading State */}
            {isLoading ? (
                <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                    <div className="relative">
                        <div className="w-16 h-16 rounded-full bg-linear-to-br from-primary-100 to-primary-200 dark:from-slate-700 dark:to-slate-800 animate-pulse" />
                        <Loader2 className="w-8 h-8 text-primary-600 dark:text-primary-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-spin" />
                    </div>
                    <p className="font-body text-sm text-gray-500 dark:text-gray-400">
                        {t('common.loading')}
                    </p>
                </div>
            ) : viewMode === 'list' ? (
                <>
                    {/* List View: Search bar */}
                    <div className="w-full sm:w-72 md:w-80 lg:w-96">
                        <Input
                            placeholder={t('products.searchProducts')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            leftIcon={<Search className="w-5 h-5" />}
                        />
                    </div>
                    <div className="flex gap-6 md:gap-8 md:flex-row flex-col">
                        {/* Left Sidebar - LOB Accordions */}
                        <div className="w-full md:w-72 lg:w-80 md:min-w-[280px] lg:min-w-[320px] md:sticky md:top-6 md:self-start space-y-3 shrink-0">
                            {filteredLobs.map((lob, index) => {
                                const isExpanded = expandedLOBs.has(lob.id)
                                const isLOBActive = selectedLOB === lob.id

                                return (
                                    <div
                                        key={lob.id}
                                        style={{
                                            animationDelay: `${index * 50}ms`,
                                        }}
                                    >
                                        {/* LOB Card */}
                                        <button
                                            onClick={() =>
                                                handleLOBClick(lob.id)
                                            }
                                            className={`
                                            w-full flex items-center px-5 py-4 rounded-xl transition-all duration-200
                                            border-l-4 shadow-xs
                                            ${
                                                isLOBActive
                                                    ? 'border-l-primary-500 bg-primary-50 dark:bg-slate-700 shadow-md'
                                                    : 'border-l-transparent bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/50'
                                            }
                                        `}
                                        >
                                            <span
                                                className={`
                                            font-body font-semibold flex-1 text-left
                                            ${
                                                isLOBActive
                                                    ? 'text-primary-600 dark:text-primary-400'
                                                    : 'text-gray-700 dark:text-gray-200'
                                            }
                                        `}
                                            >
                                                {lob.name}
                                            </span>

                                            {lob.sublobs.length > 0 && (
                                                <ChevronDown
                                                    className={`
                                                    w-5 h-5 text-gray-400 dark:text-gray-500
                                                    transition-transform duration-300 ease-out
                                                    ${isExpanded ? 'rotate-180' : ''}
                                                `}
                                                />
                                            )}
                                        </button>

                                        {/* SubLOB Options */}
                                        {lob.sublobs.length > 0 && (
                                            <div
                                                className={`
                                                transition-all duration-300 ease-out overflow-hidden
                                                ${isExpanded ? 'max-h-[600px] opacity-100 mt-2' : 'max-h-0 opacity-0'}
                                            `}
                                            >
                                                <div className="space-y-1 pl-4">
                                                    {lob.sublobs.map(
                                                        (sublob) => {
                                                            const isSubLOBSelected =
                                                                selectedLOB ===
                                                                    lob.id &&
                                                                selectedSubLOB ===
                                                                    sublob.code

                                                            return (
                                                                <button
                                                                    key={
                                                                        sublob.code
                                                                    }
                                                                    onClick={(
                                                                        e
                                                                    ) => {
                                                                        e.stopPropagation()
                                                                        handleSubLOBClick(
                                                                            lob.id,
                                                                            sublob.code
                                                                        )
                                                                    }}
                                                                    className={`
                                                                w-full text-left px-4 py-3 rounded-lg transition-all duration-200
                                                                border-l-4
                                                                ${
                                                                    isSubLOBSelected
                                                                        ? 'border-l-primary-500 bg-primary-50 dark:bg-slate-700 text-primary-600 dark:text-primary-400'
                                                                        : 'border-l-transparent bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700/50 text-gray-600 dark:text-gray-300'
                                                                }
                                                                shadow-xs
                                                            `}
                                                                >
                                                                    <span className="font-body text-sm font-medium">
                                                                        {
                                                                            sublob.name
                                                                        }
                                                                    </span>
                                                                </button>
                                                            )
                                                        }
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>

                        {/* Right Side - Products Display */}
                        <div className="flex-1 min-w-0">
                            {!selectedLOB ? (
                                /* Empty State - No Selection */
                                <div className="flex flex-col items-center justify-center min-h-[500px] p-12 rounded-3xl bg-linear-to-br from-gray-50 to-gray-100/50 dark:from-slate-800/50 dark:to-slate-900/30 border border-dashed border-gray-200 dark:border-slate-700">
                                    <div className="relative mb-6">
                                        <div className="w-24 h-24 rounded-3xl bg-linear-to-br from-primary-100 to-primary-200 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center">
                                            <Sparkles className="w-12 h-12 text-primary-500 dark:text-primary-400" />
                                        </div>
                                        <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-secondary-100 dark:bg-slate-600 flex items-center justify-center">
                                            <Package className="w-4 h-4 text-secondary-600 dark:text-secondary-400" />
                                        </div>
                                    </div>
                                    <h3 className="font-display text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2 text-center">
                                        {t('products.selectCategory')}
                                    </h3>
                                    <p className="font-body text-gray-500 dark:text-gray-400 text-center max-w-md">
                                        {t('products.selectCategoryMessage')}
                                    </p>
                                </div>
                            ) : !productsToDisplay ||
                              productsToDisplay.products.length === 0 ? (
                                /* Empty State - No Products */
                                <div className="flex flex-col items-center justify-center min-h-[500px] p-12 rounded-3xl bg-linear-to-br from-gray-50 to-gray-100/50 dark:from-slate-800/50 dark:to-slate-900/30">
                                    <div className="w-20 h-20 rounded-2xl bg-gray-100 dark:bg-slate-700 flex items-center justify-center mb-6">
                                        <Package className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                                    </div>
                                    <h3 className="font-display text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                        {t('products.noProductsAvailable')}
                                    </h3>
                                    <p className="font-body text-gray-500 dark:text-gray-400 text-center max-w-md">
                                        {t('products.noProductsInSubLOB')}
                                    </p>
                                </div>
                            ) : (
                                /* Products List */
                                <div className="space-y-6">
                                    {/* Section Header */}
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h2 className="font-display text-2xl font-bold text-gray-900 dark:text-gray-100">
                                                {productsToDisplay.name}
                                            </h2>
                                            <p className="font-body text-sm text-gray-500 dark:text-gray-400 mt-1">
                                                {
                                                    productsToDisplay.products
                                                        .length
                                                }{' '}
                                                {productsToDisplay.products
                                                    .length === 1
                                                    ? t('products.product')
                                                    : t(
                                                          'products.productsCount'
                                                      )}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Products Grid */}
                                    <div className="space-y-4">
                                        {productsToDisplay.products.map(
                                            (product, index) => (
                                                <div
                                                    key={index}
                                                    className="animate-fade-in"
                                                    style={{
                                                        animationDelay: `${index * 50}ms`,
                                                    }}
                                                >
                                                    <ProductCard {...product} />
                                                </div>
                                            )
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            ) : null}
        </div>
    )
}

export default LOBPage
