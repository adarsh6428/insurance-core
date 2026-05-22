import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CACHE_TIMES } from '@/lib/queryClient'
import { useAuthStore } from '@/store/authStore'
import { uinService } from '../../services/UINDetails/uinService'
import type { IKeywordValueOption } from '../../types/UINDetails/UINDetails.types'

/**
 * Hook to fetch product keywords for the condition builder Input dropdown.
 */
export function useConditionKeywords(enabled = true) {
    const { selectedConfig } = useAuthStore()

    return useQuery({
        queryKey: ['conditionBuilder', 'keywords', selectedConfig?.productid],
        queryFn: () => uinService.getKeywords(),
        enabled: enabled && !!selectedConfig?.productid,
        ...CACHE_TIMES.STANDARD,
        select: (data) => data ?? [],
    })
}

/**
 * Hook to fetch keyword values on demand (when a keyword is selected).
 * Returns a map of keyword → values[], and a fetch function to load values.
 */
export function useConditionKeywordValues() {
    const [valuesMap, setValuesMap] = useState<
        Record<string, IKeywordValueOption[]>
    >({})

    const fetchValues = useCallback(
        async (keyword: string) => {
            if (!keyword || valuesMap[keyword]) return

            try {
                const values = await uinService.getKeywordValues(keyword)
                setValuesMap((prev) => ({ ...prev, [keyword]: values }))
            } catch {
                // silently fail — value field falls back to text input
            }
        },
        [valuesMap]
    )

    return { valuesMap, fetchValues }
}

/**
 * Hook to fetch comparer types for the Operator dropdown.
 * display → shown in UI, code → sent to backend.
 */
export function useComparerTypes() {
    return useQuery({
        queryKey: ['uin', 'comparerTypes'],
        queryFn: () => uinService.getComparerTypes(),
        ...CACHE_TIMES.STATIC,
        select: (data) => {
            const allowedDisplays = new Set([
                'Equal To',
                'Not Equal To',
                'In List',
                'Not In List',
                'Greater Than',
                'Less Than',
                'Greater Than or Equal To',
                'Less Than or Equal To',
                'CUSTOM',
            ])
            return (data ?? [])
                .filter((item) => allowedDisplays.has(item.display))
                .map((item) => ({
                    value: item.code,
                    label: item.display,
                }))
        },
    })
}

/**
 * Hook to fetch product coverage map for Coverage Code dropdown.
 * coveragename → shown in UI, coveragecode → sent to backend.
 */
export function useProductCoverageMap(enabled = true) {
    const { selectedConfig } = useAuthStore()

    return useQuery({
        queryKey: ['uin', 'coverageMap', selectedConfig?.productid],
        queryFn: () => uinService.getCoverageMap(),
        enabled: enabled && !!selectedConfig?.productid,
        ...CACHE_TIMES.STANDARD,
        select: (data) => data ?? [],
    })
}
