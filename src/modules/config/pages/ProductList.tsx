/**
 * Product List Page
 * Displays all products with search, filters, and CRUD operations
 */

import {
    Package,
    Plus,
    Search,
    Filter,
    LayoutGrid,
    LayoutList,
    Edit3,
    Copy,
    Eye,
    Calendar,
    Tag,
    Lock,
    X,
} from 'lucide-react'
import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { StatusBadge, Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { useTranslation } from '@/context/LanguageContext'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getUniqueLobs } from '@/services/lobService'

import { ProductWizard, CloneProductModal } from '../components'
import { PRODUCTS_PAGE_SIZE } from '../constants'
import { useProductList } from '../hooks'
import { useConfigStore } from '../store'
import type { ProductMaster, ProductListParams } from '../types'

// ============================================================================
// Filter Bar Component
// ============================================================================

interface FilterBarProps {
    searchTerm: string
    onSearchChange: (value: string) => void
    lobFilter: string
    onLobChange: (value: string) => void
    statusFilter: string
    onStatusChange: (value: string) => void
    typeFilter: string
    onTypeChange: (value: string) => void
    viewMode: 'grid' | 'list'
    onViewChange: (mode: 'grid' | 'list') => void
    lobOptions: { value: string; label: string }[]
    onClearFilters: () => void
    hasActiveFilters: boolean
}

function FilterBar({
    searchTerm,
    onSearchChange,
    lobFilter,
    onLobChange,
    statusFilter,
    onStatusChange,
    typeFilter,
    onTypeChange,
    viewMode,
    onViewChange,
    lobOptions,
    onClearFilters,
    hasActiveFilters,
}: FilterBarProps) {
    const { t } = useTranslation()

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-4 mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
                {/* Search Input */}
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder={t(
                            'config.products.searchPlaceholder',
                            'Search products...'
                        )}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all"
                    />
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3">
                    {/* LOB Filter */}
                    <div className="relative">
                        <select
                            value={lobFilter}
                            onChange={(e) => onLobChange(e.target.value)}
                            className="appearance-none pl-3 pr-8 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700 text-gray-700 dark:text-gray-200 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all text-sm"
                        >
                            <option value="">
                                {t('config.products.allLOBs', 'All LOBs')}
                            </option>
                            {lobOptions.map((lob) => (
                                <option key={lob.value} value={lob.value}>
                                    {lob.label}
                                </option>
                            ))}
                        </select>
                        <Filter className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    </div>

                    {/* Status Filter */}
                    <select
                        value={statusFilter}
                        onChange={(e) => onStatusChange(e.target.value)}
                        className="appearance-none px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700 text-gray-700 dark:text-gray-200 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all text-sm"
                    >
                        <option value="">
                            {t('config.products.allStatuses', 'All Status')}
                        </option>
                        <option value="ACTV">
                            {t('config.products.status.active', 'Active')}
                        </option>
                        <option value="INACTV">
                            {t('config.products.status.inactive', 'Inactive')}
                        </option>
                    </select>

                    {/* Type Filter */}
                    <select
                        value={typeFilter}
                        onChange={(e) => onTypeChange(e.target.value)}
                        className="appearance-none px-3 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700 text-gray-700 dark:text-gray-200 focus:outline-hidden focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all text-sm"
                    >
                        <option value="">
                            {t('config.products.allTypes', 'All Types')}
                        </option>
                        <option value="PRODUCT">
                            {t('config.products.type.product', 'Product')}
                        </option>
                        <option value="RIDER">
                            {t('config.products.type.rider', 'Rider')}
                        </option>
                        <option value="COMBO">
                            {t('config.products.type.combo', 'Combo')}
                        </option>
                    </select>

                    {/* Clear Filters */}
                    {hasActiveFilters && (
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<X />}
                            onClick={onClearFilters}
                        >
                            {t('common.clearFilters', 'Clear')}
                        </Button>
                    )}

                    {/* View Toggle */}
                    <div className="flex items-center bg-gray-100 dark:bg-slate-700 rounded-lg p-1 ml-auto">
                        <button
                            onClick={() => onViewChange('list')}
                            className={`p-2 rounded-md transition-all ${
                                viewMode === 'list'
                                    ? 'bg-white dark:bg-slate-600 text-primary-600 shadow-xs'
                                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                            }`}
                        >
                            <LayoutList className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => onViewChange('grid')}
                            className={`p-2 rounded-md transition-all ${
                                viewMode === 'grid'
                                    ? 'bg-white dark:bg-slate-600 text-primary-600 shadow-xs'
                                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                            }`}
                        >
                            <LayoutGrid className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Product Card Component (Grid View)
// ============================================================================

interface ProductCardProps {
    product: ProductMaster
    onEdit: () => void
    onClone: () => void
    onView: () => void
}

function ProductCard({ product, onEdit, onClone, onView }: ProductCardProps) {
    const { t } = useTranslation()

    return (
        <div className="group relative bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-5 hover:shadow-lg hover:shadow-primary-500/10 hover:-translate-y-0.5 transition-all duration-300">
            {/* Lock indicator */}
            {product.islocked && (
                <div className="absolute top-4 right-4">
                    <Lock className="w-4 h-4 text-gray-400" />
                </div>
            )}

            {/* Header */}
            <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center shrink-0">
                    <Package className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                        {product.productname}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {product.productcode}
                    </p>
                </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2 mb-4">
                <Badge
                    variant={
                        product.producttype === 'RIDER'
                            ? 'info'
                            : product.producttype === 'COMBO'
                              ? 'secondary'
                              : 'primary'
                    }
                    size="sm"
                >
                    {product.producttype}
                </Badge>
                <StatusBadge status={product.status} />
            </div>

            {/* Meta Info */}
            <div className="space-y-2 mb-4 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    <span>
                        {product.lobname} • {product.sublobname}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>
                        {t('config.products.version', 'Version')}{' '}
                        {product.version}
                    </span>
                </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-slate-700">
                <Button
                    variant="ghost"
                    size="sm"
                    icon={<Eye />}
                    onClick={onView}
                >
                    {t('common.view', 'View')}
                </Button>
                <div className="flex items-center gap-2">
                    <IconButton
                        variant="ghost"
                        size="sm"
                        icon={<Edit3 />}
                        onClick={onEdit}
                        aria-label="Edit"
                    />
                    <IconButton
                        variant="ghost"
                        size="sm"
                        icon={<Copy />}
                        onClick={onClone}
                        aria-label="Clone"
                    />
                </div>
            </div>
        </div>
    )
}

// ============================================================================
// Product Table Row Component (List View)
// ============================================================================

interface ProductRowProps {
    product: ProductMaster
    onEdit: () => void
    onClone: () => void
    onView: () => void
}

function ProductRow({ product, onEdit, onClone, onView }: ProductRowProps) {
    const { t } = useTranslation()

    return (
        <tr className="group hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
            <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-900-20 flex items-center justify-center shrink-0">
                        <Package className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                        <div className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                            {product.productname}
                            {product.islocked && (
                                <Lock className="w-3.5 h-3.5 text-gray-400" />
                            )}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                            {product.productcode}
                        </div>
                    </div>
                </div>
            </td>
            <td className="px-6 py-4">
                <Badge
                    variant={
                        product.producttype === 'RIDER'
                            ? 'info'
                            : product.producttype === 'COMBO'
                              ? 'secondary'
                              : 'primary'
                    }
                    size="sm"
                >
                    {product.producttype}
                </Badge>
            </td>
            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                {product.lobname}
            </td>
            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                {product.sublobname}
            </td>
            <td className="px-6 py-4">
                <StatusBadge status={product.status} />
            </td>
            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                v{product.version}
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <IconButton
                        variant="ghost"
                        size="sm"
                        icon={<Eye />}
                        onClick={onView}
                        aria-label={t('common.view', 'View')}
                    />
                    <IconButton
                        variant="ghost"
                        size="sm"
                        icon={<Edit3 />}
                        onClick={onEdit}
                        aria-label={t('common.edit', 'Edit')}
                    />
                    <IconButton
                        variant="ghost"
                        size="sm"
                        icon={<Copy />}
                        onClick={onClone}
                        aria-label={t('config.products.clone', 'Clone')}
                    />
                </div>
            </td>
        </tr>
    )
}

// ============================================================================
// Loading Skeleton Component
// ============================================================================

function LoadingSkeleton({ viewMode }: { viewMode: 'grid' | 'list' }) {
    if (viewMode === 'grid') {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div
                        key={i}
                        className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-5 animate-pulse"
                    >
                        <div className="flex items-start gap-4 mb-4">
                            <div className="w-12 h-12 rounded-xl bg-gray-200 dark:bg-slate-700" />
                            <div className="flex-1">
                                <div className="h-5 bg-gray-200 dark:bg-slate-700 rounded w-3/4 mb-2" />
                                <div className="h-4 bg-gray-100 dark:bg-slate-600 rounded w-1/2" />
                            </div>
                        </div>
                        <div className="flex gap-2 mb-4">
                            <div className="h-6 bg-gray-100 dark:bg-slate-700 rounded-full w-20" />
                            <div className="h-6 bg-gray-100 dark:bg-slate-700 rounded-full w-16" />
                        </div>
                        <div className="space-y-2 mb-4">
                            <div className="h-4 bg-gray-100 dark:bg-slate-700 rounded w-full" />
                            <div className="h-4 bg-gray-100 dark:bg-slate-700 rounded w-2/3" />
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
            <div className="divide-y divide-gray-100 dark:divide-slate-700">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div
                        key={i}
                        className="px-6 py-4 flex items-center gap-4 animate-pulse"
                    >
                        <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-slate-700" />
                        <div className="flex-1">
                            <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-48 mb-2" />
                            <div className="h-3 bg-gray-100 dark:bg-slate-600 rounded w-32" />
                        </div>
                        <div className="h-6 bg-gray-100 dark:bg-slate-700 rounded-full w-20" />
                        <div className="h-6 bg-gray-100 dark:bg-slate-700 rounded-full w-16" />
                    </div>
                ))}
            </div>
        </div>
    )
}

// ============================================================================
// Empty State Component
// ============================================================================

function EmptyState({ onCreateNew }: { onCreateNew: () => void }) {
    const { t } = useTranslation()

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-primary-100 dark:bg-primary-900-20 flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-primary-600 dark:text-primary-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {t('config.products.noProducts', 'No products found')}
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
                {t(
                    'config.products.noProductsDesc',
                    'Get started by creating your first insurance product configuration.'
                )}
            </p>
            <Button
                variant="primary"
                size="md"
                icon={<Plus />}
                onClick={onCreateNew}
            >
                {t('config.products.newProduct', 'Create Product')}
            </Button>
        </div>
    )
}

// ============================================================================
// Main Product List Component
// ============================================================================

export default function ProductList() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { openProductWizard, openCloneModal } = useConfigStore()

    // Filters state
    const [searchTerm, setSearchTerm] = useState('')
    const [lobFilter, setLobFilter] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [typeFilter, setTypeFilter] = useState('')
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('list')
    const [currentPage, setCurrentPage] = useState(1)
    const pageSize = PRODUCTS_PAGE_SIZE

    // Sort configuration (fixed for now)
    const sortBy = 'updateddate'
    const sortDirection: 'ASC' | 'DESC' = 'DESC'

    // Fetch LOB list for filter dropdown
    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const lobOptions = useMemo(
        () =>
            getUniqueLobs(lobSubLobData).map((lob) => ({
                value: lob.value,
                label: lob.label,
            })),
        [lobSubLobData]
    )

    // Build query params
    const queryParams: ProductListParams = useMemo(
        () => ({
            page: currentPage,
            pageSize,
            searchText: searchTerm || undefined,
            lobCode: lobFilter || undefined,
            status: statusFilter || undefined,
            productType:
                (typeFilter as 'PRODUCT' | 'RIDER' | 'COMBO') || undefined,
            sortBy,
            sortDirection,
        }),
        [
            currentPage,
            pageSize,
            searchTerm,
            lobFilter,
            statusFilter,
            typeFilter,
            sortBy,
            sortDirection,
        ]
    )

    // Fetch products
    const {
        data: productsData,
        isLoading,
        isFetching,
    } = useProductList(queryParams)

    const products = productsData?.data || []
    const totalCount = productsData?.totalCount || 0

    const hasActiveFilters = !!(
        searchTerm ||
        lobFilter ||
        statusFilter ||
        typeFilter
    )

    const handleClearFilters = () => {
        setSearchTerm('')
        setLobFilter('')
        setStatusFilter('')
        setTypeFilter('')
        setCurrentPage(1)
    }

    const handleCreateNew = () => {
        openProductWizard('create')
    }

    const handleEdit = (product: ProductMaster) => {
        openProductWizard('edit', product)
    }

    const handleClone = (product: ProductMaster) => {
        openCloneModal(product)
    }

    const handleView = (product: ProductMaster) => {
        navigate(`/config/products/${product.productid}`)
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
            {/* Header */}
            <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                <div className="max-w-7xl mx-auto px-6 py-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <div className="p-2 rounded-xl bg-primary-100 dark:bg-primary-900-20">
                                    <Package className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                                </div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {t('config.products.title', 'Products')}
                                </h1>
                            </div>
                            <p className="text-gray-500 dark:text-gray-400 ml-12">
                                {t(
                                    'config.products.subtitle',
                                    'Manage insurance product configurations'
                                )}
                            </p>
                        </div>

                        <Button
                            variant="primary"
                            size="md"
                            icon={<Plus />}
                            onClick={handleCreateNew}
                        >
                            {t('config.products.newProduct', 'New Product')}
                        </Button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 py-6">
                {/* Filter Bar */}
                <FilterBar
                    searchTerm={searchTerm}
                    onSearchChange={(value) => {
                        setSearchTerm(value)
                        setCurrentPage(1)
                    }}
                    lobFilter={lobFilter}
                    onLobChange={(value) => {
                        setLobFilter(value)
                        setCurrentPage(1)
                    }}
                    statusFilter={statusFilter}
                    onStatusChange={(value) => {
                        setStatusFilter(value)
                        setCurrentPage(1)
                    }}
                    typeFilter={typeFilter}
                    onTypeChange={(value) => {
                        setTypeFilter(value)
                        setCurrentPage(1)
                    }}
                    viewMode={viewMode}
                    onViewChange={setViewMode}
                    lobOptions={lobOptions}
                    onClearFilters={handleClearFilters}
                    hasActiveFilters={hasActiveFilters}
                />

                {/* Loading State */}
                {isLoading ? (
                    <LoadingSkeleton viewMode={viewMode} />
                ) : products.length === 0 ? (
                    /* Empty State */
                    <EmptyState onCreateNew={handleCreateNew} />
                ) : viewMode === 'grid' ? (
                    /* Grid View */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                        {products.map((product) => (
                            <ProductCard
                                key={product.productid}
                                product={product}
                                onEdit={() => handleEdit(product)}
                                onClone={() => handleClone(product)}
                                onView={() => handleView(product)}
                            />
                        ))}
                    </div>
                ) : (
                    /* List View */
                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-slate-700/50 border-b border-gray-200 dark:border-slate-700">
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'config.products.table.product',
                                                'Product'
                                            )}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'config.products.table.type',
                                                'Type'
                                            )}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'config.products.table.lob',
                                                'LOB'
                                            )}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'config.products.table.subLob',
                                                'Sub LOB'
                                            )}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'config.products.table.status',
                                                'Status'
                                            )}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'config.products.table.version',
                                                'Version'
                                            )}
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            {t(
                                                'config.products.table.actions',
                                                'Actions'
                                            )}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                    {products.map((product) => (
                                        <ProductRow
                                            key={product.productid}
                                            product={product}
                                            onEdit={() => handleEdit(product)}
                                            onClone={() => handleClone(product)}
                                            onView={() => handleView(product)}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <Pagination
                            currentPage={currentPage}
                            pageSize={pageSize}
                            totalCount={totalCount}
                            onPageChange={setCurrentPage}
                            className="px-4 py-3 border-t border-gray-200 dark:border-slate-700"
                        />
                    </div>
                )}

                {/* Grid Pagination */}
                {viewMode === 'grid' && products.length > 0 && (
                    <Pagination
                        currentPage={currentPage}
                        pageSize={pageSize}
                        totalCount={totalCount}
                        onPageChange={setCurrentPage}
                        className="mt-6 bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 px-4 py-3"
                    />
                )}

                {/* Fetching Indicator */}
                {isFetching && !isLoading && (
                    <div className="fixed bottom-6 right-6 bg-primary-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span className="text-sm">
                            {t('common.loading', 'Loading...')}
                        </span>
                    </div>
                )}
            </div>

            {/* Product Wizard Modal */}
            <ProductWizard />

            {/* Clone Product Modal */}
            <CloneProductModal />
        </div>
    )
}
