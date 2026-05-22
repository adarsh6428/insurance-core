/**
 * Dependency Hooks
 * React Query hooks for keyword dependency management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    dependencyService,
    type DependencyFilter,
    type SaveKeyDependencyData,
    type SaveKeyDependencyValueDto,
    type DownloadTemplateParams,
    type UpsertKeyDependencyParams,
    type DeleteKeyDependencyParams,
    type UpsertKeyDependencyValueParams,
    type DeleteKeyDependencyValueParams,
} from '../services/dependencyService'

// ============================================================================
// Query Keys
// ============================================================================

export const dependencyQueryKeys = {
    all: ['config', 'dependencies'] as const,
    lists: () => [...dependencyQueryKeys.all, 'list'] as const,
    list: (filter: DependencyFilter) =>
        [...dependencyQueryKeys.lists(), filter] as const,
    values: () => [...dependencyQueryKeys.all, 'values'] as const,
    value: (filter: DependencyFilter) =>
        [...dependencyQueryKeys.values(), filter] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

export function useKeyDependencies(filter: DependencyFilter, enabled = true) {
    return useQuery({
        queryKey: dependencyQueryKeys.list(filter),
        queryFn: () => dependencyService.getDependencies(filter),
        enabled: enabled && (!!filter.productid || !!filter.lob),
        staleTime: 5 * 60 * 1000,
    })
}

export function useKeyDependencyValues(
    filter: DependencyFilter,
    enabled = true
) {
    return useQuery({
        queryKey: dependencyQueryKeys.value(filter),
        queryFn: () => dependencyService.getDependencyValues(filter),
        enabled: enabled && (!!filter.productid || !!filter.lob),
        staleTime: 5 * 60 * 1000,
    })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

export function useUpsertKeyDependency() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            params,
            data,
        }: {
            params: UpsertKeyDependencyParams
            data: SaveKeyDependencyData[]
        }) => dependencyService.upsertDependency(params, data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: dependencyQueryKeys.lists(),
            })
        },
    })
}

export function useDeleteKeyDependency() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: DeleteKeyDependencyParams) =>
            dependencyService.deleteDependency(params),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: dependencyQueryKeys.lists(),
            })
        },
    })
}

export function useUpsertKeyDependencyValue() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            params,
            data,
        }: {
            params: UpsertKeyDependencyValueParams
            data: SaveKeyDependencyValueDto[]
        }) => dependencyService.upsertDependencyValue(params, data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: dependencyQueryKeys.values(),
            })
        },
    })
}

export function useDeleteKeyDependencyValue() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: DeleteKeyDependencyValueParams) =>
            dependencyService.deleteDependencyValue(params),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: dependencyQueryKeys.values(),
            })
        },
    })
}

export function useDownloadTemplate() {
    return useMutation({
        mutationFn: (params: DownloadTemplateParams) =>
            dependencyService.downloadTemplate(params),
    })
}
