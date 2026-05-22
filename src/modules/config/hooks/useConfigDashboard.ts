/**
 * Engagements Hook
 * React Query hook for fetching engagement data
 */

import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
    getEngagementDetails,
    getCompanyMasterWithCondition,
    getCompanyMaster,
    getUserTemplateDetails,
} from '@/modules/config/services/dashBoardService'
import { Insurer } from '@/modules/config/types/configDashboard.types'
import { CACHE_TIMES } from '@/lib/queryClient'
import { useAuthStore } from '@/store/authStore'
import toast from '@/utils/toast'

// Define the engagement details type
export type EngagementDetail = {
    regid: number
    regcode: string
    name: string
    addeddate: string
    assignedto: string | null
    regtype: string
    metadata: unknown
    applications: Array<{
        appcode: string
        appname: string
    }>
}

// Query key factory
export const insurerKeys = {
    all: ['insurers'] as const,
    details: (companyCode: string, regCode: string | null) =>
        ['insurers', 'details', companyCode, regCode] as const,
    companyMaster: (appliedByRegCode: string) =>
        ['insurers', 'companyMaster', appliedByRegCode] as const,
    companyMasterNew: (companyCode: string) =>
        ['insurers', 'companyMasterNew', companyCode] as const,
}

// Hook for fetching company master data (insurer list)
export const useCompanyMaster = (
    appliedByRegCode: string = 'NVEST',
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: insurerKeys.companyMaster(appliedByRegCode),
        queryFn: () => getCompanyMasterWithCondition(appliedByRegCode),
        select: (response) => {
            // Handle 500 errors gracefully
            if (response?.statusCode === 500) {
                toast.error(response?.message)
                return []
            }
            return response?.response || []
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

// Hook for fetching company master data (new API)
export const useCompanyMasterNew = (
    companyCode: string = '',
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: insurerKeys.companyMasterNew(companyCode),
        queryFn: () => getCompanyMaster(companyCode),
        select: (response) => {
            // Handle 500 errors gracefully
            if (response?.statusCode === 500) {
                toast.error(response?.message)
                return []
            }
            return response?.response || []
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

// Hook for filtered insurers based on companycodes from first API
export const useFilteredInsurers = () => {
    // Get auth store to get selected regcode and regtype
    const authStore = useAuthStore()
    const selectedConfig = authStore.selectedConfig

    // Safely get values with fallbacks
    const selectedRegCode = 'NVEST'
    const selectedRegType = selectedConfig?.regtype || 'REG'
    const selectedCompanyCode = selectedConfig?.companycode || ''

    // Determine if we should show insurer list based on stored regtype
    const isRegCompany = selectedRegType === 'REGCOMPANY'
    const showInsurerList = !isRegCompany && !!selectedRegType
    // First API: Get company master with condition (to get companycodes)
    const {
        data: companyMasterWithCondition,
        isLoading: companyMasterWithConditionLoading,
        error: companyMasterWithConditionError,
    } = useCompanyMaster(selectedRegCode, showInsurerList)

    // Second API: Get company master (to be filtered)
    const { data: companyMasterData, isLoading: companyMasterDataLoading } =
        useCompanyMasterNew(selectedCompanyCode, showInsurerList)

    // Extract companycodes from first API response, with fallback to second API if first fails
    const companyCodes =
        showInsurerList && companyMasterWithCondition
            ? (companyMasterWithCondition || [])
                  .map((item: { companycode: string }) => item?.companycode)
                  .filter(Boolean)
            : []

    // Filter second API data based on companycodes from first API
    // If first API fails, use all data from second API
    const filteredInsurers =
        showInsurerList && companyMasterData
            ? companyMasterWithConditionError || companyCodes?.length === 0
                ? companyMasterData?.map(
                      (item: Record<string, string>): Insurer => ({
                          companyId:
                              Number(item?.companyid) ||
                              Number(item?.regid) ||
                              0,
                          insurerCode: item?.companycode || '',
                          insurerName:
                              item?.companyname || item?.companycode || '',
                      })
                  )
                : companyMasterData
                      .filter((item) =>
                          companyCodes?.includes(item?.companycode)
                      )
                      .map(
                          (item: Record<string, string>): Insurer => ({
                              companyId:
                                  Number(item?.companyid) ||
                                  Number(item?.regid) ||
                                  0,
                              insurerCode: item?.companycode || '',
                              insurerName:
                                  item?.companyname || item?.companycode || '',
                          })
                      )
            : []

    return {
        filteredInsurers,
        companyCodes,
        isLoading: showInsurerList
            ? companyMasterWithConditionLoading || companyMasterDataLoading
            : false,
        error: companyMasterWithConditionError,
        show: showInsurerList,
        redirectToProductList: isRegCompany && !!selectedRegType,
    }
}

// Hook for fetching engagement details (legacy)
export const useEngagements = (
    companyCode: string = 'DEMO',
    regCode: string | null = null
) => {
    return useQuery({
        queryKey: insurerKeys.details(companyCode, regCode),
        queryFn: () => getEngagementDetails(companyCode, regCode),
        select: (response) => {
            return response?.data?.insurers || []
        },
        enabled: !!companyCode,
        ...CACHE_TIMES.STANDARD,
    })
}

// Hook for fetching user template details for the Config module
export const useUserTemplateDetails = (enabled: boolean = true) => {
    const { regcode } = useAuthStore((s) => s.selectedConfig)
    const selectedRegCode = regcode || 'DEFAULT'

    return useQuery({
        queryKey: ['userTemplateDetails', 'CONFIG', selectedRegCode] as const,
        queryFn: () => getUserTemplateDetails('CONFIG', selectedRegCode),
        select: (response) => {
            if (response?.statusCode === 500) {
                toast.error(response?.message)
                return null
            }
            return response?.response
        },
        enabled,
        ...CACHE_TIMES.STANDARD,
    })
}

// Hook for invalidating engagements cache
export const useInvalidateEngagements = () => {
    const queryClient = useQueryClient()

    return () => {
        queryClient.invalidateQueries({ queryKey: insurerKeys.all })
    }
}
