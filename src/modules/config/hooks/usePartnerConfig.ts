/**
 * Partner Config Hooks
 * React Query hooks for Partner management operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { partnerService } from '../services/partnerService'
import type {
    IGetPartnersParams,
    ICreatePartnerRequest,
    IUpdatePartnerRequest,
    IActivatePartnerRequest,
    IAddUpdateAttributeRequest,
} from '../types/partner.types'

// ============================================================================
// Query Keys
// ============================================================================

export const partnerQueryKeys = {
    all: ['config', 'partners'] as const,
    lists: () => [...partnerQueryKeys.all, 'list'] as const,
    list: (params?: IGetPartnersParams) =>
        [...partnerQueryKeys.lists(), params] as const,
    attributes: (partnerId: string) =>
        [...partnerQueryKeys.all, 'attributes', partnerId] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch partner list with optional filters
 */
export function usePartnerList(params?: IGetPartnersParams, enabled = true) {
    return useQuery({
        queryKey: partnerQueryKeys.list(params),
        queryFn: () => partnerService.getPartners(params),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch attributes for a specific partner
 */
export function usePartnerAttributes(partnerId: string, enabled = true) {
    return useQuery({
        queryKey: partnerQueryKeys.attributes(partnerId),
        queryFn: () => partnerService.getPartnerAttributes(partnerId),
        enabled: enabled && !!partnerId,
        staleTime: 5 * 60 * 1000,
    })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to create a new partner
 */
export function useCreatePartner() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (data: ICreatePartnerRequest) =>
            partnerService.createPartner(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all })
        },
    })
}

/**
 * Hook to update an existing partner
 */
export function useUpdatePartner() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (data: IUpdatePartnerRequest) =>
            partnerService.updatePartner(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all })
        },
    })
}

/**
 * Hook to delete a partner
 */
export function useDeletePartner() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (partnerId: string) =>
            partnerService.deletePartner(partnerId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all })
        },
    })
}

/**
 * Hook to mark partner setup as completed
 */
export function useSetupCompleted() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (partnerId: string) =>
            partnerService.setupCompleted(partnerId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all })
        },
    })
}

/**
 * Hook to activate/inactivate a partner
 */
export function useActivatePartner() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (data: IActivatePartnerRequest) =>
            partnerService.activateInactivatePartner(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all })
        },
    })
}

/**
 * Hook to add/update a partner attribute
 */
export function useAddUpdateAttribute() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({
            partnerId,
            data,
        }: {
            partnerId: string
            data: IAddUpdateAttributeRequest
        }) => partnerService.addUpdateAttribute(partnerId, data),
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({
                queryKey: partnerQueryKeys.attributes(variables.partnerId),
            })
            queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all })
        },
    })
}
