import { useCallback, useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { CACHE_TIMES } from '@/lib/queryClient'
import { getSelectedConfig } from '@/utils/apiClient'

import { InsuredCategoryService } from '../../services/ProductGenericSetup/insuredCategoryService'
import type {
    InsuredCategoryItem,
    InsuredCategoryFieldValue,
} from '../../types/ProductGenericSetup/types'

const insuredCategoryKeys = {
    data: () => ['insured-category', 'data'] as const,
    checkedData: (coverageType?: string) =>
        ['insured-category', 'checked-data', coverageType] as const,
}

export const useInsuredCategory = (coverageType?: string) => {
    const [tableData, setTableData] = useState<InsuredCategoryItem[]>([])

    const {
        data: apiData = [],
        isLoading,
        refetch: refetch1,
    } = useQuery({
        queryKey: insuredCategoryKeys.data(),
        queryFn: () => InsuredCategoryService.getInsuredCategoryData(),
        select: (response) => {
            if (response?.statusCode !== 200) {
                return []
            }
            return response?.response || []
        },
        ...CACHE_TIMES.STANDARD,
    })

    const {
        data: checkedData = [],
        isLoading: isLoading2,
        refetch: refetch2,
    } = useQuery({
        queryKey: insuredCategoryKeys.checkedData(coverageType),
        queryFn: () =>
            InsuredCategoryService.getCheckedInsuredCategoryData(coverageType),
        select: (response) => {
            // Fallback: If statusCode is missing or not 200, but data exists, use it.
            if (
                response?.statusCode &&
                response.statusCode !== 200 &&
                !response.response?.length
            ) {
                return []
            }
            return response?.response || []
        },
        ...CACHE_TIMES.STANDARD,
    })

    useEffect(() => {
        if (apiData.length || checkedData.length) {
            const finalData: InsuredCategoryItem[] = []

            // Step 1: Iterate all Master categories (GetFieldValueCodeMasters)
            apiData.forEach((masterItem: InsuredCategoryItem) => {
                const masterValue = String(masterItem.keywordvalue || '')
                    .trim()
                    .toLowerCase()

                // Find matching configuration with robust string matching
                const matchingCrudItem = checkedData.find(
                    (crudItem: InsuredCategoryItem) =>
                        String(crudItem.category || '')
                            .trim()
                            .toLowerCase() === masterValue
                )

                finalData.push({
                    id:
                        matchingCrudItem?.id?.toString() ||
                        masterItem.keywordvalue ||
                        String(Math.random()),
                    dbId: matchingCrudItem?.id,
                    selected: !!matchingCrudItem,
                    categoryCode: masterItem.keywordvalue || '',
                    category:
                        masterItem.keyworddisplay ||
                        masterItem.keywordvalue ||
                        '',
                    familyCombo: matchingCrudItem?.familycombo === 1,
                    minCount: matchingCrudItem?.mincount ?? 0,
                    maxCount: matchingCrudItem?.maxcount ?? 0,
                    section: matchingCrudItem?.section ?? '',
                    isSubset: !!matchingCrudItem?.issubset,
                    subset: matchingCrudItem?.subset ?? '',
                })
            })

            // Step 2: Append extra records from CommonCrudoperation that don't exist in Masters
            checkedData.forEach((crudItem: InsuredCategoryItem) => {
                const crudCategory = String(crudItem.category || '')
                    .trim()
                    .toLowerCase()

                const hasMatch = apiData.some(
                    (masterItem: InsuredCategoryItem) =>
                        String(masterItem.keywordvalue || '')
                            .trim()
                            .toLowerCase() === crudCategory
                )

                if (!hasMatch) {
                    finalData.push({
                        id:
                            crudItem.id?.toString() ||
                            crudItem.category ||
                            String(Math.random()),
                        dbId: crudItem.id,
                        selected: true,
                        categoryCode: crudItem.category || '',
                        category: crudItem.category || '',
                        familyCombo: crudItem.familycombo === 1,
                        minCount: crudItem.mincount ?? 0,
                        maxCount: crudItem.maxcount ?? 0,
                        section: crudItem.section ?? '',
                        isSubset: !!crudItem.issubset,
                        subset: crudItem.subset ?? '',
                    })
                }
            })

            setTableData(finalData)
        }
    }, [apiData, checkedData])

    const toggleField = useCallback(
        (id: string, field: keyof InsuredCategoryItem) => {
            setTableData((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: !row[field] } : row
                )
            )
        },
        []
    )

    const updateField = useCallback(
        (
            id: string,
            field: keyof InsuredCategoryItem,
            value: InsuredCategoryFieldValue
        ) => {
            setTableData((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: value } : row
                )
            )
        },
        []
    )

    const saveInsuredCategory = useCallback(async () => {
        if (!tableData.length) {
            return { success: false, message: 'No data to save' }
        }

        try {
            const { companycode, productid } = getSelectedConfig() as {
                companycode: string
                productid: string
            }

            // Filter: checked rows + unchecked rows with dbId (same pattern as family combo)
            const itemsToSend = tableData.filter((item) => {
                if (item.selected) return true
                return !!item.dbId
            })

            if (!itemsToSend.length) {
                return { success: false, message: 'No data to save' }
            }

            const response =
                await InsuredCategoryService.saveInsuredCategoryData(
                    itemsToSend,
                    parseInt(productid),
                    companycode,
                    coverageType || ''
                )

            if (response.statusCode === 200) {
                await refetch2()
            }

            return {
                success: response.statusCode === 200,
                message: response.statusMsg || 'Saved successfully',
                statusCode: response.statusCode,
                data: response.response,
            }
        } catch (error) {
            console.error('Error saving insured category:', error)
            return { success: false, message: 'Failed to save data' }
        }
    }, [tableData, coverageType, refetch2])

    return {
        tableData,
        isLoading: isLoading || isLoading2,
        toggleField,
        updateField,
        saveInsuredCategory,
        refetch: () => {
            refetch1()
            refetch2()
        },
    }
}

// Separate hook for subset options — follows same pattern as useSubLobData
export function useSubsetOptions(categoryValue: string, enabled: boolean) {
    return useQuery({
        queryKey: [
            'insured-category',
            'subset-options',
            categoryValue,
        ] as const,
        queryFn: () => InsuredCategoryService.getSubsetOptions(categoryValue),
        select: (response): { label: string; value: string }[] => {
            if (response?.statusCode !== 200 || !response?.response) {
                return []
            }
            return response.response
                .filter(
                    (item: InsuredCategoryItem) =>
                        item?.keywordvalue &&
                        item?.keyworddisplay &&
                        String(item.keywordvalue).toLowerCase() !==
                            categoryValue.toLowerCase()
                )
                .map((item: InsuredCategoryItem) => ({
                    label: String(
                        item.keyworddisplay || item.keywordvalue || ''
                    ),
                    value: String(item.keywordvalue || ''),
                }))
        },
        staleTime: 5 * 60 * 1000,
        retry: 2,
        enabled: enabled && !!categoryValue,
    })
}
