import { useDebouncedValue } from '@/hooks'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { useLanguage } from '@/context/LanguageContext'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { getLobDisplay, getUniqueLobs } from '@/services/lobService'
import { productService } from '@/services/reinsurance'
import type { PaginatedResponse, RiProduct, RIGroup } from '@/types/reinsurance'
import { useQuery } from '@tanstack/react-query'
import { Briefcase, Package, Shield } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '@/routes/paths'
import { API_ENDPOINTS } from '@/constants/api'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import type { Column, FilterGroup } from '../shared'
import { ActiveBadge, RiDataTable, RiPageHeader } from '../shared'
import { ProductCoveragesModal } from './ProductCoveragesModal'
import { RiGroupSelectionModal } from './RIProductConfig/Components'

export function Products() {
    const { t } = useLanguage()
    const navigate = useNavigate()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(25)

    // Filter states
    const [statusFilter, setStatusFilter] = useState<string>('')
    const [lobFilter, setLobFilter] = useState<string>('')

    const [coverageModalOpen, setCoverageModalOpen] = useState(false)
    const [selectedProduct, setSelectedProduct] = useState<RiProduct | null>(
        null
    )
    const [isRiGroupModalOpen, setIsRiGroupModalOpen] = useState(false)
    const [selectedProductForCession, setSelectedProductForCession] =
        useState<RiProduct | null>(null)

    const handleRiGroupSelected = (selectedGroup: RIGroup) => {
        if (!selectedProductForCession) return

        navigate(PATHS.REINSURANCE.MASTERS_CESSION_CONFIG_ADD, {
            state: {
                product: {
                    productCode: selectedProductForCession.productCode,
                    productName: selectedProductForCession.productname,
                    productId: selectedProductForCession.productid,
                },
                riGroup: {
                    id: selectedGroup.id,
                    groupCode: selectedGroup.groupCode,
                    groupName: selectedGroup.groupName,
                    groupType: selectedGroup.groupType,
                    lob: selectedGroup.lob,
                    description: selectedGroup.description,
                    effectiveFrom: selectedGroup.effectiveFrom,
                    effectiveTo: selectedGroup.effectiveTo,
                    isActive: selectedGroup.isActive,
                },
            },
        })

        setSelectedProductForCession(null)
    }

    // Action handlers
    const handleViewCoverages = (item: RiProduct) => {
        setSelectedProduct(item)
        setCoverageModalOpen(true)
    }

    const handleCessionConfig = async (item: RiProduct) => {
        // Step 1: Get the RI Product Group code for this product
        const riProductGroupCode = productGroupCodeMap[item.productid]

        if (riProductGroupCode && allRiGroups.length > 0) {
            // Step 2: Get the RI Program Group code (ripropgroup) from the master
            const riProgramGroupCode =
                productGroupToRiGroupMap[riProductGroupCode]

            if (riProgramGroupCode) {
                // Step 3: Find the RI Program Group with matching groupCode
                const matchingGroup = allRiGroups.find(
                    (group) => group.groupCode === riProgramGroupCode
                )

                if (matchingGroup) {
                    // Navigate directly with the mapped group
                    navigate(PATHS.REINSURANCE.MASTERS_CESSION_CONFIG_ADD, {
                        state: {
                            product: {
                                productCode: item.productCode,
                                productName: item.productname,
                                productId: item.productid,
                            },
                            riGroup: {
                                id: matchingGroup.id,
                                groupCode: matchingGroup.groupCode,
                                groupName: matchingGroup.groupName,
                                groupType: matchingGroup.groupType,
                                lob: matchingGroup.lob,
                                description: matchingGroup.description,
                                effectiveFrom: matchingGroup.effectiveFrom,
                                effectiveTo: matchingGroup.effectiveTo,
                                isActive: matchingGroup.isActive,
                            },
                        },
                    })
                    return
                }
            }
        }

        // Fallback: Show modal if no group is mapped or groups not loaded yet
        setSelectedProductForCession(item)
        setIsRiGroupModalOpen(true)
    }

    // Handler for Cession Mapping - navigates with product and productGroup
    const handleCessionMapping = (item: RiProduct) => {
        // Get the RI Product Group code for this product
        const riProductGroupCode = productGroupCodeMap[item.productid]

        if (riProductGroupCode) {
            // Get the full product group master details
            const productGroupMaster = productGroupMasterMap[riProductGroupCode]

            if (productGroupMaster) {
                // Navigate with both product and productGroup
                navigate(PATHS.REINSURANCE.MASTERS_CESSION_CONFIG_ADD, {
                    state: {
                        product: {
                            productCode: item.productCode,
                            productName: item.productname,
                            productId: item.productid,
                        },
                        productGroup: {
                            riproductgroupmasterid:
                                productGroupMaster.riproductgroupmasterid,
                            riproductgroupcode:
                                productGroupMaster.riproductgroupcode,
                            riproductgroupname:
                                productGroupMaster.riproductgroupname,
                            description: productGroupMaster.description,
                            status: productGroupMaster.status,
                        },
                    },
                })
                return
            }
        }

        // Fallback: Show modal to select RI Group if no product group is mapped
        setSelectedProductForCession(item)
        setIsRiGroupModalOpen(true)
    }

    const { data: lobSubLobData = [] } = useLobSubLobMaster()
    const debouncedSearchTerm = useDebouncedValue(searchTerm, 300)
    const { companycode, regcode } = getSelectedConfig()

    // Fetch RI Product Group Maps to show which group each product is mapped to
    const { data: productGroupMaps = [] } = useQuery({
        queryKey: ['ri', 'product-group-maps'],
        queryFn: async () => {
            try {
                const response = await apiClient.post<{
                    statusCode: number
                    response: Array<{
                        riproductgroupcode: string
                        productid: number
                    }>
                }>(API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MAP, {
                    riproductgroupcode: null,
                    companycode,
                    regcode,
                    appcode: 'INSURANCEAPP',
                })

                if (
                    response.data?.statusCode === 200 &&
                    response.data?.response
                ) {
                    return response.data.response
                }
                return []
            } catch (error) {
                console.error('Failed to fetch RI Product Group Maps:', error)
                return []
            }
        },
        staleTime: 10 * 60 * 1000,
    })

    // Fetch RI Product Group Masters to get full details including ripropgroup
    const { data: productGroupMasters = [] } = useQuery({
        queryKey: ['ri', 'product-group-masters', 'all'],
        queryFn: async () => {
            try {
                const response = await apiClient.post<{
                    statusCode: number
                    response: Array<{
                        riproductgroupmasterid: number
                        riproductgroupcode: string
                        riproductgroupname: string
                        description: string | null
                        status: string
                        ripropgroup: string
                    }>
                }>(API_ENDPOINTS.REINSURANCE.GET_RI_PRODUCT_GROUP_MASTER, {
                    riproductgroupmasterid: null,
                    riproductgroupcode: null,
                    riproductgroupname: null,
                    status: null,
                    companycode,
                    regcode,
                    appcode: 'INSURANCEAPP',
                })

                if (
                    response.data?.statusCode === 200 &&
                    response.data?.response
                ) {
                    return response.data.response
                }
                return []
            } catch (error) {
                console.error(
                    'Failed to fetch RI Product Group Masters:',
                    error
                )
                return []
            }
        },
        staleTime: 10 * 60 * 1000,
    })

    // Fetch all RI Groups for cession config navigation
    const { data: allRiGroups = [] } = useQuery({
        queryKey: ['ri', 'groups', 'all'],
        queryFn: async () => {
            try {
                const response = await apiClient.post<{
                    statusCode: number
                    response: RIGroup[]
                }>(API_ENDPOINTS.REINSURANCE.GET_RIGROUP, {
                    riprogramgroupid: null,
                    riprogramgroupcode: null,
                    riprogramgroupname: null,
                    riprogramgrouptype: null,
                    status: 'ACTV',
                    companycode,
                    regcode,
                    appcode: 'INSURANCEAPP',
                })

                if (
                    response.data?.statusCode === 200 &&
                    response.data?.response
                ) {
                    return response.data.response
                }
                return []
            } catch (error) {
                console.error('Failed to fetch RI Groups:', error)
                return []
            }
        },
        staleTime: 10 * 60 * 1000,
    })

    // Create a mapping of productid -> riproductgroupcode for quick lookup (for display)
    const productGroupCodeMap = useMemo(() => {
        const map: Record<string, string> = {}
        productGroupMaps.forEach((mapping) => {
            map[mapping.productid] = mapping.riproductgroupcode
        })
        return map
    }, [productGroupMaps])

    // Create a mapping of riproductgroupcode -> ripropgroup (RI Program Group code)
    const productGroupToRiGroupMap = useMemo(() => {
        const map: Record<string, string> = {}
        productGroupMasters.forEach((master) => {
            if (master.ripropgroup) {
                map[master.riproductgroupcode] = master.ripropgroup
            }
        })
        return map
    }, [productGroupMasters])

    // Create a mapping of riproductgroupcode -> full master details (for Cession Mapping)
    const productGroupMasterMap = useMemo(() => {
        const map: Record<
            string,
            {
                riproductgroupmasterid: number
                riproductgroupcode: string
                riproductgroupname: string
                description: string | null
                status: string
            }
        > = {}
        productGroupMasters.forEach((master) => {
            map[master.riproductgroupcode] = {
                riproductgroupmasterid: master.riproductgroupmasterid,
                riproductgroupcode: master.riproductgroupcode,
                riproductgroupname: master.riproductgroupname,
                description: master.description,
                status: master.status,
            }
        })
        return map
    }, [productGroupMasters])

    const EMPTY_DATA: PaginatedResponse<RiProduct> = {
        data: [],
        total: 0,
        page: 1,
        pageSize: 25,
        totalPages: 0,
    }

    // Map filter value to API status parameter
    const apiStatusFilter = statusFilter || 'all'

    const {
        data = EMPTY_DATA,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: queryKeys.reinsurance.riProducts.list({
            page,
            pageSize,
            searchTerm: debouncedSearchTerm,
            status: apiStatusFilter,
        }),
        queryFn: () =>
            productService.list({
                page,
                pageSize,
                searchTerm: debouncedSearchTerm,
                status: apiStatusFilter,
            }),
        ...CACHE_TIMES.STATIC,
    })

    // Get unique LOB options for filter dropdown
    const lobOptions = useMemo(() => {
        return getUniqueLobs(lobSubLobData).map((lob) => ({
            value: lob.value,
            label: lob.label,
        }))
    }, [lobSubLobData])

    // Filter and map table data
    const tableData = useMemo(() => {
        let filteredData = data.data

        // Apply LOB filter if selected
        if (lobFilter) {
            filteredData = filteredData.filter((item) => item.lob === lobFilter)
        }

        return filteredData.map((item, index) => ({
            ...item,
            id: item.productid
                ? `${item.productid}-${index}`
                : `product-${index}`,
        }))
    }, [data.data, lobFilter])

    // Calculate filtered total for pagination
    const filteredTotal = useMemo(() => {
        if (!lobFilter) return data.total
        return tableData.length
    }, [lobFilter, data.total, tableData.length])

    const columns: Column<RiProduct & { id: string }>[] = [
        {
            key: 'productid',
            header: t('reinsurance.pages.products.productId', 'Product Id'),
            width: '12%',
            render: (item) => (
                <span className="font-mono text-sm text-gray-700 dark:text-gray-300">
                    {item.productid}
                </span>
            ),
        },
        {
            key: 'productname',
            header: t('reinsurance.tables.headers.productName', 'Product Name'),
            width: '28%',
            render: (item) => (
                <div>
                    <div className="font-medium text-gray-900 dark:text-white text-sm">
                        {item.productname}
                    </div>
                    {item.shortform && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            {item.shortform}
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'lob',
            header: t(
                'reinsurance.tables.headers.lineOfBusiness',
                'Line of Business'
            ),
            width: '22%',
            render: (item) => {
                const lobName = getLobDisplay(lobSubLobData, item.lob)
                return (
                    <div className="flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 shrink-0" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                            {lobName}
                        </span>
                    </div>
                )
            },
        },
        {
            key: 'riProductGroup',
            header: t(
                'reinsurance.pages.products.riProductGroup',
                'Reinsurance Product Name'
            ),
            width: '25%',
            render: (item) => {
                const groupCode = productGroupCodeMap[item.productid]
                const groupName = groupCode
                    ? productGroupMasterMap[groupCode]?.riproductgroupname
                    : null
                return groupName || groupCode ? (
                    <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                        {groupName || groupCode}
                    </span>
                ) : (
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                        -
                    </span>
                )
            },
        },
        {
            key: 'isActive',
            header: t('reinsurance.common.status', 'Status'),
            width: '10%',
            render: (item) => <ActiveBadge isActive={item.isActive} />,
        },
    ]

    // Build filter groups for modal
    const filterGroups: FilterGroup[] = useMemo(
        () => [
            {
                key: 'status',
                label: t('reinsurance.common.status', 'Status'),
                options: [
                    {
                        label: t('reinsurance.filters.active', 'Active'),
                        value: 'active',
                    },
                    {
                        label: t('reinsurance.filters.inactive', 'Inactive'),
                        value: 'inactive',
                    },
                ],
                value: statusFilter,
                onChange: (value: string) => {
                    setStatusFilter(value)
                    setPage(1)
                },
                placeholder: t(
                    'reinsurance.pages.products.selectStatus',
                    'Select Status'
                ),
            },
            {
                key: 'lob',
                label: t(
                    'reinsurance.tables.headers.lineOfBusiness',
                    'Line of Business'
                ),
                options: lobOptions,
                value: lobFilter,
                onChange: (value: string) => {
                    setLobFilter(value)
                    setPage(1)
                },
                placeholder: t(
                    'reinsurance.filters.selectLob',
                    'Select Line of Business'
                ),
            },
        ],
        [t, statusFilter, lobFilter, lobOptions]
    )

    // Check if any filters are active
    const hasActiveFilters = !!statusFilter || !!lobFilter

    return (
        <div className="p-4 sm:p-6">
            <RiPageHeader
                title={t(
                    'reinsurance.pages.products.title',
                    'Underwriting Products'
                )}
                subtitle={
                    isLoading
                        ? t(
                              'reinsurance.pages.products.subtitleLoading',
                              'View Underwriting Products...'
                          )
                        : hasActiveFilters
                          ? `${filteredTotal} of ${data.total} ${t('reinsurance.pages.products.subtitle', 'Underwriting Products')}`
                          : `${data.total} ${t('reinsurance.pages.products.subtitle', 'Underwriting Products')}`
                }
                icon={Package}
                searchPlaceholder={t(
                    'reinsurance.pages.products.searchPlaceholder',
                    'Search by name, code, or LOB...'
                )}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                onRefresh={refetch}
                filterGroups={filterGroups}
            />

            <RiDataTable
                data={tableData}
                compact
                actionsVariant="inline"
                columns={columns}
                isLoading={isLoading}
                page={page}
                pageSize={pageSize}
                total={filteredTotal}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                actions={useMemo(
                    () => [
                        {
                            label: t(
                                'reinsurance.pages.products.viewCoverages',
                                'View Coverages'
                            ),
                            icon: Shield,
                            onClick: handleViewCoverages,
                        },
                    ],
                    [t, handleViewCoverages]
                )}
                emptyMessage={
                    searchTerm
                        ? t(
                              'reinsurance.pages.products.noMatch',
                              'No products match "{{term}}"',
                              { term: searchTerm }
                          )
                        : hasActiveFilters
                          ? t(
                                'reinsurance.pages.products.noFilterMatch',
                                'No products match the selected filters'
                            )
                          : t(
                                'reinsurance.pages.products.noData',
                                'No products found'
                            )
                }
            />

            <ProductCoveragesModal
                isOpen={coverageModalOpen}
                product={selectedProduct}
                onClose={() => {
                    setCoverageModalOpen(false)
                    setSelectedProduct(null)
                }}
            />

            <RiGroupSelectionModal
                isOpen={isRiGroupModalOpen}
                onSelect={handleRiGroupSelected}
                onClose={() => {
                    setIsRiGroupModalOpen(false)
                    setSelectedProductForCession(null)
                }}
                productId={selectedProductForCession?.productid}
            />
        </div>
    )
}

export default Products
