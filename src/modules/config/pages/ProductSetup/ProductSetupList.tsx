import {
    Package,
    Plus,
    LayoutGrid,
    LayoutList,
    Settings,
    Repeat,
    Code,
    History,
    Fingerprint,
    Lock,
    LucideIcon,
} from 'lucide-react'
import clsx from 'clsx'
import { useState, useMemo, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import {
    IconButton,
    LoadingPlaceholder,
    Tooltip,
    ListingHeader,
    StatusBadge,
    Table,
    Pagination,
    type FilterField,
    type Column,
} from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore } from '@/store/authStore'

import { PRODUCTS_PAGE_SIZE } from '../../constants'
import { useProductList, useLobSubLobFieldMasters } from '../../hooks'

import type {
    ProductMaster,
    ProductListParams,
} from '../../types/ProductSetup/ProductSetup.types'

import { AddNewProductModal } from './AddNewProductModal'
import { ProductCard, EmptyState } from './components'

export default function ProductSetupList({
    isEmbedded = false,
    title,
    subtitle,
    icon: Icon,
    aside,
    onTypeChange,
}: {
    isEmbedded?: boolean
    title?: string
    subtitle?: string
    icon?: LucideIcon
    aside?: React.ReactNode
    onTypeChange?: (type: string) => void
} = {}) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { selectedConfig, setSelectedConfig } = useAuthStore()

    const [isAddModalOpen, setIsAddModalOpen] = useState(false)

    // View state
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('list')
    const [currentPage, setCurrentPage] = useState(1)
    const [filterOpen, setFilterOpen] = useState(false)
    const pageSize = PRODUCTS_PAGE_SIZE

    // Search and Filters state
    const [searchTerm, setSearchTerm] = useState('')
    const [filterValues, setFilterValues] = useState<Record<string, string>>({
        lob: '',
        sublob: '',
        status: '',
        type: 'PRODUCT',
    })

    // Notify parent of initial type on mount
    useEffect(() => {
        if (isEmbedded && onTypeChange) {
            onTypeChange(filterValues.type || 'PRODUCT')
        }
    }, [isEmbedded, onTypeChange])

    useEffect(() => {
        setSelectedConfig({
            ...selectedConfig,
            lob: null,
            sublob: null,
            productid: null,
            productname: null,
            riderid: null,
            prodtype: null,
            transactioncode: null,
            transactionname: null,
            calcstep: null,
            versionid: null,
            ratetype: null,
            from: null,
        })
    }, [])

    // Action Handlers
    const handleBaseSetup = useCallback(
        (product: ProductMaster) => {
            const pType = product.producttype || product.prodtype || 'PRODUCT'
            const isRider = pType === 'RIDER'
            setSelectedConfig({
                ...selectedConfig,
                lob: product.lobcode,
                sublob: product.sublobcode,
                productid: isRider ? null : product.productid,
                riderid: isRider ? product.productid : null,
                productname: product.productname,
                prodtype: pType,
                versionid: product.version
                    ? String(product.version)
                    : String(1),
                // transactioncode: 'ISSU',
                // calcstep: 'NBQUOTE',
                from: 'PRODUCTLEVEL',
            })
            navigate(`/config/products/${product.productid}/base-setup`, {
                state: { product },
            })
        },
        [navigate, selectedConfig, setSelectedConfig]
    )

    const handleTransactionSetup = useCallback(
        (product: ProductMaster) => {
            const pType = product.producttype || product.prodtype || 'PRODUCT'
            const isRider = pType === 'RIDER'
            setSelectedConfig({
                ...selectedConfig,
                lob: product.lobcode,
                sublob: product.sublobcode,
                productid: isRider ? null : product.productid,
                riderid: isRider ? product.productid : null,
                productname: product.productname,
                prodtype: pType,
                versionid: product.version
                    ? String(product.version)
                    : String(1),
                // transactioncode: 'ISSU',
                // calcstep: 'NBQUOTE',
                from: 'PRODUCTLEVEL',
            })
            navigate(`/config/products/${product.productid}/transactions`, {
                state: { product },
            })
        },
        [navigate, selectedConfig, setSelectedConfig]
    )

    const handleApiSetup = useCallback(
        (product: ProductMaster) => {
            const pType = product.producttype || product.prodtype || 'PRODUCT'
            const isRider = pType === 'RIDER'
            setSelectedConfig({
                ...selectedConfig,
                lob: product.lobcode,
                sublob: product.sublobcode,
                productid: isRider ? null : product.productid,
                riderid: isRider ? product.productid : null,
                productname: product.productname,
                prodtype: pType,
                versionid: product.version
                    ? String(product.version)
                    : String(1),
                from: 'PRODUCTLEVEL',
            })
            navigate(`/config/api-config`)
        },
        [navigate, selectedConfig, setSelectedConfig]
    )

    const handleProductVersion = useCallback(
        (product: ProductMaster) => {
            const pType = product.producttype || product.prodtype || 'PRODUCT'
            const isRider = pType === 'RIDER'
            setSelectedConfig({
                ...selectedConfig,
                lob: product.lobcode,
                sublob: product.sublobcode,
                productid: isRider ? null : product.productid,
                riderid: isRider ? product.productid : null,
                productname: product.productname,
                prodtype: pType,
                versionid: product.version
                    ? String(product.version)
                    : String(1),
                // transactioncode: 'ISSU',
                // calcstep: 'NBQUOTE',
                from: 'PRODUCTLEVEL',
            })
            navigate(`/config/products/${product.productid}/versions`)
        },
        [navigate, selectedConfig, setSelectedConfig]
    )

    const handleUinDetails = useCallback(
        (product: ProductMaster) => {
            const pType = product.producttype || product.prodtype || 'PRODUCT'
            const isRider = pType === 'RIDER'
            setSelectedConfig({
                ...selectedConfig,
                lob: product.lobcode,
                sublob: product.sublobcode,
                productid: isRider ? null : product.productid,
                riderid: isRider ? product.productid : null,
                productname: product.productname,
                prodtype: pType,
                versionid: product.version
                    ? String(product.version)
                    : String(1),
                from: 'PRODUCTLEVEL',
            })
            navigate(`/config/products/${product.productid}/uin`)
        },
        [navigate, selectedConfig, setSelectedConfig]
    )

    const handleCreateNew = () => {
        setIsAddModalOpen(true)
    }

    // Table Columns Definition
    const columns: Column<ProductMaster>[] = useMemo(
        () => [
            {
                key: 'productid',
                header: t('config.products.table.id', 'Product Id'),
                width: '120px',
                render: (product) => (
                    <span className="text-xs font-semibold text-slate-500 tracking-wider">
                        {product?.productid}
                    </span>
                ),
            },
            {
                key: 'productname',
                header: t('config.products.table.product', 'Product'),
                render: (product) => (
                    <div className="flex items-center gap-3">
                        {/* <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/10 flex items-center justify-center shrink-0 group-hover/row:scale-105 transition-transform">
                        <Package className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div> */}
                        <div>
                            <div className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                {product?.productname}
                                {product?.islocked && (
                                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                                )}
                            </div>
                        </div>
                    </div>
                ),
            },
            {
                key: 'lob',
                header: t('config.products.table.lob', 'LOB'),
                render: (product) => (
                    <div>
                        <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {product?.lobname}
                        </div>
                    </div>
                ),
            },
            {
                key: 'sublob',
                header: t('config.products.table.subLob', 'Sub LOB'),
                render: (product) => (
                    <div>
                        <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {product?.sublobname}
                        </div>
                    </div>
                ),
            },
            ...(isEmbedded
                ? []
                : [
                      {
                          key: 'status',
                          header: t('config.products.table.status', 'Status'),
                          render: (product: ProductMaster) => (
                              <StatusBadge status={product?.status} />
                          ),
                      },
                  ]),
            {
                key: 'version',
                header: t('config.products.table.version', 'Ver'),
                align: 'center' as const,
                render: (product: ProductMaster) => (
                    <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        {product?.version}
                    </div>
                ),
            },
            {
                key: 'actions',
                header: t('config.products.table.actions', 'Process Chain'),
                align: 'right',
                render: (product) => (
                    <div className="flex items-center justify-end gap-0.5">
                        <Tooltip
                            content={t(
                                'config.productSetup.actions.baseSetup',
                                'Base Setup'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Settings className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleBaseSetup(product)
                                }}
                                aria-label="Base Setup"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'config.productSetup.actions.apiSetup',
                                'API Setup'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Code className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleApiSetup(product)
                                }}
                                aria-label="API Setup"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'config.productSetup.actions.productVersion',
                                'Product Version'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<History className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleProductVersion(product)
                                }}
                                aria-label="Product Version"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'config.productSetup.actions.transactionSetup',
                                'Transaction Setup'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Repeat className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleTransactionSetup(product)
                                }}
                                aria-label="Transaction Setup"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                        <Tooltip
                            content={t(
                                'config.productSetup.actions.uinDetails',
                                'UIN Details'
                            )}
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Fingerprint className="w-4 h-4" />}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    handleUinDetails(product)
                                }}
                                aria-label="UIN Details"
                                className="p-1.5! rounded-md! w-auto! h-auto! text-slate-400! hover:text-primary-600! dark:hover:text-primary-400! hover:bg-primary-50! dark:hover:bg-primary-900/20!"
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [
            t,
            handleBaseSetup,
            handleTransactionSetup,
            handleApiSetup,
            handleProductVersion,
            handleUinDetails,
        ]
    )

    // Build query params for ALL data (client-side filtering)
    const queryParams: ProductListParams = useMemo(
        () => ({
            page: 1,
            pageSize: 1000,
            sortBy: 'updateddate',
            sortDirection: 'DESC',
        }),
        []
    )

    // Fetch products
    const {
        data: productsData,
        isLoading,
        isFetching,
    } = useProductList(queryParams)

    // Fetch LOB/Sub-LOB masters for filters
    const { lobOptions, sublobOptions } = useLobSubLobFieldMasters({
        selectedConfig,
        selectedLob: filterValues.lob,
    })

    const allProducts = productsData?.data || []

    // Client-side filtering logic
    const filteredProducts = useMemo(() => {
        return allProducts.filter((product) => {
            // 1. Type filter (Tabs)
            const pType = product.producttype
            if (filterValues.type && pType !== filterValues.type) {
                return false
            }

            // 2. LOB filter
            if (filterValues.lob && product.lobcode !== filterValues.lob) {
                return false
            }

            // 2b. Sub-LOB filter
            if (
                filterValues.sublob &&
                product.sublobcode !== filterValues.sublob
            ) {
                return false
            }

            // 3. Status filter
            if (filterValues.status && product.status !== filterValues.status) {
                return false
            }

            // 4. Search filter
            if (searchTerm) {
                const lowerSearch = searchTerm.toLowerCase()
                const matchesName = product.productname
                    ?.toLowerCase()
                    .includes(lowerSearch)
                const matchesId = String(product.productid)
                    .toLowerCase()
                    .includes(lowerSearch)
                if (!matchesName && !matchesId) return false
            }

            return true
        })
    }, [
        allProducts,
        filterValues.type,
        filterValues.lob,
        filterValues.sublob,
        filterValues.status,
        searchTerm,
    ])

    const totalCount = filteredProducts.length
    const paginatedProducts = useMemo(() => {
        const start = (currentPage - 1) * pageSize
        return filteredProducts.slice(start, start + pageSize)
    }, [filteredProducts, currentPage, pageSize])

    // Clear sublob when lob changes
    useEffect(() => {
        setFilterValues((prev) => ({ ...prev, sublob: '' }))
    }, [filterValues.lob])

    // Filter fields for ListingHeader
    const filters: FilterField[] = useMemo(
        () => [
            {
                id: 'lob',
                label: t('config.products.table.lob', 'Domain / LOB'),
                type: 'select',
                options: lobOptions,
                placeholder: t('config.products.allLOBs', 'All LOBs'),
            },
            {
                id: 'sublob',
                label: t('config.products.table.subLob', 'Sub LOB'),
                type: 'select',
                options: sublobOptions,
                placeholder: t('config.products.allSubLOBs', 'All Sub LOBs'),
                disabled: !filterValues.lob,
            },
            {
                id: 'status',
                label: t('config.products.table.status', 'Status'),
                type: 'select',
                options: [
                    {
                        value: 'ACTV',
                        label: t('config.products.status.active', 'Active'),
                    },
                    {
                        value: 'INACTV',
                        label: t('config.products.status.inactive', 'Inactive'),
                    },
                ],
                placeholder: t('config.products.allStatuses', 'All Status'),
            },
        ],
        [t, lobOptions, sublobOptions, filterValues.lob]
    )

    const handleFilterChange = (id: string, value: string) => {
        setFilterValues((prev) => ({ ...prev, [id]: value }))
        setCurrentPage(1)
    }

    const handleClearFilters = () => {
        setSearchTerm('')
        setFilterValues({ lob: '', sublob: '', status: '', type: 'PRODUCT' })
        setCurrentPage(1)
    }

    // Exclude 'type' from filterValues passed to ListingHeader to fix badge count (1 showing)
    const headerFilterValues = useMemo(() => {
        const { type: _, ...rest } = filterValues
        return rest
    }, [filterValues])

    return (
        <div
            className={clsx(
                isEmbedded
                    ? 'w-full'
                    : 'min-h-screen bg-slate-50 dark:bg-slate-950 pb-20'
            )}
        >
            <div
                className={clsx(
                    'pt-0 pb-4 space-y-1',
                    !isEmbedded && 'px-2 sm:px-2 lg:px-1'
                )}
            >
                <ListingHeader
                    title={
                        title || t('config.productSetup.title', 'Product Setup')
                    }
                    subtitle={
                        subtitle ||
                        t(
                            'config.productSetup.subtitle',
                            'Configure core product components and business rules across the enterprise.'
                        )
                    }
                    icon={(Icon || Package) as LucideIcon}
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder={t(
                        'config.products.searchPlaceholder',
                        'Search products...'
                    )}
                    tabGroups={[
                        {
                            key: 'productType',
                            tabs: [
                                {
                                    id: 'PRODUCT',
                                    label: t(
                                        'config.products.type.product',
                                        'Product'
                                    ),
                                },
                                {
                                    id: 'RIDER',
                                    label: t(
                                        'config.products.type.rider',
                                        'Rider'
                                    ),
                                },
                                {
                                    id: 'COMBO',
                                    label: t(
                                        'config.products.type.combo',
                                        'Combo'
                                    ),
                                },
                            ],
                            activeTab: filterValues.type || 'PRODUCT',
                            onTabChange: (tab) => {
                                handleFilterChange('type', tab)
                                onTypeChange?.(tab)
                            },
                        },
                    ]}
                    filters={filters}
                    filterValues={headerFilterValues}
                    onFilterChange={handleFilterChange}
                    onFilterClear={handleClearFilters}
                    filterMode="inline"
                    filterOpen={filterOpen}
                    onFilterOpenChange={setFilterOpen}
                    actions={[
                        {
                            key: 'viewToggle',
                            label: viewMode === 'list' ? 'Grid' : 'Table',
                            icon:
                                viewMode === 'list' ? (
                                    <LayoutGrid className="w-4 h-4" />
                                ) : (
                                    <LayoutList className="w-4 h-4" />
                                ),
                            onClick: () =>
                                setViewMode((prev) =>
                                    prev === 'list' ? 'grid' : 'list'
                                ),
                            variant: 'outline',
                            iconOnly: true,
                        },
                        {
                            key: 'add',
                            label:
                                filterValues.type === 'RIDER'
                                    ? t('config.products.newRider', 'New Rider')
                                    : filterValues.type === 'COMBO'
                                      ? t(
                                            'config.products.newCombo',
                                            'New Combo'
                                        )
                                      : t(
                                            'config.products.newProduct',
                                            'New Product'
                                        ),
                            icon: <Plus />,
                            onClick: handleCreateNew,
                            variant: 'primary',
                        },
                    ]}
                />

                <div
                    className={clsx(
                        aside &&
                            'grid lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-8 min-h-0'
                    )}
                >
                    <div
                        className={clsx(
                            aside && 'lg:col-span-2 xl:col-span-3 min-w-0'
                        )}
                    >
                        {/* Loading State */}
                        {isLoading ? (
                            <div className="flex items-center justify-center min-h-[400px]">
                                <LoadingPlaceholder
                                    size="lg"
                                    message={t(
                                        'common.loading',
                                        'Syncing product configurations...'
                                    )}
                                />
                            </div>
                        ) : filteredProducts?.length === 0 ? (
                            <EmptyState onCreateNew={handleCreateNew} />
                        ) : viewMode === 'grid' ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in duration-500">
                                {paginatedProducts?.map((product) => (
                                    <ProductCard
                                        key={product?.productid}
                                        product={product}
                                        onBaseSetup={() =>
                                            handleBaseSetup(product)
                                        }
                                        onTransactionSetup={() =>
                                            handleTransactionSetup(product)
                                        }
                                        onApiSetup={() =>
                                            handleApiSetup(product)
                                        }
                                        onProductVersion={() =>
                                            handleProductVersion(product)
                                        }
                                        onUinDetails={() =>
                                            handleUinDetails(product)
                                        }
                                    />
                                ))}
                            </div>
                        ) : (
                            <Table
                                columns={columns}
                                data={paginatedProducts}
                                keyField="productid"
                                onRowClick={handleBaseSetup}
                                className="animate-in fade-in slide-in-from-bottom-4 duration-700"
                                pagination={{
                                    currentPage,
                                    totalPages: Math.ceil(
                                        totalCount / pageSize
                                    ),
                                    totalItems: totalCount,
                                    pageSize,
                                    onPageChange: setCurrentPage,
                                }}
                            />
                        )}

                        {/* Grid Pagination */}
                        {viewMode === 'grid' &&
                        paginatedProducts?.length > 0 ? (
                            <Pagination
                                currentPage={currentPage}
                                pageSize={pageSize}
                                totalCount={totalCount}
                                onPageChange={setCurrentPage}
                                className="mt-6 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 px-6 py-4 shadow-xs"
                            />
                        ) : null}

                        {/* Fetching Indicator */}
                        {isFetching && !isLoading ? (
                            <div className="fixed bottom-6 right-6 bg-primary-600 dark:bg-primary-500 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-4">
                                <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                                <span className="text-sm font-bold tracking-wide uppercase">
                                    {t('common.syncing', 'Syncing...')}
                                </span>
                            </div>
                        ) : null}
                    </div>

                    {aside ? (
                        <div className="lg:col-span-1 min-w-0 pt-0 xl:pt-1">
                            {aside}
                        </div>
                    ) : null}
                </div>
            </div>

            {/* Quick-add modal (Create / Copy) */}
            <AddNewProductModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                productType={filterValues.type || 'PRODUCT'}
            />
        </div>
    )
}
