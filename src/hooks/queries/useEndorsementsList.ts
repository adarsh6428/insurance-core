/**
 * useEndorsementsList - React Query hook for endorsements listing with caching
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
    getAllEndorsements,
    getEndorsementById,
    getEndorsementTransactionTypes,
} from '@/services/endorsementService'
import {
    fetchLobSubLobMaster,
    getLobDisplay,
    getSubLobDisplay,
} from '@/services/lobService'
import type {
    EndorsementRequestItem,
    EndorsementInfoRequired,
    EndorsementTypeOption,
} from '@/types/endorsement.types'

export interface UseEndorsementsListParams {
    /** Current page number (1-based) */
    page?: number
    /** Items per page */
    pageSize?: number
    /** Status filter */
    status?: string | string[]
    /** Endorsement type filter */
    transactionCode?: string | string[]
    /** Date range - from date (YYYY-MM-DD) */
    fromDate?: string
    /** Date range - to date (YYYY-MM-DD) */
    toDate?: string
    /** Endorsement ID filter */
    endorsementId?: string
    /** Endorsement number filter */
    endorsementNumber?: string
    /** Policy ID filter */
    policyId?: string
    /** Assigned to filter */
    assignedTo?: string
    /** LOB filter */
    lob?: string
    /** Sub-LOB filter */
    sublob?: string
    /** Product ID filter */
    productId?: number
    /** Enable/disable the query */
    enabled?: boolean
}

export interface UseEndorsementsListResult {
    /** List of endorsements */
    endorsements: EndorsementRequestItem[]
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
    /** Invalidate all endorsements cache */
    invalidate: () => Promise<void>
    /** Invalidate specific endorsement */
    invalidateEndorsement: (endorsementId: string) => Promise<void>
    /** Prefetch next page */
    prefetchNextPage: () => Promise<void>
}

/**
 * Default info required for list view - minimal data for performance
 */
const LIST_INFO_REQUIRED: EndorsementInfoRequired = {
    ENDORSEMENTDETAILS: {},
    POLICYDETAILS: {},
    WORKFLOWDETAILS: {
        WFREQUESTMASTER: {},
    },
    CALCOUTPUTVALUES: {},
}

/**
 * Hook to fetch endorsements list with caching and server-side pagination
 */
export function useEndorsementsList(
    params: UseEndorsementsListParams = {}
): UseEndorsementsListResult {
    const queryClient = useQueryClient()
    const {
        page = 1,
        pageSize = 25,
        status,
        transactionCode,
        fromDate,
        toDate,
        endorsementId,
        endorsementNumber,
        policyId,
        assignedTo,
        lob,
        sublob,
        productId,
        enabled = true,
    } = params

    // Build filter params for API
    const filters = {
        STARTFROM: (page - 1) * pageSize,
        NOOFRECORD: pageSize,
        ...(status && { status: Array.isArray(status) ? status : [status] }),
        ...(transactionCode && {
            transactioncode: Array.isArray(transactionCode)
                ? transactionCode
                : [transactionCode],
        }),
        ...(fromDate && { fromdate: fromDate }),
        ...(toDate && { todate: toDate }),
        ...(endorsementId && { endorsementid: endorsementId }),
        ...(endorsementNumber && { endorsementnumber: endorsementNumber }),
        ...(policyId && { policyid: policyId }),
        ...(assignedTo && { assignedto: assignedTo }),
        ...(lob && { lob }),
        ...(sublob && { sublob }),
        ...(productId && { productid: productId }),
    }

    // Create stable query key
    const queryKey = queryKeys.endorsements.list({
        page,
        pageSize,
        status,
        transactionCode,
        fromDate,
        toDate,
        endorsementId,
        endorsementNumber,
        policyId,
        assignedTo,
        lob,
        sublob,
        productId,
    })

    const query = useQuery({
        queryKey,
        queryFn: async () => {
            // Fetch endorsements, transaction types, and LOB/SubLOB master in parallel
            const [endorsements, transactionTypes, lobSubLobMaster] =
                await Promise.all([
                    getAllEndorsements(filters, LIST_INFO_REQUIRED),
                    queryClient.ensureQueryData({
                        queryKey: ['endorsement-transaction-types'],
                        queryFn: getEndorsementTransactionTypes,
                        staleTime: 30 * 60 * 1000,
                    }),
                    queryClient.ensureQueryData({
                        queryKey: queryKeys.lobSubLobMaster.list(undefined),
                        queryFn: () => fetchLobSubLobMaster(),
                        staleTime: 30 * 60 * 1000,
                    }),
                ])

            // Create transaction lookup map
            const transactionMap = new Map<string, EndorsementTypeOption>()
            transactionTypes.forEach((t: EndorsementTypeOption) => {
                transactionMap.set(t.transactioncode, t)
            })

            // Enrich endorsements with transaction names, LOB/SubLOB display names, and derived amount
            return endorsements.map((endorsement) => {
                const txCode = endorsement.transactioncode
                const txInfo = txCode ? transactionMap.get(txCode) : undefined

                // Derive amount from calcoutputvalues when DB column is null
                let amount = endorsement.amount
                if (amount == null && endorsement.calcoutputvalues) {
                    const calc = endorsement.calcoutputvalues as Record<
                        string,
                        unknown
                    >
                    const proRata = calc?.ProRataEndorsementPremium as
                        | Record<string, unknown>
                        | undefined
                    const pr = proRata?.PR as
                        | Record<string, unknown>
                        | undefined
                    const totalPayable = pr?.TOTAL_PAYABLE_PREM as
                        | Record<string, number>
                        | undefined
                    const derived = totalPayable?.['0']
                    if (derived != null) amount = derived
                }

                return {
                    ...endorsement,
                    amount: amount ?? null,
                    transactionname:
                        txInfo?.transactionname || endorsement.transactionname,
                    lobdisplay: getLobDisplay(lobSubLobMaster, endorsement.lob),
                    sublobdisplay: getSubLobDisplay(
                        lobSubLobMaster,
                        endorsement.sublob
                    ),
                }
            })
        },
        enabled,
        ...CACHE_TIMES.FINANCIAL,
        // Keep previous data while fetching new page (smooth pagination)
        placeholderData: (previousData) => previousData,
    })

    // Refetch helper
    const refetch = async () => {
        await query.refetch()
    }

    // Invalidate all endorsements cache
    const invalidate = async () => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.endorsements.all,
        })
    }

    // Invalidate specific endorsement (useful after update)
    const invalidateEndorsement = async (endorsementIdToInvalidate: string) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys.endorsements.detail(endorsementIdToInvalidate),
        })
        // Also invalidate lists to reflect changes
        await queryClient.invalidateQueries({
            queryKey: queryKeys.endorsements.lists(),
        })
    }

    // Prefetch next page for smooth pagination
    const prefetchNextPage = async () => {
        const nextPageFilters = { ...filters, STARTFROM: page * pageSize }
        const nextQueryKey = queryKeys.endorsements.list({
            ...params,
            page: page + 1,
        })

        await queryClient.prefetchQuery({
            queryKey: nextQueryKey,
            queryFn: () =>
                getAllEndorsements(nextPageFilters, LIST_INFO_REQUIRED),
            ...CACHE_TIMES.FINANCIAL,
        })
    }

    return {
        endorsements: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        isStale: query.isStale,
        refetch,
        invalidate,
        invalidateEndorsement,
        prefetchNextPage,
    }
}

/**
 * Hook to get a single endorsement with caching
 */
export function useEndorsementDetail(
    endorsementId: string | null,
    enabled = true
) {
    const queryClient = useQueryClient()

    const query = useQuery({
        queryKey: endorsementId
            ? queryKeys.endorsements.detail(endorsementId)
            : ['endorsements', 'detail', 'none'],
        queryFn: async () => {
            if (!endorsementId) return null
            return getEndorsementById(endorsementId)
        },
        enabled: enabled && !!endorsementId,
        ...CACHE_TIMES.DETAIL,
    })

    const invalidate = async () => {
        if (endorsementId) {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.endorsements.detail(endorsementId),
            })
        }
    }

    return {
        endorsement: query.data,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        error: query.error,
        refetch: query.refetch,
        invalidate,
    }
}

export default useEndorsementsList
