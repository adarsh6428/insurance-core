import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

import { useSaveValidationRuleType } from './useValidationRules'

const addRuleGroupSchema = z.object({
    ruleTypeName: z
        .string()
        .min(1, 'Rule type is required')
        .max(100, 'Rule type must be 100 characters or less'),
    description: z
        .string()
        .min(1, 'Description is required')
        .max(100, 'Description must be 500 characters or less'),
    checkforruleset: z.boolean(),
})

export type AddRuleGroupFormData = z.infer<typeof addRuleGroupSchema>

export function useAddRuleGroupForm(isOpen: boolean, onClose: () => void) {
    const form = useForm<AddRuleGroupFormData>({
        resolver: zodResolver(addRuleGroupSchema),
        defaultValues: {
            ruleTypeName: '',
            description: '',
            checkforruleset: false,
        },
    })

    const saveRuleTypeMutation = useSaveValidationRuleType()
    const mutationRef = useRef(saveRuleTypeMutation)
    mutationRef.current = saveRuleTypeMutation

    useEffect(() => {
        if (isOpen) {
            form.reset({
                ruleTypeName: '',
                description: '',
                checkforruleset: false,
            })
        }
    }, [isOpen, form.reset]) // eslint-disable-line react-hooks/exhaustive-deps

    const handleClose = useCallback(() => {
        form.reset()
        onClose()
    }, [form, onClose])

    const onSubmit = useCallback(
        async (data: AddRuleGroupFormData) => {
            if (mutationRef.current.isPending) return
            await mutationRef.current.mutateAsync({
                validationruletypename: data.ruleTypeName,
                description: data.description,
                checkforruleset: data.checkforruleset,
            })
            handleClose()
        },
        [handleClose]
    )

    const handleSubmit = useMemo(
        () => form.handleSubmit(onSubmit),
        [form, onSubmit]
    )

    return {
        form,
        handleClose,
        handleSubmit,
        isSaving: saveRuleTypeMutation.isPending,
    }
}
