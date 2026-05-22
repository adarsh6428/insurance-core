/**
 * Risk Coverage Mapping Hooks
 * Provides React Query hooks for risk coverage mapping APIs
 * Supports both LOB and product flows
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CACHE_TIMES } from '@/lib/queryClient'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import {
    getRiskItemMaster,
    getRiskItemMasterFiltered,
    getProductRiskItemMap,
    getCoveragesMaster,
    getCoverageMasterList,
    getCoverageMasterFiltered,
    getCoverageMasterForLob,
    getRiskCoverageMappings,
    getCoverageRiskItemMapForLob,
    getCoverageGroupMaster,
    saveCoverageMaster,
    saveCoverageMasterSelected,
    saveProductRiskItemMap,
    saveProductCoverageMap,
    saveProductCoverageRiskMap,
    saveCoverageRiskItemMap,
    updateCoverageRiskItemMap,
    deleteCoverageMaster,
    deleteProductCoverageMap,
    deleteProductRiskItemMap,
    deleteProductCoverageRiskMap,
    deleteCoverageRiskItemMap,
} from '../../services/ProductGenericSetup/riskCoverageMappingService'
import type {
    IRiskCoverage,
    IRiskItem,
    IRiskCoverageMapping,
    RiskItemBasic,
    CommonCRUDApiResponse,
} from '@/modules/config/types/ProductGenericSetup/types'

/**
 * Hook to fetch product risk item mapping
 * Uses GetProductRiskItemMap for PRODUCTSETUP, GetRiskItemMaster for LOBSETUP
 */
export function useProductRiskItemMap(
    params?: {
        productid?: string | number
        lob?: string
        sublob?: string
        calcstep?: string
        transactioncode?: string
    },
    enabled = true
) {
    const configSetupType = sessionStorage.getItem('configSetupType')
    const isLobSetup = configSetupType === 'LOBSETUP'

    return useQuery({
        queryKey: [
            'config',
            'riskCoverageMapping',
            'productRiskItemMap',
            configSetupType,
            params,
        ],
        queryFn: () =>
            isLobSetup ? getRiskItemMaster() : getProductRiskItemMap(params),
        enabled,
        select: (
            data: CommonCRUDApiResponse<IRiskCoverageMapping | IRiskItem>
        ) => (data?.response || []) as IRiskCoverageMapping[],
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch risk coverages data
 * Uses GetProductCoverageMap for PRODUCTSETUP, GetCoverageMaster for LOBSETUP
 */
export function useRiskCoverages(enabled = true) {
    const configSetupType = sessionStorage.getItem('configSetupType')
    const isLobSetup = configSetupType === 'LOBSETUP'

    return useQuery({
        queryKey: [
            'config',
            'riskCoverageMapping',
            'riskCoverages',
            configSetupType,
        ],
        queryFn: () =>
            isLobSetup ? getCoverageMasterForLob() : getCoveragesMaster(),
        enabled,
        select: (data: CommonCRUDApiResponse<IRiskCoverage>) =>
            data?.response || [],
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch risk coverage mappings
 * Uses GetProductCoverageRiskMap for PRODUCTSETUP, GetCoverageRiskItemMap for LOBSETUP
 */
export function useRiskCoverageMappings(enabled = true) {
    const configSetupType = sessionStorage.getItem('configSetupType')
    const isLobSetup = configSetupType === 'LOBSETUP'

    return useQuery({
        queryKey: [
            'config',
            'riskCoverageMapping',
            'riskCoverageMappings',
            configSetupType,
        ],
        queryFn: () =>
            isLobSetup
                ? getCoverageRiskItemMapForLob()
                : getRiskCoverageMappings(),
        enabled,
        select: (data: CommonCRUDApiResponse<IRiskCoverageMapping>) =>
            data?.response || [],
        ...CACHE_TIMES.STANDARD,
    })
}

export function useRiskItemMaster(enabled = true) {
    return useQuery({
        queryKey: ['config', 'riskCoverageMapping', 'riskItemMaster'],
        queryFn: () => getRiskItemMaster(),
        enabled,
        select: (data: CommonCRUDApiResponse<IRiskItem>) =>
            data?.response || [],
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch filtered risk items from master (GetRiskItemMaster - with calcstep/transactioncode)
 */
export function useRiskItemMasterFiltered(enabled = true) {
    return useQuery({
        queryKey: ['config', 'riskCoverageMapping', 'riskItemMasterFiltered'],
        queryFn: () => getRiskItemMasterFiltered(),
        enabled,
        select: (data: CommonCRUDApiResponse<IRiskItem>) =>
            data?.response || [],
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch coverage group master (GetCoverageGroupMaster)
 */
export function useCoverageGroupMaster(enabled = true) {
    return useQuery({
        queryKey: ['config', 'riskCoverageMapping', 'coverageGroupMaster'],
        queryFn: () => getCoverageGroupMaster(),
        enabled,
        select: (data) =>
            (data?.response || []).map((item) => ({
                label: item.coveragegroupname || item.coveragegroupcode,
                value: item.coveragegroupname || item.coveragegroupcode,
            })),
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch coverage master list (GetCoverageMaster - lob/sublob only)
 */
export function useCoverageMasterList(enabled = true) {
    return useQuery({
        queryKey: ['config', 'riskCoverageMapping', 'coverageMasterList'],
        queryFn: () => getCoverageMasterList(),
        enabled,
        select: (data: CommonCRUDApiResponse<IRiskCoverage>) =>
            data?.response || [],
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to fetch filtered coverage master (GetCoverageMaster with calcstep/transactioncode)
 */
export function useCoverageMasterFiltered(enabled = true) {
    return useQuery({
        queryKey: ['config', 'riskCoverageMapping', 'coverageMasterFiltered'],
        queryFn: () => getCoverageMasterFiltered(),
        enabled,
        select: (data: CommonCRUDApiResponse<IRiskCoverage>) =>
            data?.response || [],
        ...CACHE_TIMES.STANDARD,
    })
}

/**
 * Hook to save coverage master (SaveCoverageMaster) — LOB setup Create New flow
 */
export function useSaveCoverageMaster() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (formData: {
            coveragecode: string
            coveragename: string
            coveragegroup?: string
            coveragedescription?: string
            coveragetype?: string
            coverageamount?: string
            coveragemasteruid?: string
        }) => saveCoverageMaster(formData),
        onSuccess: async (_data, variables) => {
            toast.success(
                variables.coveragemasteruid
                    ? t(
                          'config.products.riskCoverage.coverageUpdatedSuccess',
                          'Coverage updated successfully.'
                      )
                    : t(
                          'config.products.riskCoverage.coverageSavedSuccess',
                          'Coverage saved successfully.'
                      )
            )
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'riskCoverages',
                    'LOBSETUP',
                ],
            })
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'coverageMasterList',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.coverageSaveError',
                    'Failed to save coverage. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to save selected coverages to coverage master (SaveCoverageMaster) — LOB setup "Add Selected" flow
 */
export function useSaveCoverageMasterSelected() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: ({
            selectedItems,
            existingCoverageItems,
        }: {
            selectedItems: IRiskCoverage[]
            existingCoverageItems?: IRiskCoverage[]
        }) => saveCoverageMasterSelected(selectedItems, existingCoverageItems),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.coveragesSavedSuccess',
                    'Coverages saved successfully.'
                )
            )
            // Use invalidateQueries so disabled queries (sidebar closed) refetch when re-enabled
            await queryClient.invalidateQueries({
                queryKey: ['config', 'riskCoverageMapping', 'riskCoverages'],
            })
            await queryClient.invalidateQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'coverageMasterList',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.coveragesSaveError',
                    'Failed to save coverages. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to save product coverage map
 * Sends only the selected/checked items to the API
 */
export function useSaveProductCoverageMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: ({
            selectedItems,
            existingProductCoverages,
        }: {
            selectedItems: IRiskCoverage[]
            existingProductCoverages: IRiskCoverage[]
        }) => saveProductCoverageMap(selectedItems, existingProductCoverages),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.coveragesSavedSuccess',
                    'Coverages saved successfully.'
                )
            )
            await queryClient.refetchQueries({
                queryKey: ['config', 'riskCoverageMapping', 'riskCoverages'],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.coveragesSaveError',
                    'Failed to save coverages. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to save product risk item mapping
 * Sends only the selected/checked items to the API
 */
export function useSaveProductRiskItemMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: ({
            selectedItems,
            existingProductRiskItems,
        }: {
            selectedItems: RiskItemBasic[]
            existingProductRiskItems: IRiskCoverageMapping[]
        }) => saveProductRiskItemMap(selectedItems, existingProductRiskItems),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskItem.riskItemsSavedSuccess',
                    'Risk items saved successfully.'
                )
            )
            // Refetch all product risk item map queries and wait for fresh data
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'productRiskItemMap',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskItem.riskItemsSaveError',
                    'Failed to save risk items. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to delete a product risk item map entry
 */
export function useDeleteProductRiskItemMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (productriskitemmapuid: string) =>
            deleteProductRiskItemMap(productriskitemmapuid),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskItem.riskItemDeletedSuccess',
                    'Risk item deleted successfully.'
                )
            )
            // Invalidate sidebar query so it refetches when sidebar opens next
            await queryClient.invalidateQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'productRiskItemMap',
                ],
            })
            // Refetch the active (non-disabled) queries immediately
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'productRiskItemMap',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskItem.riskItemDeleteError',
                    'Failed to delete risk item. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to delete a coverage master entry (LOB setup flow)
 */
export function useDeleteCoverageMaster() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (coveragemasteruid: string) =>
            deleteCoverageMaster(coveragemasteruid),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.coverageDeletedSuccess',
                    'Coverage deleted successfully.'
                )
            )
            await queryClient.invalidateQueries({
                queryKey: ['config', 'riskCoverageMapping', 'riskCoverages'],
            })
            await queryClient.refetchQueries({
                queryKey: ['config', 'riskCoverageMapping', 'riskCoverages'],
            })
            await queryClient.invalidateQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'coverageMasterList',
                ],
            })
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'coverageMasterList',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.coverageDeleteError',
                    'Failed to delete coverage. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to delete a product coverage map entry
 */
export function useDeleteProductCoverageMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (productcoveragemapuid: string) =>
            deleteProductCoverageMap(productcoveragemapuid),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.coverageDeletedSuccess',
                    'Coverage deleted successfully.'
                )
            )
            // Invalidate sidebar query so it refetches when sidebar opens next
            await queryClient.invalidateQueries({
                queryKey: ['config', 'riskCoverageMapping', 'riskCoverages'],
            })
            // Refetch the active (non-disabled) queries immediately
            await queryClient.refetchQueries({
                queryKey: ['config', 'riskCoverageMapping', 'riskCoverages'],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.coverageDeleteError',
                    'Failed to delete coverage. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to save product coverage risk map (create coverage-risk mappings)
 */
export function useSaveProductCoverageRiskMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: ({
            selectedCoverages,
            selectedRiskItems,
        }: {
            selectedCoverages: IRiskCoverage[]
            selectedRiskItems: IRiskCoverageMapping[]
        }) => saveProductCoverageRiskMap(selectedCoverages, selectedRiskItems),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.mappingSavedSuccess',
                    'Coverage risk mapping saved successfully.'
                )
            )
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'riskCoverageMappings',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.mappingSaveError',
                    'Failed to save coverage risk mapping. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to delete a product coverage risk map entry
 */
export function useDeleteProductCoverageRiskMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (productcoverageriskmapuid: string) =>
            deleteProductCoverageRiskMap(productcoverageriskmapuid),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.mappingDeletedSuccess',
                    'Coverage risk mapping deleted successfully.'
                )
            )
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'riskCoverageMappings',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.mappingDeleteError',
                    'Failed to delete coverage risk mapping. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to save coverage risk item map (LOB setup flow)
 */
export function useSaveCoverageRiskItemMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: ({
            selectedCoverages,
            selectedRiskItems,
            existingMappings,
        }: {
            selectedCoverages: IRiskCoverage[]
            selectedRiskItems: IRiskCoverageMapping[]
            existingMappings?: IRiskCoverageMapping[]
        }) =>
            saveCoverageRiskItemMap(
                selectedCoverages,
                selectedRiskItems,
                existingMappings
            ),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.mappingSavedSuccess',
                    'Coverage risk mapping saved successfully.'
                )
            )
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'riskCoverageMappings',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.mappingSaveError',
                    'Failed to save coverage risk mapping. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to delete a coverage risk item map entry (LOB setup flow)
 */
export function useDeleteCoverageRiskItemMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (coverageriskitemmapuid: string) =>
            deleteCoverageRiskItemMap(coverageriskitemmapuid),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.mappingDeletedSuccess',
                    'Coverage risk mapping deleted successfully.'
                )
            )
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'riskCoverageMappings',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.mappingDeleteError',
                    'Failed to delete coverage risk mapping. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to update a single coverage risk item map entry (LOB setup edit flow)
 */
export function useUpdateCoverageRiskItemMap() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (formData: {
            coverageriskitemmapuid: string
            riskitemcode: string
            riskitemname: string
            coveragecode: string
            coveragename: string
        }) => updateCoverageRiskItemMap(formData),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskCoverage.mappingUpdatedSuccess',
                    'Coverage risk mapping updated successfully.'
                )
            )
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'riskCoverageMappings',
                ],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskCoverage.mappingUpdateError',
                    'Failed to update coverage risk mapping. Please try again.'
                )
            )
        },
    })
}
