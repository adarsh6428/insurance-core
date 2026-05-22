/**
 * useRICoverageGroup - Hook for managing RI Coverage Group listing and mapping
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useDebouncedValue } from '@/hooks'
import {
    riCoverageGroupService,
    type RICoverageGroupItem,
} from '@/services/reinsurance'
import type { PaginatedResponse } from '@/types/reinsurance'
import { useCallback, useState } from 'react'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'

const EMPTY_DATA: PaginatedResponse<RICoverageGroupItem> = {
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
}

export function useRICoverageGroup() {
    const queryClient = useQueryClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    // Modal States
    const [selectedGroup, setSelectedGroup] =
        useState<RICoverageGroupItem | null>(null)
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [isCloneModalOpen, setIsCloneModalOpen] = useState(false)
    const [cloneSource, setCloneSource] = useState<RICoverageGroupItem | null>(
        null
    )

    const debouncedSearchTerm = useDebouncedValue(searchTerm, 300)

    const {
        data = EMPTY_DATA,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: queryKeys.reinsurance.riCoverageGroups.list({
            page,
            pageSize,
            searchTerm: debouncedSearchTerm,
        }),
        queryFn: () =>
            riCoverageGroupService.list({
                page,
                pageSize,
                searchTerm: debouncedSearchTerm,
            }),
        ...CACHE_TIMES.STANDARD,
    })

    const invalidate = useCallback(
        () =>
            Promise.all([
                queryClient.invalidateQueries({
                    queryKey: queryKeys.reinsurance.riCoverageGroups.all,
                }),
                queryClient.invalidateQueries({
                    queryKey: ['ri', 'coverage-group-mappings'],
                }),
            ]),
        [queryClient]
    )

    // Modal Handlers
    const handleEdit = (item: RICoverageGroupItem) => {
        setSelectedGroup(item)
        setIsEditModalOpen(true)
    }

    const handleEditModalClose = () => {
        setIsEditModalOpen(false)
        setSelectedGroup(null)
    }

    const handleEditSuccess = () => {
        setIsEditModalOpen(false)
        setSelectedGroup(null)
        invalidate()
    }

    const handleDelete = async (item: RICoverageGroupItem) => {
        if (
            !window.confirm(
                `Are you sure you want to delete "${item.coverageGroupName}"?`
            )
        ) {
            return
        }

        try {
            const success = await riCoverageGroupService.delete(
                item.coveragegroupmasteruid
            )
            if (success) {
                invalidate()
            } else {
                console.error('Failed to delete coverage group')
            }
        } catch (error) {
            console.error('Failed to delete coverage group:', error)
        }
    }

    const handleAdd = () => {
        setIsAddModalOpen(true)
    }

    const handleAddModalClose = () => {
        setIsAddModalOpen(false)
    }

    const handleAddSuccess = () => {
        setIsAddModalOpen(false)
        invalidate()
    }

    const handleClone = (item: RICoverageGroupItem) => {
        setCloneSource(item)
        setIsCloneModalOpen(true)
    }

    const handleCloneModalClose = () => {
        setIsCloneModalOpen(false)
        setCloneSource(null)
    }

    const handleCloneSuccess = () => {
        setIsCloneModalOpen(false)
        setCloneSource(null)
        invalidate()
    }

    return {
        data,
        isLoading,
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,
        selectedGroup,
        isEditModalOpen,
        handleEdit,
        handleEditModalClose,
        handleEditSuccess,
        handleDelete,
        isAddModalOpen,
        handleAdd,
        handleAddModalClose,
        handleAddSuccess,
        isCloneModalOpen,
        cloneSource,
        handleClone,
        handleCloneModalClose,
        handleCloneSuccess,
        loadData: invalidate,
    }
}
