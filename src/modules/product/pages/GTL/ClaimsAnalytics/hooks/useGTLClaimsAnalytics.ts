/**
 * useGTLClaimsAnalytics Hook
 *
 * Loads death claims data for a quotation group, computes full analytics
 * including mortality metrics, and manages filter state.
 *
 * Reads PREVIOUSPOLICYSECTION to get premium/lives/SA for ICR and
 * other premium-dependent computations.
 */
import { useState, useEffect, useMemo, useCallback } from 'react'

import { logger } from '@/utils/logger'

import { computeGTLRiskSummary } from '../../constants/gtlClaimsTooltips'
import type { IGTLRiskSummary } from '../../constants/gtlClaimsTooltips'
import {
    computeClaimsAnalytics,
    applyClaimsFilters,
    deriveFilterOptions,
} from '../../services/gtlClaimsAnalyticsService'
import type {
    ITransformedClaimsRecord,
    IGTLClaimsAnalyticsResult,
    IClaimsFilterState,
    IClaimsFilterOptions,
} from '../../services/gtlClaimsAnalyticsService'
import { getQuotationAttribute } from '../../services/gtlQuotationService'

// ============================================================================
// Types
// ============================================================================

interface IUseGTLClaimsAnalyticsReturn {
    analytics: IGTLClaimsAnalyticsResult | null
    filteredAnalytics: IGTLClaimsAnalyticsResult | null
    riskSummary: IGTLRiskSummary | null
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
    causeOfDeath: '',
    claimType: '',
    dateFrom: '',
    dateTo: '',
}

// ============================================================================
// Hook
// ============================================================================

export function useGTLClaimsAnalytics(
    groupId: string | undefined,
    reloadTrigger?: number
): IUseGTLClaimsAnalyticsReturn {
    const [claimsData, setClaimsData] = useState<ITransformedClaimsRecord[]>([])
    const [premiumAndLives, setPremiumAndLives] = useState<{
        premium?: number
        lives?: number
        totalSA?: number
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
                const [claimsAttrs, prevAttrs] = await Promise.all([
                    getQuotationAttribute(groupId, 'CLAIMSDATA'),
                    getQuotationAttribute(groupId, 'PREVIOUSPOLICYSECTION'),
                ])

                if (cancelled) return

                // Parse claims data
                if (claimsAttrs?.length) {
                    const claimsAttr = claimsAttrs.find(
                        (a) => a.attributetype === 'CLAIMSDATA'
                    )
                    if (claimsAttr) {
                        const rawData = claimsAttr.attributedata
                        const claimsArray =
                            (rawData as Record<string, unknown>)?.CLAIMSDATA ??
                            rawData
                        if (
                            Array.isArray(claimsArray) &&
                            claimsArray.length > 0
                        ) {
                            setClaimsData(claimsArray)
                        }
                    }
                }

                // Parse previous policy for premium/lives/SA
                if (prevAttrs?.length) {
                    const attr = prevAttrs.find(
                        (a) => a.attributetype === 'PREVIOUSPOLICYSECTION'
                    )
                    if (attr) {
                        const data = (attr.attributedata ?? {}) as Record<
                            string,
                            unknown
                        >
                        setPremiumAndLives({
                            premium:
                                parseFloat(
                                    String(data['PREMIUMATINCEPTION'] ?? '')
                                ) || undefined,
                            lives:
                                parseInt(
                                    String(data['LIVESATINCEPTION'] ?? '')
                                ) || undefined,
                            totalSA:
                                parseFloat(
                                    String(data['TOTALSUMASSURED'] ?? '')
                                ) || undefined,
                        })
                    }
                }
            } catch (err) {
                logger.warn('useGTLClaimsAnalytics', 'Failed to load data', err)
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
    const analytics = useMemo((): IGTLClaimsAnalyticsResult | null => {
        if (!claimsData.length) return null
        return computeClaimsAnalytics({
            claims: claimsData,
            premiumAtInception: premiumAndLives.premium,
            livesAtInception: premiumAndLives.lives,
            totalSA: premiumAndLives.totalSA,
            ibnrFactor: 0.1,
            lagFactor: 0.05,
        }) as IGTLClaimsAnalyticsResult
    }, [claimsData, premiumAndLives])

    // Apply filters and recompute
    const filteredAnalytics = useMemo((): IGTLClaimsAnalyticsResult | null => {
        if (!claimsData.length) return null
        const hasActiveFilter = Object.values(filters).some(Boolean)
        if (!hasActiveFilter) return analytics
        const filtered = applyClaimsFilters(claimsData, filters)
        return computeClaimsAnalytics({
            claims: filtered,
            premiumAtInception: premiumAndLives.premium,
            livesAtInception: premiumAndLives.lives,
            totalSA: premiumAndLives.totalSA,
            ibnrFactor: 0.1,
            lagFactor: 0.05,
        }) as IGTLClaimsAnalyticsResult
    }, [claimsData, filters, analytics, premiumAndLives])

    // Derive filter options
    const filterOptions = useMemo(() => {
        return deriveFilterOptions(claimsData)
    }, [claimsData])

    // Compute risk summary from unfiltered analytics
    const riskSummary = useMemo((): IGTLRiskSummary | null => {
        if (!analytics) return null
        return computeGTLRiskSummary(analytics)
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
