import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { CACHE_TIMES } from '@/lib/queryClient'
import toast from '@/utils/toast'

import { getMasterKeywords } from '../../services/keywordService'
import { genericInputService } from '../../services/ProductGenericSetup/genericInputService'
import type { ProductKeyword } from '../../types'
import type {
    FieldValueCodeOption,
    IKeywordSectionDetail,
} from '../../types/ProductGenericSetup/types'
import { getProductKeywordParams } from '../../types/ProductGenericSetup/types'

export const genericKeys = {
    details: (params: {
        productId: number
        transactioncode: string
        calcstep: string
        companycode: string
        keyword?: string
    }) =>
        [
            'genericInput',
            'details',
            params.productId,
            params.transactioncode,
            params.calcstep,
            params.companycode,
            params.keyword,
        ] as const,
}

export const useGetProductKeywordValue = (
    params: {
        productId: number
        transactioncode: string
        calcstep: string
        companycode: string
        keyword?: string
    },
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: genericKeys.details(params),
        queryFn: () =>
            genericInputService.getKeywordList({
                ...params,
                keyword: params.keyword || '',
            }),
        select: (response) => {
            if (response?.statusCode !== 200) {
                toast.error(response?.statusMsg)
                return []
            }
            return response?.data
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

export const usegetMasterKeywordValue = (
    keywordnames: string[] = ['INPUTMODE'],
    companycode?: string
) => {
    return useQuery({
        queryKey: ['genericInput', 'masterKeywordValue', keywordnames],
        queryFn: () =>
            genericInputService.fetchMasterKeywords(keywordnames, companycode),
        select: (response) => {
            if (response?.statusCode !== 200) {
                toast.error(response?.statusMsg)
                return []
            }
            return response?.data
        },
        ...CACHE_TIMES.STANDARD,
    })
}
export const useGetFieldValueCodeMasters = (
    fieldvaluecode: string = 'INPUTMODE'
) => {
    return useQuery({
        queryKey: ['genericInput', 'fieldValueCodeMasters', fieldvaluecode],
        queryFn: () =>
            genericInputService.getFieldValueCodeMasters(fieldvaluecode),
        select: (data: {
            response?: {
                fieldvaluecoderesponse?: {
                    validoptions?: FieldValueCodeOption[]
                }[]
            }
        }) => {
            return (
                data?.response?.fieldvaluecoderesponse?.[0]?.validoptions ?? []
            )
        },
        ...CACHE_TIMES.STANDARD,
    })
}

export const useGetMasterKeywords = (
    params: {
        lob: string
        transactioncode: string
        calcstep: string
        companycode: string
        sublob: string
        prodtype: string
        regcode: string
        keywordsection: string
    },
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['masterKeywords', params],
        queryFn: () => getMasterKeywords(params),
        select: (response: ProductKeyword[]) => {
            return response
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

export const useReplaceProductKeywordValue = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: genericInputService.replaceProductKeywordValue,
        onSuccess: (response) => {
            if (response?.statusCode === 200) {
                toast.success(response?.statusMsg || 'Saved successfully')
                queryClient.invalidateQueries({ queryKey: ['genericInput'] })
            } else {
                toast.error(response?.statusMsg || 'Failed to save')
            }
        },
        onError: () => {
            toast.error('Failed to save')
        },
    })
}

export const useGetProductKeyword = (
    params: getProductKeywordParams,
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: ['productKeywordExtended', params],
        queryFn: () => genericInputService.getProductKeyword(params),
        select: (response) => {
            if (response?.statusCode !== 200) {
                toast.error(response?.statusMsg)
                return []
            }
            return response?.data
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to save selected keywords for a section (Life Assured / Proposer)
 * Uses ReplaceProductKeyword API
 */
export const useReplaceProductKeyword = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            selectedItems,
            keywordsection,
        }: {
            selectedItems: IKeywordSectionDetail[]
            keywordsection: string
        }) =>
            genericInputService.replaceProductKeyword(
                selectedItems,
                keywordsection
            ),
        onSuccess: async (_data, variables) => {
            toast.success('Keywords saved successfully')
            // Refetch product keywords for this section
            await queryClient.refetchQueries({
                queryKey: ['productKeywordExtended'],
                predicate: (query) => {
                    const params = query.queryKey[1] as Record<string, unknown>
                    return params?.keywordsection === variables.keywordsection
                },
            })
        },
        onError: () => {
            toast.error('Failed to save keywords')
        },
    })
}
