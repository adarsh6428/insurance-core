/**
 * useCessionConfig Hook
 * Manages the Cession Config listing page state and operations
 */
import { useCallback, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { useDebouncedValue } from '@/hooks'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/context/LanguageContext'

import { cessionConfigService } from '../services/cessionConfigService'
import type { IRICessionGroup } from '../types'

export function useCessionConfig() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const [selectedGroup, setSelectedGroup] = useState<IRICessionGroup | null>(
        null
    )
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    const debouncedSearch = useDebouncedValue(searchTerm, 300)

    const { data, isLoading, refetch } = useQuery({
        queryKey: queryKeys.reinsurance.riCessionGroups.list({
            page,
            pageSize,
            searchTerm: debouncedSearch,
        }),
        queryFn: () =>
            cessionConfigService.list({
                page,
                pageSize,
                searchTerm: debouncedSearch,
            }),
        ...CACHE_TIMES.STANDARD,
    })

    const invalidate = useCallback(
        () =>
            queryClient.invalidateQueries({
                queryKey: queryKeys.reinsurance.riCessionGroups.all,
            }),
        [queryClient]
    )

    const handleDeleteRequest = useCallback((item: IRICessionGroup) => {
        setSelectedGroup(item)
        setIsDeleteConfirmOpen(true)
    }, [])

    const handleDeleteCancel = useCallback(() => {
        setIsDeleteConfirmOpen(false)
        setSelectedGroup(null)
    }, [])

    const handleDeleteConfirm = useCallback(async () => {
        if (!selectedGroup) return
        setIsDeleting(true)
        try {
            const success = await cessionConfigService.delete(
                selectedGroup.ricessiongroupid
            )
            if (success) {
                toast.success(
                    t(
                        'reinsurance.cessionConfig.deleteSuccess',
                        'Cession group deleted successfully'
                    )
                )
                setIsDeleteConfirmOpen(false)
                setSelectedGroup(null)
                invalidate()
            } else {
                toast.error(
                    t(
                        'reinsurance.cessionConfig.deleteError',
                        'Failed to delete cession group'
                    )
                )
            }
        } catch {
            toast.error(
                t(
                    'reinsurance.cessionConfig.deleteError',
                    'Failed to delete cession group'
                )
            )
        } finally {
            setIsDeleting(false)
        }
    }, [selectedGroup, invalidate, t])

    return {
        // Data
        data: data ?? {
            data: [],
            total: 0,
            page: 1,
            pageSize: 10,
            totalPages: 0,
        },
        isLoading,

        // Pagination & Search
        searchTerm,
        setSearchTerm,
        page,
        setPage,
        pageSize,
        setPageSize,

        // Delete flow
        selectedGroup,
        isDeleteConfirmOpen,
        isDeleting,
        handleDeleteRequest,
        handleDeleteCancel,
        handleDeleteConfirm,

        // Refresh
        loadData: refetch,
    }
}
