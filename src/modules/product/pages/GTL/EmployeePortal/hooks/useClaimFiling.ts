/**
 * useClaimFiling Hook (GTL)
 *
 * Multi-step death claim filing workflow: claim type selection,
 * details, document upload, review and submit. Mock API.
 */
import { useState, useCallback } from 'react'

import { useTranslation } from '@/i18n'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

// ============================================================================
// Types
// ============================================================================

export type GTLClaimFilingStep = 1 | 2 | 3 | 4

interface IGTLClaimFormData {
    claimType: 'DEATH' | 'ADB' | 'CI' | 'ATPD' | ''
    deceasedName: string
    dateOfDeath: string
    causeOfDeath: 'NATURAL' | 'ACCIDENTAL' | 'SUICIDE' | 'OTHER' | ''
    placeOfDeath: string
    claimAmount: string
    claimantName: string
    claimantRelationship: string
    claimantPhone: string
    remarks: string
}

interface IGTLClaimFormErrors {
    claimType?: string
    deceasedName?: string
    dateOfDeath?: string
    causeOfDeath?: string
    claimantName?: string
    claimantRelationship?: string
    claimantPhone?: string
}

interface IGTLClaimDocument {
    documentType: string
    fileName: string
    uploadedAt: string
}

interface IUseClaimFilingReturn {
    step: GTLClaimFilingStep
    formData: IGTLClaimFormData
    documents: IGTLClaimDocument[]
    errors: IGTLClaimFormErrors
    isSubmitting: boolean
    submittedClaimId: string | null
    handleNext: () => boolean
    handleBack: () => void
    updateField: (field: keyof IGTLClaimFormData, value: string) => void
    addDocument: (doc: IGTLClaimDocument) => void
    removeDocument: (index: number) => void
    handleSubmit: () => Promise<void>
}

// ============================================================================
// Constants
// ============================================================================

const INITIAL_FORM_DATA: IGTLClaimFormData = {
    claimType: '',
    deceasedName: '',
    dateOfDeath: '',
    causeOfDeath: '',
    placeOfDeath: '',
    claimAmount: '',
    claimantName: '',
    claimantRelationship: '',
    claimantPhone: '',
    remarks: '',
}

// ============================================================================
// Hook
// ============================================================================

export function useClaimFiling(memberId?: string): IUseClaimFilingReturn {
    const { t } = useTranslation()
    const [step, setStep] = useState<GTLClaimFilingStep>(1)
    const [formData, setFormData] =
        useState<IGTLClaimFormData>(INITIAL_FORM_DATA)
    const [documents, setDocuments] = useState<IGTLClaimDocument[]>([])
    const [errors, setErrors] = useState<IGTLClaimFormErrors>({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submittedClaimId, setSubmittedClaimId] = useState<string | null>(
        null
    )

    const updateField = useCallback(
        (field: keyof IGTLClaimFormData, value: string) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
            setErrors((prev) => ({ ...prev, [field]: undefined }))
        },
        []
    )

    const validateStep = useCallback(
        (currentStep: GTLClaimFilingStep): boolean => {
            const newErrors: IGTLClaimFormErrors = {}

            if (currentStep === 1) {
                if (!formData.claimType) {
                    newErrors.claimType = t(
                        'gtl.claimFiling.error.selectClaimType',
                        'Please select a claim type'
                    )
                }
            }

            if (currentStep === 2) {
                if (!formData.deceasedName.trim()) {
                    newErrors.deceasedName = t(
                        'gtl.claimFiling.error.deceasedNameRequired',
                        'Deceased name is required'
                    )
                }
                if (!formData.dateOfDeath) {
                    newErrors.dateOfDeath = t(
                        'gtl.claimFiling.error.dateOfDeathRequired',
                        'Date of death is required'
                    )
                }
                if (!formData.causeOfDeath) {
                    newErrors.causeOfDeath = t(
                        'gtl.claimFiling.error.causeRequired',
                        'Cause of death is required'
                    )
                }
                if (!formData.claimantName.trim()) {
                    newErrors.claimantName = t(
                        'gtl.claimFiling.error.claimantRequired',
                        'Claimant name is required'
                    )
                }
                if (!formData.claimantRelationship.trim()) {
                    newErrors.claimantRelationship = t(
                        'gtl.claimFiling.error.relationshipRequired',
                        'Relationship is required'
                    )
                }
                if (!formData.claimantPhone.trim()) {
                    newErrors.claimantPhone = t(
                        'gtl.claimFiling.error.phoneRequired',
                        'Phone number is required'
                    )
                }
            }

            setErrors(newErrors)
            return Object.keys(newErrors).length === 0
        },
        [formData, t]
    )

    const handleNext = useCallback((): boolean => {
        if (!validateStep(step)) return false
        if (step < 4) {
            setStep((prev) => (prev + 1) as GTLClaimFilingStep)
        }
        return true
    }, [step, validateStep])

    const handleBack = useCallback(() => {
        if (step > 1) {
            setStep((prev) => (prev - 1) as GTLClaimFilingStep)
        }
    }, [step])

    const addDocument = useCallback((doc: IGTLClaimDocument) => {
        setDocuments((prev) => [...prev, doc])
    }, [])

    const removeDocument = useCallback((index: number) => {
        setDocuments((prev) => prev.filter((_, i) => i !== index))
    }, [])

    const handleSubmit = useCallback(async () => {
        if (!memberId) {
            toast.error(
                t(
                    'gtl.claimFiling.toast.memberIdRequired',
                    'Member ID is required to file a claim'
                )
            )
            return
        }

        setIsSubmitting(true)
        try {
            logger.info('useClaimFiling [GTL]', 'Submitting death claim', {
                formData: { ...formData, memberId },
            })

            // Mock API delay
            await new Promise((resolve) => setTimeout(resolve, 1500))

            const mockClaimId = `GTL-CLM-${Date.now().toString().slice(-8)}`
            setSubmittedClaimId(mockClaimId)
            toast.success(
                t(
                    'gtl.claimFiling.toast.submitSuccess',
                    'Claim {{claimId}} submitted successfully',
                    { claimId: mockClaimId }
                )
            )
        } catch (err) {
            logger.error('useClaimFiling [GTL]', 'Failed to submit claim', err)
            toast.error(
                t(
                    'gtl.claimFiling.toast.submitFailed',
                    'Failed to submit claim. Please try again.'
                )
            )
        } finally {
            setIsSubmitting(false)
        }
    }, [formData, documents, memberId, t])

    return {
        step,
        formData,
        documents,
        errors,
        isSubmitting,
        submittedClaimId,
        handleNext,
        handleBack,
        updateField,
        addDocument,
        removeDocument,
        handleSubmit,
    }
}

export type { IGTLClaimFormData, IGTLClaimDocument }
