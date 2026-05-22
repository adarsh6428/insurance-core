import { useMemo } from 'react'

import { buildCoverageListFromInputData } from '../NewBusiness/utils/coverageDetail'
import type {
    ICoverageItem,
    CoverageMapEntry,
} from '../NewBusiness/utils/coverageDetail'
import type { ProductCoverageMap } from '@/services/productConfig/types'

// =============================================================================
// Types
// =============================================================================

export interface IUseUWCoverageDataReturn {
    coverageItems: ICoverageItem[]
    coverageNameMap: Record<string, string>
}

// =============================================================================
// Hook
// =============================================================================

export function useUWCoverageData(
    inputData: Record<string, unknown> | undefined,
    coverageMap?: ProductCoverageMap[]
): IUseUWCoverageDataReturn {
    const mapEntries = useMemo<CoverageMapEntry[] | undefined>(
        () =>
            coverageMap?.map((c) => ({
                coveragecode: c.coveragecode,
                coveragename: c.coveragename,
            })),
        [coverageMap]
    )

    const coverageItems = useMemo<ICoverageItem[]>(() => {
        if (!inputData) return []
        return buildCoverageListFromInputData(inputData, mapEntries)
    }, [inputData, mapEntries])

    const coverageNameMap = useMemo<Record<string, string>>(() => {
        const map: Record<string, string> = {}
        for (const item of coverageItems) {
            map[item.code] = item.name
        }
        return map
    }, [coverageItems])

    return { coverageItems, coverageNameMap }
}
