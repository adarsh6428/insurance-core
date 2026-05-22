/**
 * usePaymentBatchesList - React Query hook for payment batches listing with caching
 *
 * Features:
 * - Server-side pagination with cache per page
 * - Filter support with cache isolation
 * - Background refresh on stale
 * - Manual refresh capability
 * - Cache invalidation helpers
 *
 * Note: Currently uses dummy data in service layer - hook is ready for real API
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type {
    PaymentBatchSummary,
    PaymentBatch,
    PaymentBatchFilters,
    PaymentBatchStatus,
    BatchPaymentMethod,
    HouseBank,
    BatchPriority,
} from '@/types/paymentBatch.types'
import {
    getAllPaymentBatches,
    getPaymentBatchById,
} from '@modules/banking/services/paymentBatchService'

export interface UsePaymentBatchesListParams {
    /** Current page number (1-based) */
    page?: number
    /** Items per page */
    pageSize?: number
    /** Status filter */
    status?: PaymentBatchStatus | 'ALL'
    /** Payment method filter */
    paymentMethod?: BatchPaymentMethod
    /** House bank filter */
    houseBank?: HouseBank
    /** Priority filter */
    priority?: BatchPriority
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Search term (batch ID) */
    search?: string
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UsePaymentBatchesListResult {
    /** List of payment batches */
    paymentBatches: PaymentBatchSummary[]
    /** Loading state */
    isLoading: boolean
    /** Fetching state (includes background refetch) */
    isFetching: boolean
    /** Error state */
    error: Error | null
    /** Is data stale */
    isStale: boolean
    /** Refetch function */
    refetch: () => Promise<void>
    /** Invalidate all payment batches cache */
    invalidate: () => Promise<void>
    /** Invalidate specific payment batch */
    invalidatePaymentBatch: (batchId: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
}

/**
 * Hook to fetch payment batches list with caching and server-side pagination
 */
export function usePaymentBatchesList(
    params: UsePaymentBatchesListParams = {}
): UsePaymentBatchesListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        status,
        paymentMethod,
        houseBank,
        priority,
        fromDate,
        toDate,
        search,
        enabled = true,
    } = params

    // Build filter params for API
    const filters: PaymentBatchFilters = {
        page,
        pageSize,
        ...(status && status !== 'ALL' && { status }),
        ...(paymentMethod && { paymentMethod }),
        ...(houseBank && { houseBank }),
        ...(priority && { priority }),
        ...(fromDate && {
            dateRange: { from: fromDate, to: toDate || fromDate },
        }),
        ...(search && { search }),
    }

    // Create stable query key
    const queryKey = queryKeys.paymentBatches.list({
        page,
        pageSize,
        status,
        paymentMethod,
        houseBank,
        priority,
        fromDate,
        toDate,
        search,
    })

    const query = useQuery({
        queryKey,
        queryFn: async () => {
            const response = await getAllPaymentBatches(filters)
            return response.batches
        },
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        placeholderData: (previousData) => previousData,
    })

    const refetch = async () => {
        await query.refetch()
    }

    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.paymentBatches.all,
        })
    }

    const invalidatePaymentBatch = async (batchId: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.paymentBatches.detail(batchId),
        })
        await queryClient.invalidateQueries({
            queryKey: queryKeys.paymentBatches.lists(),
        })
    }

    const prefetchNextPage = async () => {
        const nextFilters = { ...filters, page: page + 1 }
        const nextQueryKey = queryKeys.paymentBatches.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: async () => {
                const response = await getAllPaymentBatches(nextFilters)
                return response.batches
            },
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    return {
        paymentBatches: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidatePaymentBatch,
        prefetchNextPage,
    }
}

/**
 * Hook to get a single payment batch with caching
 */
export function usePaymentBatchDetail(batchId: string | null, enabled = true) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: batchId
            ? queryKeys.paymentBatches.detail(batchId)
            : ['paymentBatches', 'detail', 'none'],
        queryFn: async (): Promise<PaymentBatch | null> => {
            if (!batchId) return null
            const response = await getPaymentBatchById(batchId)
            return response?.batch ?? null
        },
        enabled: enabled && !!batchId,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (batchId) {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.paymentBatches.detail(batchId),
            })
        }
    }

    return {
        paymentBatch: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}

export default usePaymentBatchesList
