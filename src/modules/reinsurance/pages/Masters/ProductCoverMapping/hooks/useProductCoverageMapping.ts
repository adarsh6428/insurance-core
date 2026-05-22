/**
 * useProductCoverageMapping Hook
 * Handles loading coverage groups with their covers for product-cover-mapping page
 */
import { API_ENDPOINTS } from '@/constants/api'
import {
    productRiCoverageGroupService,
    riCoverageGroupMappingService,
} from '@/services/reinsurance'
import type { RiProduct } from '@/types/reinsurance'
import { apiClient, getSelectedConfig } from '@/utils/apiClient'
import { useCallback, useState } from 'react'

export interface CoverageGroupWithCovers {
    coverageGroupCode: string
    coverageGroupName: string
    coverCount: number
    covers: Array<{
        code: string
        name: string
        siInclusion: 'INCL' | 'EXCL'
        pmlPercentage: number | null
    }>
}

export interface UnmappedCover {
    coverCode: string
    coverName: string
}

interface Mapping {
    coveragegroupcode: string
    coveragegroupname?: string
    coveragecode: string
    coveragename?: string
    siinclusion: 'INCL' | 'EXCL'
    pmlpercentage: number | null
}

interface ProductCover {
    coveragecode: string
    coveragename: string
    coveragegroup: string
    coveragegroupname: string
}

export function useProductCoverageMapping() {
    const [coverageGroups, setCoverageGroups] = useState<
        CoverageGroupWithCovers[]
    >([])
    const [unmappedCovers, setUnmappedCovers] = useState<UnmappedCover[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [totalMapped, setTotalMapped] = useState(0)

    const loadCoverageGroups = useCallback(async (product: RiProduct) => {
        if (!product) return

        setIsLoading(true)
        try {
            const { companycode, regcode } = getSelectedConfig()

            const [existingMappings, productCovers] = await Promise.all([
                productRiCoverageGroupService
                    .getByProduct(product.productid)
                    .catch(() => []),
                apiClient
                    .post(
                        API_ENDPOINTS.PRODUCT_CONFIG.COVERAGE.GET_PRODUCT_MAP,
                        {
                            productid: Number(product.productid),
                            companycode,
                            regcode,
                            riderid: '0',
                            transactioncode: 'ISSU',
                            calcstep: 'NBQUOTE',
                            prodtype: 'PRODUCT',
                            lob: product.lobId || product.lob,
                            sublob: product.departmentId,
                        }
                    )
                    .then((res) => {
                        if (
                            res.data?.statusCode === 200 &&
                            res.data?.response
                        ) {
                            return Array.isArray(res.data.response)
                                ? res.data.response
                                : [res.data.response]
                        }
                        return []
                    })
                    .catch(() => []),
            ])

            const mappings = existingMappings as Mapping[]
            const covers = productCovers as ProductCover[]

            if (mappings.length === 0 && covers.length > 0) {
                await autoSave(product, covers, companycode, regcode)
                const saved = await productRiCoverageGroupService.getByProduct(
                    product.productid
                )
                processData(saved as Mapping[], covers)
            } else if (mappings.length > 0) {
                processData(mappings, covers)
            }
        } catch (error) {
            console.error('Failed to load coverage groups:', error)
        } finally {
            setIsLoading(false)
        }
    }, [])

    const autoSave = async (
        product: RiProduct,
        covers: ProductCover[],
        companycode: string,
        regcode: string
    ) => {
        try {
            const riMappings = await riCoverageGroupMappingService.list({
                page: 1,
                pageSize: 1000,
            })

            const defaultGroupMap = new Map<
                string,
                { code: string; name: string }
            >()
            riMappings.data?.forEach((mapping) => {
                defaultGroupMap.set(mapping.coverageCode, {
                    code: mapping.coverageGroupCode,
                    name: mapping.coverageGroupName,
                })
            })

            // Group coverages by coverage group
            const groupedCovers = new Map<string, typeof covers>()
            covers.forEach((cover) => {
                const defaultGroup = defaultGroupMap.get(cover.coveragecode) ||
                    defaultGroupMap.get(cover.coveragegroup) || {
                        code: cover.coveragegroup || 'UNMAPPED',
                        name: cover.coveragegroupname || 'Unmapped',
                    }

                if (!groupedCovers.has(defaultGroup.code)) {
                    groupedCovers.set(defaultGroup.code, [])
                }
                groupedCovers.get(defaultGroup.code)!.push(cover)
            })

            // Send batch requests per coverage group
            const savePromises = Array.from(groupedCovers.entries()).map(
                ([groupCode, groupCovers]) => {
                    const mappings = groupCovers.map((cover) => ({
                        coveragegroupcode: groupCode,
                        coveragecode: cover.coveragecode,
                        siinclusion: 'INCL' as const,
                        pmlpercentage: 1.0, // Send as decimal (100% = 1.0)
                    }))

                    return apiClient.post(
                        API_ENDPOINTS.REINSURANCE
                            .SAVE_PRODUCT_COVERAGE_GROUP_MAPPING,
                        {
                            productid: product.productid,
                            coveragegroupcode: groupCode,
                            mappings,
                            regcode,
                            companycode,
                        }
                    )
                }
            )

            await Promise.all(savePromises)
        } catch (error) {
            console.error('Auto-save failed:', error)
        }
    }

    const processData = (mappings: Mapping[], allCovers: ProductCover[]) => {
        const groupsMap = new Map<string, CoverageGroupWithCovers>()

        mappings.forEach((mapping) => {
            const key = mapping.coveragegroupcode
            if (!groupsMap.has(key)) {
                groupsMap.set(key, {
                    coverageGroupCode: mapping.coveragegroupcode,
                    coverageGroupName:
                        mapping.coveragegroupname || mapping.coveragegroupcode,
                    coverCount: 0,
                    covers: [],
                })
            }

            const group = groupsMap.get(key)!
            group.coverCount++
            group.covers.push({
                code: mapping.coveragecode,
                name: mapping.coveragename || mapping.coveragecode,
                siInclusion: mapping.siinclusion,
                pmlPercentage: mapping.pmlpercentage,
            })
        })

        setCoverageGroups(Array.from(groupsMap.values()))
        setTotalMapped(mappings.length)

        const mappedSet = new Set(
            mappings.map((m) => m.coveragecode.toUpperCase())
        )
        const unmapped = allCovers
            .filter((cover) => !mappedSet.has(cover.coveragecode.toUpperCase()))
            .map((cover) => ({
                coverCode: cover.coveragecode,
                coverName: cover.coveragename,
            }))

        setUnmappedCovers(unmapped)
    }

    const reset = useCallback(() => {
        setCoverageGroups([])
        setUnmappedCovers([])
        setTotalMapped(0)
    }, [])

    return {
        coverageGroups,
        unmappedCovers,
        isLoading,
        totalMapped,
        loadCoverageGroups,
        reset,
    }
}
