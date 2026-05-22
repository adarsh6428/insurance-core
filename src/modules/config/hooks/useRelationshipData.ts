import { useState, useCallback } from 'react'

import { RelationshipService } from '@/modules/config/services/ProductGenericSetup/relationshipService'
import type {
    IRelationship,
    IRelationshipMetadata,
    IMasterRelationshipItem,
    IProductRelationshipItem,
    RelationshipOption,
    IFieldValueCodeOption,
} from '@/modules/config/types/ProductGenericSetup/relationship.types'
import { logger } from '@/utils/logger'
import toast from '@/utils/toast'

const parseMetadata = (
    metadataStr: string | null
): IRelationshipMetadata | null => {
    if (!metadataStr) return null
    try {
        return JSON.parse(metadataStr)
    } catch {
        return null
    }
}

const mergeRelationships = (
    masterItems: IMasterRelationshipItem[],
    productItems: IProductRelationshipItem[]
): IRelationship[] => {
    const productMap = new Map<string, IProductRelationshipItem[]>()
    for (const item of productItems) {
        const key = item?.keywordvalue
        if (!key) continue
        const existing = productMap.get(key) || []
        existing.push(item)
        productMap.set(key, existing)
    }

    return masterItems
        .filter(
            (item) =>
                item?.status === 'ACTV' &&
                !item?.isdeleted &&
                item?.keywordvalue !== 'DEFAULT'
        )
        .map((master) => {
            const masterMeta = parseMetadata(master?.metadata)
            const productItemsList = productMap.get(master?.keywordvalue)
            const firstProductItem = productItemsList?.[0]
            const firstProductMeta = firstProductItem
                ? parseMetadata(firstProductItem?.metadata)
                : null

            const crossRelationships: string[] = []
            const seenCross = new Set<string>()
            const coverageTypes: string[] = []
            const seenCoverage = new Set<string>()
            if (productItemsList) {
                for (const pItem of productItemsList) {
                    const meta = parseMetadata(pItem?.metadata)
                    const cr = meta?.crossrelationship
                    const ct = meta?.coveragetype

                    // Handle both string and array cases for backward compatibility
                    const crossValues = Array.isArray(cr) ? cr : cr ? [cr] : []
                    const coverageValues = Array.isArray(ct)
                        ? ct
                        : ct
                          ? [ct]
                          : []

                    for (const crossVal of crossValues) {
                        if (crossVal && !seenCross.has(crossVal)) {
                            seenCross.add(crossVal)
                            crossRelationships.push(crossVal)
                        }
                    }

                    for (const coverageVal of coverageValues) {
                        if (coverageVal && !seenCoverage.has(coverageVal)) {
                            seenCoverage.add(coverageVal)
                            coverageTypes.push(coverageVal)
                        }
                    }
                }
            }

            return {
                id: String(master?.id),
                isApplicable: !!firstProductItem,
                relationshipName: master?.keyworddisplay || '',
                keywordValue: master?.keywordvalue || '',
                crossRelationship: crossRelationships,
                coverageType: coverageTypes,
                category:
                    firstProductMeta?.category ||
                    masterMeta?.CATEGORY ||
                    masterMeta?.category ||
                    '',
                gender:
                    firstProductMeta?.gender ||
                    masterMeta?.GENDER ||
                    masterMeta?.gender ||
                    '',
                keywordvalueid: firstProductItem?.keywordvalueid,
            }
        })
}

const extractOptionsFromFieldValueCode = (
    options: IFieldValueCodeOption[]
): RelationshipOption[] => {
    const seen = new Set<string>()
    const result: RelationshipOption[] = []

    for (const item of options) {
        const value = item?.keywordvalue
        if (value && !seen.has(value)) {
            seen.add(value)
            result.push({
                value,
                label: item?.keyworddisplay || value,
            })
        }
    }

    return result
}

export const useRelationshipData = () => {
    const [relationshipData, setRelationshipData] = useState<IRelationship[]>(
        []
    )
    const [coverageTypeOptions, setCoverageTypeOptions] = useState<
        RelationshipOption[]
    >([])
    const [crossRelationshipOptions, setCrossRelationshipOptions] = useState<
        RelationshipOption[]
    >([])
    const [loading, setLoading] = useState(false)

    const loadRelationshipData = useCallback(async () => {
        try {
            setLoading(true)

            const [
                masterResponse,
                productResponse,
                keywordConfigResponse,
                coverageTypeResponse,
                crossRelationshipResponse,
            ] = await Promise.all([
                RelationshipService.getMasterRelationships(),
                RelationshipService.getProductRelationships(),
                RelationshipService.getProductKeywordConfig(),
                RelationshipService.getCoverageTypeOptions(),
                RelationshipService.getCrossRelationshipOptions(),
            ])

            const masterItems = masterResponse?.response || []
            const productItems = productResponse?.Item1?.datatableresponse || []
            const keywordConfigItems = keywordConfigResponse?.response || []

            const effectiveProductItems =
                productItems.length > 0 ? productItems : keywordConfigItems

            const merged = mergeRelationships(
                masterItems,
                effectiveProductItems
            )
            setRelationshipData(merged)

            const coverageValidOptions =
                coverageTypeResponse?.response?.fieldvaluecoderesponse?.[0]
                    ?.validoptions || []
            setCoverageTypeOptions(
                extractOptionsFromFieldValueCode(coverageValidOptions)
            )

            const crossValidOptions =
                crossRelationshipResponse?.response?.fieldvaluecoderesponse?.[0]
                    ?.validoptions || []
            setCrossRelationshipOptions(
                extractOptionsFromFieldValueCode(crossValidOptions)
            )
        } catch (error) {
            logger.error(
                'useRelationshipData',
                'Error loading relationship data',
                error
            )
        } finally {
            setLoading(false)
        }
    }, [])

    const updateRelationshipItem = useCallback(
        (id: string, updates: Partial<IRelationship>) => {
            setRelationshipData((prevData) =>
                prevData.map((item) =>
                    item.id === id ? { ...item, ...updates } : item
                )
            )
        },
        []
    )

    const saveRelationshipData = useCallback(async () => {
        try {
            setLoading(true)

            await RelationshipService.upsertProductKeywordValues(
                relationshipData
            )

            toast.success('Relationship data saved successfully')
            return true
        } catch (error) {
            logger.error(
                'useRelationshipData',
                'Error saving relationship data',
                error
            )
            toast.error('Failed to save relationship data')
            return false
        } finally {
            setLoading(false)
        }
    }, [relationshipData])

    return {
        relationshipData,
        setRelationshipData,
        coverageTypeOptions,
        crossRelationshipOptions,
        loading,
        loadRelationshipData,
        saveRelationshipData,
        updateRelationshipItem,
    }
}
