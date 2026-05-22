import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import { API_ENDPOINTS } from '@/constants/api'
import { CACHE_TIMES } from '@/lib/queryClient'
import { apiClient } from '@/utils'
import type { SelectOption } from '@/components/ui/form-inputs/Select'
import type { DropdownProps } from '@nvest-solutions/common-react-components'

type DropdownOption = NonNullable<DropdownProps['options']>[number]

import type {
    IDynamicColumnItem,
    IGetDependenciesDynamicColumnPayload,
    IGetDependencyDataResponse,
    IMasterKeywordItem,
} from '../../../types/Template/variation.types'
import { fetchFieldValueCodeOptions } from '../../../services/keywordService'
import {
    buildKeywordValuesRequest,
    type MasterKeywordValue,
} from '@/services/masterKeywordService'

const SOURCE_CONFIG_MASTER_DATA = import.meta.env.VITE_SOURCE_MASTER_API_URL

/** Fetch master keywords with full item data for variation page */
export const useVariationKeywords = (companycode: string) => {
    const { data, isLoading } = useQuery({
        queryKey: ['master-keywords-variation', companycode],
        queryFn: () =>
            apiClient.post<{ response: IMasterKeywordItem[] }>(
                API_ENDPOINTS.COMMON.GET_MASTER_KEYWORDS,
                {
                    companycode,
                    filterdataquery: JSON.stringify({ sourcesubsource: true }),
                    lob: null,
                    sublob: null,
                },
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })

    const keywords = data?.data?.response ?? []

    const keywordOptions: SelectOption[] = useMemo(
        () =>
            keywords.map((kw) => ({
                value: kw.keyword,
                label: kw.keyword,
            })),
        [keywords]
    )

    const keywordMap = useMemo(() => {
        const map = new Map<string, IMasterKeywordItem>()
        for (const kw of keywords) {
            map.set(kw.keyword, kw)
        }
        return map
    }, [keywords])

    return { keywordOptions, keywordMap, isLoadingKeywords: isLoading }
}

/** Fetch comparer type options from GetFieldValueCodeMasters API */
export const useComparerOptions = (companycode: string) => {
    const { data, isLoading } = useQuery({
        queryKey: ['comparer-type-options'],
        queryFn: () =>
            fetchFieldValueCodeOptions(
                'COMPARERTYPE',
                {
                    companycode,
                } as Parameters<typeof fetchFieldValueCodeOptions>[1],
                {}
            ),
        enabled: !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })

    const comparerOptions: SelectOption[] = useMemo(
        () => [
            { value: '', label: 'Select' },
            ...(data ?? []).map((opt) => ({
                value: opt.code,
                label: opt.display,
            })),
        ],
        [data]
    )

    return { comparerOptions, isLoadingComparers: isLoading }
}

/** Fetch existing dependency data + input entries for variation page */
export const useGetDependencyData = (
    referenceid: string,
    companycode: string
) => {
    return useQuery({
        queryKey: ['template-dependency-data', referenceid, companycode],
        queryFn: () =>
            apiClient.get<{ response: IGetDependencyDataResponse }>(
                `${API_ENDPOINTS.SOURCECONFIG.GET_TEMPLATE_PRODUCT_DEPENDENCY_DATA}/${referenceid}/${companycode}`,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: !!referenceid && !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/** Fetch dynamic columns for dependencies */
export const useGetDependenciesDynamicColumn = (
    referenceid: string,
    companycode: string
) => {
    const payload: IGetDependenciesDynamicColumnPayload = {
        referencetype: 'TEMPLATEINPUTTYPE',
        referenceid,
        appcode: 'CONFIG',
        groupcode: 'JOUR',
        companycode,
    }

    return useQuery({
        queryKey: ['dependencies-dynamic-column', referenceid, companycode],
        queryFn: () =>
            apiClient.post<{ response: IDynamicColumnItem[] }>(
                API_ENDPOINTS.SOURCECONFIG.GET_DEPENDENCIES_DYNAMIC_COLUMN,
                payload,
                { customBaseUrl: SOURCE_CONFIG_MASTER_DATA, skipAppCode: true }
            ),
        enabled: !!referenceid && !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })
}

/**
 * Strip FROM_ / TO_ prefix from a column keyword to get the base keyword name.
 * e.g. "FROM_JOURNEYTYPE" → "JOURNEYTYPE", "TO_JOURNEYTYPE" → "JOURNEYTYPE"
 */
const getBaseKeyword = (columnKeyword: string): string =>
    columnKeyword.replace(/^(FROM_|TO_)/, '')

/** Fetch keyword values for all List-type dynamic columns */
export const useKeywordValueOptions = (
    dynamicColumns: IDynamicColumnItem[],
    companycode: string
) => {
    // Extract unique base keywords for List-type columns
    // Column names may have FROM_/TO_ prefixes (e.g. FROM_JOURNEYTYPE → JOURNEYTYPE)
    const listKeywords = useMemo(
        () => [
            ...new Set(
                dynamicColumns
                    .filter((col) => col.keywordtype === 'List')
                    .map((col) => getBaseKeyword(col.dependencykeyword))
            ),
        ],
        [dynamicColumns]
    )

    const { data, isLoading } = useQuery({
        queryKey: ['keyword-value-options', listKeywords, companycode],
        queryFn: () =>
            apiClient.post<{
                response: MasterKeywordValue[]
            }>(
                API_ENDPOINTS.COMMON.GET_MASTER_KEYWORD_VALUES,
                buildKeywordValuesRequest(listKeywords)
            ),
        enabled: listKeywords.length > 0 && !!companycode,
        ...CACHE_TIMES.FINANCIAL,
    })

    /** Map of column keyword → DropdownOption[] (maps both base and prefixed names) */
    const keywordOptionsMap = useMemo(() => {
        const map: Record<string, DropdownOption[]> = {}
        const items = data?.data?.response
        if (!Array.isArray(items)) return map

        // Build options grouped by base keyword
        const baseMap: Record<string, DropdownOption[]> = {}
        for (const item of items) {
            if (!baseMap[item.keyword]) {
                baseMap[item.keyword] = []
            }
            baseMap[item.keyword].push({
                value: item.keywordvalue,
                label: item.keyworddisplay || item.keywordvalue,
            })
        }

        // Map options to each dynamic column name (FROM_X, TO_X, or X all get the same options)
        for (const col of dynamicColumns) {
            if (col.keywordtype === 'List') {
                const baseKw = getBaseKeyword(col.dependencykeyword)
                if (baseMap[baseKw]) {
                    map[col.dependencykeyword] = baseMap[baseKw]
                }
            }
        }

        return map
    }, [data, dynamicColumns])

    return { keywordOptionsMap, isLoadingKeywordValues: isLoading }
}
