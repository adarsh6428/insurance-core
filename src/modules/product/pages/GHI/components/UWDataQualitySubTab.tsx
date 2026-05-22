/**
 * UWDataQualitySubTab — Data Quality sub-tab in UW Review.
 *
 * Loads both MEMBERDATA and CLAIMSDATA, computes DQ for both,
 * renders dual-panel DataQualityDashboard.
 *
 * Wrapped with ProductConfigProvider since it may render outside
 * a plan context (group-level tab).
 */
import React, { useEffect, useMemo } from 'react'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import { useGHIQuotationAttribute } from '../hooks/queries/useGHIQueries'
import { getMemberDataKeywords } from '../services'
import { GHI_ATTRIBUTE_TYPES, GHI_PRODUCT } from '../constants/ghi'
import { CLAIMS_DATA_KEYWORDS } from '../constants/ghiClaims'
import { SectionLoader } from '@/components/ui/loading'
import { DataQualityDashboard } from '../DataQuality/components/DataQualityDashboard'
import type { IDQKeywordInfo } from '../services/ghiDataQualityService'

interface UWDataQualitySubTabProps {
    groupId: string
    productId: number
}

const DataQualityContent: React.FC<UWDataQualitySubTabProps> = ({
    groupId,
    productId,
}) => {
    const { config, loadConfig, loading: configLoading } = useProductConfig()

    useEffect(() => {
        if (productId)
            loadConfig(productId, GHI_PRODUCT.LOB, GHI_PRODUCT.SUBLOB)
    }, [productId, loadConfig])

    const { data: memberAttrData, isLoading: isLoadingMember } =
        useGHIQuotationAttribute(groupId, [GHI_ATTRIBUTE_TYPES.MEMBER_DATA])

    const { data: claimsAttrData, isLoading: isLoadingClaims } =
        useGHIQuotationAttribute(groupId, [GHI_ATTRIBUTE_TYPES.CLAIMS_DATA])

    const memberData: Record<string, string | number>[] = useMemo(() => {
        if (!memberAttrData || !Array.isArray(memberAttrData)) return []
        const attr = memberAttrData.find(
            (a: { attributetype: string; data: Record<string, unknown> }) =>
                a.attributetype === GHI_ATTRIBUTE_TYPES.MEMBER_DATA
        )
        const data = attr?.data?.MEMBERDATA
        return Array.isArray(data) ? data : []
    }, [memberAttrData])

    const claimsData: Record<string, string | number>[] = useMemo(() => {
        if (!claimsAttrData || !Array.isArray(claimsAttrData)) return []
        const attr = claimsAttrData.find(
            (a: { attributetype: string; data: Record<string, unknown> }) =>
                a.attributetype === GHI_ATTRIBUTE_TYPES.CLAIMS_DATA
        )
        const data = attr?.data?.CLAIMSDATA
        return Array.isArray(data) ? data : []
    }, [claimsAttrData])

    const memberKeywords: IDQKeywordInfo[] = useMemo(() => {
        if (!config) return []
        return getMemberDataKeywords(config).map((k) => ({
            keyword: k.keyword,
            caption: k.caption,
            type: k.type,
            isMandatory: k.isMandatory,
            options: k.options.map((o) => ({
                value: o.value,
                display: o.display,
            })),
        }))
    }, [config])

    const claimsKeywords: IDQKeywordInfo[] = useMemo(
        () =>
            CLAIMS_DATA_KEYWORDS.map((k) => ({
                keyword: k.keyword,
                caption: k.caption,
                type: k.type,
                isMandatory: k.isMandatory,
                options: k.options.map((o) => ({
                    value: o.value,
                    display: o.display,
                })),
            })),
        []
    )

    if (isLoadingMember || isLoadingClaims || configLoading || !config)
        return <SectionLoader size="md" />

    return (
        <DataQualityDashboard
            memberData={memberData}
            memberKeywords={memberKeywords}
            claimsData={claimsData}
            claimsKeywords={claimsKeywords}
        />
    )
}

export const UWDataQualitySubTab: React.FC<UWDataQualitySubTabProps> = (
    props
) => (
    <ProductConfigProvider>
        <DataQualityContent {...props} />
    </ProductConfigProvider>
)
