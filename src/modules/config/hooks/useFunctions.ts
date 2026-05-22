import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { functionsService } from '../services/functionsService'
import type {
    IFunctionItem,
    LobOption,
    DropdownOption,
    LobApiResponse,
} from '../types/functions'

// ============================================================================
// Query Keys
// ============================================================================

export const functionsQueryKeys = {
    all: ['functions'] as const,
    lists: () => [...functionsQueryKeys.all, 'list'] as const,
    list: () => [...functionsQueryKeys.lists(), 'all'] as const,
    lob: () => [...functionsQueryKeys.all, 'lob'] as const,
    subLob: (lobValue: string) =>
        [...functionsQueryKeys.all, 'subLob', lobValue] as const,
}

// ============================================================================
// Hooks
// ============================================================================

/**
 * Hook to fetch all functions
 * @param servicecode - defaults to 'productconfig', pass 'apiconfig' when navigating from API Config
 */
export function useFunctions(servicecode: string = 'productconfig') {
    return useQuery({
        queryKey: [...functionsQueryKeys.list(), servicecode],
        queryFn: () => functionsService.get(servicecode),
        staleTime: 5 * 60 * 1000, // 5 minutes
    })
}

/**
 * Hook to save (create or update) a function
 */
export function useSaveFunction() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            data,
            mode,
        }: {
            data: Partial<IFunctionItem>
            mode: 'create' | 'edit'
        }) => functionsService.save(data, mode),
        onSuccess: () => {
            // Invalidate functions list to refetch
            queryClient.invalidateQueries({
                queryKey: functionsQueryKeys.list(),
            })
        },
    })
}

/**
 * Hook to delete a function
 */
export function useDeleteFunction() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (functionId: string) => functionsService.delete(functionId),
        onSuccess: () => {
            // Invalidate functions list to refetch
            queryClient.invalidateQueries({
                queryKey: functionsQueryKeys.list(),
            })
        },
    })
}

/**
 * Hook to save function settings
 */
export function useSaveFunctionSettings() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: functionsService.saveSettings,
        onSuccess: (_data, variables) => {
            // Update cached list item immediately so UI reflects saved code without waiting for refetch
            if (variables?.id) {
                queryClient.setQueryData<IFunctionItem[]>(
                    functionsQueryKeys.list(),
                    (previous) => {
                        if (!previous) return previous
                        return previous.map((item) =>
                            String(item.id) === String(variables.id)
                                ? {
                                      ...item,
                                      functionclasscode:
                                          variables.functionclasscode,
                                  }
                                : item
                        )
                    }
                )
            }

            // Comprehensive cache invalidation for instant updates
            queryClient.invalidateQueries({
                queryKey: functionsQueryKeys.lists(),
            })
            queryClient.invalidateQueries({
                queryKey: functionsQueryKeys.list(),
            })
        },
        onError: (error) => {
            console.error('Error saving function settings:', error)
        },
    })
}
/**
 * Hook to fetch LOB (Line of Business) data for dropdown options
 */
export function useLobData() {
    return useQuery({
        queryKey: functionsQueryKeys.lob(),
        queryFn: async () => {
            const data = await functionsService.getLob()
            return data as LobApiResponse
        },
        select: (data: LobApiResponse): DropdownOption[] => {
            // Handle actual API response structure
            if (!data?.response?.fieldvaluecoderesponse?.[0]?.validoptions) {
                return []
            }

            // Transform validoptions to dropdown options format
            return data.response.fieldvaluecoderesponse[0].validoptions
                .filter(
                    (option: LobOption) =>
                        option?.keyworddisplay && option?.keywordvalue
                )
                .map(
                    (option: LobOption): DropdownOption => ({
                        label: option.keyworddisplay,
                        value: option.keywordvalue,
                    })
                )
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
        retry: 2,
    })
}

/**
 * Hook to fetch Sub-LOB data for dropdown options based on selected LOB
 */
export function useSubLobData(lobValue: string) {
    return useQuery({
        queryKey: functionsQueryKeys.subLob(lobValue),
        queryFn: async () => {
            const data = await functionsService.getSubLob(lobValue)
            return data as LobApiResponse
        },
        select: (data: LobApiResponse): DropdownOption[] => {
            // Handle actual API response structure
            if (!data?.response?.fieldvaluecoderesponse?.[0]?.validoptions) {
                return []
            }

            // Transform validoptions to dropdown options format
            return data.response.fieldvaluecoderesponse[0].validoptions
                .filter((option: LobOption) => {
                    // Parse metadata to get LOB value
                    let metadata: { lob?: string } = {}
                    try {
                        metadata = JSON.parse(option.metadata || '{}')
                    } catch {
                        // If metadata parsing fails, include the option
                        return true
                    }

                    // Only include sub-lob if metadata.lob matches selected LOB or if no metadata exists
                    return (
                        option?.keyworddisplay &&
                        option?.keywordvalue &&
                        (!metadata.lob || metadata.lob === lobValue)
                    )
                })
                .map(
                    (option: LobOption): DropdownOption => ({
                        label: option.keyworddisplay,
                        value: option.keywordvalue,
                    })
                )
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
        retry: 2,
        enabled: !!lobValue, // Only fetch when LOB value is provided
    })
}
