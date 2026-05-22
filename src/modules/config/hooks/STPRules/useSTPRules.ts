import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

import { stpRulesService } from '../../services/STPRules/stpRulesService'

import type { ISaveNewCustomRuleItem } from '../../types/Validations/ValidationRuleMaster.types'

// ============================================================================
// Query Keys
// ============================================================================

export const stpRulesQueryKeys = {
    all: ['config', 'stpRules'] as const,
    rules: (lob: string) => [...stpRulesQueryKeys.all, 'rules', lob] as const,
    ruleGroups: (lob: string) =>
        [...stpRulesQueryKeys.all, 'ruleGroups', lob] as const,
    ruleSets: (lob: string) =>
        [...stpRulesQueryKeys.all, 'ruleSets', lob] as const,
    masters: ['config', 'stpRules', 'masters'] as const,
    ruleDetail: (uid: string) =>
        [...stpRulesQueryKeys.all, 'ruleDetail', uid] as const,
}

// ============================================================================
// Query Hooks
// ============================================================================

export function useSTPRulesConfig(lob: string, enabled = true) {
    return useQuery({
        queryKey: stpRulesQueryKeys.rules(lob),
        queryFn: () => stpRulesService.getSTPRules(lob),
        enabled: enabled && !!lob,
        staleTime: 5 * 60 * 1000,
    })
}

export function useSTPRuleGroups(lob: string, enabled = true) {
    return useQuery({
        queryKey: stpRulesQueryKeys.ruleGroups(lob),
        queryFn: () => stpRulesService.getSTPRuleGroups(lob),
        enabled: enabled && !!lob,
        staleTime: 5 * 60 * 1000,
    })
}

export function useSTPRuleSets(lob: string, enabled = true) {
    return useQuery({
        queryKey: stpRulesQueryKeys.ruleSets(lob),
        queryFn: () => stpRulesService.getSTPRuleSets(lob),
        enabled: enabled && !!lob,
        staleTime: 5 * 60 * 1000,
    })
}

export function useSTPRuleDetailQuery(
    validationruleuid: string | undefined,
    enabled = true
) {
    return useQuery({
        queryKey: stpRulesQueryKeys.ruleDetail(validationruleuid || ''),
        queryFn: () => stpRulesService.getSTPRuleDetail(validationruleuid!),
        enabled: enabled && !!validationruleuid,
        staleTime: 0,
    })
}

export { useConfigFieldMasters as useSTPRuleMasters } from '../useConfigFieldMasters'

// ============================================================================
// Mutation Hooks
// ============================================================================

export function useSaveNewSTPRule(lob: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (rules: ISaveNewCustomRuleItem[]) =>
            stpRulesService.saveNewSTPRule(rules),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: stpRulesQueryKeys.rules(lob),
            })
        },
    })
}

export function useDeleteSTPRule(lob: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({
            validationruleuid,
            rulecategory,
        }: {
            validationruleuid: string
            rulecategory?: string
        }) => stpRulesService.deleteSTPRule(validationruleuid, rulecategory),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: stpRulesQueryKeys.rules(lob),
            })
        },
    })
}

export function useDeleteSTPRuleSet() {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (validationrulesetuid: string) =>
            stpRulesService.deleteSTPRuleSet(validationrulesetuid),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: stpRulesQueryKeys.all,
            })
        },
    })
}

export function useSaveSTPRuleSequence(lob: string) {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (rules: { validationruleuid: string; ruleseq: number }[]) =>
            stpRulesService.saveSTPRuleSequence(rules),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: stpRulesQueryKeys.rules(lob),
            })
        },
    })
}
