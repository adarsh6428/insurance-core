import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'

import {
    stpRuleGroupSchema,
    type STPRuleGroupFormData,
    STP_RULE_GROUP_DEFAULTS,
} from '../../schemas/stpRuleGroup.schema'
import { stpRulesService } from '../../services/STPRules/stpRulesService'

import { stpRulesQueryKeys } from './useSTPRules'

const STEPS = [
    { id: 'basic-details', label: 'Basic Details' },
    { id: 'add-rules', label: 'Add Rules' },
] as const

export function useRuleGroupMasters() {
    const { data: masters = [] } = useQuery({
        queryKey: [...stpRulesQueryKeys.all, 'ruleGroupMasters'] as const,
        queryFn: () => stpRulesService.getRuleGroupMasters(),
        staleTime: 60 * 60 * 1000,
    })

    return useMemo(() => {
        const toOptions = (keyword: string) =>
            masters
                .filter((item) => item.keyword === keyword)
                .map((item) => ({
                    value: item.keywordvalue,
                    label: item.keyworddisplay,
                }))

        return {
            failTypeOptions: toOptions('RULEGROUPFAILTYPE'),
            onErrorOptions: toOptions('RULEVALIDATIONSTATUS'),
        }
    }, [masters])
}

export function useAddRuleGroupPanel(
    isOpen: boolean,
    onClose: () => void,
    lob: string
) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { failTypeOptions, onErrorOptions } = useRuleGroupMasters()

    // ============ STEP STATE ============
    const [currentStep, setCurrentStep] = useState<string>('basic-details')
    const [visitedSteps, setVisitedSteps] = useState<string[]>([
        'basic-details',
    ])
    const [selectedRuleUids, setSelectedRuleUids] = useState<string[]>([])
    const [createdGroupUid, setCreatedGroupUid] = useState<string | null>(null)

    // ============ FORM ============
    const form = useForm<STPRuleGroupFormData>({
        resolver: zodResolver(stpRuleGroupSchema),
        defaultValues: STP_RULE_GROUP_DEFAULTS,
    })

    // ============ RESET ON OPEN ============
    useEffect(() => {
        if (isOpen) {
            form.reset(STP_RULE_GROUP_DEFAULTS)
            setCurrentStep('basic-details')
            setVisitedSteps(['basic-details'])
            setSelectedRuleUids([])
            setCreatedGroupUid(null)
        }
    }, [isOpen, form])

    // ============ MUTATIONS ============
    const createGroupMutation = useMutation({
        mutationFn: (data: STPRuleGroupFormData) =>
            stpRulesService.createSTPRuleGroup({
                validationgroupcode: data.groupName,
                validationgroupdescription: data.description,
                lob,
                metadata: {
                    scenariofailtype: data.failType,
                    onerror: data.onError,
                },
            }),
        onError: (error: unknown) => {
            const message =
                error instanceof Error
                    ? error.message
                    : 'Failed to create rule group'
            toast.error(message)
        },
    })

    const mapRulesMutation = useMutation({
        mutationFn: (params: { groupUid: string | null; ruleUids: string[] }) =>
            stpRulesService.saveRuleGroupMapping(
                params.groupUid,
                params.ruleUids
            ),
    })

    // ============ STEPS CONFIG ============
    const steps = useMemo(
        () =>
            STEPS.map((s) => ({
                ...s,
                isComplete:
                    s.id === 'basic-details'
                        ? currentStep === 'add-rules'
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
                const result = (await createGroupMutation.mutateAsync(data)) as
                    | Record<string, unknown>
                    | undefined
                // Extract created group UID from Item1.datatableresponse
                const item1 = (result as Record<string, unknown>)?.Item1 as
                    | {
                          datatableresponse?: Array<Record<string, unknown>>
                      }
                    | undefined
                const uid = item1?.datatableresponse?.[0]
                    ?.validationgroupuid as string | undefined

                if (uid) {
                    setCreatedGroupUid(uid)
                }

                toast.success(
                    t(
                        'config.stp.toast.ruleGroupCreated',
                        'Rule group created successfully'
                    )
                )
                setVisitedSteps((prev) =>
                    prev.includes('add-rules') ? prev : [...prev, 'add-rules']
                )
                setCurrentStep('add-rules')
            } catch {
                // Error toast is handled by mutation's onError
            }
        }
    }, [currentStep, form, createGroupMutation])

    const handleStepClick = useCallback(
        (stepId: string) => {
            if (visitedSteps.includes(stepId)) {
                setCurrentStep(stepId)
            }
        },
        [visitedSteps]
    )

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
        try {
            await mapRulesMutation.mutateAsync({
                groupUid: createdGroupUid,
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
    }, [
        createdGroupUid,
        selectedRuleUids,
        mapRulesMutation,
        queryClient,
        onClose,
    ])

    const handleClose = useCallback(() => {
        form.reset()
        onClose()
    }, [form, onClose])

    const isSaving = createGroupMutation.isPending || mapRulesMutation.isPending

    return {
        // Step
        steps,
        currentStep,
        visitedSteps,
        handleNextStep,
        handleStepClick,

        // Form
        form,

        // Dropdowns
        failTypeOptions,
        onErrorOptions,

        // Rule selection (step 2)
        selectedRuleUids,
        handleToggleRule,
        handleSelectAllRules,

        // Actions
        handleSave,
        handleClose,
        isSaving,
    }
}
