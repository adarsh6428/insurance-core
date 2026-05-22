/**
 * Suggestion/Suitability Hooks
 * React Query hooks for product suggestion management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    suggestionService,
    type IGetMethodParams,
    type IGetGridParams,
    type IGetDependencyParams,
    type IGetSetParams,
    type IGetDetailParams,
} from '../services/suggestionService'

// ============================================================================
// Constants
// ============================================================================

const STALE = { SHORT: 5 * 60 * 1000, LONG: 10 * 60 * 1000 } as const

// ============================================================================
// Query Keys
// ============================================================================

export const suggestionQueryKeys = {
    all: ['config', 'suggestion'] as const,
    lobSubLob: () => [...suggestionQueryKeys.all, 'lobSubLob'] as const,
    coverageMaster: (params?: {
        lob?: string | null
        sublob?: string | null
    }) => [...suggestionQueryKeys.all, 'coverageMaster', params] as const,
    methods: () => [...suggestionQueryKeys.all, 'methods'] as const,
    methodList: (params: IGetMethodParams) =>
        [...suggestionQueryKeys.methods(), params] as const,
    grids: () => [...suggestionQueryKeys.all, 'grids'] as const,
    gridList: (params: IGetGridParams) =>
        [...suggestionQueryKeys.grids(), params] as const,
    dependencies: () => [...suggestionQueryKeys.all, 'dependencies'] as const,
    dependencyList: (params: IGetDependencyParams) =>
        [...suggestionQueryKeys.dependencies(), params] as const,
    sets: () => [...suggestionQueryKeys.all, 'sets'] as const,
    setList: (params: IGetSetParams) =>
        [...suggestionQueryKeys.sets(), params] as const,
    details: () => [...suggestionQueryKeys.all, 'details'] as const,
    detailList: (params: IGetDetailParams) =>
        [...suggestionQueryKeys.details(), params] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

export function useLobSubLobMaster(params?: {
    lobvalue?: string
    sublobvalue?: string
    producttype?: string
}) {
    return useQuery({
        queryKey: [...suggestionQueryKeys.lobSubLob(), params] as const,
        queryFn: () => suggestionService.getLobSubLobMaster(params),
        staleTime: STALE.LONG,
    })
}

export function useCoverageMaster(params?: {
    lob?: string | null
    sublob?: string | null
}) {
    return useQuery({
        queryKey: suggestionQueryKeys.coverageMaster(params),
        queryFn: () => suggestionService.getCoverageMaster(params),
        staleTime: STALE.LONG,
    })
}

export function useSuggestMethods(params: IGetMethodParams, enabled = true) {
    return useQuery({
        queryKey: suggestionQueryKeys.methodList(params),
        queryFn: () => suggestionService.getMethods(params),
        enabled,
        staleTime: STALE.SHORT,
    })
}

export function useSuggestGrids(params: IGetGridParams, enabled = true) {
    return useQuery({
        queryKey: suggestionQueryKeys.gridList(params),
        queryFn: () => suggestionService.getGrids(params),
        enabled: enabled && !!params.prodsuggestmethodid,
        staleTime: STALE.SHORT,
    })
}

export function useSuggestDependencies(
    params: IGetDependencyParams,
    enabled = true
) {
    return useQuery({
        queryKey: suggestionQueryKeys.dependencyList(params),
        queryFn: () => suggestionService.getDependencies(params),
        enabled: enabled && !!params.prodsuggestmethodid,
        staleTime: STALE.SHORT,
    })
}

export function useSuggestSets(params: IGetSetParams, enabled = true) {
    return useQuery({
        queryKey: suggestionQueryKeys.setList(params),
        queryFn: () => suggestionService.getSets(params),
        enabled,
        staleTime: STALE.SHORT,
    })
}

export function useSuggestDetails(params: IGetDetailParams, enabled = true) {
    return useQuery({
        queryKey: suggestionQueryKeys.detailList(params),
        queryFn: () => suggestionService.getDetails(params),
        enabled,
        staleTime: STALE.SHORT,
    })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

export function useSaveSuggestMethods() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: suggestionService.saveMethods,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: suggestionQueryKeys.methods(),
            })
        },
    })
}

export function useSaveSuggestGrids() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: suggestionService.saveGrids,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: suggestionQueryKeys.grids(),
            })
        },
    })
}

export function useSaveSuggestDependencies() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: suggestionService.saveDependencies,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: suggestionQueryKeys.dependencies(),
            })
        },
    })
}

export function useSaveSuggestSets() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: suggestionService.saveSets,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: suggestionQueryKeys.sets(),
            })
        },
    })
}

export function useSaveSuggestDetails() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: suggestionService.saveDetails,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: suggestionQueryKeys.details(),
            })
        },
    })
}
