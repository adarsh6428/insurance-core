/**
 * Hook for fetching and managing treaty setup detail data
 */
import { API_ENDPOINTS } from '@/constants/api'
import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import type { TreatySetup } from '@/types/reinsurance/masters.types'
import apiClient, { getSelectedConfig } from '@/utils/apiClient'
import { useQuery } from '@tanstack/react-query'

interface UseTreatyDetailReturn {
    treaty: TreatySetup | null
    isLoading: boolean
    error: string | null
    refresh: () => Promise<void>
}

export function useTreatyDetail(id: string | null): UseTreatyDetailReturn {
    const { data: treaty = null, isLoading, error, refetch } = useQuery({
        queryKey: queryKeys.reinsurance.treaties.detail(id ?? ''),
        queryFn: async () => {
            const { companycode } = getSelectedConfig()
            const response = await apiClient.post(
                API_ENDPOINTS.REINSURANCE.GET_TREATY_SETUP,
                {
                    treatyid: id,
                    companycode,
                }
            )

            if (
                response.data?.statusCode === 200 &&
                response.data?.response?.length > 0
            ) {
                return response.data.response[0] as TreatySetup
            }
            throw new Error('Treaty not found')
        },
        enabled: !!id,
        ...CACHE_TIMES.DETAIL,
    })

    return {
        treaty,
        isLoading,
        error: error ? (error instanceof Error ? error.message : 'Failed to load treaty') : null,
        refresh: async () => { await refetch() },
    }
}
