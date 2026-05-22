/**
 * Fund Mapping Hooks
 * Fetches fund master data and fund rule data via CommonCRUDOperation
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { fundMappingService } from '../../services/ProductGenericSetup/fundMappingService'
import { CACHE_TIMES } from '@/lib/queryClient'
import toast from '@/utils/toast'
import type {
    SaveFundRuleItem,
    SaveProductFundMapItem,
    UpsertMasterKeywordValueItem,
} from '../../types/ProductGenericSetup/types'
import { FUND_MASTER_QUERY_KEYS } from '../../pages/LobSetup/Masters/constants/fundMaster.constants'

/**
 * Hook to fetch all available funds from fundmaster table
 */
export function useFundMasterData(enabled = true) {
    return useQuery({
        queryKey: [...FUND_MASTER_QUERY_KEYS.fundMaster],
        queryFn: () => fundMappingService.getFundMasterData(),
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch fund rule data for a specific product and strategy
 */
export function useFundRuleData(
    productId: number | string,
    fundstrategycode: string,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...FUND_MASTER_QUERY_KEYS.fundRule(productId, fundstrategycode),
        ],
        queryFn: () =>
            fundMappingService.getFundRuleData(productId, fundstrategycode),
        enabled: enabled && !!productId && !!fundstrategycode,
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch fund rule data via GetFundRule API
 */
export function useGetFundRule(
    productId: number,
    fundstrategycode: string,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...FUND_MASTER_QUERY_KEYS.getFundRule(productId, fundstrategycode),
        ],
        queryFn: () =>
            fundMappingService.getFundRuleByStrategy(
                productId,
                fundstrategycode
            ),
        enabled: enabled && !!productId && !!fundstrategycode,
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch product fund map data (which funds are mapped to a product)
 */
export function useProductFundMap(
    productId: string | number,
    fundstrategycode: string,
    enabled = true
) {
    return useQuery({
        queryKey: [...FUND_MASTER_QUERY_KEYS.productFundMap(fundstrategycode)],
        queryFn: () => fundMappingService.getProductFundMap(fundstrategycode),
        enabled: enabled && !!productId,
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to save fund rule data via SaveFundRule API
 */
export function useSaveFundRule() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            fundrulelist,
        }: {
            productId: number
            fundrulelist: SaveFundRuleItem[]
        }) => fundMappingService.saveFundRule(productId, fundrulelist),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...FUND_MASTER_QUERY_KEYS.fundMapping],
            })
        },
    })
}

/**
 * Hook to save product fund map data via SaveProductFundMap API
 */
export function useSaveProductFundMap() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            productFundMapList,
        }: {
            productId: string | number
            productFundMapList: SaveProductFundMapItem[]
        }) =>
            fundMappingService.saveProductFundMap(
                productId,
                productFundMapList
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...FUND_MASTER_QUERY_KEYS.fundMapping],
            })
        },
    })
}

/**
 * Hook to upsert master keyword value (add/update fund strategy)
 */
export function useUpsertMasterKeywordValue() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (
            masterkeywordvaluedtoList: UpsertMasterKeywordValueItem[]
        ) =>
            fundMappingService.upsertMasterKeywordValue(
                masterkeywordvaluedtoList
            ),
        onSuccess: (response) => {
            if (response?.statusCode === 200) {
                toast.success(response?.statusMsg || 'Saved successfully')
                queryClient.invalidateQueries({
                    queryKey: ['genericInput', 'masterKeywordValue'],
                })
            } else {
                toast.error(response?.statusMsg || 'Failed to save')
            }
        },
        onError: () => {
            toast.error('Failed to save')
        },
    })
}
