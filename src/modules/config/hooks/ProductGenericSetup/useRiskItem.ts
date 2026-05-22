/**
 * Risk Item Hooks
 * Provides React Query hooks for risk item master APIs (LOB setup flow)
 */

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from '@/context/LanguageContext'
import toast from '@/utils/toast'
import {
    saveRiskItemMaster,
    saveRiskItemMasterSelected,
    deleteRiskItemMaster,
} from '../../services/ProductGenericSetup/riskItemService'
import type {
    RiskFormValues,
    RiskItemBasic,
} from '@/modules/config/types/ProductGenericSetup/types'

/**
 * Hook to create or edit a single risk item master (LOB setup)
 * Uses SaveRiskItemMaster API
 */
export function useSaveRiskItemMaster() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (
            formData: RiskFormValues & { riskitemmasteruid?: string }
        ) => saveRiskItemMaster(formData),
        onSuccess: async (_data, variables) => {
            toast.success(
                variables.riskitemmasteruid
                    ? t(
                          'config.products.riskItem.riskItemUpdatedSuccess',
                          'Risk item updated successfully.'
                      )
                    : t(
                          'config.products.riskItem.riskItemSavedSuccess',
                          'Risk item saved successfully.'
                      )
            )
            await queryClient.invalidateQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'productRiskItemMap',
                    'LOBSETUP',
                ],
            })
            await queryClient.invalidateQueries({
                queryKey: ['config', 'riskCoverageMapping', 'riskItemMaster'],
            })
        },
        onError: () => {
            toast.error(
                t(
                    'config.products.riskItem.riskItemSaveError',
                    'Failed to save risk item. Please try again.'
                )
            )
        },
    })
}

/**
 * Hook to delete a risk item master entry (LOB setup)
 * Uses DeleteRiskItemMaster API
 */
export function useDeleteRiskItemMaster() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: (riskitemmasteruid: string) =>
            deleteRiskItemMaster(riskitemmasteruid),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskItem.riskItemDeletedSuccess',
                    'Risk item deleted successfully.'
                )
            )
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'productRiskItemMap',
                    'LOBSETUP',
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
 * Hook to save selected risk items to risk item master (LOB setup)
 * Uses SaveRiskItemMaster API
 */
export function useSaveRiskItemMasterSelected() {
    const queryClient = useQueryClient()
    const { t } = useTranslation()

    return useMutation({
        mutationFn: ({
            selectedItems,
            existingItems,
        }: {
            selectedItems: RiskItemBasic[]
            existingItems: RiskItemBasic[]
        }) => saveRiskItemMasterSelected(selectedItems, existingItems),
        onSuccess: async () => {
            toast.success(
                t(
                    'config.products.riskItem.dataAddedSuccess',
                    'Data added successfully'
                )
            )
            await queryClient.refetchQueries({
                queryKey: [
                    'config',
                    'riskCoverageMapping',
                    'productRiskItemMap',
                    'LOBSETUP',
                ],
            })
            // Invalidate sidebar master list so it refreshes when reopened
            await queryClient.invalidateQueries({
                queryKey: ['config', 'riskCoverageMapping', 'riskItemMaster'],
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
