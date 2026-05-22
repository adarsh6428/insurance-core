/**
 * React Query hooks for GTL data fetching
 * Provides cached, deduped queries for GTL module
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { logger } from '@/utils/logger'

import {
    saveQuotationGroup,
    getQuotationGroup,
    saveQuotationAttribute,
    getQuotationAttribute,
    saveGTLQuotation,
    getGTLQuotationInfo,
    getAllGTLQuotations,
    validateAndCalculate,
    saveWorkflowAction,
    getPlanList,
    cloneGTLQuotation,
    deactivateGTLQuotation,
    renameGTLQuotation,
} from '../../services/index'
import type { QuotationAttributeItem } from '../../services/index'
import type { IGTLOverwriteValue } from '../../types/gtl.types'

// ============================================================================
// Query Keys
// ============================================================================

export const gtlQueryKeys = {
    all: ['gtl'] as const,
    quotationGroup: (groupId: string) =>
        [...gtlQueryKeys.all, 'group', groupId] as const,
    quotationGroups: () => [...gtlQueryKeys.all, 'groups'] as const,
    quotationAttribute: (
        groupId: string,
        types?: string[],
        quotationId?: string
    ) =>
        [
            ...gtlQueryKeys.all,
            'attribute',
            groupId,
            ...(types || []),
            ...(quotationId ? [quotationId] : []),
        ] as const,
    quotationInfo: (quotationId: string) =>
        [...gtlQueryKeys.all, 'quotation', quotationId] as const,
    allQuotations: (groupId: string) =>
        [...gtlQueryKeys.all, 'quotations', groupId] as const,
    planList: (groupId: string) =>
        [...gtlQueryKeys.all, 'plans', groupId] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

/** Fetch quotation group details (single group) */
export function useGTLQuotationGroup(groupId: string | undefined) {
    return useQuery({
        queryKey: gtlQueryKeys.quotationGroup(groupId || ''),
        queryFn: async () => {
            if (!groupId) throw new Error('Group ID required')
            const data = await getQuotationGroup(groupId)
            return data
        },
        enabled: !!groupId,
    })
}

/** Fetch all quotation groups for current user (workspace listing) */
export function useGTLQuotationGroups() {
    return useQuery({
        queryKey: gtlQueryKeys.quotationGroups(),
        queryFn: async () => {
            const data = await getAllGTLQuotations()
            return data || []
        },
    })
}

/** Fetch quotation attribute data for a section */
export function useGTLQuotationAttribute(
    groupId: string | undefined,
    attributeTypes?: string[],
    quotationId?: string
) {
    return useQuery({
        queryKey: gtlQueryKeys.quotationAttribute(
            groupId || '',
            attributeTypes,
            quotationId
        ),
        queryFn: async () => {
            if (!groupId) throw new Error('Group ID required')
            const items = await getQuotationAttribute(
                groupId,
                attributeTypes?.[0] as never,
                quotationId
            )
            if (!items || items.length === 0) return null
            return items.map((item: Record<string, unknown>) => ({
                attributetype: item.attributetype,
                data:
                    item.attributedata ||
                    (item.quotationdata
                        ? JSON.parse(String(item.quotationdata))
                        : {}),
            }))
        },
        enabled: !!groupId && (quotationId === undefined || !!quotationId),
        retry: 1,
    })
}

/** Fetch quotation info with input/output */
export function useGTLQuotationInfo(
    quotationId: string | undefined,
    groupId?: string
) {
    return useQuery({
        queryKey: gtlQueryKeys.quotationInfo(quotationId || ''),
        queryFn: async () => {
            if (!quotationId) throw new Error('Quotation ID required')
            return getGTLQuotationInfo(quotationId, groupId || '')
        },
        enabled: !!quotationId,
    })
}

/** Fetch all quotations in a group */
export function useGTLAllQuotations(groupId: string | undefined) {
    return useQuery({
        queryKey: gtlQueryKeys.allQuotations(groupId || ''),
        queryFn: async () => {
            if (!groupId) throw new Error('Group ID required')
            return getAllGTLQuotations(groupId)
        },
        enabled: !!groupId,
    })
}

/** Fetch plan list for a group */
export function useGTLPlanList(groupId: string | undefined) {
    return useQuery({
        queryKey: gtlQueryKeys.planList(groupId || ''),
        queryFn: async () => {
            if (!groupId) throw new Error('Group ID required')
            return getPlanList(groupId)
        },
        enabled: !!groupId,
    })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/** Create/update quotation group */
export function useCreateGTLQuotationGroup() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (groupData?: Record<string, unknown>) =>
            saveQuotationGroup(groupData || {}),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: gtlQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GTLQueries', 'createQuotationGroup failed', error)
        },
    })
}

/** Save quotation attribute data */
export function useSaveGTLQuotationAttribute() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            quotationgroupid: string
            attributeItems: QuotationAttributeItem[]
            isreplace: 'Y' | 'N'
            quotationid?: string
        }) =>
            saveQuotationAttribute(
                params.quotationgroupid,
                params.attributeItems,
                params.isreplace,
                params.quotationid
            ),
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({
                queryKey: [
                    ...gtlQueryKeys.all,
                    'attribute',
                    variables.quotationgroupid,
                ],
            })
        },
        onError: (error: unknown) => {
            logger.error('GTLQueries', 'saveQuotationAttribute failed', error)
        },
    })
}

/** Save GTL quotation */
export function useSaveGTLQuotation() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            quotationgroupid: string
            quotationData: Record<string, unknown>
            quotationid?: string
        }) =>
            saveGTLQuotation(
                params.quotationgroupid,
                params.quotationData,
                params.quotationid
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: gtlQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GTLQueries', 'saveGTLQuotation failed', error)
        },
    })
}

/** Premium calculation */
export function useGTLValidateAndCalculate() {
    return useMutation({
        mutationFn: (params: {
            quotationgroupid: string
            quotationid: string
            overwriteValues?: IGTLOverwriteValue[]
        }) =>
            validateAndCalculate(
                params.quotationgroupid,
                params.quotationid,
                params.overwriteValues
            ),
        onError: (error: unknown) => {
            logger.error('GTLQueries', 'validateAndCalculate failed', error)
        },
    })
}

/** Clone a quotation to create a new plan variant */
export function useCloneGTLQuotation() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            sourceQuotationId: string
            quotationgroupid: string
            planname: string
        }) => cloneGTLQuotation(params),
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({
                queryKey: gtlQueryKeys.allQuotations(
                    variables.quotationgroupid
                ),
            })
        },
        onError: (error: unknown) => {
            logger.error('GTLQueries', 'cloneGTLQuotation failed', error)
        },
    })
}

/** Deactivate/delete a quotation */
export function useDeactivateGTLQuotation() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            quotationid: string
            quotationgroupid: string
        }) =>
            deactivateGTLQuotation(params.quotationid, params.quotationgroupid),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: gtlQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GTLQueries', 'deactivateGTLQuotation failed', error)
        },
    })
}

/** Rename a plan quotation */
export function useRenameGTLQuotation() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            quotationid: string
            quotationgroupid: string
            planname: string
        }) =>
            renameGTLQuotation(
                params.quotationid,
                params.quotationgroupid,
                params.planname
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: gtlQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GTLQueries', 'renameGTLQuotation failed', error)
        },
    })
}

/** Workflow action (REFUW, APPR, REJT, REFSALE) */
export function useSaveGTLWorkflowAction() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            actioncode: string
            rolecode: string
            quotationRefNo: string
            wfrequestid?: number
            remarks?: string
        }) =>
            saveWorkflowAction(
                params.actioncode,
                params.rolecode,
                params.quotationRefNo,
                params.wfrequestid || 0,
                params.remarks
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: gtlQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GTLQueries', 'saveWorkflowAction failed', error)
        },
    })
}
