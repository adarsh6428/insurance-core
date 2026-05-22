/**
 * AddProgramModal - Multi-step modal for adding Reinsurance Programs
 * Migrated to React Hook Form + Zod (Phase 4B)
 *
 * Steps:
 * 1. Basic Info - Program details
 * 2. Cession Config - Configure treaty types and cession
 * 3. Review - Confirm and submit
 */
import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, FolderKanban, Save } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import {
    programFormSchema,
    BASIC_INFO_FIELDS,
} from '../../schemas/program.schema'
import {
    initialProgramFormData,
    WIZARD_STEPS,
    type CessionConfigTreatyType,
    type ProgramFormData,
    type WizardStep,
} from '../../types'
import { BasicInfoStep } from './BasicInfoStep'
import { CessionConfigStep } from './CessionConfigStep'
import { ReviewStep } from './ReviewStep'
import { StepIndicator } from './StepIndicator'

// Utility function to ensure all treaty sequences are correctly numbered globally
const normalizeSequences = (
    treatyTypes: CessionConfigTreatyType[]
): CessionConfigTreatyType[] => {
    let globalSequence = 1

    return treatyTypes.map((tt) => {
        // Sort treaties within each treaty type by their current sequence
        const sortedTreaties = [...tt.selectedTreaties].sort(
            (a, b) => (a.sequence || 0) - (b.sequence || 0)
        )

        return {
            ...tt,
            selectedTreaties: sortedTreaties.map((t) => ({
                ...t,
                sequence: globalSequence++,
            })),
        }
    })
}

export interface DeletedItems {
    cedingTypeMaps: string[] // riprogramcedingtypemapid
    treatyMaps: string[] // riprogramtreatymapid
    commissionOverrides: string[] // programricommissionoverrideid
    commissionSetups: string[] // programricommissionsetupid
    nonProportionalTreaties: string[] // riprogramnonproportionaltreatyid
}

interface AddProgramModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (
        data: ProgramFormData,
        programId?: string,
        deletedItems?: DeletedItems
    ) => Promise<void>
    initialData?: ProgramFormData | null
    isEditMode?: boolean
    programId?: string
}

export function AddProgramModal({
    isOpen,
    onClose,
    onSave,
    initialData,
    isEditMode = false,
    programId,
}: AddProgramModalProps) {
    const { t } = useTranslation()

    // Wizard state
    const [currentStep, setCurrentStep] = useState(0)
    const [steps, setSteps] = useState<WizardStep[]>(
        WIZARD_STEPS.map((s) => ({ ...s }))
    )
    const [isSaving, setIsSaving] = useState(false)
    const [deletedItems, setDeletedItems] = useState<DeletedItems>({
        cedingTypeMaps: [],
        treatyMaps: [],
        commissionOverrides: [],
        commissionSetups: [],
        nonProportionalTreaties: [],
    })

    // RHF form
    const form = useForm<ProgramFormData>({
        resolver: zodResolver(programFormSchema),
        defaultValues: initialData || initialProgramFormData,
        mode: 'onSubmit',
    })

    // Track previous cession config for deletion tracking
    const prevCessionConfigRef = useRef<CessionConfigTreatyType[]>([])

    // Reset wizard when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            setCurrentStep(0)
            setSteps(
                WIZARD_STEPS.map((s) => ({
                    ...s,
                    isComplete: isEditMode ? true : s.isComplete,
                }))
            )
            form.reset(initialData || initialProgramFormData)
            prevCessionConfigRef.current = (
                initialData || initialProgramFormData
            ).cessionConfig.selectedTreatyTypes
            setDeletedItems({
                cedingTypeMaps: [],
                treatyMaps: [],
                commissionOverrides: [],
                commissionSetups: [],
                nonProportionalTreaties: [],
            })
        }
    }, [isOpen, initialData, isEditMode, form])

    // Track cession config deletions in edit mode
    const trackCessionDeletions = useCallback(
        (newTreatyTypes: CessionConfigTreatyType[]) => {
            if (!isEditMode) return

            const oldTreatyTypes = prevCessionConfigRef.current
            const deletedCedingTypeMaps: string[] = []
            const deletedCommOverrides: string[] = []
            const deletedCommSetups: string[] = []

            const isRealId = (id: string | undefined) =>
                id &&
                typeof id === 'string' &&
                !id.startsWith('temp-') &&
                id !== '00000000-0000-0000-0000-000000000000'

            oldTreatyTypes.forEach((oldTT) => {
                const newTT = newTreatyTypes.find(
                    (ntt) => ntt.treatytypecode === oldTT.treatytypecode
                )
                if (!newTT) {
                    // Entire treaty type deleted
                    oldTT.selectedTreaties.forEach((treaty) => {
                        if (isRealId(treaty.id))
                            deletedCedingTypeMaps.push(treaty.id)
                        ;(treaty.commissionOverrides || []).forEach((co) => {
                            if (isRealId(co.id))
                                deletedCommOverrides.push(co.id)
                            ;(co.commissionSetups || []).forEach((setup) => {
                                if (isRealId(setup.id))
                                    deletedCommSetups.push(setup.id)
                            })
                        })
                    })
                } else {
                    oldTT.selectedTreaties.forEach((oldTreaty) => {
                        const newTreaty = newTT.selectedTreaties.find(
                            (nt) => nt.id === oldTreaty.id
                        )
                        if (isRealId(oldTreaty.id) && !newTreaty) {
                            deletedCedingTypeMaps.push(oldTreaty.id)
                            ;(oldTreaty.commissionOverrides || []).forEach(
                                (co) => {
                                    if (isRealId(co.id))
                                        deletedCommOverrides.push(co.id)
                                    ;(co.commissionSetups || []).forEach(
                                        (setup) => {
                                            if (isRealId(setup.id))
                                                deletedCommSetups.push(setup.id)
                                        }
                                    )
                                }
                            )
                        } else if (newTreaty) {
                            ;(oldTreaty.commissionOverrides || []).forEach(
                                (oldCO) => {
                                    const newCO = (
                                        newTreaty.commissionOverrides || []
                                    ).find((nco) => nco.id === oldCO.id)
                                    if (isRealId(oldCO.id) && !newCO) {
                                        deletedCommOverrides.push(oldCO.id)
                                        ;(oldCO.commissionSetups || []).forEach(
                                            (setup) => {
                                                if (isRealId(setup.id))
                                                    deletedCommSetups.push(
                                                        setup.id
                                                    )
                                            }
                                        )
                                    } else if (newCO) {
                                        ;(oldCO.commissionSetups || []).forEach(
                                            (oldSetup) => {
                                                if (
                                                    isRealId(oldSetup.id) &&
                                                    !(
                                                        newCO.commissionSetups ||
                                                        []
                                                    ).some(
                                                        (ns) =>
                                                            ns.id ===
                                                            oldSetup.id
                                                    )
                                                ) {
                                                    deletedCommSetups.push(
                                                        oldSetup.id
                                                    )
                                                }
                                            }
                                        )
                                    }
                                }
                            )
                        }
                    })
                }
            })

            if (
                deletedCedingTypeMaps.length > 0 ||
                deletedCommOverrides.length > 0 ||
                deletedCommSetups.length > 0
            ) {
                setDeletedItems((prev) => ({
                    ...prev,
                    cedingTypeMaps: [
                        ...new Set([
                            ...prev.cedingTypeMaps,
                            ...deletedCedingTypeMaps,
                        ]),
                    ],
                    commissionOverrides: [
                        ...new Set([
                            ...prev.commissionOverrides,
                            ...deletedCommOverrides,
                        ]),
                    ],
                    commissionSetups: [
                        ...new Set([
                            ...prev.commissionSetups,
                            ...deletedCommSetups,
                        ]),
                    ],
                }))
            }

            // Update ref for next comparison
            prevCessionConfigRef.current = newTreatyTypes
        },
        [isEditMode]
    )

    // Step validation using RHF trigger
    const validateStep = useCallback(
        async (stepIndex: number): Promise<boolean> => {
            switch (stepIndex) {
                case 0: {
                    const result = await form.trigger(
                        BASIC_INFO_FIELDS as unknown as (keyof ProgramFormData)[]
                    )
                    return result
                }
                case 1: {
                    const cessionConfig = form.getValues('cessionConfig')
                    if (cessionConfig.selectedTreatyTypes.length === 0) {
                        form.setError(
                            'cessionConfig.selectedTreatyTypes' as unknown as keyof ProgramFormData,
                            {
                                type: 'manual',
                                message: t(
                                    'reinsurance.validation.atLeastOneTreatyType',
                                    'At least one treaty type must be selected'
                                ),
                            }
                        )
                        return false
                    }
                    const totalTreaties =
                        cessionConfig.selectedTreatyTypes.reduce(
                            (acc, tt) => acc + tt.selectedTreaties.length,
                            0
                        )
                    if (totalTreaties === 0) {
                        form.setError(
                            'cessionConfig.selectedTreatyTypes' as unknown as keyof ProgramFormData,
                            {
                                type: 'manual',
                                message: t(
                                    'reinsurance.validation.atLeastOneTreaty',
                                    'At least one treaty must be selected'
                                ),
                            }
                        )
                        return false
                    }
                    return true
                }
                case 2:
                    return true
                default:
                    return true
            }
        },
        [form, t]
    )

    // Handle next step
    const handleNext = useCallback(async () => {
        const isValid = await validateStep(currentStep)

        if (!isValid) {
            setSteps((prev) =>
                prev.map((step, idx) =>
                    idx === currentStep ? { ...step, hasErrors: true } : step
                )
            )
            return
        }

        // Mark current step as complete
        setSteps((prev) =>
            prev.map((step, idx) =>
                idx === currentStep
                    ? { ...step, isComplete: true, hasErrors: false }
                    : step
            )
        )
        setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1))
    }, [currentStep, steps.length, validateStep])

    // Handle previous step
    const handlePrevious = useCallback(() => {
        setCurrentStep((prev) => Math.max(prev - 1, 0))
    }, [])

    // Handle step click
    const handleStepClick = useCallback(
        (stepIndex: number) => {
            if (
                isEditMode ||
                stepIndex < currentStep ||
                steps[stepIndex].isComplete
            ) {
                setCurrentStep(stepIndex)
            }
        },
        [currentStep, steps, isEditMode]
    )

    // Handle save
    const handleSave = useCallback(async () => {
        // Validate all steps
        for (let i = 0; i <= currentStep; i++) {
            const isValid = await validateStep(i)
            if (!isValid) {
                setCurrentStep(i)
                setSteps((prev) =>
                    prev.map((step, idx) =>
                        idx === i ? { ...step, hasErrors: true } : step
                    )
                )
                return
            }
        }

        setIsSaving(true)
        try {
            const formData = form.getValues()

            // Normalize treaty sequences to match current drag-drop order
            const normalizedFormData = {
                ...formData,
                cessionConfig: {
                    ...formData.cessionConfig,
                    selectedTreatyTypes: normalizeSequences(
                        formData.cessionConfig.selectedTreatyTypes
                    ),
                },
            }

            console.log(
                '[AddProgramModal] Saving normalized formData:',
                JSON.stringify(normalizedFormData, null, 2)
            )
            await onSave(normalizedFormData, programId, deletedItems)
            onClose()
        } catch (error) {
            console.error('Failed to save program:', error)
        } finally {
            setIsSaving(false)
        }
    }, [
        currentStep,
        form,
        validateStep,
        onSave,
        onClose,
        programId,
        deletedItems,
    ])

    // Render step content
    const renderStepContent = () => {
        switch (currentStep) {
            case 0:
                return <BasicInfoStep />
            case 1:
                return (
                    <CessionConfigStep
                        onTrackDeletions={trackCessionDeletions}
                    />
                )
            case 2:
                return <ReviewStep />
            default:
                return null
        }
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t(
                          'reinsurance.programs.editProgram',
                          'Edit Reinsurance Program'
                      )
                    : t(
                          'reinsurance.programs.addProgram',
                          'Add Reinsurance Program'
                      )
            }
            headerIcon={<FolderKanban className="w-5 h-5" />}
            size="2xl"
            position="right"
            contentClassName="overflow-hidden p-0 flex flex-col"
            footer={
                <div className="flex items-center justify-between">
                    <div>
                        {currentStep > 0 && (
                            <Button
                                variant="outline"
                                onClick={handlePrevious}
                                icon={<ArrowLeft className="w-4 h-4" />}
                            >
                                {t('common.previous', 'Previous')}
                            </Button>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        {currentStep < steps.length - 1 ? (
                            <Button
                                variant="primary"
                                onClick={handleNext}
                                iconPosition="right"
                                icon={<ArrowRight className="w-4 h-4" />}
                            >
                                {t('common.next', 'Next')}
                            </Button>
                        ) : (
                            <Button
                                variant="primary"
                                onClick={handleSave}
                                loading={isSaving}
                                icon={<Save className="w-4 h-4" />}
                            >
                                {t('common.save', 'Save Program')}
                            </Button>
                        )}
                    </div>
                </div>
            }
        >
            <FormProvider {...form}>
                {/* Step Indicator fixed at top */}
                <div className="shrink-0">
                    <StepIndicator
                        steps={steps}
                        currentStep={currentStep}
                        onStepClick={handleStepClick}
                        compact
                    />
                </div>

                {/* Step content — scrollable */}
                <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
                    {renderStepContent()}
                </div>
            </FormProvider>
        </SlidePanel>
    )
}

export default AddProgramModal
