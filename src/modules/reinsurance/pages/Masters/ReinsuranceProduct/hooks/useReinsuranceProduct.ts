/**
 * useReinsuranceProduct Hook
 * Manages the Reinsurance Product listing page state and operations
 */
import { useQuery } from '@tanstack/react-query'
import { useCallback, useState, useMemo } from 'react'

import { useDebouncedValue } from '@/hooks'
import { getSelectedConfig } from '@/store/authStore'
import type { PaginatedResponse } from '@/types/reinsurance'

import { getReinsuranceProducts } from '../services'
import type { IReinsuranceProduct } from '../types'

const EMPTY_DATA: PaginatedResponse<IReinsuranceProduct> = {
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
}

const QUERY_KEYS = {
    reinsuranceProducts: ['ri', 'reinsuranceProducts'] as const,
}

export function useReinsuranceProduct() {
    const { companycode, regcode } = getSelectedConfig()
    // Pagination and search state
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [lobFilter, setLobFilter] = useState('')
    const [statusFilter, setStatusFilter] = useState('')

    // Modal states
    const [selectedProduct, setSelectedProduct] =
        useState<IReinsuranceProduct | null>(null)
    const [isMappingOpen, setIsMappingOpen] = useState(false)

    const debouncedSearchTerm = useDebouncedValue(searchTerm, 300)

    // Fetch products
    const {
        data = EMPTY_DATA,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: [
            ...QUERY_KEYS.reinsuranceProducts,
            {
                page,
                pageSize,
                searchTerm: debouncedSearchTerm,
                lobFilter,
                statusFilter,
            },
        ],
        queryFn: async () => {
            try {
                const products = await getReinsuranceProducts(
                    { companycode, regcode },
                    {
                        productname: debouncedSearchTerm || undefined,
                        lobcode: lobFilter || undefined,
                    }
                )

                // Filter by status if set
                let filteredProducts = products
                if (statusFilter) {
                    filteredProducts = products.filter(
                        (p) => p.programStatus === statusFilter
                    )
                }

                // Client-side pagination
                const startIndex = (page - 1) * pageSize
                const paginatedData = filteredProducts.slice(
                    startIndex,
                    startIndex + pageSize
                )

                return {
                    data: paginatedData,
                    total: filteredProducts.length,
                    page,
                    pageSize,
                    totalPages: Math.ceil(filteredProducts.length / pageSize),
                }
            } catch (error) {
                console.error('Failed to fetch reinsurance products:', error)
                return EMPTY_DATA
            }
        },
        staleTime: 30 * 1000,
    })

    // Action handlers
    const handleMapping = useCallback((product: IReinsuranceProduct) => {
        setSelectedProduct(product)
        setIsMappingOpen(true)
    }, [])

    const closeAllModals = useCallback(() => {
        setIsMappingOpen(false)
        setSelectedProduct(null)
    }, [])

    const handleSaveSuccess = useCallback(() => {
        closeAllModals()
        refetch()
    }, [closeAllModals, refetch])

    // LOB options for filter
    const lobOptions = useMemo(() => {
        // Extract unique LOBs from loaded data
        const lobs = new Set<string>()
        data.data.forEach((p) => {
            if (p.lobcode && p.lobname) {
                lobs.add(`${p.lobcode}:${p.lobname}`)
            }
        })
        return Array.from(lobs).map((l) => {
            const [value, label] = l.split(':')
            return { value, label }
        })
    }, [data.data])

    return {
        // Data
        data,
        isLoading,

        // Pagination & Search
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        lobFilter,
        setLobFilter,
        statusFilter,
        setStatusFilter,
        lobOptions,

        // Selected item
        selectedProduct,

        // Modal state
        isMappingOpen,
        setIsMappingOpen,

        // Actions
        handleMapping,
        closeAllModals,
        handleSaveSuccess,

        // Utils
        loadData: refetch,
    }
}
