/**
 * useProductRiGroupMapping - Hook for managing ProductRI Group Mapping listing and modal
 */
import { API_ENDPOINTS } from '@/constants/api'
import { useDebouncedValue } from '@/hooks'
import {
    productRiCoverageGroupService,
    type ProductRiCoverageGroupMappingItem,
    type RICoverageGroupMappingItem,
} from '@/services/reinsurance'
import type { RiProduct } from '@/types/reinsurance'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import {
    fetchLobSubLobMaster,
    getLobDisplay,
    type LobSubLobMasterItem,
} from '@/services/lobService'
import { useCallback, useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'

// Product API response interface
interface ProductApiResponse {
    productid: number
    productname: string
    shortform: string | null
    version: number
    prodtype: string
    description: string
    status: string
    lob: string
    sublob: string
    companycode: string
    regcode: string
}

// Map API product to RiProduct
const mapApiProduct = (
    product: ProductApiResponse,
    lobData?: LobSubLobMasterItem[]
): RiProduct => ({
    id: product.productid.toString(),
    productCode: product.productid.toString(),
    productName: product.productname,
    productShortName: product.shortform || product.productname,
    lobId: product.lob,
    lobName: lobData ? getLobDisplay(lobData, product.lob) : product.lob,
    departmentId: product.sublob || '',
    departmentName: product.sublob || '',
    policyType: product.prodtype,
    isPolicyCessionRequired: false,
    isClaimCessionRequired: false,
    description: product.description,
    isActive: product.status === 'ACTV',
    createdAt: new Date().toISOString(),
    createdBy: '',
    updatedAt: new Date().toISOString(),
    updatedBy: '',
    // Additional required fields
    groupCode: '',
    groupName: '',
    lob: product.lob,
    productid: product.productid.toString(),
    productname: product.productname,
    shortform: product.shortform || product.productname,
})

const EMPTY_DATA: { data: RiProduct[]; total: number } = { data: [], total: 0 }

export function useProductRiGroupMapping() {
    // Product listing state
    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    // Track products with unmapped coverages
    const [productsWithUnmappedCoverages, setProductsWithUnmappedCoverages] =
        useState<Set<string>>(new Set())

    // Modal state
    const [selectedProduct, setSelectedProduct] = useState<RiProduct | null>(
        null
    )
    const [isMappingModalOpen, setIsMappingModalOpen] = useState(false)

    // Coverage detail modal state (nested modal)
    const [selectedCoverageGroup, setSelectedCoverageGroup] = useState<{
        code: string
        name: string
    } | null>(null)
    const [isCoverageDetailModalOpen, setIsCoverageDetailModalOpen] =
        useState(false)

    // Mapping data state
    const [existingMappings, setExistingMappings] = useState<
        ProductRiCoverageGroupMappingItem[]
    >([])
    const [isLoadingMappings, setIsLoadingMappings] = useState(false)

    // Coverage group list (from GetCoverageGroupMaster - for dropdown)
    const [coverageGroupList, setCoverageGroupList] = useState<
        Array<{ code: string; name: string; lob: string }>
    >([])

    // Coverages for selected group (from GetCoverageMaster - for detail modal)
    const [coveragesForGroup, setCoveragesForGroup] = useState<
        RICoverageGroupMappingItem[]
    >([])
    const [isLoadingCoverages, setIsLoadingCoverages] = useState(false)

    const debouncedSearchTerm = useDebouncedValue(searchTerm, 300)

    // Check for unmapped coverages for products
    const checkUnmappedCoverages = useCallback(
        async (products: RiProduct[]) => {
            const { regcode, companycode } = getSelectedConfig()
            const unmappedSet = new Set<string>()

            await Promise.all(
                products.map(async (product) => {
                    try {
                        // Fetch all coverages for this product
                        const coverageResponse = await apiClient.post(
                            API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE
                                .GET_PRODUCT_MAP,
                            {
                                productid: Number(product.productCode),
                                companycode,
                                regcode,
                                riderid: '0',
                                transactioncode: 'ISSU',
                                calcstep: 'NBQUOTE',
                                prodtype: 'PRODUCT',
                                lob: product.lobId || product.lob,
                                sublob: product.departmentId,
                            }
                        )

                        // Fetch all coverage group mappings for this product
                        const mappings =
                            await productRiCoverageGroupService.getByProduct(
                                product.productCode
                            )

                        // Get all coverage codes
                        const allCoverageCodes = new Set<string>()
                        if (
                            coverageResponse.data?.statusCode === 200 &&
                            coverageResponse.data?.response
                        ) {
                            const coverageData = Array.isArray(
                                coverageResponse.data.response
                            )
                                ? coverageResponse.data.response
                                : [coverageResponse.data.response]

                            coverageData.forEach((item: any) => {
                                if (item.coveragecode) {
                                    allCoverageCodes.add(item.coveragecode)
                                }
                            })
                        }

                        // Get mapped coverage codes
                        const mappedCoverageCodes = new Set<string>(
                            mappings
                                .map((m) => m.coverageCode)
                                .filter(
                                    (code): code is string => code !== undefined
                                )
                        )

                        // Check if there are unmapped coverages
                        const hasUnmapped = Array.from(allCoverageCodes).some(
                            (code) => !mappedCoverageCodes.has(code)
                        )

                        if (hasUnmapped) {
                            unmappedSet.add(product.productCode)
                        }
                    } catch (error) {
                        console.error(
                            `Failed to check unmapped coverages for product ${product.productCode}:`,
                            error
                        )
                    }
                })
            )

            setProductsWithUnmappedCoverages(unmappedSet)
        },
        []
    )

    // Load products via React Query - fetches all products, select handles search + pagination
    const { data = EMPTY_DATA, isLoading } = useQuery({
        queryKey: queryKeys.reinsurance.productRiGroupMapping.all,
        queryFn: async (): Promise<RiProduct[]> => {
            const { companycode } = getSelectedConfig()
            let lobData: Awaited<ReturnType<typeof fetchLobSubLobMaster>> = []
            try {
                lobData = await fetchLobSubLobMaster()
            } catch (error) {
                console.error('Failed to fetch LOB master:', error)
            }
            const response = await apiClient.post(
                API_ENDPOINTS.PRODUCT_CONFIG.PRODUCT.GET_LIST,
                { companycode }
            )
            if (response.data?.statusCode === 200 && response.data?.response) {
                const products = Array.isArray(response.data.response)
                    ? response.data.response
                    : [response.data.response]
                return products.map((p: ProductApiResponse) =>
                    mapApiProduct(p, lobData)
                )
            }
            return [] as RiProduct[]
        },
        select: (allProducts) => {
            let products = allProducts
            if (debouncedSearchTerm) {
                const term = debouncedSearchTerm.toLowerCase()
                products = products.filter(
                    (p) =>
                        p.productName.toLowerCase().includes(term) ||
                        p.productCode.toLowerCase().includes(term) ||
                        p.lobName.toLowerCase().includes(term)
                )
            }
            const startIndex = (page - 1) * pageSize
            return {
                data: products.slice(startIndex, startIndex + pageSize),
                total: products.length,
            }
        },
        ...CACHE_TIMES.STANDARD,
    })

    // Check for unmapped coverages when paginated data changes
    useEffect(() => {
        if (data.data.length > 0) {
            checkUnmappedCoverages(data.data)
        } else {
            setProductsWithUnmappedCoverages(new Set())
        }
    }, [data.data, checkUnmappedCoverages])

    const loadData = () =>
        queryClient.invalidateQueries({
            queryKey: queryKeys.reinsurance.productRiGroupMapping.all,
        })

    // Load coverage group list filtered by LOB (for dropdown)
    const loadCoverageGroupList = useCallback(async (lob: string) => {
        try {
            const { companycode, regcode } = getSelectedConfig()
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_RI_COVERAGE_GROUP,
                { companycode, regcode }
            )

            if (response.data?.statusCode === 200 && response.data?.response) {
                const data = Array.isArray(response.data.response)
                    ? response.data.response
                    : [response.data.response]

                // Filter by LOB and map to required format
                const filtered = data.filter(
                    (item: { lob?: string }) => item.lob === lob
                )

                const mapped = filtered.map(
                    (item: {
                        coveragegroupcode: string
                        coveragegroupname?: string
                        lob?: string
                    }) => ({
                        code: item.coveragegroupcode,
                        name: item.coveragegroupname || item.coveragegroupcode,
                        lob: item.lob || '',
                    })
                )

                setCoverageGroupList(mapped)
            } else {
                setCoverageGroupList([])
            }
        } catch (error) {
            console.error('Failed to load coverage group list:', error)
            setCoverageGroupList([])
        }
    }, [])

    // Load individual coverages for a specific group from GetProductCoverageMap (for detail modal)
    const loadCoveragesForGroup = useCallback(
        async (lob: string, sublob?: string) => {
            setIsLoadingCoverages(true)
            try {
                const { companycode, regcode } = getSelectedConfig()
                const response = await apiClient.post(
                    API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_PRODUCT_MAP,
                    { lob, sublob, companycode, regcode }
                )

                if (
                    response.data?.statusCode === 200 &&
                    response.data?.response
                ) {
                    const data = Array.isArray(response.data.response)
                        ? response.data.response
                        : [response.data.response]

                    const mappedData: RICoverageGroupMappingItem[] = data.map(
                        (item: {
                            coveragemasteruid: string
                            lob: string
                            coveragecode: string
                            coveragename: string
                            coveragegroup: string
                            coveragegroupname: string
                            fromeffectivedate: string
                            regcode: string
                            companycode: string
                        }) => ({
                            id: item.coveragemasteruid,
                            ricoveragegroupmappingid: 0,
                            coverageGroupCode: item.coveragegroup,
                            coverageGroupName:
                                item.coveragegroupname || item.coveragegroup,
                            coverageCode: item.coveragecode,
                            coverageName:
                                item.coveragename || item.coveragecode,
                            lineOfBusiness: item.lob || '',
                            siInclusion: 'INCL' as const,
                            pmlPercentage: null,
                            regcode: item.regcode,
                            companycode: item.companycode,
                            addedDate: item.fromeffectivedate || '',
                            isDeleted: false,
                        })
                    )

                    setCoveragesForGroup(mappedData)
                } else {
                    setCoveragesForGroup([])
                }
            } catch (error) {
                console.error('Failed to load coverages for group:', error)
                setCoveragesForGroup([])
            } finally {
                setIsLoadingCoverages(false)
            }
        },
        []
    )

    // Load existing mappings for a product
    const loadExistingMappings = useCallback(async (productCode: string) => {
        setIsLoadingMappings(true)
        try {
            const mappings =
                await productRiCoverageGroupService.getByProduct(productCode)
            setExistingMappings(mappings)
        } catch (error) {
            console.error('Failed to load existing mappings:', error)
            setExistingMappings([])
        } finally {
            setIsLoadingMappings(false)
        }
    }, [])

    // Modal handlers
    const handleMapping = useCallback(
        async (product: RiProduct) => {
            setSelectedProduct(product)
            setIsMappingModalOpen(true)
            // Load coverage group list by product LOB (use lobId which contains the code)
            const productLob = product.lobId || product.lob
            await Promise.all([
                loadCoverageGroupList(productLob),
                loadExistingMappings(product.productCode),
            ])
        },
        [loadCoverageGroupList, loadExistingMappings]
    )

    const handleMappingModalClose = useCallback(() => {
        setIsMappingModalOpen(false)
        setSelectedProduct(null)
        setExistingMappings([])
    }, [])

    const handleMappingSuccess = useCallback(() => {
        setIsMappingModalOpen(false)
        setSelectedProduct(null)
        setExistingMappings([])
        queryClient.invalidateQueries({
            queryKey: queryKeys.reinsurance.productRiGroupMapping.all,
        })
    }, [queryClient])

    // Coverage detail modal handlers (sequential modal switching)
    const handleCoverageGroupMappingClick = useCallback(
        async (group: { code: string; name: string }) => {
            setSelectedCoverageGroup(group)
            setIsMappingModalOpen(false)
            setIsCoverageDetailModalOpen(true)
            // Load coverages for the selected group (use lobId which contains the code)
            const productLob =
                selectedProduct?.lobId || selectedProduct?.lob || ''
            await loadCoveragesForGroup(
                productLob,
                selectedProduct?.departmentId
            )
        },
        [selectedProduct, loadCoveragesForGroup]
    )

    const handleCoverageDetailClose = useCallback(() => {
        setIsCoverageDetailModalOpen(false)
        setSelectedCoverageGroup(null)
        setIsMappingModalOpen(true)
    }, [])

    const handleCoverageDetailSuccess = useCallback(async () => {
        setIsCoverageDetailModalOpen(false)
        setSelectedCoverageGroup(null)
        if (selectedProduct) {
            await loadExistingMappings(selectedProduct.productCode)
            // Re-check unmapped coverages for this product
            await checkUnmappedCoverages([selectedProduct])
        }
        setIsMappingModalOpen(true)
    }, [selectedProduct, loadExistingMappings, checkUnmappedCoverages])

    // Save mappings
    const saveMappings = useCallback(
        async (
            mappings: Array<{
                coveragegroupcode: string
                coveragecode: string
                siinclusion?: 'INCL' | 'EXCL'
                pmlpercentage?: number
            }>
        ) => {
            if (!selectedProduct)
                return { success: false, errors: ['No product selected'] }

            const mappingsToSave = mappings.map((m) => ({
                productid: selectedProduct.productCode,
                ...m,
            }))

            return productRiCoverageGroupService.saveBulk(mappingsToSave)
        },
        [selectedProduct]
    )

    // Delete mapping
    const deleteMapping = useCallback(async (mappingId: number) => {
        return productRiCoverageGroupService.delete(mappingId)
    }, [])

    return {
        // Product list
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        loadData,
        productsWithUnmappedCoverages,
        // Modal
        selectedProduct,
        isMappingModalOpen,
        handleMapping,
        handleMappingModalClose,
        handleMappingSuccess,
        // Coverage detail modal
        selectedCoverageGroup,
        isCoverageDetailModalOpen,
        handleCoverageGroupMappingClick,
        handleCoverageDetailClose,
        handleCoverageDetailSuccess,
        // Coverage group list (for dropdown)
        coverageGroupList,
        isLoadingMappings,
        // Coverages for selected group (for detail modal)
        coveragesForGroup,
        isLoadingCoverages,
        // Existing mappings
        existingMappings,
        saveMappings,
        deleteMapping,
    }
}
