/**
 * useClaimsAnalytics Hook
 *
 * Loads claims data for a quotation group, computes full analytics including
 * actuarial metrics, and manages filter state.
 *
 * Reads PREVIOUSPOLICYSECTION to get premium/lives for LR and other
 * premium-dependent computations.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { getQuotationAttribute } from '../../services/ghiQuotationService'
import {
    computeClaimsAnalytics,
    applyClaimsFilters,
    deriveFilterOptions,
} from '../../services/ghiClaimsAnalyticsService'
import type {
    ITransformedClaimsRecord,
    IClaimsAnalyticsResult,
    IClaimsFilterState,
    IClaimsFilterOptions,
} from '../../services/ghiClaimsAnalyticsService'
import { computeRiskSummary } from '../../constants/ghiClaimsTooltips'
import type { IRiskSummary } from '../../constants/ghiClaimsTooltips'
import { logger } from '@/utils/logger'

// ============================================================================
// Types
// ============================================================================

interface IUseClaimsAnalyticsReturn {
    analytics: IClaimsAnalyticsResult | null
    filteredAnalytics: IClaimsAnalyticsResult | null
    riskSummary: IRiskSummary | null
    filters: IClaimsFilterState
    setFilters: (filters: Partial<IClaimsFilterState>) => void
    filterOptions: IClaimsFilterOptions
    isLoading: boolean
    claimsData: ITransformedClaimsRecord[]
}

const INITIAL_FILTERS: IClaimsFilterState = {
    department: '',
    location: '',
    ageBand: '',
    dateFrom: '',
    dateTo: '',
}

// ============================================================================
// Hook
// ============================================================================

export function useClaimsAnalytics(
    groupId: string | undefined,
    reloadTrigger?: number
): IUseClaimsAnalyticsReturn {
    const [claimsData, setClaimsData] = useState<ITransformedClaimsRecord[]>([])
    const [premiumAndLives, setPremiumAndLives] = useState<{
        premium?: number
        lives?: number
    }>({})
    const [isLoading, setIsLoading] = useState(true)
    const [filters, setFiltersState] =
        useState<IClaimsFilterState>(INITIAL_FILTERS)

    // Load claims data and previous policy data
    useEffect(() => {
        let cancelled = false

        async function loadData() {
            setIsLoading(true)
            try {
                if (!groupId) {
                    setIsLoading(false)
                    return
                }

                // Load claims data + previous policy in parallel
                const [claimsResp, prevPolicyResp] = await Promise.all([
                    getQuotationAttribute(groupId, ['CLAIMSDATA']),
                    getQuotationAttribute(groupId, ['PREVIOUSPOLICYSECTION']),
                ])

                if (cancelled) return

                // Parse claims data
                const claimsResponseData = claimsResp?.data?.response
                const claimsAttrs = Array.isArray(claimsResponseData)
                    ? claimsResponseData
                    : claimsResponseData &&
                        'quotationattributelist' in claimsResponseData
                      ? (
                            claimsResponseData as {
                                quotationattributelist: Array<{
                                    attributetype: string
                                    quotationdata: string
                                }>
                            }
                        ).quotationattributelist
                      : []

                if (claimsAttrs?.length) {
                    const claimsAttr = claimsAttrs.find(
                        (a: { attributetype: string }) =>
                            a.attributetype === 'CLAIMSDATA'
                    )
                    if (claimsAttr) {
                        const rawData = claimsAttr.quotationdata
                        const parsed =
                            typeof rawData === 'string'
                                ? JSON.parse(rawData)
                                : rawData
                        const claimsArray = parsed?.CLAIMSDATA ?? parsed
                        if (
                            Array.isArray(claimsArray) &&
                            claimsArray.length > 0
                        ) {
                            setClaimsData(claimsArray)
                        }
                    }
                }

                // Parse previous policy for premium/lives
                const prevResponseData = prevPolicyResp?.data?.response
                const prevAttrs = Array.isArray(prevResponseData)
                    ? prevResponseData
                    : prevResponseData &&
                        'quotationattributelist' in prevResponseData
                      ? (
                            prevResponseData as {
                                quotationattributelist: Array<{
                                    attributetype: string
                                    quotationdata: string
                                }>
                            }
                        ).quotationattributelist
                      : []

                if (prevAttrs?.length) {
                    const attr = prevAttrs.find(
                        (a: { attributetype: string }) =>
                            a.attributetype === 'PREVIOUSPOLICYSECTION'
                    )
                    if (attr) {
                        const raw =
                            typeof attr.quotationdata === 'string'
                                ? JSON.parse(attr.quotationdata)
                                : attr.quotationdata
                        const data = raw || {}
                        setPremiumAndLives({
                            premium:
                                parseFloat(
                                    String(data['PREMIUMATINCEPTION'] ?? '')
                                ) || undefined,
                            lives:
                                parseInt(
                                    String(data['LIVESATINCEPTION'] ?? '')
                                ) || undefined,
                        })
                    }
                }
            } catch (err) {
                logger.warn('useClaimsAnalytics', 'Failed to load data', err)
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }

        loadData()
        return () => {
            cancelled = true
        }
    }, [groupId, reloadTrigger])

    // Compute full analytics (unfiltered)
    const analytics = useMemo((): IClaimsAnalyticsResult | null => {
        if (!claimsData.length) return null
        return computeClaimsAnalytics({
            claims: claimsData,
            totalPremium: premiumAndLives.premium,
            totalLives: premiumAndLives.lives,
            ibnrFactor: 0.1,
            lagFactor: 0.05,
        }) as IClaimsAnalyticsResult
    }, [claimsData, premiumAndLives])

    // Apply filters and recompute
    const filteredAnalytics = useMemo((): IClaimsAnalyticsResult | null => {
        if (!claimsData.length) return null
        const hasActiveFilter = Object.values(filters).some(Boolean)
        if (!hasActiveFilter) return analytics
        const filtered = applyClaimsFilters(claimsData, filters)
        return computeClaimsAnalytics({
            claims: filtered,
            totalPremium: premiumAndLives.premium,
            totalLives: premiumAndLives.lives,
            ibnrFactor: 0.1,
            lagFactor: 0.05,
        }) as IClaimsAnalyticsResult
    }, [claimsData, filters, analytics, premiumAndLives])

    // Derive filter options
    const filterOptions = useMemo(() => {
        return deriveFilterOptions(claimsData)
    }, [claimsData])

    // Compute risk summary from unfiltered analytics
    const riskSummary = useMemo((): IRiskSummary | null => {
        if (!analytics) return null
        return computeRiskSummary(analytics)
    }, [analytics])

    // Update filters
    const setFilters = useCallback((update: Partial<IClaimsFilterState>) => {
        setFiltersState((prev) => ({ ...prev, ...update }))
    }, [])

    return {
        analytics,
        filteredAnalytics,
        riskSummary,
        filters,
        setFilters,
        filterOptions,
        isLoading,
        claimsData,
    }
}
