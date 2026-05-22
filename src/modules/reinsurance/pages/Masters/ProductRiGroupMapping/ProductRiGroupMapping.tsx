/**
 * ProductRi Group Mapping Page
 * Lists products with mapping action for RI Coverage Group configuration
 */
import type { RiProduct } from '@/types/reinsurance'
import { Briefcase, GitBranch } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/context/LanguageContext'
import type { Column } from '../../shared'
import { ActiveBadge, RiDataTable, RiPageHeader } from '../../shared'
import { useProductRiGroupMapping } from './hooks/useProductRiGroupMapping'

export function ProductRiGroupMapping() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        loadData,
    } = useProductRiGroupMapping()

    const handleMapping = (product: RiProduct) => {
        navigate(
            `/reinsurance/masters/product-cover-mapping/${product.productCode}`,
            { state: { product } }
        )
    }

    const columns: Column<RiProduct>[] = [
        {
            key: 'productCode',
            header: t('reinsurance.common.productId', 'Product ID'),
            width: '130px',
            sortable: true,
            render: (item) => (
                <span className="font-mono text-xs text-gray-700 dark:text-gray-300">
                    {item.productCode}
                </span>
            ),
        },
        {
            key: 'productName',
            header: t('reinsurance.tables.headers.productName', 'Product Name'),
            width: '35%',
            sortable: true,
            render: (item) => (
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {item.productName}
                </span>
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
                <div className="flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 shrink-0" />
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
    ]

    // Ensure unique IDs for table rows
    const tableData = data.data.map((item, index) => ({
        ...item,
        id:
            item.productId || item.productCode
                ? `${item.productId || item.productCode}-${index}`
                : `product-${index}`,
    }))

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.productCoverMapping.title',
                    'Product Cover Mapping'
                )}
                subtitle={t(
                    'reinsurance.pages.productRiGroupMapping.subtitle',
                    'Map products to RI Coverage Groups and their coverages'
                )}
                icon={GitBranch}
                searchPlaceholder={t(
                    'reinsurance.pages.productRiGroupMapping.searchPlaceholder',
                    'Search products...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onRefresh={loadData}
            />

            <RiDataTable
                data={tableData}
                columns={columns}
                isLoading={isLoading}
                compact
                actionsVariant="inline"
                actions={[
                    {
                        label: t(
                            'reinsurance.pages.productRiGroupMapping.mapping',
                            'Mapping'
                        ),
                        icon: GitBranch,
                        onClick: (item) => handleMapping(item),
                    },
                ]}
                page={page}
                pageSize={pageSize}
                total={data.total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyMessage={t(
                    'reinsurance.pages.productRiGroupMapping.noData',
                    'No products found. Please check your API connection.'
                )}
            />
        </div>
    )
}

export default ProductRiGroupMapping
