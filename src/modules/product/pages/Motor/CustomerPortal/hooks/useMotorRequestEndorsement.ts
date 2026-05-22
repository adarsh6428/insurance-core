import { useCallback, useState } from 'react'

import { toast } from '@/utils/toast'

// ============ TYPES ============

export interface IUseMotorRequestEndorsementReturn {
    wizardStep: number
    selectedType: string | null
    formData: Record<string, string>
    isSubmitting: boolean
    handleSelectType: (type: string) => void
    handleFormChange: (field: string, value: string) => void
    handleNext: () => void
    handleBack: () => void
    handleSubmit: () => void
}

const TOTAL_STEPS = 3

// ============ HOOK ============

export const useMotorRequestEndorsement =
    (): IUseMotorRequestEndorsementReturn => {
        const [wizardStep, setWizardStep] = useState(1)
        const [selectedType, setSelectedType] = useState<string | null>(null)
        const [formData, setFormData] = useState<Record<string, string>>({})
        const [isSubmitting, setIsSubmitting] = useState(false)

        const handleSelectType = useCallback((type: string) => {
            setSelectedType(type)
            setFormData({})
        }, [])

        const handleFormChange = useCallback((field: string, value: string) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
        }, [])

        const handleNext = useCallback(() => {
            if (wizardStep < TOTAL_STEPS) {
                setWizardStep((prev) => prev + 1)
            }
        }, [wizardStep])

        const handleBack = useCallback(() => {
            if (wizardStep > 1) {
                setWizardStep((prev) => prev - 1)
            }
        }, [wizardStep])

        const handleSubmit = useCallback(() => {
            setIsSubmitting(true)
            // Simulate async submission
            setTimeout(() => {
                setIsSubmitting(false)
                setWizardStep(3)
                toast.success(
                    'Endorsement request submitted. Our team will review within 2 business days.'
                )
            }, 1200)
        }, [])

        return {
            wizardStep,
            selectedType,
            formData,
            isSubmitting,
            handleSelectType,
            handleFormChange,
            handleNext,
            handleBack,
            handleSubmit,
        }
    }
