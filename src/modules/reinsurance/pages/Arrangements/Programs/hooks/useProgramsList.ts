/**
 * Hook for fetching and managing programs list data
 * Fetches all data from API and applies filtering on frontend
 */
import { programService } from '@/services/reinsurance'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type { PaginatedResponse, ReinsuranceProgram } from '@/types/reinsurance'
import { useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

export type ProgramStatusFilter = string

interface UseProgramsListOptions {
    initialPage?: number
    initialPageSize?: number
    initialStatusFilter?: ProgramStatusFilter
}

interface UseProgramsListReturn {
    data: PaginatedResponse<ReinsuranceProgram>
    isLoading: boolean
    searchTerm: string
    setSearchTerm: (term: string) => void
    page: number
    setPage: (page: number) => void
    pageSize: number
    setPageSize: (size: number) => void
    statusFilter: ProgramStatusFilter
    setStatusFilter: (filter: ProgramStatusFilter) => void
    refresh: () => Promise<void>
    // Computed stats from all data
    totalPrograms: number
    approvedCount: number
    totalPatterns: number
}

const EMPTY_LIST: ReinsuranceProgram[] = []

export function useProgramsList(
    options: UseProgramsListOptions = {}
): UseProgramsListReturn {
    const {
        initialPage = 1,
        initialPageSize = 10,
        initialStatusFilter = 'all',
    } = options

    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(initialPage)
    const [pageSize, setPageSize] = useState(initialPageSize)
    const [statusFilter, setStatusFilter] =
        useState<ProgramStatusFilter>(initialStatusFilter)

    // Fetch all programs
    const { data: allData = EMPTY_LIST, isLoading } = useQuery({
        queryKey: queryKeys.reinsurance.programs.list({ all: true }),
        queryFn: async () => {
            const result = await programService.list({
                page: 1,
                pageSize: 1000,
                searchTerm: '',
            })
            return result.data
        },
        ...CACHE_TIMES.STANDARD,
    })

    const invalidate = useCallback(
        () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.programs.all,
            }),
        [queryClient]
    )

    // Computed stats from all data
    const totalPrograms = allData.length

    const approvedCount = useMemo(
        () => allData.filter((p) => p.status === 'approved').length,
        [allData]
    )

    const totalPatterns = useMemo(
        () =>
            allData.reduce(
                (sum, p) => sum + (p.cessionPatterns?.length || 0),
                0
            ),
        [allData]
    )

    const activeCount = useMemo(
        () => allData.filter((p) => p.status === 'ACTV').length,
        [allData]
    )

    const inactiveCount = useMemo(
        () => allData.filter((p) => p.status === 'INACTV').length,
        [allData]
    )

    const draftCount = useMemo(
        () => allData.filter((p) => p.status === 'DRAFT').length,
        [allData]
    )

    // Apply frontend filtering and pagination
    const filteredData = useMemo(() => {
        let filtered = allData

        // Apply status filter
        if (statusFilter !== 'all') {
            filtered = filtered.filter((p) => p.status === statusFilter)
        }

        // Apply search filter
        if (searchTerm) {
            const search = searchTerm.toLowerCase()
            filtered = filtered.filter(
                (p) =>
                    p.programCode.toLowerCase().includes(search) ||
                    p.programName.toLowerCase().includes(search)
            )
        }

        return filtered
    }, [allData, statusFilter, searchTerm])

    // Paginate the filtered data
    const paginatedData = useMemo((): PaginatedResponse<ReinsuranceProgram> => {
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

    const handleSetStatusFilter = useCallback((filter: ProgramStatusFilter) => {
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
        statusFilter,
        setStatusFilter: handleSetStatusFilter,
        refresh: invalidate,
        totalPrograms,
        approvedCount,
        totalPatterns,
        activeCount,
        inactiveCount,
        draftCount,
    }
}
