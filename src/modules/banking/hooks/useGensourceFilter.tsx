import React, { useMemo, useCallback } from 'react'

import { useMasterKeywordOptions } from '@/hooks/queries'
import { GenSourceFilterSection } from '@/modules/banking/components/GenSourceFilterSection'

interface IUseGensourceFilterResult {
    parsedGensource: Record<string, string> | undefined
    renderCustomFilters: (
        localValues: Record<string, string>,
        onLocalChange: (id: string, value: string) => void
    ) => React.ReactNode
}

/**
 * Encapsulates all gensource filter logic for banking listing pages.
 *
 * Usage:
 *   const { parsedGensource, renderCustomFilters } = useGensourceFilter(filters.gensource);
 *   // pass parsedGensource to the query hook
 *   // pass renderCustomFilters to ListingHeader
 */
export const useGensourceFilter = (
    gensourceValue: string
): IUseGensourceFilterResult => {
    const { getOptions } = useMasterKeywordOptions(['GENSOURCE'])

    const parsedGensource = useMemo<Record<string, string> | undefined>(() => {
        if (!gensourceValue) return undefined
        try {
            const parsed = JSON.parse(gensourceValue)
            const filtered: Record<string, string> = {}
            for (const [k, v] of Object.entries(parsed)) {
                if (typeof v === 'string' && v.trim()) filtered[k] = v
            }
            return Object.keys(filtered).length > 0 ? filtered : undefined
        } catch {
            return undefined
        }
    }, [gensourceValue])

    const sourceFilterOptions = useMemo(
        () => getOptions('GENSOURCE'),
        [getOptions]
    )

    const renderCustomFilters = useCallback(
        (
            localValues: Record<string, string>,
            onLocalChange: (id: string, value: string) => void
        ) => (
            <GenSourceFilterSection
                localValues={localValues}
                onLocalChange={onLocalChange}
                sourceOptions={sourceFilterOptions}
            />
        ),
        [sourceFilterOptions]
    )

    return { parsedGensource, renderCustomFilters }
}
