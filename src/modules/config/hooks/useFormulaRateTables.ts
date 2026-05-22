/**
 * useFormulaRateTables
 * Hook for fetching rate table config list and rate table data
 * Used by the TablesSlidepanel in the formula editor.
 */

import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { API_ENDPOINTS } from '@/constants/api'
import apiClient from '@/utils/apiClient'
import { getSelectedConfig } from '@/store/authStore'
import { buildFieldsToMatch } from '@/modules/config/utils/buildFieldsToMatch'
import type {
    ApiResponse,
    IGetAllFormulaParams,
    RateTableRawResponse,
    IRateTableDataResponse,
    ISelectedRateTable,
} from '@/modules/config/types'

export type {
    IRateTableDataResponse,
    ISelectedRateTable,
} from '@/modules/config/types'

// ============================================================================
// Hook
// ============================================================================

export function useFormulaRateTables(apiParams: IGetAllFormulaParams) {
    const config = getSelectedConfig()

    const [selectedTable, setSelectedTable] =
        useState<ISelectedRateTable | null>(null)

    // ── Rate Table Config List (dropdown options) ──

    const rateTableListParams = useMemo(
        () => ({
            productid: String(config.productid ?? apiParams.productid ?? ''),
            riderid: config.riderid ?? apiParams.riderid ?? null,
            lob: apiParams.lob || null,
            sublob: apiParams.sublob || null,
            transactioncode:
                config.transactioncode ?? apiParams.transactioncode ?? null,
            calcstep: config.calcstep ?? apiParams.calcstep ?? null,
            effectivedate: null,
            prodtype: config.prodtype ?? apiParams.prodtype ?? null,
            companycode: config.companycode,
            versionid: config.versionid ?? apiParams.versionid ?? null,
            fieldsToMatch: buildFieldsToMatch(),
        }),
        [apiParams, config]
    )

    const { data: rateTableList = [], isLoading: isLoadingList } = useQuery({
        queryKey: [
            'config',
            'rateTables',
            'formulaRateTables',
            rateTableListParams,
        ],
        queryFn: () =>
            apiClient
                .post<
                    ApiResponse<RateTableRawResponse[]>
                >(API_ENDPOINTS.PRODUCT_CONFIG.RATE_TABLE.GET_LIST, rateTableListParams)
                .then((res) => res.data.response || []),
        staleTime: 5 * 60 * 1000,
    })

    // ── Rate Table Data (auto-fetches when selectedTable changes) ──

    const rateTableDataParams = useMemo(
        () =>
            selectedTable
                ? {
                      ratetabletypeuid: selectedTable.ratetabletypeuid,
                      ratetabledetailuid: selectedTable.ratetabledetailuid,
                      companycode: config.companycode,
                      filterparam: {
                          startfrom: '0',
                          noofrecord: 500,
                      },
                  }
                : null,
        [selectedTable, config.companycode]
    )

    const { data: rateTableData, isLoading: isLoadingData } = useQuery({
        queryKey: [
            'config',
            'rateTables',
            'formulaRateData',
            rateTableDataParams,
        ],
        queryFn: () =>
            apiClient
                .post<
                    ApiResponse<IRateTableDataResponse>
                >(API_ENDPOINTS.PRODUCT_CONFIG.RATE_TABLE.GET_DATA, rateTableDataParams)
                .then((res) => res.data.response),
        enabled: !!selectedTable,
        staleTime: 5 * 60 * 1000,
    })

    // ── Dropdown options ──

    const dropdownOptions = useMemo(
        () =>
            rateTableList.map((rt) => ({
                value: String(rt.ratetabletypeuid ?? ''),
                label:
                    rt.validationratetype || String(rt.ratetabletypeuid ?? ''),
            })),
        [rateTableList]
    )

    // ── Handlers ──

    const handleSelectTable = useCallback(
        (ratetabletypeuid: string) => {
            if (!ratetabletypeuid) {
                setSelectedTable(null)
                return
            }
            const found = rateTableList.find(
                (rt) => String(rt.ratetabletypeuid) === ratetabletypeuid
            )
            if (found) {
                setSelectedTable({
                    ratetabletypeuid: String(found.ratetabletypeuid ?? ''),
                    ratetabledetailuid: String(found.ratetabledetailuid ?? ''),
                    validationratetype: found.validationratetype || '',
                    filtercondition: found.filtercondition || '',
                })
            }
        },
        [rateTableList]
    )

    return {
        dropdownOptions,
        isLoadingList,
        selectedTable,
        handleSelectTable,
        rateTableData,
        isLoadingData,
    }
}
