/**
 * Motor Proposal Wizard Hook
 * Step navigation and form state for the Motor Proposal Wizard
 */
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type {
    PaymentDetails,
    ReceiptInfo,
} from '../../../NewBusiness/Shared/components/PaymentStep/types'

// ─── Step Definitions ─────────────────────────────────────────────────────────

export const MOTOR_PROPOSAL_STEPS = {
    PROPOSER_NOMINEE: 'proposer-nominee',
    VEHICLE_FINANCIAL: 'vehicle-financial',
    DOCUMENTS: 'documents',
    REVIEW: 'review',
    PAYMENT: 'payment',
    POLICY_ISSUED: 'policyissued',
} as const

export type MotorProposalStep =
    (typeof MOTOR_PROPOSAL_STEPS)[keyof typeof MOTOR_PROPOSAL_STEPS]

const STEP_ORDER: MotorProposalStep[] = [
    MOTOR_PROPOSAL_STEPS.PROPOSER_NOMINEE,
    MOTOR_PROPOSAL_STEPS.VEHICLE_FINANCIAL,
    MOTOR_PROPOSAL_STEPS.DOCUMENTS,
    MOTOR_PROPOSAL_STEPS.REVIEW,
    MOTOR_PROPOSAL_STEPS.PAYMENT,
    MOTOR_PROPOSAL_STEPS.POLICY_ISSUED,
]

// ─── Form Data ────────────────────────────────────────────────────────────────

export interface IMotorProposalFormData {
    proposalFormData: Record<string, unknown>
    documentsUploaded: Record<string, boolean>
    policyNumber?: string
    policyId?: string
    premiumAmount?: number
    payment?: PaymentDetails
    policyIssuanceStatus?: 'success' | 'failed'
    receiptInfo?: ReceiptInfo
    proposerName?: string
}

const DEFAULT_FORM_DATA: IMotorProposalFormData = {
    proposalFormData: {},
    documentsUploaded: {},
}

// ─── Return Type ──────────────────────────────────────────────────────────────

interface IUseMotorProposalWizardReturn {
    currentStep: MotorProposalStep
    stepIndex: number
    totalSteps: number
    quotationId: string
    proposalId: string
    productId: string
    lob: string
    sublob: string
    formData: IMotorProposalFormData
    updateProposalFormData: (updates: Record<string, unknown>) => void
    updateFormData: (updates: Record<string, unknown>) => void
    markDocumentUploaded: (docId: string, uploaded: boolean) => void
    setPolicyResult: (policyNumber: string, policyId: string) => void
    goToStep: (step: MotorProposalStep) => void
    goNext: () => void
    goPrev: () => void
    isFirstStep: boolean
    isLastStep: boolean
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

const useMotorProposalWizard = (): IUseMotorProposalWizardReturn => {
    const [searchParams, setSearchParams] = useSearchParams()
    const currentStep = (searchParams.get('step') ??
        MOTOR_PROPOSAL_STEPS.PROPOSER_NOMINEE) as MotorProposalStep

    const quotationId = searchParams.get('quotationId') ?? ''
    const proposalId = searchParams.get('proposalId') ?? ''
    const productId = searchParams.get('productId') ?? ''
    const lob = searchParams.get('lob') ?? ''
    const sublob = searchParams.get('sublob') ?? ''
    const totalPremiumParam = searchParams.get('totalPremium')

    const [formData, setFormData] = useState<IMotorProposalFormData>(() => ({
        ...DEFAULT_FORM_DATA,
        premiumAmount: totalPremiumParam
            ? parseFloat(totalPremiumParam)
            : undefined,
    }))

    const stepIndex = useMemo(
        () => STEP_ORDER.indexOf(currentStep),
        [currentStep]
    )

    const goToStep = useCallback(
        (step: MotorProposalStep) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev)
                next.set('step', step)
                return next
            })
        },
        [setSearchParams]
    )

    const goNext = useCallback(() => {
        const nextIndex = stepIndex + 1
        if (nextIndex < STEP_ORDER.length) {
            goToStep(STEP_ORDER[nextIndex])
        }
    }, [stepIndex, goToStep])

    const goPrev = useCallback(() => {
        const prevIndex = stepIndex - 1
        if (prevIndex >= 0) {
            goToStep(STEP_ORDER[prevIndex])
        }
    }, [stepIndex, goToStep])

    const updateProposalFormData = useCallback(
        (updates: Record<string, unknown>) => {
            setFormData((prev) => ({
                ...prev,
                proposalFormData: { ...prev.proposalFormData, ...updates },
            }))
        },
        []
    )

    const updateFormData = useCallback((updates: Record<string, unknown>) => {
        setFormData((prev) => ({ ...prev, ...updates }))
    }, [])

    const markDocumentUploaded = useCallback(
        (docId: string, uploaded: boolean) => {
            setFormData((prev) => {
                if (prev.documentsUploaded[docId] === uploaded) return prev
                return {
                    ...prev,
                    documentsUploaded: {
                        ...prev.documentsUploaded,
                        [docId]: uploaded,
                    },
                }
            })
        },
        []
    )

    const setPolicyResult = useCallback(
        (policyNumber: string, policyId: string) => {
            setFormData((prev) => ({ ...prev, policyNumber, policyId }))
        },
        []
    )

    return {
        currentStep,
        stepIndex,
        totalSteps: STEP_ORDER.length,
        quotationId,
        proposalId,
        productId,
        lob,
        sublob,
        formData,
        updateProposalFormData,
        updateFormData,
        markDocumentUploaded,
        setPolicyResult,
        goToStep,
        goNext,
        goPrev,
        isFirstStep: stepIndex === 0,
        isLastStep: stepIndex === STEP_ORDER.length - 1,
    }
}

export { useMotorProposalWizard }
