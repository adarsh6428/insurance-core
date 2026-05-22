/**
 * Terms & Conditions Config Hooks
 * React Query hooks for T&C master configuration management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { termsAndConditionsService } from '../services/termsAndConditionsService'
import type {
    IGetTermConditionMasterParams,
    ISaveTermConditionMasterRequest,
} from '../types/termsAndConditions.types'

// ============================================================================
// Query Keys
// ============================================================================

export const tcQueryKeys = {
    all: ['config', 'termsAndConditions'] as const,
    lists: () => [...tcQueryKeys.all, 'list'] as const,
    list: (params: IGetTermConditionMasterParams) =>
        [...tcQueryKeys.lists(), params] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch term condition master list
 */
export function useTermConditionMasterList(
    params: IGetTermConditionMasterParams,
    enabled = true
) {
    return useQuery({
        queryKey: tcQueryKeys.list(params),
        queryFn: () => termsAndConditionsService.getList(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to save/update term condition master records
 */
export function useSaveTermConditionMaster() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (data: ISaveTermConditionMasterRequest) =>
            termsAndConditionsService.save(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: tcQueryKeys.all })
        },
    })
}
