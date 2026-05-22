import { useCallback, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'

import { stpRulesService } from '../../services/STPRules/stpRulesService'

export function useSTPMappingDetail() {
    const { lobCode = '' } = useParams<{ lobCode: string }>()
    const decodedLob = decodeURIComponent(lobCode)

    const [searchTerm, setSearchTerm] = useState('')

    const {
        data = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: queryKeys.configStpRules.mappingDetail(decodedLob),
        queryFn: () => stpRulesService.getSTPRuleSetMappings(decodedLob),
        ...CACHE_TIMES.STATIC,
        enabled: !!decodedLob,
    })

    const filteredData = useMemo(() => {
        if (!searchTerm.trim()) return data
        const term = searchTerm.toLowerCase()
        return data.filter(
            (item) =>
                item.rulesetcode.toLowerCase().includes(term) ||
                item.description?.toLowerCase().includes(term) ||
                item.productmappings.some(
                    (pm) =>
                        pm.productname?.toLowerCase().includes(term) ||
                        pm.transactioncode?.toLowerCase().includes(term) ||
                        pm.sublob?.toLowerCase().includes(term)
                )
        )
    }, [data, searchTerm])

    const handleSearchChange = useCallback((value: string) => {
        setSearchTerm(value)
    }, [])

    return {
        lobCode: decodedLob,
        data: filteredData,
        totalCount: data.length,
        isLoading,
        searchTerm,
        onSearchChange: handleSearchChange,
        refetch,
    }
}
