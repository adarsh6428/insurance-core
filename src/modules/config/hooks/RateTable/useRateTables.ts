/**
 * Rate Table Hooks
 * React Query hooks for rate table management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { rateTableService } from '../../services/RateTable/rateTableService'
import { useConfigFieldMasters } from '../useConfigFieldMasters'
import type { RateTableData } from '../../types'
import type {
    GetRateTablesParams,
    SaveRateTableData,
    SaveRateTableDependencyData,
    UpdateSequenceItem,
    CreateUploadTemplateParams,
    SaveSplitDataInput,
    SaveRateTableDetailParams,
} from '../../types/RateTable/RateTableServices.types'

// ============================================================================
// Query Keys
// ============================================================================

export const rateTableQueryKeys = {
    all: ['config', 'rateTables'] as const,
    lists: () => [...rateTableQueryKeys.all, 'list'] as const,
    list: (params: GetRateTablesParams) =>
        [...rateTableQueryKeys.lists(), params] as const,
    templates: () => [...rateTableQueryKeys.all, 'templates'] as const,
    template: (productId: number) =>
        [...rateTableQueryKeys.templates(), productId] as const,
    data: () => [...rateTableQueryKeys.all, 'data'] as const,
    tableData: (productId: number, ratetableid: string | number) =>
        [...rateTableQueryKeys.data(), productId, ratetableid] as const,
    dependencyData: (ratetabletypeuid: string | number) =>
        [
            ...rateTableQueryKeys.all,
            'dependencyData',
            ratetabletypeuid,
        ] as const,
    masters: (productId: number) =>
        [...rateTableQueryKeys.all, 'masters', productId] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch rate table config list with advanced filtering
 */
export function useRateTableConfigList(
    params: {
        productid: number | string | null
        riderid?: number | string | null
        lob: string | null
        sublob: string | null
        transactioncode: string | null
        calcstep: string | null
        effectivedate?: string | null
        prodtype: string | null
        companycode: string
        versionid: string | null
        fieldsToMatch: string[]
        ratetype: string
        fromEffectiveDate?: string
        toEffectiveDate?: string
        editableby?: string
        ratefiltertype?: string | null
    },
    enabled = true
) {
    return useQuery({
        queryKey: ['config', 'rateTables', 'configList', params],
        queryFn: () => rateTableService.getConfigList(params),
        enabled,
        staleTime: 5 * 60 * 1000, // 5 minutes
    })
}

/**
 * Hook to fetch rate table data
 */
export function useRateTableData(
    productId: number,
    ratetableid: string | number,
    page?: number,
    pageSize?: number,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...rateTableQueryKeys.tableData(productId, ratetableid),
            { page, pageSize },
        ],
        queryFn: () =>
            rateTableService.getData(productId, ratetableid, page, pageSize),
        enabled: enabled && !!productId && !!ratetableid,
        staleTime: 2 * 60 * 1000, // 2 minutes - data may change more frequently
    })
}

/**
 * Hook to fetch rate table dependency data from template
 */
export function useRateTableDependencyData(
    ratetabletypeuid: string | number | undefined,
    enabled = true
) {
    return useQuery({
        queryKey: rateTableQueryKeys.dependencyData(ratetabletypeuid || ''),
        queryFn: () => rateTableService.getDependencyData(ratetabletypeuid!),
        enabled: enabled && !!ratetabletypeuid,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch rate table masters (dropdown values)
 */
export function useRateTableMasters() {
    return useConfigFieldMasters()
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to add a new rate table
 */
export function useAddRateTable() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            data,
            version,
        }: {
            productId: number
            data: SaveRateTableData
            version?: number
        }) => rateTableService.add(productId, data, version),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.lists(),
            })
        },
    })
}

/**
 * Hook to add rate table dependencies
 */
export function useAddRateTableDependencies() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            ratetableid,
            dependencies,
            version,
        }: {
            productId: number
            ratetableid: string | number
            dependencies: SaveRateTableDependencyData[]
            version?: number
        }) =>
            rateTableService.addDependencies(
                productId,
                ratetableid,
                dependencies,
                version
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to save rate table with dependencies in bulk
 */
export function useSaveRateTableBulk() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            data,
            dependencies,
        }: {
            productId: number | string | null
            data: SaveRateTableData & { ratetableid?: string | number }
            dependencies: SaveRateTableDependencyData[]
        }) =>
            rateTableService.saveBulk(productId as number, data, dependencies),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.lists(),
            })
        },
    })
}

/**
 * Hook to delete a rate table type and its dependencies
 */
export function useDeleteRateTable() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            ratetabletypeuid: string
            ratetabledetailuid?: string | null
        }) => rateTableService.delete(params),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.lists(),
            })
            queryClient.invalidateQueries({
                queryKey: ['config', 'rateTables', 'configList'],
            })
        },
    })
}

/**
 * Hook to update rate table dependency sequence (reorder)
 * No query invalidation — we're inside a multi-step form;
 * the listing page refetches on its own when the panel closes.
 */
export function useUpdateRateTableDependencySequence() {
    return useMutation({
        mutationFn: (sequenceData: UpdateSequenceItem[]) =>
            rateTableService.updateDependencySequence(sequenceData),
    })
}

/**
 * Hook to upload rate table data
 */
export function useUploadRateTableData() {
    const queryClient = useQueryClient()

    return useMutation({
        retry: false, // No retries - large file payloads exhaust memory on retry
        mutationFn: ({
            productId,
            ratetableid,
            fileBase64,
            fileName,
        }: {
            productId: number
            ratetableid: string | number
            fileBase64: string
            fileName: string
        }) =>
            rateTableService.uploadData(
                productId,
                ratetableid,
                fileBase64,
                fileName
            ),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.tableData(
                    variables.productId,
                    variables.ratetableid
                ),
            })
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.lists(),
            })
        },
    })
}

/**
 * Hook to edit rate table data
 */
export function useEditRateTableData() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            ratetableid,
            rowData,
        }: {
            productId: number
            ratetableid: string | number
            rowData: RateTableData
        }) => rateTableService.editData(productId, ratetableid, rowData),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.tableData(
                    variables.productId,
                    variables.ratetableid
                ),
            })
        },
    })
}

/**
 * Hook to download rate table as Excel
 */
export function useDownloadRateTableExcel() {
    return useMutation({
        retry: false, // No retries - large download payloads exhaust memory on retry
        mutationFn: ({
            productId,
            ratetableid,
        }: {
            productId: number
            ratetableid: string | number
        }) => rateTableService.downloadExcel(productId, ratetableid),
        onSuccess: (blob, variables) => {
            // Trigger download
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `rate_table_${variables.ratetableid}.xlsx`
            document.body.appendChild(a)
            a.click()
            window.URL.revokeObjectURL(url)
            document.body.removeChild(a)
        },
    })
}

/**
 * Hook to create upload data template (returns base64 Excel)
 */
export function useCreateUploadTemplate() {
    return useMutation({
        mutationFn: (params: CreateUploadTemplateParams) =>
            rateTableService.createUploadTemplate(params),
    })
}

/**
 * Hook to validate rate table file via UIConfig proxy (VLDTFL)
 * Returns batch ID on success
 */
export function useValidateRateTableFile() {
    return useMutation({
        mutationFn: (params: {
            ratetabletypeuid: string
            fileBase64: string
            fileName: string
        }) => rateTableService.validateFile(params),
        retry: false, // No retries - large file payloads exhaust memory on retry
    })
}

/**
 * Hook to check rate table upload status via UIConfig proxy (CKUPST)
 * Returns validation stats (total/success/failed records)
 */
export function useCheckRateTableUploadStatus() {
    return useMutation({
        mutationFn: (batchId: string) =>
            rateTableService.checkUploadStatus(batchId),
    })
}

/**
 * Hook to download records Excel by status (uploaded/success/failed)
 * Returns base64 Excel string
 */
export function useDownloadExcelStatusBased() {
    return useMutation({
        mutationFn: (params: {
            batchId: string
            recordsType: 'uploaded' | 'success' | 'failed'
        }) =>
            rateTableService.downloadExcelStatusBased(
                params.batchId,
                params.recordsType
            ),
        retry: false, // No retries - large download payloads exhaust memory on retry
    })
}

/**
 * Hook to save/commit rate table file (Uploadfile endpoint)
 * Called after validation to persist the data
 */
export function useSaveRateTableFile() {
    return useMutation({
        mutationFn: (params: {
            ratetabletypeuid: string
            fileBase64: string
            fileName: string
            editableby?: string
            isReplaceMode?: boolean
        }) => rateTableService.saveFile(params),
        retry: false, // No retries - large file payloads exhaust memory on retry
    })
}

/**
 * Hook to save split data configuration for a rate table
 */
export function useSaveSplitData() {
    return useMutation({
        mutationFn: (params: SaveSplitDataInput) =>
            rateTableService.saveSplitData(params),
    })
}

/**
 * Hook to save rate table detail (edit applicability / copy with new effective date)
 */
export function useSaveRateTableDetail() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: SaveRateTableDetailParams) =>
            rateTableService.saveDetail(params),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.lists(),
            })
            queryClient.invalidateQueries({
                queryKey: ['config', 'rateTables', 'configList'],
            })
        },
    })
}

// ============================================================================
// Browse Templates Hooks
// ============================================================================

/**
 * Hook to fetch available rate tables (Browse Templates - Step 1)
 */
export function useAvailableRateTables(enabled = true) {
    return useQuery({
        queryKey: [...rateTableQueryKeys.all, 'availableRateTables'],
        queryFn: () => rateTableService.getAvailableRateTables(),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch available rate table templates (Browse Templates - Step 2)
 */
export function useAvailableRateTableTemplates(
    ratetabletypeuidlist: string[],
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...rateTableQueryKeys.all,
            'availableRateTableTemplates',
            ratetabletypeuidlist,
        ],
        queryFn: () =>
            rateTableService.getAvailableRateTableTemplates(
                ratetabletypeuidlist
            ),
        enabled: enabled && ratetabletypeuidlist.length > 0,
        staleTime: 5 * 60 * 1000,
    })
}

// ============================================================================
// Rate Table Data Panel Hooks
// ============================================================================

/**
 * Hook to fetch rate table view data with pagination
 */
export function useRateTableViewData(
    ratetabletypeuid: string | number,
    ratetabledetailuid?: string | number | null,
    page = 1,
    pageSize = 10,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...rateTableQueryKeys.data(),
            'view',
            ratetabletypeuid,
            ratetabledetailuid,
            { page, pageSize },
        ],
        queryFn: () =>
            rateTableService.fetchViewData({
                ratetabletypeuid: String(ratetabletypeuid),
                ratetabledetailuid: ratetabledetailuid
                    ? String(ratetabledetailuid)
                    : null,
                pageNumber: page,
                pageSize,
            }),
        enabled: enabled && !!ratetabletypeuid,
        staleTime: 2 * 60 * 1000,
    })
}

/**
 * Hook to download rate table data as Excel
 */
export function useDownloadRateTableViewExcel() {
    return useMutation({
        mutationFn: (params: {
            ratetabletypeuid: string
            ratetabledetailuid?: string | null
        }) => rateTableService.downloadViewExcel(params),
        retry: false, // No retries - large responses exhaust browser memory on retry
    })
}

/**
 * Hook to add/update rate table rows
 */
export function useUpsertRateTableRow() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            ratetabledetailuid: string
            rows: { rowindex: number | null; rowdata: (string | null)[] }[]
            editableby?: string
        }) => rateTableService.upsertRow(params),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.data(),
            })
        },
    })
}

/**
 * Hook to delete a rate table row
 */
export function useDeleteRateTableRow() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            ratetabledetailuid: string
            rowindex: string | number
        }) => rateTableService.deleteRow(params),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: rateTableQueryKeys.data(),
            })
        },
    })
}
