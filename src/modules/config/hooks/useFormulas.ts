/**
 * Formula Hooks
 * React Query hooks for formula management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import { formulaService } from '../services/formulaService'
import { getFunctions } from '../services/functionsService'
import type {
    IGetFormulasParams,
    ISaveFormulaData,
    ISaveFormulaPayload,
    IGetAllFormulaParams,
    IKeywordLookups,
    ISaveFormulaGroupParams,
} from '../types'
import type { IFunctionItem } from '../types/functions'

// ============================================================================
// Query Keys
// ============================================================================

export const formulaQueryKeys = {
    all: ['config', 'formulas'] as const,
    lists: () => [...formulaQueryKeys.all, 'list'] as const,
    list: (params: IGetFormulasParams) =>
        [...formulaQueryKeys.lists(), params] as const,
    details: () => [...formulaQueryKeys.all, 'detail'] as const,
    detail: (productId: number, formulaId: number) =>
        [...formulaQueryKeys.details(), productId, formulaId] as const,
    templates: () => [...formulaQueryKeys.all, 'templates'] as const,
    template: (productId: number) =>
        [...formulaQueryKeys.templates(), productId] as const,
    standard: () => [...formulaQueryKeys.all, 'standard'] as const,
    keywords: () => [...formulaQueryKeys.all, 'keywords'] as const,
    keywordList: (productId: number) =>
        [...formulaQueryKeys.keywords(), productId] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch all formulas for a product
 */
export function useFormulaList(params: IGetFormulasParams, enabled = true) {
    return useQuery({
        queryKey: formulaQueryKeys.list(params),
        queryFn: () => formulaService.getAll(params),
        enabled: enabled && !!params.productId,
        staleTime: 5 * 60 * 1000, // 5 minutes
    })
}

/**
 * Hook to fetch a specific formula
 */
export function useFormula(
    productId: number,
    formulaId: number,
    version?: number,
    enabled = true
) {
    return useQuery({
        queryKey: formulaQueryKeys.detail(productId, formulaId),
        queryFn: () => formulaService.getById(productId, formulaId, version),
        enabled: enabled && !!productId && !!formulaId,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch formula templates
 */
export function useFormulaTemplates(productId: number, enabled = true) {
    return useQuery({
        queryKey: formulaQueryKeys.template(productId),
        queryFn: () => formulaService.getTemplates(productId),
        enabled: enabled && !!productId,
        staleTime: 10 * 60 * 1000, // 10 minutes
    })
}

/**
 * Hook to fetch standard formulas
 * When formulakeyword is provided, filters results by that keyword.
 */
export function useStandardFormulas(formulakeyword?: string, enabled = true) {
    return useQuery({
        queryKey: [...formulaQueryKeys.standard(), formulakeyword] as const,
        queryFn: () => formulaService.getStandard(formulakeyword),
        enabled: enabled && !!formulakeyword,
        staleTime: 30 * 60 * 1000, // 30 minutes
    })
}

/**
 * Hook to fetch available keywords for formulas
 */
export function useFormulaKeywords(productId: number, enabled = true) {
    return useQuery({
        queryKey: formulaQueryKeys.keywordList(productId),
        queryFn: () => formulaService.getKeywords(productId),
        enabled: enabled && !!productId,
        staleTime: 10 * 60 * 1000,
    })
}

/**
 * Hook to get formulas grouped by groupname
 */
export function useFormulaGroups(params: IGetFormulasParams, enabled = true) {
    const query = useFormulaList(params, enabled)

    return {
        ...query,
        data: query.data ? formulaService.groupFormulas(query.data) : [],
    }
}

/**
 * Hook to fetch all formulas grouped by tab type (generic, loop, individual, aggregate)
 */
export function useTabbedFormulas(
    params: IGetAllFormulaParams | null,
    enabled = true
) {
    return useQuery({
        queryKey: [...formulaQueryKeys.all, 'tabbed', params] as const,
        queryFn: () => formulaService.fetchTabbed(params!),
        enabled: enabled && !!params,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch all formulas for AddGroupPanel.
 * Reads params from selectedConfig (no apiParams needed).
 */
export function useFormulasForGroupPanel(
    enabled = true,
    options?: { withrefformula?: boolean; isformuladata?: boolean }
) {
    return useQuery({
        queryKey: [...formulaQueryKeys.all, 'groupPanel', options] as const,
        queryFn: () => formulaService.fetchForGroupPanel(options),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch formula templates for template selection panel.
 * Calls getformulatemplate with only LOB — no productid, sublob, calcstep, etc.
 */
export function useFormulaTemplateList(
    params: IGetAllFormulaParams | null,
    enabled = true
) {
    const lob = params?.lob ?? ''
    return useQuery({
        queryKey: [...formulaQueryKeys.all, 'templateList', lob] as const,
        queryFn: () => formulaService.fetchAllTemplates(lob),
        enabled: enabled && !!lob,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch formulas belonging to a specific formula group (template)
 */
export function useFormulasByGroup(
    params: IGetAllFormulaParams | null,
    formulasgroupid: string | null,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...formulaQueryKeys.all,
            'byGroup',
            formulasgroupid,
            params,
        ] as const,
        queryFn: () =>
            formulaService.fetchByGroup({
                productid: params!.productid,
                lob: params!.lob,
                sublob: params!.sublob,
                transactioncode: params!.transactioncode,
                calcstep: params!.calcstep,
                prodtype: params!.prodtype,
                riderid: params!.riderid,
                versionid: params!.versionid,
                formulasgroupid: formulasgroupid!,
            }),
        enabled: enabled && !!params && !!formulasgroupid,
        staleTime: 5 * 60 * 1000,
    })
}

// ============================================================================
// Keyword Lookup Hook
// ============================================================================

// Re-export for backwards compatibility
export type { IKeywordLookups } from '../types'

const EMPTY_LOOKUPS: IKeywordLookups = {
    functionKeywords: new Set(),
    systemKeywords: new Set(),
    inputKeywords: new Set(),
    productKeywords: new Set(),
    allBracketKeywords: new Set(),
}

/**
 * Score a function config item against current params.
 * Returns a match score (0-4) based on how many fields match.
 * A field only counts as a match if both the item and params have a non-empty value.
 */
function scoreFunctionMatch(
    fn: IFunctionItem,
    params: IGetAllFormulaParams
): number {
    let score = 0
    const pLob = params.lob || ''
    const pSublob = params.sublob || ''
    const pProductid = String(params.productid ?? '')
    const pTransactioncode = params.transactioncode || ''

    if (fn.lob && pLob && fn.lob === pLob) score++
    if (fn.sublob && pSublob && fn.sublob === pSublob) score++
    if (fn.productid && pProductid && String(fn.productid) === pProductid)
        score++
    if (
        fn.transactioncode &&
        pTransactioncode &&
        fn.transactioncode === pTransactioncode
    )
        score++

    return score
}

export function useCategorizedKeywords(
    params: IGetAllFormulaParams | null,
    enabled = true
): {
    lookups: IKeywordLookups
    categorizedData: import('../types').ICategorizedKeywords | undefined
    isLoading: boolean
} {
    const { data: categorized, isLoading: isLoadingKeywords } = useQuery({
        queryKey: [
            ...formulaQueryKeys.all,
            'categorizedKeywords',
            params,
        ] as const,
        queryFn: () => formulaService.getCategorizedKeywords(params!),
        enabled: enabled && !!params,
        staleTime: 10 * 60 * 1000,
    })

    // Fetch function config codes to merge into functionkeyword
    const { data: functionConfigs } = useQuery({
        queryKey: ['config', 'functionConfigs', 'productconfig'] as const,
        queryFn: () => getFunctions('productconfig'),
        enabled: enabled && !!params,
        staleTime: 10 * 60 * 1000,
    })

    // Merge matched function config names into categorizedData
    const mergedCategorized = useMemo(() => {
        if (!categorized) return undefined
        if (!functionConfigs || functionConfigs.length === 0 || !params)
            return categorized

        // Filter function configs that match at least 1 field
        const matchedFunctions = functionConfigs.filter(
            (fn) => scoreFunctionMatch(fn, params) > 0
        )

        if (matchedFunctions.length === 0) return categorized

        // Build set of existing function keyword names to avoid duplicates
        const existingFnKeywords = new Set(
            (categorized.functionkeyword ?? []).map((k) => k.keyword)
        )

        const newFunctionKeywords = matchedFunctions
            .filter(
                (fn) =>
                    fn.functionname && !existingFnKeywords.has(fn.functionname)
            )
            .map((fn) => ({
                keyword: fn.functionname,
                keywordtype: 'function',
                keyworddatatype: null,
                formula: null,
                description: `Function config: ${fn.functionname}`,
            }))

        if (newFunctionKeywords.length === 0) return categorized

        return {
            ...categorized,
            functionkeyword: [
                ...(categorized.functionkeyword ?? []),
                ...newFunctionKeywords,
            ],
        }
    }, [categorized, functionConfigs, params])

    const lookups = useMemo<IKeywordLookups>(() => {
        if (!mergedCategorized) return EMPTY_LOOKUPS

        const functionKeywords = new Set(
            mergedCategorized.functionkeyword?.map((k) => k.keyword) ?? []
        )
        const systemKeywords = new Set(
            mergedCategorized.systemkeyword?.map((k) => k.keyword) ?? []
        )
        const inputKeywords = new Set(
            mergedCategorized.inputkeyword?.map((k) => k.keyword) ?? []
        )

        // Collect keywords from ALL categories in the API response (handles outputkeyword, etc.)
        const allBracketKeywords = new Set<string>()
        const productKeywords = new Set<string>()
        for (const categoryKey of Object.keys(mergedCategorized)) {
            const items = mergedCategorized[categoryKey]
            if (Array.isArray(items)) {
                for (const item of items) {
                    if (item?.keyword) allBracketKeywords.add(item.keyword)
                }
            }
        }

        return {
            functionKeywords,
            systemKeywords,
            inputKeywords,
            productKeywords,
            allBracketKeywords,
        }
    }, [mergedCategorized])

    return {
        lookups,
        categorizedData: mergedCategorized,
        isLoading: isLoadingKeywords,
    }
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to save formula(s) via SaveFormula API
 */
export function useSaveFormula() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: ISaveFormulaPayload) =>
            formulaService.save(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: formulaQueryKeys.all })
        },
    })
}

/**
 * Hook to save and validate formula(s) via SaveAndValidateFormula API.
 * Used for sequence reorder and operations requiring validation.
 */
export function useSaveAndValidateFormulaPayload() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (payload: ISaveFormulaPayload) =>
            formulaService.saveAndValidatePayload(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: formulaQueryKeys.all })
        },
    })
}

/**
 * Hook to apply a formula template (SaveFormulaByTemplate API).
 * isformuladefined: true = "Make Changes", false = "Same Changes"
 */
export function useApplyFormulaTemplate() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            templateId,
            isformuladefined,
            formulagroupid,
        }: {
            templateId: string
            isformuladefined: boolean
            formulagroupid?: string | null
        }) =>
            formulaService.applyTemplate(
                templateId,
                isformuladefined,
                formulagroupid
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: formulaQueryKeys.all })
        },
    })
}

/**
 * Hook to create/generate a formula file
 */
export function useCreateFormulaFile() {
    return useMutation({
        mutationFn: (params: {
            productid: string
            riderid: number | string | null
            lob: string
            sublob: string
            transactioncode: string
            calcstep: string
            companycode: string
            regcode: string
            prodtype: string
            base64required: boolean
        }) => formulaService.createFormulaFile(params),
    })
}

/**
 * Hook to save and validate a formula
 */
export function useSaveAndValidateFormula() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            data,
            version,
        }: {
            productId: number
            data: ISaveFormulaData
            version?: number
        }) => formulaService.saveAndValidate(productId, data, version),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: formulaQueryKeys.lists(),
            })
        },
    })
}

/**
 * Hook to save formula by template
 */
export function useSaveFormulaByTemplate() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            templateId,
            keyword,
            groupName,
            sequence,
            version,
        }: {
            productId: number
            templateId: number
            keyword: string
            groupName: string
            sequence: number
            version?: number
        }) =>
            formulaService.saveByTemplate(
                productId,
                templateId,
                keyword,
                groupName,
                sequence,
                version
            ),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: formulaQueryKeys.lists(),
            })
        },
    })
}

/**
 * Hook to fetch formula template for current level (checks if formulasgroupid exists)
 */
export function useFormulaTemplateForLevel(
    params: {
        productid: number | string
        lob: string
        sublob: string
        transactioncode: string
        calcstep: string
        prodtype: string
        fieldsToMatch: string[]
    } | null,
    enabled = true
) {
    return useQuery({
        queryKey: [
            ...formulaQueryKeys.all,
            'templateForLevel',
            params,
        ] as const,
        queryFn: () => formulaService.getTemplateForLevel(params!),
        enabled: enabled && !!params,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to save/create a formula group
 */
export function useSaveFormulaGroup() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: ISaveFormulaGroupParams) =>
            formulaService.saveGroup(params),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: formulaQueryKeys.all })
        },
    })
}

/**
 * Hook to delete a formula
 */
export function useDeleteFormula() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            formulaId,
            version,
        }: {
            productId: number
            formulaId: number
            version?: number
        }) => formulaService.delete(productId, formulaId, version),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: formulaQueryKeys.lists(),
            })
        },
    })
}
