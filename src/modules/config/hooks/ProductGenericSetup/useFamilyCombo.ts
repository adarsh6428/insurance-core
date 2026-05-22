import { useCallback, useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { CACHE_TIMES } from '@/lib/queryClient'
import { downloadBase64File } from '@/services/bulkUploadService'
import { toast } from '@/utils/toast'

import { FamilyComboService } from '../../services/ProductGenericSetup/familyComboService'
import type { FamilyComboItem } from '../../types/ProductGenericSetup/types'

const familyComboKeys = {
    data: (productid?: string) => ['family-combo', 'data', productid] as const,
}

export const useFamilyCombo = (
    productid?: string,
    insuredCategorySaveResponse?: unknown
) => {
    const [tableData, setTableData] = useState<FamilyComboItem[]>([])
    const [isDownloading, setIsDownloading] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [isCompletingSetup, setIsCompletingSetup] = useState(false)

    // Always fetch existing productkeywordvalue records to know which rows are applicable
    const {
        data: apiData = [],
        isLoading,
        refetch,
    } = useQuery({
        queryKey: familyComboKeys.data(productid),
        queryFn: () => FamilyComboService.getFamilyComboData(productid),
        select: (response) => {
            if (response?.statusCode !== 200) {
                return []
            }
            return response?.response || []
        },
        ...CACHE_TIMES.STANDARD,
    })

    // Extract items from SaveInsuredCategory response
    const extractSaveResponseItems = useCallback(
        (response: unknown): FamilyComboItem[] => {
            if (!response) return []
            if (Array.isArray(response)) return response as FamilyComboItem[]
            if (typeof response === 'object') {
                const raw = response as Record<string, unknown>
                const nested =
                    (raw?.Item1 as Record<string, unknown>)
                        ?.datatableresponse ||
                    raw?.datatableresponse ||
                    raw?.response
                if (Array.isArray(nested)) return nested as FamilyComboItem[]
            }
            return []
        },
        []
    )

    // Combine insuredCategory items with productkeywordvalue API data
    // Match by keywordvalue (excluding companycode=DEFAULT), carry keywordvalueid from matched record
    const buildCombinedData = useCallback(
        (
            familyCombo: FamilyComboItem[],
            familyComboApplicable: FamilyComboItem[]
        ): FamilyComboItem[] => {
            return familyCombo.map((item) => {
                const match = familyComboApplicable.find(
                    (d) =>
                        d.keywordvalue === item.keywordvalue &&
                        (d.companycode as string) !== 'DEFAULT'
                )
                return {
                    id: item.keywordvalue || String(Math.random()),
                    familyId: item.keywordvalue || '',
                    keywordvalue: item.keywordvalue,
                    keyworddisplay: item.keyworddisplay,
                    applicable: Boolean(match),
                    keywordvalueid: (match?.keywordvalueid as string) || '',
                }
            })
        },
        []
    )

    // When save response is available, combine with API data
    useEffect(() => {
        const saveItems = extractSaveResponseItems(insuredCategorySaveResponse)
        if (!saveItems.length) return

        setTableData(buildCombinedData(saveItems, apiData))
    }, [
        insuredCategorySaveResponse,
        apiData,
        extractSaveResponseItems,
        buildCombinedData,
    ])

    // Fallback: when no save response, use API data directly (all rows are applicable since they exist in DB)
    useEffect(() => {
        if (!insuredCategorySaveResponse && apiData.length) {
            setTableData(
                apiData.map((item: FamilyComboItem) => ({
                    ...item,
                    id: item.keywordvalue || String(Math.random()),
                    familyId: item.keywordvalue || '',
                    applicable: true,
                }))
            )
        }
    }, [apiData, insuredCategorySaveResponse])

    const toggleField = useCallback(
        (id: string, field: keyof FamilyComboItem) => {
            setTableData((prev) =>
                prev.map((row) =>
                    row.id === id ? { ...row, [field]: !row[field] } : row
                )
            )
        },
        []
    )

    // ============ DOWNLOAD TEMPLATE ============
    const handleDownloadTemplate = useCallback(async () => {
        setIsDownloading(true)
        try {
            const base64 = await FamilyComboService.downloadTemplate(productid)
            if (base64) {
                downloadBase64File(base64, 'family_combo_template.xlsx')
                toast.success('Template downloaded successfully')
            } else {
                toast.error('Failed to download template')
            }
        } catch {
            toast.error('Failed to download template')
        } finally {
            setIsDownloading(false)
        }
    }, [productid])

    // ============ UPLOAD FILE ============
    const handleUploadFile = useCallback(
        async (file: File) => {
            setIsUploading(true)
            try {
                const result = await FamilyComboService.uploadFile(
                    file,
                    productid
                )
                if (result) {
                    toast.success('File uploaded successfully')
                    refetch()
                } else {
                    toast.error('Failed to upload file')
                }
            } catch {
                toast.error('Failed to upload file')
            } finally {
                setIsUploading(false)
            }
        },
        [productid, refetch]
    )

    // ============ COMPLETE SETUP ============
    const handleCompleteSetup = useCallback(async () => {
        const applicableItems = tableData.filter((item) => item.applicable)
        if (!applicableItems.length) {
            toast.error('Please select at least one applicable family combo')
            return false
        }

        // Include checked rows + unchecked rows that have a keywordvalueid (exist in DB, need isdeleted=true)
        const itemsToSend = tableData.filter((item) => {
            if (item.applicable) return true
            return !!item.keywordvalueid
        })

        setIsCompletingSetup(true)
        try {
            const success = await FamilyComboService.completeSetup(
                itemsToSend,
                productid
            )
            if (success) {
                toast.success('Setup completed successfully')
                refetch()
                return true
            } else {
                toast.error('Failed to complete setup')
                return false
            }
        } catch {
            toast.error('Failed to complete setup')
            return false
        } finally {
            setIsCompletingSetup(false)
        }
    }, [tableData, productid, refetch])

    return {
        tableData,
        isLoading,
        isDownloading,
        isUploading,
        isCompletingSetup,
        toggleField,
        handleDownloadTemplate,
        handleUploadFile,
        handleCompleteSetup,
        refetch,
    }
}
