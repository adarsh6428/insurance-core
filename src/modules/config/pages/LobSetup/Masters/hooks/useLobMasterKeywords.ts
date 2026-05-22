import { useQuery } from '@tanstack/react-query'
import apiClient from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { validateAPIResponse } from '@/utils'
import type { MasterKeywordValue } from '@/services/masterKeywordService'
import type { MasterItem } from '../types'

/**
 * Fetches master keyword values scoped to a specific LOB.
 * Uses the same GetMasterKeywordValues API but includes `lob` and `param` fields.
 * Note: companycode and RegCode are added automatically by the apiClient interceptor.
 *
 * @param keywordName - The keyword to fetch (e.g. 'INPUTMODE', 'COUNTRY')
 * @param lobCode - The LOB code (e.g. 'HLTH', 'LIFE')
 */
export function useLobMasterKeywords(
    keywordName: string,
    lobCode: string | null | undefined
) {
    return useQuery({
        queryKey: ['lobMasterKeywords', keywordName, lobCode],
        queryFn: async (): Promise<MasterItem[]> => {
            const response = await apiClient.post<{
                statusCode: number
                statusMsg?: string
                response: MasterKeywordValue[]
            }>(API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES, {
                keywordnames: [keywordName],
                lob: lobCode,
                param: { keywordname: keywordName },
            })

            const apiData = validateAPIResponse(
                response.data,
                'Failed to fetch master keyword values'
            )

            return (apiData || []).map(
                (item: MasterKeywordValue, index: number) => ({
                    id: item.id ?? 0,
                    name: item.keyworddisplay || item.keywordvalue,
                    status: (item.status === 'INAC' ? 'INAC' : 'ACTV') as
                        | 'ACTV'
                        | 'INAC',
                    description: item.keyworddescription || '',
                    keyword: item.keyword,
                    keyworddisplay: item.keyworddisplay,
                    keywordvalue: item.keywordvalue,
                    defaultselected: item.defaultselected ?? false,
                    regcode: item.regcode,
                    companycode: item.companycode,
                })
            )
        },
        enabled: !!keywordName && !!lobCode,
        staleTime: 5 * 60 * 1000,
    })
}
