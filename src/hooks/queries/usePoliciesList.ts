/**
 * usePoliciesList Hook
 * React Query hook for fetching policy list with caching
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import {
    getAllPolicies,
    getPolicyById,
    buildPolicyInfoRequired,
} from '@/services/policyService'
import { getProductsList, type ProductMaster } from '@/services/productService'
import {
    fetchLobSubLobMaster,
    getLobDisplay,
    getSubLobDisplay,
} from '@/services/lobService'
import type {
    PolicyStatus,
    PolicyListItem,
    PolicyDetail,
} from '@/types/policy.types'

// ===== Types =====
export interface UsePoliciesListParams {
    page?: number
    pageSize?: number
    status?: PolicyStatus
    lob?: string
    sublob?: string
    productId?: number
    fromDate?: string
    toDate?: string
    search?: string
    agentCode?: string
    customerId?: string
    proposalId?: string
    quotationId?: string
}

export interface UsePoliciesListResult {
    policies: PolicyListItem[]
    totalCount: number
    isLoading: boolean
    isFetching: boolean
    isError: boolean
    error: Error | null
    refetch: () => Promise<void>
    invalidate: () => Promise<void>
}

/**
 * Hook for fetching paginated policy list with filters
 */
export function usePoliciesList(
    params: UsePoliciesListParams = {}
): UsePoliciesListResult {
    const queryClient = useQueryClient()

    // Build filter object for query key
    const filters = {
        page: params.page || 1,
        pageSize: params.pageSize || 25,
        status: params.status,
        lob: params.lob,
        sublob: params.sublob,
        productId: params.productId,
        fromDate: params.fromDate,
        toDate: params.toDate,
        search: params.search,
        agentCode: params.agentCode,
        customerId: params.customerId,
        proposalId: params.proposalId,
        quotationId: params.quotationId,
    }

    const query = useQuery({
        queryKey: queryKeys.policies.list(filters),
        queryFn: async () => {
            // Fetch policies, products, LOBs, and SubLOBs in parallel
            // Use ensureQueryData for LOB/SubLOB to leverage React Query cache
            const [policiesResult, products, lobSubLobMaster] =
                await Promise.all([
                    getAllPolicies({
                        pagenumber: filters.page,
                        pagesize: filters.pageSize,
                        policystatus: filters.status,
                        lob: filters.lob,
                        sublob: filters.sublob,
                        productid: filters.productId,
                        fromdate: filters.fromDate,
                        todate: filters.toDate,
                        search: filters.search,
                        agentcode: filters.agentCode,
                        customerid: filters.customerId,
                        proposalid: filters.proposalId,
                        quotationid: filters.quotationId,
                    }),
                    getProductsList(),
                    queryClient.ensureQueryData({
                        queryKey: queryKeys.lobSubLobMaster.list(undefined),
                        queryFn: () => fetchLobSubLobMaster(),
                        staleTime: 30 * 60 * 1000,
                    }),
                ])

            // Create lookup maps
            const productMap = new Map<number, ProductMaster>()
            products.forEach((product) => {
                productMap.set(product.productid, product)
            })

            // Enrich policies with product, LOB, and SubLOB details
            const enrichedPolicies = policiesResult.data.map((policy) => {
                const product = productMap.get(policy.productid)

                return {
                    ...policy,
                    productname:
                        policy.productname || product?.productname || '-',
                    lobname:
                        policy.lobname ||
                        getLobDisplay(lobSubLobMaster, policy.lob),
                    sublobname:
                        policy.sublobname ||
                        getSubLobDisplay(lobSubLobMaster, policy.sublob),
                }
            })

            return {
                data: enrichedPolicies,
                totalcount: policiesResult.totalcount,
            }
        },
        ...CACHE_TIMES.STANDARD,
    })

    return {
        policies: query.data?.data || [],
        totalCount: query.data?.totalcount || 0,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        isError: query.isError,
        error: query.error,
        refetch: async () => {
            await query.refetch()
        },
        invalidate: async () => {
            await queryClient.invalidateQueries({
                queryKey: queryKeys.policies.lists(),
            })
        },
    }
}

/**
 * Hook for fetching single policy detail
 */
export function usePolicyDetail(policyId: string | null, sublob?: string) {
    const queryClient = useQueryClient()
    const infoRequired = buildPolicyInfoRequired(sublob)

    const query = useQuery({
        queryKey: queryKeys.policies.detail(policyId || ''),
        queryFn: async () => {
            if (!policyId) return null
            return getPolicyById(policyId, infoRequired)
        },
        enabled: !!policyId,
        ...CACHE_TIMES.DETAIL,
    })

    return {
        policy: query.data as PolicyDetail | null,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        isError: query.isError,
        error: query.error,
        refetch: async () => {
            await query.refetch()
        },
        invalidate: async () => {
            if (policyId) {
                await queryClient.invalidateQueries({
                    queryKey: queryKeys.policies.detail(policyId),
                })
            }
        },
    }
}
