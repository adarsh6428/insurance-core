import { useCallback, useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import { stpRulesService } from '../../services/STPRules/stpRulesService'
import type { ISTPRuleGroup } from '../../types/STPRules/stpRuleDetail.types'

import { stpRulesQueryKeys } from './useSTPRules'

export function useAddRulesToGroupPanel(
    isOpen: boolean,
    onClose: () => void,
    group: ISTPRuleGroup | null
) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [selectedRuleUids, setSelectedRuleUids] = useState<string[]>([])

    // Pre-select existing rules when panel opens
    useEffect(() => {
        if (isOpen && group) {
            setSelectedRuleUids(group.rules.map((r) => r.validationruleuid))
        }
    }, [isOpen, group])

    const mapRulesMutation = useMutation({
        mutationFn: (params: { groupUid: string | null; ruleUids: string[] }) =>
            stpRulesService.saveRuleGroupMapping(
                params.groupUid,
                params.ruleUids
            ),
    })

    const handleToggleRule = useCallback((ruleUid: string) => {
        setSelectedRuleUids((prev) =>
            prev.includes(ruleUid)
                ? prev.filter((id) => id !== ruleUid)
                : [...prev, ruleUid]
        )
    }, [])

    const handleSelectAllRules = useCallback((ruleUids: string[]) => {
        setSelectedRuleUids(ruleUids)
    }, [])

    const handleSave = useCallback(async () => {
        if (mapRulesMutation.isPending) return

        try {
            await mapRulesMutation.mutateAsync({
                groupUid: group?.validationgroupuid ?? null,
                ruleUids: selectedRuleUids,
            })

            toast.success(
                t(
                    'config.stp.toast.rulesMappedToGroup',
                    'Rules mapped to group successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: stpRulesQueryKeys.all,
            })
            onClose()
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Failed to save rule group mapping'
            toast.error(message)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [group, selectedRuleUids, queryClient, onClose])

    return {
        selectedRuleUids,
        handleToggleRule,
        handleSelectAllRules,
        handleSave,
        handleClose: onClose,
        isSaving: mapRulesMutation.isPending,
    }
}
