/**
 * React Query hooks for GHI data fetching
 * Provides cached, deduped queries for GHI module
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { logger } from '@/utils/logger'
import {
    saveQuotationGroup,
    getQuotationGroup,
    saveQuotationAttribute,
    getQuotationAttribute,
    saveGHIQuotation,
    getGHIQuotationInfo,
    getAllGHIQuotations,
    validateAndCalculate,
    saveWorkflowAction,
    getPlanList,
    cloneGHIQuotation,
    deactivateGHIQuotation,
    renameGHIQuotation,
} from '../../services'
import type { QuotationAttributeItem } from '../../services'
import type { IGHIOverwriteValue } from '../../types/ghi.types'

// ============================================================================
// Query Keys
// ============================================================================

export const ghiQueryKeys = {
    all: ['ghi'] as const,
    quotationGroup: (groupId: string) =>
        [...ghiQueryKeys.all, 'group', groupId] as const,
    quotationGroups: () => [...ghiQueryKeys.all, 'groups'] as const,
    quotationAttribute: (
        groupId: string,
        types?: string[],
        quotationId?: string
    ) =>
        [
            ...ghiQueryKeys.all,
            'attribute',
            groupId,
            ...(types || []),
            ...(quotationId ? [quotationId] : []),
        ] as const,
    quotationInfo: (quotationId: string) =>
        [...ghiQueryKeys.all, 'quotation', quotationId] as const,
    allQuotations: (groupId: string) =>
        [...ghiQueryKeys.all, 'quotations', groupId] as const,
    planList: (groupId: string) =>
        [...ghiQueryKeys.all, 'plans', groupId] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Fetch quotation group details (single group)
 */
export function useGHIQuotationGroup(groupId: string | undefined) {
    return useQuery({
        queryKey: ghiQueryKeys.quotationGroup(groupId || ''),
        queryFn: async () => {
            if (!groupId) throw new Error('Group ID required')
            const response = await getQuotationGroup({
                quotationgroupid: groupId,
            })
            const data = response.data.response
            if (!data) return undefined
            // V2 format: { quotationgrouplist: [...] }
            if (
                typeof data === 'object' &&
                !Array.isArray(data) &&
                'quotationgrouplist' in data
            ) {
                return data.quotationgrouplist?.[0]
            }
            // Legacy format: single object or array
            return Array.isArray(data) ? data[0] : data
        },
        enabled: !!groupId,
    })
}

/**
 * Fetch all quotation groups for current user (workspace listing)
 */
export function useGHIQuotationGroups() {
    return useQuery({
        queryKey: ghiQueryKeys.quotationGroups(),
        queryFn: async () => {
            const response = await getQuotationGroup() // no filter = list all
            const data = response.data.response
            if (!data) return []
            // V2 format: { quotationgrouplist: [...] }
            if (
                typeof data === 'object' &&
                !Array.isArray(data) &&
                'quotationgrouplist' in data
            ) {
                return data.quotationgrouplist || []
            }
            // Legacy format: array or single object
            return Array.isArray(data) ? data : [data]
        },
    })
}

/**
 * Fetch quotation attribute data for a section
 * @param quotationId - When provided, fetches attributes for a specific quotation (plan).
 *   Required for quotation-level attributes (RISKPAGE, COVERSECTION) in multi-plan scenarios.
 */
export function useGHIQuotationAttribute(
    groupId: string | undefined,
    attributeTypes?: string[],
    quotationId?: string
) {
    return useQuery({
        queryKey: ghiQueryKeys.quotationAttribute(
            groupId || '',
            attributeTypes,
            quotationId
        ),
        queryFn: async () => {
            if (!groupId) throw new Error('Group ID required')
            const response = await getQuotationAttribute(
                groupId,
                attributeTypes,
                quotationId
            )
            const raw = response.data.response
            // Handle both formats: { quotationattributelist: [...] } or direct array
            const items = Array.isArray(raw) ? raw : raw?.quotationattributelist
            if (!items || items.length === 0) return null
            // Parse quotationdata JSON for each item
            return items.map((item) => ({
                attributetype: item.attributetype,
                data: item.quotationdata ? JSON.parse(item.quotationdata) : {},
            }))
        },
        enabled: !!groupId && (quotationId === undefined || !!quotationId),
        retry: 1,
    })
}

/**
 * Fetch quotation info with input/output
 */
export function useGHIQuotationInfo(quotationId: string | undefined) {
    return useQuery({
        queryKey: ghiQueryKeys.quotationInfo(quotationId || ''),
        queryFn: async () => {
            if (!quotationId) throw new Error('Quotation ID required')
            const response = await getGHIQuotationInfo(quotationId)
            return response.data.response
        },
        enabled: !!quotationId,
    })
}

/**
 * Fetch all quotations in a group
 */
export function useGHIAllQuotations(groupId: string | undefined) {
    return useQuery({
        queryKey: ghiQueryKeys.allQuotations(groupId || ''),
        queryFn: async () => {
            if (!groupId) throw new Error('Group ID required')
            const response = await getAllGHIQuotations(groupId)
            return response.data.response || []
        },
        enabled: !!groupId,
    })
}

/**
 * Fetch plan list for a group
 */
export function useGHIPlanList(groupId: string | undefined) {
    return useQuery({
        queryKey: ghiQueryKeys.planList(groupId || ''),
        queryFn: async () => {
            if (!groupId) throw new Error('Group ID required')
            const response = await getPlanList(groupId)
            return response.data.response || []
        },
        enabled: !!groupId,
    })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create/update quotation group
 */
export function useCreateQuotationGroup() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (groupId?: string) => saveQuotationGroup(groupId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ghiQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GHIQueries', 'createQuotationGroup failed', error)
        },
    })
}

/**
 * Save quotation attribute data (array of items)
 */
export function useSaveQuotationAttribute() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            quotationgroupid: string
            attributeItems: QuotationAttributeItem[]
        }) =>
            saveQuotationAttribute(
                params.quotationgroupid,
                params.attributeItems
            ),
        onSuccess: (_data, variables) => {
            // Invalidate attribute queries for this group
            queryClient.invalidateQueries({
                queryKey: [
                    ...ghiQueryKeys.all,
                    'attribute',
                    variables.quotationgroupid,
                ],
            })
        },
        onError: (error: unknown) => {
            logger.error('GHIQueries', 'saveQuotationAttribute failed', error)
        },
    })
}

/**
 * Save GHI quotation
 */
export function useSaveGHIQuotation() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: saveGHIQuotation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ghiQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GHIQueries', 'saveGHIQuotation failed', error)
        },
    })
}

/**
 * Premium calculation
 */
export function useValidateAndCalculate() {
    return useMutation({
        mutationFn: (params: {
            quotationgroupid: string
            quotationid: string
            overwriteValues?: IGHIOverwriteValue[]
        }) =>
            validateAndCalculate(
                params.quotationgroupid,
                params.quotationid,
                params.overwriteValues
            ),
        onError: (error: unknown) => {
            logger.error('GHIQueries', 'validateAndCalculate failed', error)
        },
    })
}

/**
 * Clone a quotation to create a new plan variant
 */
export function useCloneGHIQuotation() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            sourceQuotationId: string
            quotationgroupid: string
            planname: string
        }) => cloneGHIQuotation(params),
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({
                queryKey: ghiQueryKeys.allQuotations(
                    variables.quotationgroupid
                ),
            })
        },
        onError: (error: unknown) => {
            logger.error('GHIQueries', 'cloneGHIQuotation failed', error)
        },
    })
}

/**
 * Deactivate/delete a quotation
 */
export function useDeactivateGHIQuotation() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (quotationid: string) =>
            deactivateGHIQuotation(quotationid),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ghiQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GHIQueries', 'deactivateGHIQuotation failed', error)
        },
    })
}

/**
 * Rename a plan quotation
 */
export function useRenameGHIQuotation() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: { quotationid: string; planname: string }) =>
            renameGHIQuotation(params.quotationid, params.planname),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ghiQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GHIQueries', 'renameGHIQuotation failed', error)
        },
    })
}

/**
 * Workflow action (REFUW, APPR, REJT, REFSALE)
 */
export function useSaveWorkflowAction() {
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
                params.wfrequestid,
                params.remarks
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ghiQueryKeys.all })
        },
        onError: (error: unknown) => {
            logger.error('GHIQueries', 'saveWorkflowAction failed', error)
        },
    })
}
