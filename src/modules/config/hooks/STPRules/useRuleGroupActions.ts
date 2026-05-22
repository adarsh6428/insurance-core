import { useState, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import { stpRulesService } from '../../services/STPRules/stpRulesService'
import type { ISTPRuleGroup } from '../../types/STPRules/stpRuleDetail.types'

import { stpRulesQueryKeys } from './useSTPRules'

/**
 * Hook for managing rule group actions (add rule to group, edit group, delete group).
 */
export function useRuleGroupActions() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [editingGroup, setEditingGroup] = useState<ISTPRuleGroup | null>(null)
    const [deletingGroup, setDeletingGroup] = useState<ISTPRuleGroup | null>(
        null
    )
    const [addRuleGroup, setAddRuleGroup] = useState<ISTPRuleGroup | null>(null)

    const deleteGroupMutation = useMutation({
        mutationFn: (uid: string) => stpRulesService.deleteSTPRuleGroup(uid),
    })

    const handleAddGroupRule = useCallback((group: ISTPRuleGroup) => {
        setAddRuleGroup(group)
    }, [])

    const handleEditGroup = useCallback((group: ISTPRuleGroup) => {
        setEditingGroup(group)
    }, [])

    const handleDeleteGroup = useCallback((group: ISTPRuleGroup) => {
        setDeletingGroup(group)
    }, [])

    const handleConfirmDeleteGroup = useCallback(async () => {
        if (!deletingGroup || deleteGroupMutation.isPending) return

        try {
            await deleteGroupMutation.mutateAsync(
                deletingGroup.validationgroupuid
            )
            toast.success(
                t(
                    'config.stp.toast.ruleGroupDeleted',
                    'Rule group deleted successfully'
                )
            )
            queryClient.invalidateQueries({
                queryKey: stpRulesQueryKeys.all,
            })
            setDeletingGroup(null)
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Failed to delete rule group'
            toast.error(message)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deletingGroup, queryClient])

    const handleCloseAddGroupRule = useCallback(() => {
        setAddRuleGroup(null)
    }, [])

    const handleCloseEditGroup = useCallback(() => {
        setEditingGroup(null)
    }, [])

    const handleCloseDeleteGroup = useCallback(() => {
        setDeletingGroup(null)
    }, [])

    return {
        editingGroup,
        deletingGroup,
        isDeletingGroup: deleteGroupMutation.isPending,
        addRuleGroup,
        handleAddGroupRule,
        handleEditGroup,
        handleDeleteGroup,
        handleConfirmDeleteGroup,
        handleCloseAddGroupRule,
        handleCloseEditGroup,
        handleCloseDeleteGroup,
    }
}
