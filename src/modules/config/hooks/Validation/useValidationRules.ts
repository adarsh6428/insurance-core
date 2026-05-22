/**
 * Validation Rule Hooks
 * React Query hooks for validation rule management
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { useAuthStore } from '@/store'
import { toast } from '@/utils/toast'

import { validationService } from '../../services/Validation/validationService'
import { useConfigFieldMasters } from '../useConfigFieldMasters'
import type {
    GetValidationRulesParams,
    SaveValidationRuleData,
    ValidationDependency,
    ISaveTemplateRulesParams,
    ISaveNewCustomRuleItem,
    IInterimRuleRow,
    ISaveValidationRuleTypeParams,
} from '../../types'

// ============================================================================
// Query Keys
// ============================================================================

export const validationQueryKeys = {
    all: ['config', 'validationRules'] as const,
    lists: () => [...validationQueryKeys.all, 'list'] as const,
    list: (params: GetValidationRulesParams) =>
        [...validationQueryKeys.lists(), params] as const,
    config: () => [...validationQueryKeys.all, 'config'] as const,
    productConfig: (productId: number, version?: number) =>
        [...validationQueryKeys.config(), productId, version] as const,
    individualRiders: (
        productId: number,
        version?: number,
        rulecategory?: string,
        lob?: string | null,
        sublob?: string | null,
        editableby?: string
    ) =>
        [
            ...validationQueryKeys.all,
            'individualRiders',
            productId,
            version,
            rulecategory,
            lob,
            sublob,
            editableby,
        ] as const,
    productRulesConfig: (
        productId: number,
        version?: number,
        rulecategory?: string,
        lob?: string | null,
        sublob?: string | null,
        editableby?: string
    ) =>
        [
            ...validationQueryKeys.all,
            'productRulesConfig',
            productId,
            version,
            rulecategory,
            lob,
            sublob,
            editableby,
        ] as const,
    aggregatorRiderRules: (
        productId: number,
        version?: number,
        rulecategory?: string,
        lob?: string | null,
        sublob?: string | null,
        editableby?: string
    ) =>
        [
            ...validationQueryKeys.all,
            'aggregatorRiderRules',
            productId,
            version,
            rulecategory,
            lob,
            sublob,
            editableby,
        ] as const,
    validationRuleTypes: (
        productId: number,
        version?: number,
        rulecategory?: string,
        lob?: string | null,
        sublob?: string | null,
        editableby?: string
    ) =>
        [
            ...validationQueryKeys.all,
            'validationRuleTypes',
            productId,
            version,
            rulecategory,
            lob,
            sublob,
            editableby,
        ] as const,
    recommendedRules: (
        productId: number,
        version?: number,
        rulecategory?: string
    ) =>
        [
            ...validationQueryKeys.all,
            'recommendedRules',
            productId,
            version,
            rulecategory,
        ] as const,
    masters: (productId: number) =>
        [...validationQueryKeys.all, 'masters', productId] as const,
    ruleDetail: (validationruleuid: string) =>
        [...validationQueryKeys.all, 'ruleDetail', validationruleuid] as const,
    dependencyData: (validationruleuid: string) =>
        [
            ...validationQueryKeys.all,
            'dependencyData',
            validationruleuid,
        ] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch all validation configuration for a product
 */
export function useValidationConfig(
    params: GetValidationRulesParams,
    enabled = true
) {
    return useQuery({
        queryKey: validationQueryKeys.productConfig(
            params.productId as number,
            params.version
        ),
        queryFn: () => validationService.getAllConfig(params),
        enabled,
        staleTime: 5 * 60 * 1000, // 5 minutes
    })
}

/**
 * Hook to fetch validation rules for a product
 */
export function useValidationRules(
    productId: number | string | null,
    version?: number,
    enabled = true
) {
    return useQuery({
        queryKey: validationQueryKeys.list({
            productId: productId as number,
            version,
        }),
        queryFn: () =>
            validationService.getProductRules(productId as number, version),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to get validation rules grouped
 */
export function useValidationRulesGrouped(
    productId: number | string | null,
    version?: number,
    enabled = true
) {
    const query = useValidationRules(productId, version, enabled)

    return {
        ...query,
        data: query.data ? validationService.groupRules(query.data) : [],
    }
}

/**
 * Hook to fetch product validation rules via GetAllValidationConfig
 */
export function useProductRulesConfig(
    productId: number | string | null,
    version?: number,
    enabled = true,
    rulecategory = 'CUSTOM',
    editableby?: string
) {
    const { selectedConfig } = useAuthStore()
    return useQuery({
        queryKey: validationQueryKeys.productRulesConfig(
            productId as number,
            version,
            rulecategory,
            selectedConfig?.lob,
            selectedConfig?.sublob,
            editableby
        ),
        queryFn: () =>
            validationService.getProductRulesConfig(
                productId as number,
                version,
                rulecategory,
                editableby
            ),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch individual rider validation rules for a product
 */
export function useIndividualRiderRules(
    productId: number | string | null,
    version?: number,
    enabled = true,
    rulecategory = 'CUSTOM',
    editableby?: string
) {
    const { selectedConfig } = useAuthStore()
    return useQuery({
        queryKey: validationQueryKeys.individualRiders(
            productId as number,
            version,
            rulecategory,
            selectedConfig?.lob,
            selectedConfig?.sublob,
            editableby
        ),
        queryFn: () =>
            validationService.getIndividualRiderRules(
                productId as number,
                version,
                rulecategory,
                editableby
            ),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch aggregator rider validation rules for a product
 */
export function useAggregatorRiderRules(
    productId: number | string | null,
    version?: number,
    enabled = true,
    rulecategory = 'CUSTOM',
    editableby?: string
) {
    const { selectedConfig } = useAuthStore()
    return useQuery({
        queryKey: validationQueryKeys.aggregatorRiderRules(
            productId as number,
            version,
            rulecategory,
            selectedConfig?.lob,
            selectedConfig?.sublob,
            editableby
        ),
        queryFn: () =>
            validationService.getAggregatorRiderRules(
                productId as number,
                version,
                rulecategory,
                editableby
            ),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch validation rule types (for rule group accordion)
 */
export function useValidationRuleTypes(
    productId: number | string | null,
    version?: number,
    enabled = true,
    rulecategory = 'CUSTOM',
    editableby?: string
) {
    const { selectedConfig } = useAuthStore()
    return useQuery({
        queryKey: validationQueryKeys.validationRuleTypes(
            productId as number,
            version,
            rulecategory,
            selectedConfig?.lob,
            selectedConfig?.sublob,
            editableby
        ),
        queryFn: () =>
            validationService.getValidationRuleTypes(
                productId as number,
                version,
                rulecategory,
                editableby
            ),
        enabled,
        staleTime: 5 * 60 * 1000,
    })
}

/**
 * Hook to fetch recommended/standard validation rules
 */
export function useRecommendedRules(
    productId: number | string | null,
    version?: number,
    enabled = false,
    rulecategory = 'STANDARD'
) {
    return useQuery({
        queryKey: validationQueryKeys.recommendedRules(
            productId as number,
            version,
            rulecategory
        ),
        queryFn: () =>
            validationService.getRecommendedRules(
                productId as number,
                version,
                rulecategory
            ),
        enabled,
        staleTime: 10 * 60 * 1000, // 10 minutes
    })
}

/**
 * Hook to fetch validation rule masters (RTCD, RTKD, RTSC)
 * Now uses shared config field masters (single API call).
 */
export function useValidationRuleMasters(enabled = true) {
    return useConfigFieldMasters(enabled)
}

/**
 * Hook to fetch a single validation rule's full detail by UID
 * Calls GetAllValidationConfig with VALIDATIONRULELIST + validationruleuid filter
 */
export function useValidationRuleDetail(
    validationruleuid: string | undefined,
    productId: number | string | null,
    version?: number,
    enabled = true,
    rulecategory?: string
) {
    return useQuery({
        queryKey: validationQueryKeys.ruleDetail(validationruleuid || ''),
        queryFn: () =>
            validationService.getRuleDetail(
                validationruleuid!,
                productId as number,
                version,
                rulecategory
            ),
        enabled: enabled && !!validationruleuid,
        staleTime: 0, // Always refetch fresh data for the detail panel
    })
}

export function useValidationDependencyData(
    validationruleuid: string | undefined,
    productId: number | string | null,
    version?: number,
    enabled = true
) {
    return useQuery({
        queryKey: validationQueryKeys.dependencyData(validationruleuid || ''),
        queryFn: () =>
            validationService.getDependencyData(
                validationruleuid!,
                productId as number,
                version
            ),
        enabled: enabled && !!validationruleuid,
        staleTime: 0,
    })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to save validation rules
 */
export function useSaveValidationRules() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            rules,
            version,
        }: {
            productId: number | string | null
            rules: SaveValidationRuleData[]
            version?: number
        }) => validationService.saveRules(productId as number, rules, version),
        onSuccess: () => {
            toast.success('Validation rules saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.lists(),
            })
        },
        onError: () => {
            toast.error('Failed to save validation rules')
        },
    })
}

export function useSaveRuleSequence() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (rules: { validationruleuid: string; ruleseq: number }[]) =>
            validationService.saveRuleSequence(rules),
        onSuccess: () => {
            toast.success('Sequence saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save sequence')
        },
    })
}

/**
 * Hook to save validation rule with dependencies
 */
export function useSaveValidationRuleWithDependencies() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            rule,
            dependencies,
            version,
        }: {
            productId: number | string | null
            rule: SaveValidationRuleData
            dependencies: ValidationDependency[]
            version?: number
        }) =>
            validationService.saveRuleWithDependencies(
                productId as number,
                rule,
                dependencies,
                version
            ),
        onSuccess: () => {
            toast.success('Validation rule saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save validation rule')
        },
    })
}

/**
 * Hook to save variance data (rule + dependencies) when multipleParameters === 'yes'
 */
export function useSaveVarianceDependencies() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (
            params: Parameters<
                typeof validationService.saveVarianceWithDependencies
            >[0]
        ) => validationService.saveVarianceWithDependencies(params),
        onSuccess: () => {
            toast.success('Variance data saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save variance data')
        },
    })
}

export function useSaveReferRateFromRule() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: {
            validationruleuid: string
            referreddependencydataruleuid: string | null
            rulecategory?: string
        }) =>
            validationService.saveReferRateFromRule(
                params.validationruleuid,
                params.referreddependencydataruleuid,
                params.rulecategory
            ),
        onSuccess: () => {
            toast.success('Refer rate saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save refer rate')
        },
    })
}

/**
 * Hook to update rule details (code, keyword, comparer, etc.)
 */
export function useUpdateRuleDetails() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (
            params: Parameters<typeof validationService.updateRuleDetails>[0]
        ) => validationService.updateRuleDetails(params),
        onSuccess: () => {
            toast.success('Rule updated successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to update rule')
        },
    })
}

/**
 * Hook to save validation rate table data (metadata)
 */
export function useSaveValidationData() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (
            params: Parameters<typeof validationService.saveData>[0]
        ) => validationService.saveData(params),
        onSuccess: () => {
            toast.success('Rate table saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save rate table')
        },
    })
}

/**
 * Hook to save template validation rules (bulk add from recommended rules)
 */
export function useSaveTemplateValidationRule() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: ISaveTemplateRulesParams) =>
            validationService.saveTemplateRule(params),
        onSuccess: () => {
            toast.success('Rules added successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to add selected rules')
        },
    })
}

/**
 * Hook to save a new custom validation rule (Initiate Setup flow)
 * Returns the created rule(s) on success
 */
export function useSaveNewCustomRule() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (rules: ISaveNewCustomRuleItem[]) =>
            validationService.saveNewCustomRule(rules),
        onSuccess: () => {
            toast.success('Validation rule created successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to create validation rule')
        },
    })
}

/**
 * Hook to save rule setup details (validvalue, conditions, interval)
 */
export function useSaveRuleSetupDetails() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            validationruleuid,
            details,
            rulecategory,
        }: {
            validationruleuid: string
            details: {
                dependency: boolean
                hasadditionalconditions: boolean
                additionalcondition: string | null
                validvalue: string | null
                maxvalidvalue: string | null
                hasintervalcondition: boolean
                intervalvalue: string | null
            }
            rulecategory?: string
        }) =>
            validationService.saveRuleSetupDetails(
                validationruleuid,
                details,
                rulecategory
            ),
        onSuccess: () => {
            toast.success('Rule details saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save rule details')
        },
    })
}

/**
 * Hook to save error tab details (applicability, dates, versions, error fields)
 */
export function useSaveRuleErrorDetails() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            validationruleuid,
            details,
            rulecategory,
        }: {
            validationruleuid: string
            details: {
                fromversionid: string | null
                toversionid: string | null
                fromeffectivedate: string | null
                toeffectivedate: string | null
                ruleapplicabilitycheck: string | null
                customerrormessage: string | null
                countrycode: string | null
                statecode: string | null
                customerrorcode: string | null
                addlresponsekeys: string | null
                onerror: string | null
                fkvalidationruletypeuid: string | null
            }
            rulecategory?: string
        }) =>
            validationService.saveRuleErrorDetails(
                validationruleuid,
                details,
                rulecategory
            ),
        onSuccess: () => {
            toast.success('Rule error details saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save rule error details')
        },
    })
}

/**
 * Hook to save custom rule with interim rules (Custom Expressions)
 */
export function useSaveCustomInterimRules() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            validationruleuid,
            customrule,
            interimRules,
        }: {
            validationruleuid: string
            customrule: string
            interimRules: IInterimRuleRow[]
        }) =>
            validationService.saveCustomInterimRules(
                validationruleuid,
                customrule,
                interimRules
            ),
        onSuccess: () => {
            toast.success('Custom expressions saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save custom expressions')
        },
    })
}

/**
 * Hook to save a new validation rule type (group)
 */
export function useSaveValidationRuleType() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: ISaveValidationRuleTypeParams) =>
            validationService.saveValidationRuleType(params),
        onSuccess: () => {
            toast.success('Rule group created successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: (error: unknown) => {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Failed to create rule group'
            toast.error(message)
        },
    })
}

/**
 * Hook to delete a validation rule
 */
export function useDeleteValidationRule() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            validationruleuid,
            version,
            rulecategory,
        }: {
            productId: number | string | null
            validationruleuid: string
            version?: number
            rulecategory?: string
        }) =>
            validationService.delete(
                productId as number,
                validationruleuid,
                version,
                rulecategory
            ),
        onSuccess: () => {
            toast.success('Validation rule deleted successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to delete validation rule')
        },
    })
}

/**
 * Hook to save validation dependencies
 */
export function useSaveValidationDependencies() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            ruleId,
            dependencies,
            version,
        }: {
            productId: number | string | null
            ruleId: number
            dependencies: ValidationDependency[]
            version?: number
        }) =>
            validationService.saveDependencies(
                productId as number,
                ruleId,
                dependencies,
                version
            ),
        onSuccess: () => {
            toast.success('Validation dependencies saved successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to save validation dependencies')
        },
    })
}

/**
 * Hook to upload validation data
 */
export function useUploadValidationData() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            productId,
            fileBase64,
            fileName,
        }: {
            productId: number | string | null
            fileBase64: string
            fileName: string
        }) =>
            validationService.uploadData(
                productId as number,
                fileBase64,
                fileName
            ),
        onSuccess: () => {
            toast.success('Validation data uploaded successfully')
            queryClient.invalidateQueries({
                queryKey: validationQueryKeys.all,
            })
        },
        onError: () => {
            toast.error('Failed to upload validation data')
        },
    })
}
