import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import { queryKeys, CACHE_TIMES } from '@/lib/queryClient'
import { getSelectedConfig } from '@/utils/apiClient'

import { uwRatesService } from '../../services/UnderWriter/uwRatesService'
import type { IKeywordValueItem, ILobNode } from '../../types/UW/uwRates.types'

// ============ Hook ============

export function useUWRatesTree() {
    const { companycode } = getSelectedConfig()

    const { data: keywordData = [], isLoading: isKeywordsLoading } = useQuery({
        queryKey: queryKeys.configUWRates.lobSubLobKeywords(),
        queryFn: uwRatesService.fetchLobSubLobKeywords,
        ...CACHE_TIMES.STATIC,
    })

    const { data: allProducts = [], isLoading: isProductsLoading } = useQuery({
        queryKey: queryKeys.configUWRates.allProducts(companycode),
        queryFn: uwRatesService.fetchAllProducts,
        ...CACHE_TIMES.STATIC,
    })

    const isLoading = isKeywordsLoading || isProductsLoading

    const lobTree: ILobNode[] = useMemo(() => {
        const lobMap = new Map<string, IKeywordValueItem>()
        const subLobItems: IKeywordValueItem[] = []

        for (const item of keywordData) {
            if (item?.keyword === 'LOB' && !lobMap.has(item?.keywordvalue))
                lobMap.set(item.keywordvalue, item)
            else if (item?.keyword === 'SUBLOB') subLobItems.push(item)
        }

        const lobItems = Array.from(lobMap.values())

        const validLobValues = new Set(lobItems.map((l) => l?.keywordvalue))
        const validSubLobValues = new Set(
            subLobItems.map((s) => s?.keywordvalue)
        )

        const activeProducts = allProducts.filter(
            (p) =>
                p?.status === 'ACTV' &&
                validLobValues.has(p?.lob) &&
                validSubLobValues.has(p?.sublob)
        )

        return lobItems.map((lob) => {
            const lobNode: ILobNode = {
                lobValue: lob?.keywordvalue,
                lobDisplay: lob?.keyworddisplay,
                subLobs: [],
            }

            const seenSubLobs = new Set<string>()
            for (const sublob of subLobItems) {
                let lobFromMetadata = ''
                if (sublob?.metadata) {
                    try {
                        const parsed = JSON.parse(sublob.metadata)
                        lobFromMetadata = parsed?.lob || ''
                    } catch {
                        continue
                    }
                }

                if (lobFromMetadata !== lob?.keywordvalue) continue
                if (seenSubLobs.has(sublob?.keywordvalue)) continue
                seenSubLobs.add(sublob?.keywordvalue)

                const matchedProducts = activeProducts.filter(
                    (p) =>
                        p?.lob === lob?.keywordvalue &&
                        p?.sublob === sublob?.keywordvalue
                )

                const seen = new Set<number>()
                const uniqueProducts = matchedProducts.filter((p) => {
                    if (seen.has(p?.productid)) return false
                    seen.add(p?.productid)
                    return true
                })

                lobNode.subLobs.push({
                    subLobValue: sublob?.keywordvalue,
                    subLobDisplay: sublob?.keyworddisplay,
                    lob: lob?.keywordvalue,
                    products: uniqueProducts.map((p) => ({
                        productid: p?.productid,
                        productname: p?.productname,
                        productcode: p?.productcode,
                        transactioncode: p?.transactioncode,
                        calcstep: p?.calcstep,
                    })),
                })
            }

            return lobNode
        })
    }, [keywordData, allProducts])

    return { lobTree, isLoading }
}
