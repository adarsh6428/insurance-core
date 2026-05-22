/**
 * useClaimFiling Hook
 *
 * Manages the multi-step claim filing workflow: type selection,
 * claim details, document uploads, review and submit.
 */
import { useState, useCallback } from 'react'

import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/i18n'
import type {
    IClaimRequest,
    IClaimDocument,
} from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

export type ClaimFilingStep = 1 | 2 | 3 | 4

interface IClaimFormData {
    claimType: 'CASHLESS' | 'REIMBURSEMENT' | ''
    hospitalName: string
    admissionDate: string
    dischargeDate: string
    diagnosis: string
    estimatedAmount: string
    remarks: string
}

interface IClaimFormErrors {
    claimType?: string
    hospitalName?: string
    admissionDate?: string
    diagnosis?: string
    estimatedAmount?: string
}

interface IUseClaimFilingReturn {
    step: ClaimFilingStep
    formData: IClaimFormData
    documents: IClaimDocument[]
    errors: IClaimFormErrors
    isSubmitting: boolean
    submittedClaimId: string | null
    handleNext: () => boolean
    handleBack: () => void
    updateField: (field: keyof IClaimFormData, value: string) => void
    addDocument: (doc: IClaimDocument) => void
    removeDocument: (index: number) => void
    handleSubmit: () => Promise<void>
}

// ============================================================================
// Constants
// ============================================================================

const INITIAL_FORM_DATA: IClaimFormData = {
    claimType: '',
    hospitalName: '',
    admissionDate: '',
    dischargeDate: '',
    diagnosis: '',
    estimatedAmount: '',
    remarks: '',
}

// ============================================================================
// Hook
// ============================================================================

// TODO: memberId should come from employee profile context
export function useClaimFiling(memberId?: string): IUseClaimFilingReturn {
    const { t } = useTranslation()
    const [step, setStep] = useState<ClaimFilingStep>(1)
    const [formData, setFormData] = useState<IClaimFormData>(INITIAL_FORM_DATA)
    const [documents, setDocuments] = useState<IClaimDocument[]>([])
    const [errors, setErrors] = useState<IClaimFormErrors>({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submittedClaimId, setSubmittedClaimId] = useState<string | null>(
        null
    )

    const updateField = useCallback(
        (field: keyof IClaimFormData, value: string) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
            setErrors((prev) => ({ ...prev, [field]: undefined }))
        },
        []
    )

    const validateStep = useCallback(
        (currentStep: ClaimFilingStep): boolean => {
            const newErrors: IClaimFormErrors = {}

            if (currentStep === 1) {
                if (!formData.claimType) {
                    newErrors.claimType = t(
                        'ghi.claimFiling.error.selectClaimType',
                        'Please select a claim type'
                    )
                }
            }

            if (currentStep === 2) {
                if (!formData.hospitalName.trim()) {
                    newErrors.hospitalName = t(
                        'ghi.claimFiling.error.hospitalRequired',
                        'Hospital name is required'
                    )
                }
                if (!formData.admissionDate) {
                    newErrors.admissionDate = t(
                        'ghi.claimFiling.error.admissionDateRequired',
                        'Admission date is required'
                    )
                }
                if (!formData.diagnosis.trim()) {
                    newErrors.diagnosis = t(
                        'ghi.claimFiling.error.diagnosisRequired',
                        'Diagnosis is required'
                    )
                }
                if (
                    formData.estimatedAmount &&
                    isNaN(Number(formData.estimatedAmount))
                ) {
                    newErrors.estimatedAmount = t(
                        'ghi.claimFiling.error.invalidAmount',
                        'Enter a valid amount'
                    )
                }
            }

            setErrors(newErrors)
            return Object.keys(newErrors).length === 0
        },
        [formData]
    )

    const handleNext = useCallback((): boolean => {
        if (!validateStep(step)) return false
        if (step < 4) {
            setStep((prev) => (prev + 1) as ClaimFilingStep)
        }
        return true
    }, [step, validateStep])

    const handleBack = useCallback(() => {
        if (step > 1) {
            setStep((prev) => (prev - 1) as ClaimFilingStep)
        }
    }, [step])

    const addDocument = useCallback((doc: IClaimDocument) => {
        setDocuments((prev) => [...prev, doc])
    }, [])

    const removeDocument = useCallback((index: number) => {
        setDocuments((prev) => prev.filter((_, i) => i !== index))
    }, [])

    const handleSubmit = useCallback(async () => {
        if (!memberId) {
            toast.error(
                t(
                    'ghi.claimFiling.toast.memberIdRequired',
                    'Member ID is required to file a claim'
                )
            )
            return
        }

        setIsSubmitting(true)
        try {
            const claimRequest: IClaimRequest = {
                claimType: formData.claimType as 'CASHLESS' | 'REIMBURSEMENT',
                memberId,
                hospitalName: formData.hospitalName,
                admissionDate: formData.admissionDate,
                dischargeDate: formData.dischargeDate || undefined,
                diagnosis: formData.diagnosis,
                estimatedAmount: formData.estimatedAmount
                    ? Number(formData.estimatedAmount)
                    : undefined,
                documents,
                remarks: formData.remarks || undefined,
            }

            logger.info('useClaimFiling', 'Submitting claim', claimRequest)

            // Mock API delay (real API not yet available)
            await new Promise((resolve) => setTimeout(resolve, 1500))

            const mockClaimId = `CLM-${Date.now().toString().slice(-8)}`
            setSubmittedClaimId(mockClaimId)
            toast.success(
                t(
                    'ghi.claimFiling.toast.submitSuccess',
                    'Claim {{claimId}} submitted successfully',
                    { claimId: mockClaimId }
                )
            )
        } catch (err) {
            logger.error('useClaimFiling', 'Failed to submit claim', err)
            toast.error(
                t(
                    'ghi.claimFiling.toast.submitFailed',
                    'Failed to submit claim. Please try again.'
                )
            )
        } finally {
            setIsSubmitting(false)
        }
    }, [formData, documents, memberId])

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
