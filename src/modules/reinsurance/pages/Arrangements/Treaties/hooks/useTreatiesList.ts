/**
 * Hook for fetching and managing treaties list data
 * Fetches all data from API and applies filtering on frontend
 */
import { treatyService, riMockServices } from '@/services/reinsurance'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type { PaginatedResponse, Treaty } from '@/types/reinsurance'
import { useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

export type TreatyFilter = 'all' | 'proportional' | 'non_proportional'
export type TreatyStatusFilter = string

interface UseTreatiesListOptions {
    initialPage?: number
    initialPageSize?: number
    initialFilter?: TreatyFilter
}

interface UseTreatiesListReturn {
    data: PaginatedResponse<Treaty>
    isLoading: boolean
    searchTerm: string
    setSearchTerm: (term: string) => void
    page: number
    setPage: (page: number) => void
    pageSize: number
    setPageSize: (size: number) => void
    typeFilter: TreatyFilter
    setTypeFilter: (filter: TreatyFilter) => void
    statusFilter: TreatyStatusFilter
    setStatusFilter: (filter: TreatyStatusFilter) => void
    refresh: () => Promise<void>
    // Computed stats from all data
    proportionalCount: number
    nonProportionalCount: number
    approvedCount: number
    activeCount: number
    inactiveCount: number
    draftCount: number
    pendingCount: number
    treatyTypeMasters: import('@/types/reinsurance/masters.types').TreatyTypeMaster[]
}

const EMPTY_LIST: Treaty[] = []

export function useTreatiesList(
    options: UseTreatiesListOptions = {}
): UseTreatiesListReturn {
    const {
        initialPage = 1,
        initialPageSize = 10,
        initialFilter = 'all',
    } = options

    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(initialPage)
    const [pageSize, setPageSize] = useState(initialPageSize)
    const [typeFilter, setTypeFilter] = useState<TreatyFilter>(initialFilter)
    const [statusFilter, setStatusFilter] = useState<TreatyStatusFilter>('all')

    // Fetch all treaties
    const { data: allData = EMPTY_LIST, isLoading: isLoadingTreaties } =
        useQuery({
            queryKey: queryKeys.reinsurance.treaties.list({ all: true }),
            queryFn: async () => {
                const result = await treatyService.list({
                    page: 1,
                    pageSize: 1000,
                    searchTerm: '',
                })
                return result.data
            },
            ...CACHE_TIMES.STANDARD,
        })

    // Fetch treaty type masters (static data)
    const { data: treatyTypeMasters = [], isLoading: isLoadingTypes } =
        useQuery({
            queryKey: queryKeys.reinsurance.treatyTypeMasters.all,
            queryFn: () => riMockServices.treatyType.getActive(),
            ...CACHE_TIMES.STATIC,
        })

    const isLoading = isLoadingTreaties || isLoadingTypes

    const invalidate = useCallback(
        () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.treaties.all,
            }),
        [queryClient]
    )

    // Computed stats from all data
    const proportionalCount = useMemo(
        () => allData.filter((t) => t.treatyType === 'proportional').length,
        [allData]
    )
    const nonProportionalCount = useMemo(
        () => allData.filter((t) => t.treatyType === 'non_proportional').length,
        [allData]
    )
    const approvedCount = useMemo(
        () =>
            allData.filter(
                (t) => t.status === 'approved' || t.status === 'confirmed'
            ).length,
        [allData]
    )
    const activeCount = useMemo(
        () => allData.filter((t) => t.status === 'ACTV').length,
        [allData]
    )
    const inactiveCount = useMemo(
        () => allData.filter((t) => t.status === 'INACTV').length,
        [allData]
    )
    const draftCount = useMemo(
        () => allData.filter((t) => t.status === 'DRAFT').length,
        [allData]
    )
    const pendingCount = useMemo(
        () => allData.filter((t) => t.status === 'pending_approval').length,
        [allData]
    )

    // Apply frontend filtering and pagination
    const filteredData = useMemo(() => {
        let filtered = allData

        // Apply type filter
        if (typeFilter !== 'all') {
            filtered = filtered.filter((t) => t.treatyType === typeFilter)
        }

        // Apply status filter
        if (statusFilter !== 'all') {
            filtered = filtered.filter((t) => t.status === statusFilter)
        }

        // Apply search filter
        if (searchTerm) {
            const search = searchTerm.toLowerCase()
            filtered = filtered.filter(
                (t) =>
                    t.treatyCode.toLowerCase().includes(search) ||
                    t.treatyName.toLowerCase().includes(search)
            )
        }

        return filtered
    }, [allData, typeFilter, statusFilter, searchTerm])

    // Paginate the filtered data
    const paginatedData = useMemo((): PaginatedResponse<Treaty> => {
        const total = filteredData.length
        const totalPages = Math.ceil(total / pageSize)
        const start = (page - 1) * pageSize
        const end = start + pageSize

        return {
            data: filteredData.slice(start, end),
            total,
            page,
            pageSize,
            totalPages,
        }
    }, [filteredData, page, pageSize])

    // Reset page when filter or search changes
    const handleSetSearchTerm = useCallback((term: string) => {
        setSearchTerm(term)
        setPage(1)
    }, [])

    const handleSetTypeFilter = useCallback((filter: TreatyFilter) => {
        setTypeFilter(filter)
        setPage(1)
    }, [])

    const handleSetStatusFilter = useCallback((filter: TreatyStatusFilter) => {
        setStatusFilter(filter)
        setPage(1)
    }, [])

    return {
        data: paginatedData,
        isLoading,
        searchTerm,
        setSearchTerm: handleSetSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        typeFilter,
        setTypeFilter: handleSetTypeFilter,
        statusFilter,
        setStatusFilter: handleSetStatusFilter,
        refresh: invalidate,
        proportionalCount,
        nonProportionalCount,
        approvedCount,
        activeCount,
        inactiveCount,
        draftCount,
        pendingCount,
        treatyTypeMasters,
    }
}
