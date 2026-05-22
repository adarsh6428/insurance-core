/**
 * Keyword Hooks
 * React Query hooks for keyword management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { CACHE_TIMES } from '@/lib/queryClient'
import {
    checkUploadStatus,
    downloadRecordsExcel,
    type BulkUploadRecordType,
} from '@/services/bulkUploadService'

import {
    keywordService,
    fetchFieldValueCodeOptions,
    fetchMultipleFieldValueCodeOptions,
    buildFieldValueCodeSelectOptions,
    getOptionsForCode,
    upsertProductKeywordCustomProperties,
    type GetKeywordsParams,
    type SaveKeywordData,
    type SaveKeywordValueData,
    type UpsertProductKeywordPayload,
    type SaveDatasourcePayload,
    type GetDatasourceParams,
    type UpsertProductKeywordValuePayload,
    type DeleteProductKeywordValueByIdPayload,
    KeywordGroup,
    FieldValueCodeOption,
} from '../services/keywordService'
import type { IProductKeywordFilter } from '../types'
import type {
    IUpsertProductKeywordBatchPayload,
    IUpsertExistingKeywordPayload,
    ICustomPropertiesSavePayload,
    GetMasterKeywordsParams,
    IMasterKeywordUpsertPayload,
    IMasterKeywordValueUpsertPayload,
    IMasterKeywordDeletePayload,
} from '../types/inputKeywords/NewKeywordListV1Types'

// ============================================================================
// Query Keys
// ============================================================================

export const keywordQueryKeys = {
    all: ['config', 'keywords'] as const,
    lists: () => [...keywordQueryKeys.all, 'list'] as const,
    list: (params: GetKeywordsParams) =>
        [...keywordQueryKeys.lists(), params] as const,
    productKeywords: (filter: IProductKeywordFilter) =>
        [...keywordQueryKeys.all, 'productKeywords', filter] as const,
    values: () => [...keywordQueryKeys.all, 'values'] as const,
    value: (productId: number, keyword: string) =>
        [...keywordQueryKeys.values(), productId, keyword] as const,
    groups: () => [...keywordQueryKeys.all, 'groups'] as const,
    group: (productId: number) =>
        [...keywordQueryKeys.groups(), productId] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch keywords for a product
 */
export function useKeywordList(params: GetKeywordsParams, enabled = true) {
    return useQuery({
        queryKey: keywordQueryKeys.list(params),
        queryFn: () => keywordService.getList(params),
        enabled: enabled && !!params.productId,
        staleTime: 5 * 60 * 1000, // 5 minutes
    })
}

/**
 * Hook to fetch values for a specific keyword
 */
export function useKeywordValues(
    productId: number,
    keyword: string,
    version?: number,
    enabled = true
) {
    return useQuery({
        queryKey: keywordQueryKeys.value(productId, keyword),
        queryFn: () => keywordService.getValues(productId, keyword, version),
        enabled: enabled && !!productId && !!keyword,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch keyword groups for a product
 */
export function useKeywordGroups(productId: number, enabled = true) {
    return useQuery({
        queryKey: keywordQueryKeys.group(productId),
        queryFn: () => keywordService.getGroups(productId),
        enabled: enabled && !!productId,
        staleTime: 10 * 60 * 1000, // 10 minutes - groups change less frequently
    })
}

/**
 * Hook to fetch product keywords with full filter payload.
 * Used for keyword management.
 *
 * LOB flow  → lob, sublob, keywordgroupid are provided
 * Product flow → lob, sublob, keywordgroupid are null (API returns all)
 */
export function useProductKeywords(
    filter: IProductKeywordFilter,
    enabled = true
) {
    return useQuery({
        queryKey: keywordQueryKeys.productKeywords(filter),
        queryFn: () => keywordService.getProductKeywords(filter),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch all master keywords.
 * Used by the ExistingInputTab to show all available keywords.
 */
export function useMasterKeywordsList(
    companycode: string | null,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...keywordQueryKeys.all,
            'masterKeywords',
            companycode,
        ] as const,
        queryFn: () => keywordService.getMasterKeywords({ companycode }),
        enabled: enabled && !!companycode,
        staleTime: 5 * 60 * 1000,
    })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to create or update a keyword
 */
export function useUpsertKeyword() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            data,
            version,
        }: {
            productId: number
            data: SaveKeywordData
            version?: number
        }) => keywordService.upsert(productId, data, version),
        onSuccess: (_, variables) => {
            // Invalidate keyword list queries
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.lists(),
            })
            // Invalidate specific product's keywords
            queryClient.invalidateQueries({
                queryKey: [
                    'config',
                    'keywords',
                    'list',
                    { productId: variables.productId },
                ],
                exact: false,
            })
        },
    })
}

/**
 * Hook to upsert product keyword with full payload format (productkeywords array)
 */
export function useUpsertProductKeywordFull() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: UpsertProductKeywordPayload) =>
            keywordService.upsertFull(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to delete a keyword
 */
export function useDeleteKeyword() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            productid: number | null
            transactioncode: string | null
            sublob: string | null
            lob: string | null
            calcstep: string | null
            keywordidslist: string[]
        }) => keywordService.delete(params),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to replace a keyword name
 */
export function useReplaceKeyword() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            oldKeyword,
            newKeyword,
            version,
        }: {
            productId: number
            oldKeyword: string
            newKeyword: string
            version?: number
        }) =>
            keywordService.replace(productId, oldKeyword, newKeyword, version),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to create or update a keyword value
 */
export function useUpsertKeywordValue() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            data,
            version,
        }: {
            productId: number
            data: SaveKeywordValueData
            version?: number
        }) => keywordService.upsertValue(productId, data, version),
        onSuccess: (_, variables) => {
            // Invalidate specific keyword's values
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.value(
                    variables.productId,
                    variables.data.keyword
                ),
            })
        },
    })
}

/**
 * Hook to delete a keyword value
 */
export function useDeleteKeywordValue() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            keyword,
            keyvalue,
            version,
        }: {
            productId: number
            keyword: string
            keyvalue: string
            version?: number
        }) => keywordService.deleteValue(productId, keyword, keyvalue, version),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.value(
                    variables.productId,
                    variables.keyword
                ),
            })
        },
    })
}

/**
 * Hook to batch upsert product keywords (save sequence).
 * Sends all keywords in a single request.
 */
export function useUpsertProductKeywordBatch() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: IUpsertProductKeywordBatchPayload) =>
            keywordService.upsertBatch(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to batch upsert existing keywords into a product.
 * Sends selected keywords with fieldsToMatch: ["productid"].
 */
export function useUpsertExistingKeywords() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: IUpsertExistingKeywordPayload) =>
            keywordService.upsertExisting(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to save a keyword group
 */
export function useSaveKeywordGroup() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            group,
        }: {
            productId: number
            group: KeywordGroup
        }) => keywordService.saveGroup(productId, group),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.group(variables.productId),
            })
        },
    })
}

// ============================================================================
// Keyword Value Full Payload Hooks
// ============================================================================

/**
 * Hook to fetch product keyword values with full filter payload.
 * Used by ListValuesTab.
 */
export function useProductKeywordValueFull(
    filter: IProductKeywordFilter,
    keyword: string,
    enabled = true,
    isdependacy = true
) {
    return useQuery({
        queryKey: [
            ...keywordQueryKeys.all,
            'productKeywordValues',
            filter,
            keyword,
            isdependacy,
        ] as const,
        queryFn: () =>
            keywordService.getProductKeywordValueFull(
                filter,
                keyword,
                isdependacy
            ),
        enabled: enabled && !!keyword,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch master keyword values for a specific keyword.
 * Used by ListValuesTab to populate the checkbox list.
 */
export function useMasterKeywordValuesForKeyword(
    keyword: string,
    companycode: string,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...keywordQueryKeys.all,
            'masterKeywordValues',
            keyword,
        ] as const,
        queryFn: () =>
            keywordService.getMasterKeywordValuesForKeyword(
                keyword,
                companycode
            ),
        enabled: enabled && !!keyword && !!companycode,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to upsert product keyword values with full payload (productkeywordvalues array).
 */
export function useUpsertProductKeywordValueFull() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: UpsertProductKeywordValuePayload) =>
            keywordService.upsertProductKeywordValueFull(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to delete a product keyword value by keywordvalueid.
 */
export function useDeleteProductKeywordValueById() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: DeleteProductKeywordValueByIdPayload) =>
            keywordService.deleteProductKeywordValueById(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

// ============================================================================
// Datasource
// ============================================================================

/**
 * Hook to save product keyword datasource configuration.
 * Called when chkfieldsource is true on Basic Info save.
 */
export function useSaveProductKeywordDatasource() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: SaveDatasourcePayload) =>
            keywordService.saveDatasource(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to fetch product keyword datasource configuration.
 * Used in EditKeywordDrawer to populate fieldSourceRows.
 */
export function useGetProductKeywordDatasource(
    params: GetDatasourceParams | null
) {
    return useQuery({
        queryKey: [
            ...keywordQueryKeys.all,
            'datasource',
            params?.keyword,
        ] as const,
        queryFn: () => keywordService.getDatasource(params!),
        enabled: !!params?.keyword,
    })
}

// ============================================================================
// Role Master
// ============================================================================

/**
 * Hook to fetch role master options for a given platform
 * Used for Default Access dropdown
 */
export function useRoleMaster(platform?: string) {
    return useQuery({
        queryKey: ['config', 'roleMaster', platform ?? 'all'] as const,
        queryFn: () => keywordService.getRoleMaster(platform),
        ...CACHE_TIMES.STATIC,
    })
}

// ============================================================================
// Keyword Value File Upload
// ============================================================================

/**
 * Hook to validate a keyword value file via bulk upload
 */
export function useValidateKeywordValueFile() {
    return useMutation({
        mutationFn: ({
            file,
            filter,
            addedby,
        }: {
            file: File
            filter: IProductKeywordFilter
            addedby: string
        }) => keywordService.validateKeywordValueFile(file, filter, addedby),
    })
}

/**
 * Hook to check keyword upload batch status
 */
export function useCheckKeywordUploadStatus() {
    return useMutation({
        mutationFn: (batchId: string | number) => checkUploadStatus(batchId),
    })
}

/**
 * Hook to upload keyword value file (save records).
 * Calls Uploadfile API and invalidates keyword value queries on success.
 */
export function useUploadKeywordValueFile() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            file,
            filter,
            addedby,
        }: {
            file: File
            filter: IProductKeywordFilter
            addedby: string
        }) => keywordService.uploadKeywordValueFile(file, filter, addedby),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Hook to download records Excel by status (total/success/failed).
 * Calls GetExcelStatusBased API.
 */
export function useDownloadKeywordRecordsExcel() {
    return useMutation({
        mutationFn: ({
            batchId,
            recordsType,
        }: {
            batchId: string | number
            recordsType: BulkUploadRecordType
        }) => downloadRecordsExcel(batchId, recordsType),
    })
}

// ============================================================================
// Regcode Options
// ============================================================================

/**
 * Hook to fetch field value code options via GetFieldValueCodeMasters API.
 * Returns raw validoptions from the API — consumer maps to desired shape.
 */
export function useFieldValueCodeOptions(
    fieldvaluecode: string,
    filter: IProductKeywordFilter,
    customParam?: Record<string, unknown>,
    enabled = true
) {
    return useQuery<FieldValueCodeOption[]>({
        queryKey: [
            ...keywordQueryKeys.all,
            'fieldValueCodeOptions',
            fieldvaluecode,
            customParam ?? filter,
        ] as const,
        queryFn: () =>
            fetchFieldValueCodeOptions(fieldvaluecode, filter, customParam),
        ...CACHE_TIMES.STATIC,
        enabled,
    })
}

/**
 * Hook to fetch multiple field value code options in a single API call.
 * Returns a record keyed by mastertypecode → validoptions[].
 * Use this to batch dropdowns that share the same param (e.g. SOURCETYPE + ACCESS + IPOP all use empty param).
 */
export function useMultipleFieldValueCodeOptions(
    fieldvaluecodes: string[],
    filter: IProductKeywordFilter,
    customParam?: Record<string, unknown>
) {
    return useQuery<Record<string, FieldValueCodeOption[]>>({
        queryKey: [
            ...keywordQueryKeys.all,
            'multiFieldValueCodeOptions',
            fieldvaluecodes,
            customParam ?? filter,
        ] as const,
        queryFn: () =>
            fetchMultipleFieldValueCodeOptions(
                fieldvaluecodes,
                filter,
                customParam
            ),
        enabled: fieldvaluecodes.length > 0,
        ...CACHE_TIMES.STATIC,
    })
}

// ============================================================================
// Custom Properties Upsert
// ============================================================================

export function useUpsertProductKeywordCustomProperties() {
    return useMutation({
        mutationFn: (payload: ICustomPropertiesSavePayload) =>
            upsertProductKeywordCustomProperties(payload),
    })
}

// ============================================================================
// LOB Flow — Master-Level Hooks
// ============================================================================

/**
 * Fetch master keywords with LOB filter (for LOB flow list view).
 */
export function useMasterKeywordsListForLob(
    params: GetMasterKeywordsParams,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...keywordQueryKeys.all,
            'masterKeywordsLob',
            params,
        ] as const,
        queryFn: () => keywordService.getMasterKeywords(params),
        enabled: enabled && !!params.companycode,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Upsert master keyword (LOB flow — basic info & custom properties save).
 */
export function useUpsertMasterKeyword() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (payload: IMasterKeywordUpsertPayload) =>
            keywordService.upsertMasterKeyword(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Upsert master keyword values (LOB flow — list values save).
 */
export function useUpsertMasterKeywordValue() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (payload: IMasterKeywordValueUpsertPayload) =>
            keywordService.upsertMasterKeywordValue(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Delete master keyword values (LOB flow).
 */
export function useDeleteMasterKeywordValues() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (payload: IMasterKeywordDeletePayload) =>
            keywordService.deleteMasterKeywordValues(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Delete master keyword via UIConfig module form (LOB flow list view delete).
 */
/**
 * Delete a single master keyword (LOB flow list view delete).
 */
export function useDeleteMasterKeyword() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (payload: IMasterKeywordDeletePayload) =>
            keywordService.deleteMasterKeyword(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
    })
}

/**
 * Fetch master keyword values by keyword names (e.g. keyword group names for LOB list view).
 */
export function useMasterKeywordValuesByNames(
    keywordnames: string[],
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...keywordQueryKeys.all,
            'masterKeywordValuesByNames',
            keywordnames,
        ] as const,
        queryFn: () =>
            keywordService.getMasterKeywordValuesByNames(keywordnames),
        enabled: enabled && keywordnames.length > 0,
        staleTime: 5 * 60 * 1000,
    })
}

// Re-export utilities for direct use in components
export { buildFieldValueCodeSelectOptions, getOptionsForCode }
