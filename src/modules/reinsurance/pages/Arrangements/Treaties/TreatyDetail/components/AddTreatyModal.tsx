/**
 * AddTreatyModal - 3-step wizard drawer for creating/editing treaties
 * Uses React Hook Form + Zod validation (Phase 4A migration)
 */
import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import type {
    Broker,
    Reinsurer,
    TreatyTypeMaster,
} from '@/types/reinsurance/masters.types'
import { ArrowLeft, ArrowRight, FileText, Save } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import {
    type TreatyTypeFormData,
    type WizardStep,
    WIZARD_STEPS,
    INITIAL_TREATY_TYPE_FORM,
} from '../../types'
import {
    treatyFormSchema,
    TREATY_SETUP_FIELDS,
} from '../../schemas/treaty.schema'
import { StepIndicator } from './StepIndicator'
import {
    ReinsurerParticipationStep,
    ReviewStep,
    TreatySetupStep,
} from './steps'

interface AddTreatyModalProps {
    isOpen: boolean
    treaty?: TreatyTypeMaster | null
    initialFormData: TreatyTypeFormData
    isSaving: boolean
    treatyTypeMasters?: TreatyTypeMaster[]
    reinsurerMasters?: Reinsurer[]
    brokerMasters?: Broker[]
    onClose: () => void
    onSave: (data: TreatyTypeFormData) => void
}

export function AddTreatyModal({
    isOpen,
    treaty,
    initialFormData,
    isSaving,
    treatyTypeMasters = [],
    reinsurerMasters = [],
    brokerMasters = [],
    onClose,
    onSave,
}: AddTreatyModalProps) {
    const { t } = useTranslation()
    const isEditMode = !!treaty

    // ── React Hook Form ────────────────────────────────────────────────
    const form = useForm<TreatyTypeFormData>({
        resolver: zodResolver(treatyFormSchema),
        defaultValues: INITIAL_TREATY_TYPE_FORM,
        mode: 'onSubmit',
    })

    // Wizard state
    const [currentStep, setCurrentStep] = useState(0)
    const [steps, setSteps] = useState<WizardStep[]>(
        WIZARD_STEPS.map((s) => ({ ...s }))
    )

    // Reset wizard & form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            setCurrentStep(0)
            setSteps(WIZARD_STEPS.map((s) => ({ ...s })))
            form.reset(initialFormData)
        }
    }, [isOpen, initialFormData, form])

    // Step-specific validation using RHF trigger()
    const validateStep = useCallback(
        async (stepIndex: number): Promise<boolean> => {
            switch (stepIndex) {
                case 0: {
                    // Treaty Setup — validate setup fields
                    const result = await form.trigger(
                        TREATY_SETUP_FIELDS as unknown as (keyof TreatyTypeFormData)[]
                    )
                    return result
                }
                case 1: {
                    // Reinsurer Participation — custom validation
                    const reinsurers = form.getValues('reinsurers')
                    if (reinsurers.length === 0) {
                        form.setError(
                            'reinsurers' as keyof TreatyTypeFormData,
                            {
                                type: 'manual',
                                message: t(
                                    'reinsurance.validation.atLeastOneReinsurer',
                                    'At least one reinsurer is required'
                                ),
                            }
                        )
                        return false
                    }
                    const hasLeader = reinsurers.some(
                        (r) => r.reinsurerrole === 'LEAD'
                    )
                    if (!hasLeader) {
                        form.setError(
                            'reinsurers' as keyof TreatyTypeFormData,
                            {
                                type: 'manual',
                                message: t(
                                    'reinsurance.validation.leaderRequired',
                                    'At least one reinsurer must have the Leader role'
                                ),
                            }
                        )
                        return false
                    }
                    const totalParticipation = reinsurers.reduce(
                        (sum, r) => sum + (r.participationpercent || 0),
                        0
                    )
                    if (Math.abs(totalParticipation - 100) > 0.01) {
                        form.setError(
                            'reinsurers' as keyof TreatyTypeFormData,
                            {
                                type: 'manual',
                                message: t(
                                    'reinsurance.validation.participationMust100',
                                    `Total participation must equal 100%. Currently: ${totalParticipation.toFixed(2)}%`
                                ),
                            }
                        )
                        return false
                    }
                    form.clearErrors('reinsurers' as keyof TreatyTypeFormData)
                    return true
                }
                case 2:
                    // Review — no validation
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
        setSteps((prev) =>
            prev.map((step, idx) =>
                idx === currentStep
                    ? { ...step, isComplete: true, hasErrors: false }
                    : step
            )
        )
        setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1))
    }, [currentStep, steps.length, validateStep])

    const handlePrevious = useCallback(() => {
        setCurrentStep((prev) => Math.max(prev - 1, 0))
    }, [])

    const handleStepClick = useCallback(
        (stepIndex: number) => {
            if (stepIndex < currentStep || steps[stepIndex].isComplete) {
                setCurrentStep(stepIndex)
            }
        },
        [currentStep, steps]
    )

    // Handle save — validate all steps then submit
    const handleSave = useCallback(async () => {
        // Validate all steps
        for (let i = 0; i < steps.length; i++) {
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

        // All valid — submit form data
        const data = form.getValues()
        onSave(data)
    }, [steps, validateStep, form, onSave])

    const renderStepContent = () => {
        switch (currentStep) {
            case 0:
                return <TreatySetupStep treatyTypeMasters={treatyTypeMasters} />
            case 1:
                return (
                    <ReinsurerParticipationStep
                        reinsurerMasters={reinsurerMasters}
                        brokerMasters={brokerMasters}
                    />
                )
            case 2:
                return <ReviewStep treatyTypeMasters={treatyTypeMasters} />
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
                    ? t('reinsurance.treaty.editTreaty', 'Edit Treaty')
                    : t('reinsurance.treaty.addTreaty', 'Add New Treaty')
            }
            headerIcon={<FileText className="w-5 h-5" />}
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
                                {isEditMode
                                    ? t('common.update', 'Update')
                                    : t('common.save', 'Save Treaty')}
                            </Button>
                        )}
                    </div>
                </div>
            }
        >
            <FormProvider {...form}>
                {/* Step indicator fixed at top (horizontal) */}
                <div className="shrink-0">
                    <StepIndicator
                        steps={steps}
                        currentStep={currentStep}
                        onStepClick={handleStepClick}
                        compact
                        orientation="horizontal"
                    />
                </div>

                {/* Step content — scrollable */}
                <div className="flex-1 overflow-y-auto px-4 py-3">
                    {renderStepContent()}
                </div>
            </FormProvider>
        </SlidePanel>
    )
}
