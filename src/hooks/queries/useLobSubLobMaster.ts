import { useQuery } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { fetchLobSubLobMaster } from '@/services/lobService'
import type { LobSubLobMasterFilter } from '@/services/lobService'

/**
 * Hook to fetch LOB/SubLOB master data with React Query caching
 * Replaces both useLOBList and useSubLOBList with a single API call
 */
export function useLobSubLobMaster(filter?: LobSubLobMasterFilter) {
    return useQuery({
        queryKey: queryKeys.lobSubLobMaster.list(
            filter as Record<string, unknown> | undefined
        ),
        queryFn: () => fetchLobSubLobMaster(filter),
        ...CACHE_TIMES.STATIC,
    })
}
