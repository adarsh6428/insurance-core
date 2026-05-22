/**
 * useServiceRequestsList - React Query hook for service requests listing with caching
 *
 * Features:
 * - Server-side pagination with cache per page
 * - Filter support with cache isolation
 * - Background refresh on stale
 * - Manual refresh capability
 * - Cache invalidation helpers
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import {
    getAllServiceRequests,
    getServiceRequestById,
} from '@modules/banking/services/serviceRequestService'
import type {
    ServiceRequestItem,
    ServiceRequestStatus,
    ServiceRequestType,
    ServiceRequestInfoRequired,
} from '@modules/banking/services/serviceRequestService'

export interface UseServiceRequestsListParams {
    /** Current page number (1-based) */
    page?: number
    /** Items per page */
    pageSize?: number
    /** Status filter */
    status?: ServiceRequestStatus | ServiceRequestStatus[]
    /** Service type / transaction code filter */
    transactioncode?: ServiceRequestType | ServiceRequestType[]
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Service ID filter */
    serviceid?: string
    /** Reference ID filter */
    referenceid?: string
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseServiceRequestsListResult {
    /** List of service requests */
    serviceRequests: ServiceRequestItem[]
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
    /** Invalidate all service requests cache */
    invalidate: () => Promise<void>
    /** Invalidate specific service request */
    invalidateServiceRequest: (serviceId: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
}

/**
 * Default info required for list view - minimal data for performance
 */
const LIST_INFO_REQUIRED: ServiceRequestInfoRequired = {
    SERVICEDETAILS: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
    },
}

/**
 * Hook to fetch service requests list with caching and server-side pagination
 */
export function useServiceRequestsList(
    params: UseServiceRequestsListParams = {}
): UseServiceRequestsListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        status,
        transactioncode,
        fromDate,
        toDate,
        serviceid,
        referenceid,
        enabled = true,
    } = params

    // Build filter params for API
    const filters = {
        STARTFROM: (page - 1) * pageSize,
        NOOFRECORD: pageSize,
        ...(status && {
            status: Array.isArray(status) ? status : [status],
        }),
        ...(transactioncode && {
            transactioncode: Array.isArray(transactioncode)
                ? transactioncode
                : [transactioncode],
        }),
        ...(fromDate && { fromdate: fromDate }),
        ...(toDate && { todate: toDate }),
        ...(serviceid && { serviceid }),
        ...(referenceid && { referenceid }),
    }

    // Create stable query key
    const queryKey = queryKeys.serviceRequests.list({
        page,
        pageSize,
        status,
        transactioncode,
        fromDate,
        toDate,
        serviceid,
        referenceid,
    })

    const query = useQuery({
        queryKey,
        queryFn: () => getAllServiceRequests(filters, LIST_INFO_REQUIRED),
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        // Keep previous data while fetching new page (smooth pagination)
        placeholderData: (previousData) => previousData,
    })

    // Refetch helper
    const refetch = async () => {
        await query.refetch()
    }

    // Invalidate all service requests cache
    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.serviceRequests.all,
        })
    }

    // Invalidate specific service request (useful after update)
    const invalidateServiceRequest = async (serviceIdToInvalidate: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.serviceRequests.detail(serviceIdToInvalidate),
        })
        // Also invalidate lists to reflect changes
        await queryClient.invalidateQueries({
            queryKey: queryKeys.serviceRequests.lists(),
        })
    }

    // Prefetch next page for smooth pagination
    const prefetchNextPage = async () => {
        const nextPageFilters = { ...filters, STARTFROM: page * pageSize }
        const nextQueryKey = queryKeys.serviceRequests.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: () =>
                getAllServiceRequests(nextPageFilters, LIST_INFO_REQUIRED),
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    return {
        serviceRequests: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidateServiceRequest,
        prefetchNextPage,
    }
}

/**
 * Hook to get a single service request with caching
 */
export function useServiceRequestDetail(
    serviceId: string | null,
    enabled = true
) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: serviceId
            ? queryKeys.serviceRequests.detail(serviceId)
            : ['serviceRequests', 'detail', 'none'],
        queryFn: async () => {
            if (!serviceId) return null
            return getServiceRequestById(serviceId)
        },
        enabled: enabled && !!serviceId,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (serviceId) {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.serviceRequests.detail(serviceId),
            })
        }
    }

    return {
        serviceRequest: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}
