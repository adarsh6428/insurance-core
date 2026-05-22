/**
 * useProposalMapping Hook
 * React Query hooks for proposal form keyword group mapping
 * Supports both LOB flow (CRUD keyword groups) and Product flow (map keyword group to product)
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/utils/toast'
import { useAuthStore } from '@/store/authStore'

import {
    fetchKeywordGroups,
    fetchMappingKeywordGroups,
    saveKeywordGroup,
    saveKeywordGroupProductMapping,
    deleteKeywordGroup,
    fetchProposalKeywords,
} from '../../services/LobSetup/proposalMappingService'
import type {
    KeywordGroup,
    GetKeywordGroupParams,
    SaveKeywordGroupItem,
    GetMappingKeywordGroupParams,
    MappingKeywordGroup,
    SaveKeywordGroupProductMappingPayload,
    GetProposalKeywordsParams,
    ProposalKeyword,
} from '../../types/LobSetup'

// ============ QUERY HOOKS ============

/**
 * Fetch keyword groups for LOB flow
 */
export function useKeywordGroups(params: GetKeywordGroupParams) {
    return useQuery<KeywordGroup[]>({
        queryKey: ['keywordGroups', params],
        queryFn: () => fetchKeywordGroups(params),
        enabled: !!params.companycode,
    })
}

/**
 * Fetch mapping keyword groups for Product flow
 */
export function useMappingKeywordGroups(params: GetMappingKeywordGroupParams) {
    return useQuery<MappingKeywordGroup[]>({
        queryKey: ['mappingKeywordGroups', params],
        queryFn: () => fetchMappingKeywordGroups(params),
        enabled: !!params.companycode,
    })
}

/**
 * Fetch proposal keywords for a keyword group (configure click)
 */
export function useProposalKeywords(params: GetProposalKeywordsParams) {
    return useQuery<ProposalKeyword[]>({
        queryKey: ['proposalKeywords', params],
        queryFn: () => fetchProposalKeywords(params),
        enabled:
            !!params.companycode &&
            params.keywordgroupid.length > 0 &&
            !!params.transactioncode,
    })
}

// ============ COMBINED DATA HOOKS ============

/**
 * Combined hook for LOB flow - fetches keyword groups
 */
export function useLobProposalData(
    lobCode: string | null,
    subLobCode: string | null
) {
    const { selectedConfig } = useAuthStore()
    const companycode = selectedConfig?.companycode || ''

    const groupsQuery = useKeywordGroups({
        lob: lobCode,
        sublob: subLobCode,
        companycode,
        calcstep: selectedConfig?.calcstep || 'PROP',
        transactioncode: selectedConfig?.transactioncode || 'ISSU',
    })

    return {
        keywordGroups: groupsQuery.data || [],
        isLoading: groupsQuery.isLoading,
        error: groupsQuery.error,
        refetch: groupsQuery.refetch,
    }
}

/**
 * Combined hook for Product flow - fetches both keyword groups and current mapping
 */
export function useProductProposalData(
    lobCode: string | null,
    subLobCode: string | null
) {
    const { selectedConfig } = useAuthStore()
    const companycode = selectedConfig?.companycode || ''
    const productid = selectedConfig?.productid
        ? String(selectedConfig.productid)
        : null
    const riderid = selectedConfig?.riderid
        ? String(selectedConfig.riderid)
        : null

    // Fetch available keyword groups for this LOB
    const groupsQuery = useKeywordGroups({
        lob: lobCode,
        sublob: subLobCode,
        companycode,
        calcstep: selectedConfig?.calcstep || 'PROP',
        transactioncode: selectedConfig?.transactioncode || 'ISSU',
    })

    // Fetch current mappings for this product
    const mappingQuery = useMappingKeywordGroups({
        productid,
        riderid,
        lob: lobCode,
        sublob: subLobCode,
        transactioncode: selectedConfig?.transactioncode || null,
        calcstep: selectedConfig?.calcstep || null,
        effectivedate: null,
        prodtype: selectedConfig?.prodtype || null,
        companycode,
    })

    return {
        keywordGroups: groupsQuery.data || [],
        mappings: mappingQuery.data || [],
        isLoading: groupsQuery.isLoading || mappingQuery.isLoading,
        error: groupsQuery.error || mappingQuery.error,
        refetch: () => {
            groupsQuery.refetch()
            mappingQuery.refetch()
        },
    }
}

// ============ MUTATION HOOKS ============

/**
 * Save/update keyword group (LOB flow)
 */
export function useSaveKeywordGroup() {
    const queryClient = useQueryClient()
    const { user, selectedConfig } = useAuthStore()

    return useMutation({
        mutationFn: (item: {
            keywordgroupname: string
            keywordgroupid?: string
            isdefault?: boolean | null
        }) => {
            const addedby = user?.email?.split('@')[0] || user?.id || 'admin'
            const groupItem: SaveKeywordGroupItem = {
                regcode: selectedConfig?.regcode || '',
                companycode: selectedConfig?.companycode || '',
                lob: selectedConfig?.lob || null,
                sublob: selectedConfig?.sublob || null,
                productid: selectedConfig?.productid
                    ? String(selectedConfig.productid)
                    : null,
                riderid: selectedConfig?.riderid
                    ? String(selectedConfig.riderid)
                    : null,
                transactioncode: selectedConfig?.transactioncode || 'ISSU',
                calcstep: selectedConfig?.calcstep || 'PROP',
                prodtype: selectedConfig?.prodtype || null,
                addedby,
                keywordgroupname: item.keywordgroupname,
                ...(item.keywordgroupid
                    ? { keywordgroupid: item.keywordgroupid }
                    : {}),
                metadata: JSON.stringify({
                    isdefault: item.isdefault ?? null,
                }),
            }
            return saveKeywordGroup({
                keywordgrouplist: [groupItem],
            })
        },
        onSuccess: () => {
            toast.success('Keyword group saved successfully')
            queryClient.invalidateQueries({ queryKey: ['keywordGroups'] })
        },
        onError: (error: Error) => {
            toast.error(error?.message || 'Failed to save keyword group')
        },
    })
}

/**
 * Delete keyword group (LOB flow)
 */
export function useDeleteKeywordGroup() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (keywordgroupid: string) =>
            deleteKeywordGroup({
                req: {
                    tablename: 'keywordgroup',
                    conditions: `keywordgroupid = '${keywordgroupid}'`,
                    databasename: 'productconfig',
                },
                methodname: 'DeleteData',
                param: { servicecode: 'PRODUCTCONFIG' },
            }),
        onSuccess: () => {
            toast.success('Keyword group deleted successfully')
            queryClient.invalidateQueries({ queryKey: ['keywordGroups'] })
        },
        onError: (error: Error) => {
            toast.error(error?.message || 'Failed to delete keyword group')
        },
    })
}

/**
 * Save keyword group product mapping (Product flow)
 */
export function useSaveKeywordGroupProductMapping() {
    const queryClient = useQueryClient()
    const { selectedConfig } = useAuthStore()

    return useMutation({
        mutationFn: (params: {
            keywordgroupid: string
            fromversionid: number
        }) => {
            const payload: SaveKeywordGroupProductMappingPayload = {
                productid: String(selectedConfig?.productid || ''),
                riderid: selectedConfig?.riderid
                    ? String(selectedConfig.riderid)
                    : null,
                lob: selectedConfig?.lob || '',
                sublob: selectedConfig?.sublob || null,
                transactioncode: selectedConfig?.transactioncode || 'ISSU',
                calcstep: selectedConfig?.calcstep || 'PROP',
                prodtype: selectedConfig?.prodtype || null,
                companycode: selectedConfig?.companycode || '',
                keywordgroupid: params.keywordgroupid,
                fromversionid: params.fromversionid,
                param: { keywordgroupid: params.keywordgroupid },
            }
            return saveKeywordGroupProductMapping(payload)
        },
        onSuccess: () => {
            toast.success('Proposal mapping saved successfully')
            queryClient.invalidateQueries({
                queryKey: ['mappingKeywordGroups'],
            })
        },
        onError: (error: Error) => {
            toast.error(error?.message || 'Failed to save proposal mapping')
        },
    })
}
