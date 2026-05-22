/**
 * Product Cover Mapping Page
 * Lists products with mapping action for cover configuration
 */
import { useDebouncedValue } from '@/hooks'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { productService } from '@/services/reinsurance'
import type { PaginatedResponse, RiProduct } from '@/types/reinsurance'
import { useQuery } from '@tanstack/react-query'
import { Briefcase, GitBranch, Package } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Column } from '../../shared'
import { ActiveBadge, RiDataTable, RiPageHeader } from '../../shared'
export function ProductCoverMapping() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const debouncedSearchTerm = useDebouncedValue(searchTerm, 300)

    const EMPTY_DATA: PaginatedResponse<RiProduct> = {
        data: [],
        total: 0,
        page: 1,
        pageSize: 10,
        totalPages: 0,
    }

    const {
        data = EMPTY_DATA,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: queryKeys.reinsurance.riProducts.list({
            page,
            pageSize,
            searchTerm: debouncedSearchTerm,
        }),
        queryFn: () =>
            productService.list({
                page,
                pageSize,
                searchTerm: debouncedSearchTerm,
            }),
        ...CACHE_TIMES.STATIC,
    })

    const handleMapping = (item: RiProduct) => {
        navigate(
            `/reinsurance/masters/product-cover-mapping/${item.productid || item.productCode}`,
            { state: { product: item } }
        )
    }

    // Ensure each row has a unique `id` required by `RiDataTable`.
    // If `id` is missing, the action menu can appear for all rows (same undefined id).
    // Use index as fallback to ensure uniqueness if productid has duplicates
    const tableData = data.data.map((d, index) => ({
        ...d,
        id: d.productid ? `${d.productid}-${index}` : `product-${index}`,
    })) as Array<RiProduct & { id: string }>

    const columns: Column<RiProduct>[] = [
        {
            key: 'productid',
            header: t('reinsurance.common.code', 'Code'),
            width: '130px',
            sortable: true,
            render: (item) => (
                <span className="font-mono text-sm font-medium text-gray-900 dark:text-white">
                    {item.productid}
                </span>
            ),
        },
        {
            key: 'productname',
            header: t('reinsurance.tables.headers.productName', 'Product Name'),
            width: '35%',
            sortable: true,
            render: (item) => (
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-violet-100 dark:bg-violet-900/30 rounded-lg shrink-0">
                        <Package className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 dark:text-white truncate">
                            {item.productname}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: 'lobName',
            header: t(
                'reinsurance.tables.headers.lineOfBusiness',
                'Line of Business'
            ),
            width: '250px',
            render: (item) => (
                <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-gray-400 dark:text-gray-500 shrink-0" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                        {item.lobName}
                    </span>
                </div>
            ),
        },
        {
            key: 'isActive',
            header: t('reinsurance.common.status', 'Status'),
            width: '110px',
            render: (item) => <ActiveBadge isActive={item.isActive} />,
        },
        {
            key: 'actions',
            header: t('common.actions', 'Actions'),
            width: '130px',
            render: (item) => (
                <button
                    onClick={() => handleMapping(item)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
                >
                    <GitBranch className="w-4 h-4" />
                    {t(
                        'reinsurance.pages.productCoverMapping.mapping',
                        'Mapping'
                    )}
                </button>
            ),
        },
    ]
    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.productRiGroupMapping.title',
                    'Product RI Group Mapping'
                )}
                subtitle={t(
                    'reinsurance.pages.productCoverMapping.subtitle',
                    'Configure cover mappings for reinsurance products'
                )}
                icon={GitBranch}
                searchPlaceholder={t(
                    'reinsurance.pages.productCoverMapping.searchPlaceholder',
                    'Search products...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onRefresh={refetch}
            />

            <RiDataTable
                data={tableData}
                columns={columns}
                isLoading={isLoading}
                page={page}
                pageSize={pageSize}
                total={data.total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyMessage={t(
                    'reinsurance.pages.productCoverMapping.noData',
                    'No products found'
                )}
            />
        </div>
    )
}

export default ProductCoverMapping
