import { useQuery } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'

import { stpRulesService } from '../../services/STPRules/stpRulesService'

export function useRulesGroupsSets() {
    const { data = [], isLoading } = useQuery({
        queryKey: queryKeys.configStpRules.rulesGroupsSets(),
        queryFn: stpRulesService.fetchRulesGroupsSets,
        ...CACHE_TIMES.STATIC,
    })

    return { data, isLoading }
}
