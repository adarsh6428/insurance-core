import { useCallback, useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { CACHE_TIMES } from '@/lib/queryClient'
import { getSelectedConfig } from '@/utils/apiClient'
import toast from '@/utils/toast'
import { ProductKeyword } from '@/types'

import { CoverageTypeService } from '../../services/ProductGenericSetup/coverageTypeService'
import { ICoverageTypeRow } from '../../types/ProductGenericSetup/types'

const COVERAGE_KEYWORDS = ['COVERAGETYPE', 'HLTH_CALC_TYPE']

const coverageTypeKeys = {
    masterValues: () =>
        ['coverage-type', 'masterValues', ...COVERAGE_KEYWORDS] as const,
    checkedValues: () =>
        ['coverage-type', 'checkedValues', ...COVERAGE_KEYWORDS] as const,
}

export const useCoverageType = () => {
    const { productid } = getSelectedConfig()

    // API 1: Master keyword values (Type column options)
    const { data: masterData = [], isLoading: isLoadingMaster } = useQuery({
        queryKey: coverageTypeKeys.masterValues(),
        queryFn: () =>
            CoverageTypeService.getMasterCoverageTypes(COVERAGE_KEYWORDS),
        select: (response) => {
            if (response?.statusCode !== 200) {
                return []
            }
            return response?.data || []
        },
        enabled: !!productid,
        ...CACHE_TIMES.STANDARD,
    })

    // API 2: Checked/configured coverage types
    const { data: checkedData = [], isLoading: isLoadingChecked } = useQuery({
        queryKey: coverageTypeKeys.checkedValues(),
        queryFn: () =>
            CoverageTypeService.getCheckedCoverageTypes(COVERAGE_KEYWORDS),
        select: (response) => {
            if (response?.statusCode !== 200) {
                return []
            }
            return response?.data || []
        },
        enabled: !!productid,
        ...CACHE_TIMES.STANDARD,
    })

    const [tableData, setTableData] = useState<ICoverageTypeRow[]>([])

    const parseFamilyComboFromMetadata = (metadata?: string): boolean => {
        if (!metadata) return false
        try {
            const parsed = JSON.parse(metadata)
            return parsed.FAMILYCOMBO === true
        } catch {
            return false
        }
    }

    // Combine master data + checked data (same pattern as insured category)
    useEffect(() => {
        if (masterData.length || checkedData.length) {
            const finalData: ICoverageTypeRow[] = []

            // Step 1: Iterate all master keywords
            masterData.forEach((masterItem: ProductKeyword) => {
                const masterValue = String(masterItem.keywordvalue || '')
                    .trim()
                    .toLowerCase()

                // Find matching checked item
                const match = checkedData.find(
                    (checkedItem: ProductKeyword) =>
                        String(checkedItem.keywordvalue || '')
                            .trim()
                            .toLowerCase() === masterValue
                )

                finalData.push({
                    id: masterItem.keywordvalue ?? String(Math.random()),
                    applicable: match
                        ? (
                              match as ProductKeyword & {
                                  defaultselected?: boolean
                              }
                          ).defaultselected || false
                        : false,
                    familyCombo: match
                        ? parseFamilyComboFromMetadata(match.metadata)
                        : false,
                    type: masterItem.keyworddisplay ?? '',
                    keywordvalue: masterItem.keywordvalue ?? '',
                    keyworddisplay: masterItem.keyworddisplay ?? '',
                    keywordvalueid: match
                        ? (
                              match as ProductKeyword & {
                                  keywordvalueid?: string
                              }
                          ).keywordvalueid
                        : undefined,
                })
            })

            // Step 2: Append extra records from checked data not in master
            checkedData.forEach((checkedItem: ProductKeyword) => {
                const checkedValue = String(checkedItem.keywordvalue || '')
                    .trim()
                    .toLowerCase()

                const hasMatch = masterData.some(
                    (masterItem: ProductKeyword) =>
                        String(masterItem.keywordvalue || '')
                            .trim()
                            .toLowerCase() === checkedValue
                )

                if (!hasMatch) {
                    finalData.push({
                        id: checkedItem.keywordvalue ?? String(Math.random()),
                        applicable:
                            (
                                checkedItem as ProductKeyword & {
                                    defaultselected?: boolean
                                }
                            ).defaultselected || false,
                        familyCombo: parseFamilyComboFromMetadata(
                            checkedItem.metadata
                        ),
                        type: checkedItem.keyworddisplay ?? '',
                        keywordvalue: checkedItem.keywordvalue ?? '',
                        keyworddisplay: checkedItem.keyworddisplay ?? '',
                        keywordvalueid: (
                            checkedItem as ProductKeyword & {
                                keywordvalueid?: string
                            }
                        ).keywordvalueid,
                    })
                }
            })

            setTableData(finalData)
        }
    }, [masterData, checkedData])

    const toggleField = useCallback(
        (id: string, field: 'applicable' | 'familyCombo') => {
            setTableData((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: !row[field] } : row
                )
            )
        },
        []
    )

    const saveCoverageType = useCallback(async () => {
        try {
            // Filter: checked rows + unchecked rows with keywordvalueid (same as family combo)
            const itemsToSend = tableData.filter((item) => {
                if (item.applicable) return true
                return !!item.keywordvalueid
            })

            if (!itemsToSend.length) {
                toast.error('No data to save')
                return { success: false, message: 'No data to save' }
            }

            const response =
                await CoverageTypeService.upsertProductKeywordValue(itemsToSend)

            if (response?.statusCode === 200) {
                toast.success('Coverage type saved successfully')
                return { success: true, data: response }
            } else {
                toast.error(
                    response?.statusMsg || 'Failed to save coverage type'
                )
                return { success: false, error: response?.statusMsg }
            }
        } catch (error) {
            toast.error('Error saving coverage type')
            return { success: false, error }
        }
    }, [tableData])

    return {
        tableData,
        isLoading: isLoadingMaster || isLoadingChecked,
        toggleField,
        saveCoverageType,
    }
}
