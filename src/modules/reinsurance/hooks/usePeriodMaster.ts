/**
 * usePeriodMaster Hook
 * Fetches and filters periods from Period Master API
 * Used for dropdown options in Treaty and Program forms
 */
import { useState, useEffect, useCallback } from 'react'
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'
import { getClientConfig } from '@/config/client'
import type { Period } from '@/types/reinsurance/masters.types'

export interface UsePeriodMasterParams {
    periodTypeCode?: string // 'uwyear', 'accountingperiod'
    isActive?: boolean
    enabled?: boolean // Control when to fetch
    fromEffectiveDate?: string // Filter by effective date (YYYY-MM-DD)
    currency?: string // Filter by currency code
}

export interface PeriodOption {
    value: string // periodid (UUID)
    label: string // Display: "PeriodCode - PeriodName"
    periodCode: string
    periodName: string
    startDate: string
    endDate: string
}

interface ApiPeriodResponse {
    periodid: string
    periodcode: string
    periodname: string
    periodtypecode?: string
    startdate: string
    enddate: string
    periodlevel?: string
    parentperiodid?: string
    isactive: boolean
    [key: string]: unknown
}

export function usePeriodMaster(params: UsePeriodMasterParams = {}) {
    const { periodTypeCode, isActive = true, enabled = true, fromEffectiveDate, currency } = params

    const [periods, setPeriods] = useState<Period[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const fetchPeriods = useCallback(async () => {
        if (!enabled) return

        setIsLoading(true)
        setError(null)

        try {
            const config = getClientConfig()

            const requestBody: Record<string, unknown> = {
                companycode: config.companyCode,
                isactive: isActive,
            }

            // Add period type filter if provided
            if (periodTypeCode) {
                requestBody.periodtypecode = periodTypeCode
            }

            // Add effective date filter if provided
            if (fromEffectiveDate) {
                requestBody.fromeffectivedate = fromEffectiveDate
            }

            // Add currency filter if provided
            if (currency) {
                requestBody.currencycode = currency
            }

            const response = await apiClient.post<{
                statusCode: number
                response: ApiPeriodResponse[]
                message?: string
            }>(API_ENDPOINTS.REINSURANCE.GET_PERIOD_MASTER, requestBody)

            if (response.data?.statusCode === 200 && response.data?.response) {
                const mappedPeriods: Period[] = response.data.response.map((p) => ({
                    id: p.periodid,
                    periodCode: p.periodcode,
                    periodName: p.periodname,
                    periodTypeCode: p.periodtypecode,
                    startDate: p.startdate,
                    endDate: p.enddate,
                    periodLevel: p.periodlevel,
                    parentPeriodId: p.parentperiodid,
                    isActive: p.isactive,
                    createdAt: new Date().toISOString(),
                    createdBy: 'system',
                    updatedAt: new Date().toISOString(),
                    updatedBy: 'system',
                }))

                setPeriods(mappedPeriods)
            } else {
                throw new Error(response.data?.message || 'Failed to fetch periods')
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to fetch periods'
            setError(errorMessage)
            console.error('Error fetching periods:', err)
        } finally {
            setIsLoading(false)
        }
    }, [periodTypeCode, isActive, enabled, fromEffectiveDate, currency])

    useEffect(() => {
        fetchPeriods()
    }, [fetchPeriods])

    // Format periods as dropdown options
    const periodOptions: PeriodOption[] = periods.map((period) => ({
        value: period.id || '',
        label: `${period.periodCode} - ${period.periodName}`,
        periodCode: period.periodCode,
        periodName: period.periodName,
        startDate: period.startDate,
        endDate: period.endDate,
    }))

    return {
        periods,
        periodOptions,
        isLoading,
        error,
        refetch: fetchPeriods,
    }
}
