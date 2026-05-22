import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import {
    stpRuleSetSchema,
    type STPRuleSetFormData,
    STP_RULE_SET_DEFAULTS,
} from '../../schemas/stpRuleSet.schema'
import { stpRulesService } from '../../services/STPRules/stpRulesService'
import type { ISTPRuleSet } from '../../types/STPRules/stpRuleDetail.types'

import { stpRulesQueryKeys } from './useSTPRules'

const STEPS = [
    { id: 'basic-details', label: 'Basic Details' },
    { id: 'add-groups', label: 'Add Groups' },
] as const

export function useRuleSetMasters(lob: string) {
    const { data: masters = [] } = useQuery({
        queryKey: [...stpRulesQueryKeys.all, 'ruleSetMasters'] as const,
        queryFn: () => stpRulesService.getRuleSetMasters(),
        staleTime: 60 * 60 * 1000,
    })

    return useMemo(() => {
        const subLobOptions = masters
            .filter((item) => {
                if (item.keyword !== 'SUBLOB') return false
                if (!lob) return true
                try {
                    const meta = JSON.parse(item.metadata || '{}')
                    return meta.lob === lob
                } catch {
                    return true
                }
            })
            .map((item) => ({
                value: item.keywordvalue,
                label: item.keyworddisplay,
            }))

        return {
            subLobOptions,
            ruleSetTypeOptions: [] as { value: string; label: string }[],
        }
    }, [masters, lob])
}

export function useAddRuleSetPanel(
    isOpen: boolean,
    onClose: () => void,
    lob: string,
    editingRuleSet?: ISTPRuleSet | null,
    mode: 'add' | 'edit' | 'add-group' = 'add'
) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { subLobOptions, ruleSetTypeOptions } = useRuleSetMasters(lob)

    // ============ STEP STATE ============
    const [currentStep, setCurrentStep] = useState<string>('basic-details')
    const [visitedSteps, setVisitedSteps] = useState<string[]>([
        'basic-details',
    ])
    const [selectedGroupUids, setSelectedGroupUids] = useState<string[]>([])
    const [createdSetUid, setCreatedSetUid] = useState<string | null>(null)

    // ============ FORM ============
    const form = useForm<STPRuleSetFormData>({
        resolver: zodResolver(stpRuleSetSchema),
        defaultValues: STP_RULE_SET_DEFAULTS,
    })

    // ============ RESET ON OPEN ============
    useEffect(() => {
        if (!isOpen) return

        if (mode === 'add-group' && editingRuleSet) {
            // Add Group mode: show only step 2, pre-select existing groups
            setCreatedSetUid(editingRuleSet.validationrulesetuid)
            setSelectedGroupUids(
                editingRuleSet.validationgroup?.map(
                    (g) => g.validationgroupuid
                ) || []
            )
            setCurrentStep('add-groups')
            setVisitedSteps(['add-groups'])
        } else if (mode === 'edit' && editingRuleSet) {
            // Edit mode: show only step 1 (basic details), pre-fill form
            form.reset({
                setName: editingRuleSet.rulesetcode || '',
                description: editingRuleSet.description || '',
                subLob: editingRuleSet.sublob
                    ? editingRuleSet.sublob
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean)
                    : [],
                ruleSetType: '',
            })
            setCreatedSetUid(editingRuleSet.validationrulesetuid)
            setCurrentStep('basic-details')
            setVisitedSteps(['basic-details'])
        } else {
            // Add mode: clean slate, both steps
            form.reset(STP_RULE_SET_DEFAULTS)
            setCurrentStep('basic-details')
            setVisitedSteps(['basic-details'])
            setSelectedGroupUids([])
            setCreatedSetUid(null)
        }
    }, [isOpen, editingRuleSet, mode, form])

    // ============ MUTATIONS ============
    const createSetMutation = useMutation({
        mutationFn: (data: STPRuleSetFormData) =>
            stpRulesService.createSTPRuleSet({
                rulesetcode: data.setName,
                description: data.description,
                lob,
                sublob: data.subLob.length > 0 ? data.subLob.join(',') : null,
                rulesettype: data.ruleSetType || null,
            }),
        onError: (error: unknown) => {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Failed to create rule set'
            toast.error(message)
        },
    })

    const updateSetMutation = useMutation({
        mutationFn: (data: STPRuleSetFormData) =>
            stpRulesService.updateSTPRuleSet({
                validationrulesetuid:
                    editingRuleSet?.validationrulesetuid ?? '',
                rulesetcode: data.setName,
                description: data.description,
                lob,
                sublob: data.subLob.length > 0 ? data.subLob.join(',') : null,
                rulesettype: data.ruleSetType || null,
            }),
        onError: (error: unknown) => {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Failed to update rule set'
            toast.error(message)
        },
    })

    const mapGroupsMutation = useMutation({
        mutationFn: (params: { setUid: string | null; groupUids: string[] }) =>
            stpRulesService.saveRuleSetGroupMapping(
                params.setUid,
                params.groupUids
            ),
    })

    // ============ STEPS CONFIG ============
    const steps = useMemo(
        () =>
            STEPS.map((s) => ({
                ...s,
                isComplete:
                    s.id === 'basic-details'
                        ? currentStep === 'add-groups'
                        : false,
            })),
        [currentStep]
    )

    // ============ HANDLERS ============
    const handleNextStep = useCallback(async () => {
        if (currentStep === 'basic-details') {
            const isValid = await form.trigger()
            if (!isValid) return

            try {
                const data = form.getValues()

                if (mode === 'edit') {
                    await updateSetMutation.mutateAsync(data)
                    toast.success(
                        t(
                            'config.stp.toast.ruleSetUpdated',
                            'Rule set updated successfully'
                        )
                    )
                    queryClient.invalidateQueries({
                        queryKey: stpRulesQueryKeys.all,
                    })
                    onClose()
                    return
                }

                const result = (await createSetMutation.mutateAsync(data)) as
                    | Record<string, unknown>
                    | undefined
                const item1 = (result as Record<string, unknown>)?.Item1 as
                    | {
                          datatableresponse?: Array<Record<string, unknown>>
                      }
                    | undefined
                const uid = item1?.datatableresponse?.[0]
                    ?.validationrulesetuid as string | undefined

                if (uid) {
                    setCreatedSetUid(uid)
                }

                toast.success(
                    t(
                        'config.stp.toast.ruleSetCreated',
                        'Rule set created successfully'
                    )
                )
                setVisitedSteps((prev) =>
                    prev.includes('add-groups') ? prev : [...prev, 'add-groups']
                )
                setCurrentStep('add-groups')
            } catch {
                // Error toast is handled by mutation's onError
            }
        }
    }, [
        currentStep,
        form,
        mode,
        createSetMutation,
        updateSetMutation,
        queryClient,
        onClose,
    ])

    const handleStepClick = useCallback(
        (stepId: string) => {
            if (visitedSteps.includes(stepId)) {
                setCurrentStep(stepId)
            }
        },
        [visitedSteps]
    )

    const handleToggleGroup = useCallback((groupUid: string) => {
        setSelectedGroupUids((prev) =>
            prev.includes(groupUid)
                ? prev.filter((id) => id !== groupUid)
                : [...prev, groupUid]
        )
    }, [])

    const handleSelectAllGroups = useCallback((groupUids: string[]) => {
        setSelectedGroupUids(groupUids)
    }, [])

    const handleSave = useCallback(async () => {
        try {
            await mapGroupsMutation.mutateAsync({
                setUid: createdSetUid,
                groupUids: selectedGroupUids,
            })

            toast.success(
                t(
                    'config.stp.toast.groupsMappedToSet',
                    'Groups mapped to rule set successfully'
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
                    : 'Failed to save rule set group mapping'
            toast.error(message)
        }
    }, [
        createdSetUid,
        selectedGroupUids,
        mapGroupsMutation,
        queryClient,
        onClose,
    ])

    const handleClose = useCallback(() => {
        form.reset()
        onClose()
    }, [form, onClose])

    const isSaving =
        createSetMutation.isPending ||
        updateSetMutation.isPending ||
        mapGroupsMutation.isPending

    return {
        // Mode
        mode,

        // Step
        steps,
        currentStep,
        visitedSteps,
        handleNextStep,
        handleStepClick,

        // Form
        form,

        // Dropdowns
        subLobOptions,
        ruleSetTypeOptions,

        // Group selection (step 2)
        selectedGroupUids,
        handleToggleGroup,
        handleSelectAllGroups,

        // Actions
        handleSave,
        handleClose,
        isSaving,
    }
}
