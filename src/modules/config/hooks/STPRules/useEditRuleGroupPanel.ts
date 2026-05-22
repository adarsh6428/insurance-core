import { useCallback, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import {
    stpRuleGroupSchema,
    type STPRuleGroupFormData,
    STP_RULE_GROUP_DEFAULTS,
} from '../../schemas/stpRuleGroup.schema'
import { stpRulesService } from '../../services/STPRules/stpRulesService'
import type { ISTPRuleGroup } from '../../types/STPRules/stpRuleDetail.types'

import { useRuleGroupMasters } from './useAddRuleGroupPanel'
import { stpRulesQueryKeys } from './useSTPRules'

export function useEditRuleGroupPanel(
    isOpen: boolean,
    onClose: () => void,
    group: ISTPRuleGroup | null,
    lob: string
) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { failTypeOptions, onErrorOptions } = useRuleGroupMasters()

    // ============ FORM ============
    const form = useForm<STPRuleGroupFormData>({
        resolver: zodResolver(stpRuleGroupSchema),
        defaultValues: STP_RULE_GROUP_DEFAULTS,
    })

    // ============ RESET ON OPEN ============
    useEffect(() => {
        if (isOpen && group) {
            form.reset({
                groupName: group.validationgroupcode || '',
                description: group.validationgroupdescription || '',
                failType: group.scenariofailtype || '',
                onError: group.onerror || '',
            })
        }
    }, [isOpen, group, form])

    // ============ MUTATION ============
    const updateGroupMutation = useMutation({
        mutationFn: (data: STPRuleGroupFormData) =>
            stpRulesService.updateSTPRuleGroup({
                validationgroupuid: group?.validationgroupuid ?? '',
                validationgroupcode: data.groupName,
                validationgroupdescription: data.description,
                lob,
                metadata: {
                    scenariofailtype: data.failType,
                    onerror: data.onError,
                },
            }),
    })

    // ============ HANDLERS ============
    const handleSave = useCallback(async () => {
        const isValid = await form.trigger()
        if (!isValid) return

        try {
            const data = form.getValues()
            await updateGroupMutation.mutateAsync(data)

            toast.success(
                t(
                    'config.stp.toast.ruleGroupUpdated',
                    'Rule group updated successfully'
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
                    : 'Failed to update rule group'
            toast.error(message)
        }
    }, [form, updateGroupMutation, queryClient, onClose])

    const handleClose = useCallback(() => {
        form.reset()
        onClose()
    }, [form, onClose])

    return {
        form,
        failTypeOptions,
        onErrorOptions,
        handleSave,
        handleClose,
        isSaving: updateGroupMutation.isPending,
    }
}
