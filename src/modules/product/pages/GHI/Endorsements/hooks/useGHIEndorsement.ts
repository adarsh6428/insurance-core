/**
 * useGHIEndorsement - Orchestrator hook for GHI endorsement flows
 * Manages data loading, wizard state, actions, and premium calculation
 */
import { useState, useCallback, useMemo } from 'react'

import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/i18n'
import { useAuthStore } from '@/store/authStore'
import {
    getMockEndorsements,
    getMockEndorsementById,
    submitGHIEndorsement,
    calculateEndorsementPremium,
    validateEndorsementMembers,
} from '../../services/ghiEndorsementService'
import { saveEndorsementAction } from '@/services/endorsementService'
import { ENDORSEMENT_ACTION_CODES } from '@/types/endorsement.types'
import type {
    IGHIEndorsementRequest,
    IGHIEndorsementMember,
    IGHIEndorsementPremiumImpact,
    GHIEndorsementType,
    GHIEndorsementStatus,
} from '../../types/ghiEndorsement.types'

// ============================================================================
// Types
// ============================================================================

type WizardStep = 'type' | 'members' | 'preview'

interface IEndorsementFilters {
    status: GHIEndorsementStatus | ''
    type: GHIEndorsementType | ''
}

interface IUseGHIEndorsementReturn {
    /** List of endorsements for the group */
    endorsements: IGHIEndorsementRequest[]
    /** Currently selected endorsement (detail view) */
    selectedEndorsement: IGHIEndorsementRequest | null
    /** Loading state */
    isLoading: boolean
    /** Error state */
    error: string | null
    /** Submitting state */
    isSubmitting: boolean
    /** Filters */
    filters: IEndorsementFilters
    /** Wizard state */
    wizardStep: WizardStep
    /** Selected endorsement type in create flow */
    selectedType: GHIEndorsementType | null
    /** Effective date in create flow */
    effectiveDate: string
    /** Members in create flow */
    members: IGHIEndorsementMember[]
    /** Calculated premium impact */
    premiumImpact: IGHIEndorsementPremiumImpact | null
    /** Validation errors */
    validationErrors: Record<string, string[]>
    /** Filtered endorsements based on current filters */
    filteredEndorsements: IGHIEndorsementRequest[]
    /** Load endorsements for a policy */
    loadEndorsements: (policyId: string) => void
    /** Load a single endorsement by ID */
    loadEndorsementDetail: (endorsementId: string) => void
    /** Set filter values */
    setFilters: (filters: Partial<IEndorsementFilters>) => void
    /** Set wizard step */
    setWizardStep: (step: WizardStep) => void
    /** Select endorsement type */
    selectType: (type: GHIEndorsementType) => void
    /** Set effective date */
    setEffectiveDate: (date: string) => void
    /** Add members */
    addMembers: (newMembers: IGHIEndorsementMember[]) => void
    /** Remove a member by serial number */
    removeMember: (serialNo: string) => void
    /** Submit endorsement */
    handleSubmit: (
        policyId: string,
        quotationgroupid: string,
        quotationid: string
    ) => Promise<boolean>
    /** Approve endorsement (UW action) */
    handleApprove: (endorsementId: string, remarks?: string) => Promise<boolean>
    /** Reject endorsement (UW action) */
    handleReject: (endorsementId: string, reason: string) => Promise<boolean>
    /** Refer back endorsement (UW action) */
    handleReferBack: (
        endorsementId: string,
        remarks: string
    ) => Promise<boolean>
    /** Calculate premium impact */
    handleCalculatePremium: (
        quotationgroupid: string,
        quotationid: string
    ) => Promise<void>
    /** Reset wizard state */
    resetWizard: () => void
}

// ============================================================================
// Hook
// ============================================================================

export function useGHIEndorsement(): IUseGHIEndorsementReturn {
    const { t } = useTranslation()
    const user = useAuthStore((s) => s.user)

    // List state
    const [endorsements, setEndorsements] = useState<IGHIEndorsementRequest[]>(
        []
    )
    const [selectedEndorsement, setSelectedEndorsement] =
        useState<IGHIEndorsementRequest | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [filters, setFiltersState] = useState<IEndorsementFilters>({
        status: '',
        type: '',
    })

    // Wizard state
    const [wizardStep, setWizardStep] = useState<WizardStep>('type')
    const [selectedType, setSelectedType] = useState<GHIEndorsementType | null>(
        null
    )
    const [effectiveDate, setEffectiveDate] = useState('')
    const [members, setMembers] = useState<IGHIEndorsementMember[]>([])
    const [premiumImpact, setPremiumImpact] =
        useState<IGHIEndorsementPremiumImpact | null>(null)
    const [validationErrors, setValidationErrors] = useState<
        Record<string, string[]>
    >({})

    // Derived: filtered endorsements
    const filteredEndorsements = useMemo(() => {
        let result = [...endorsements]
        if (filters.status) {
            result = result.filter((e) => e.status === filters.status)
        }
        if (filters.type) {
            result = result.filter((e) => e.endorsementType === filters.type)
        }
        return result
    }, [endorsements, filters])

    // Load endorsements
    const loadEndorsements = useCallback((policyId: string) => {
        setIsLoading(true)
        setError(null)
        try {
            const data = getMockEndorsements(policyId)
            // If no policy-specific data, return all mocks
            setEndorsements(data.length > 0 ? data : getMockEndorsements())
        } catch (err) {
            logger.error(
                'useGHIEndorsement',
                'Failed to load endorsements',
                err
            )
            toast.error(
                t(
                    'ghi.endorsement.toast.loadFailed',
                    'Failed to load endorsements'
                )
            )
            setError(
                t(
                    'ghi.endorsement.error.loadFailed',
                    'Failed to load endorsements'
                )
            )
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Load single endorsement detail
    const loadEndorsementDetail = useCallback((endorsementId: string) => {
        setIsLoading(true)
        setError(null)
        try {
            const data = getMockEndorsementById(endorsementId)
            setSelectedEndorsement(data || null)
        } catch (err) {
            logger.error(
                'useGHIEndorsement',
                'Failed to load endorsement detail',
                err
            )
            toast.error(
                t(
                    'ghi.endorsement.toast.loadDetailFailed',
                    'Failed to load endorsement details'
                )
            )
            setError(
                t(
                    'ghi.endorsement.error.loadDetailFailed',
                    'Failed to load endorsement details'
                )
            )
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Filter management
    const setFilters = useCallback((partial: Partial<IEndorsementFilters>) => {
        setFiltersState((prev) => ({ ...prev, ...partial }))
    }, [])

    // Type selection
    const selectType = useCallback((type: GHIEndorsementType) => {
        setSelectedType(type)
    }, [])

    // Member management
    const addMembers = useCallback((newMembers: IGHIEndorsementMember[]) => {
        setMembers((prev) => {
            const maxSerial =
                prev.length > 0
                    ? Math.max(...prev.map((m) => parseInt(m.serialNo, 10)))
                    : 0
            const numbered = newMembers.map((m, idx) => ({
                ...m,
                serialNo: m.serialNo || String(maxSerial + idx + 1),
            }))
            return [...prev, ...numbered]
        })
        setValidationErrors({})
    }, [])

    const removeMember = useCallback((serialNo: string) => {
        setMembers((prev) => prev.filter((m) => m.serialNo !== serialNo))
        setValidationErrors((prev) => {
            const next = { ...prev }
            delete next[serialNo]
            return next
        })
    }, [])

    // Calculate premium
    const handleCalculatePremium = useCallback(
        async (quotationgroupid: string, quotationid: string) => {
            if (!selectedType || members.length === 0) return

            setIsLoading(true)
            try {
                const result = await calculateEndorsementPremium({
                    quotationgroupid,
                    quotationid,
                    endorsementType: selectedType,
                    members,
                    effectiveDate,
                })
                setPremiumImpact(result)
            } catch (error) {
                logger.error(
                    'useGHIEndorsement',
                    'Premium calculation failed',
                    error
                )
                toast.error(
                    t(
                        'ghi.endorsement.toast.calculateFailed',
                        'Failed to calculate premium impact'
                    )
                )
            } finally {
                setIsLoading(false)
            }
        },
        [selectedType, members, effectiveDate]
    )

    // Submit endorsement
    const handleSubmit = useCallback(
        async (
            policyId: string,
            quotationgroupid: string,
            quotationid: string
        ): Promise<boolean> => {
            if (!selectedType) {
                toast.error(
                    t(
                        'ghi.endorsement.toast.selectType',
                        'Please select an endorsement type'
                    )
                )
                return false
            }

            // Validate members
            const validation = validateEndorsementMembers(members)
            if (!validation.isValid) {
                setValidationErrors(validation.errors)
                toast.error(
                    t(
                        'ghi.endorsement.toast.validationErrors',
                        'Please fix member validation errors'
                    )
                )
                return false
            }

            setIsSubmitting(true)
            try {
                const result = await submitGHIEndorsement({
                    quotationgroupid,
                    quotationid,
                    policyid: policyId,
                    endorsementType: selectedType,
                    effectiveDate,
                    status: 'SUBMITTED',
                    members,
                    premiumImpact: premiumImpact || undefined,
                })

                if (result.success) {
                    toast.success(
                        t(
                            'ghi.endorsement.toast.submitSuccess',
                            'Endorsement submitted successfully'
                        )
                    )
                    resetWizard()
                    return true
                }

                toast.error(
                    t(
                        'ghi.endorsement.toast.submitFailed',
                        'Failed to submit endorsement'
                    )
                )
                return false
            } catch (error) {
                logger.error('useGHIEndorsement', 'Submit failed', error)
                toast.error(
                    t(
                        'ghi.endorsement.toast.submitFailed',
                        'Failed to submit endorsement'
                    )
                )
                return false
            } finally {
                setIsSubmitting(false)
            }
        },
        [selectedType, effectiveDate, members, premiumImpact]
    )

    // UW Actions
    const handleApprove = useCallback(
        async (endorsementId: string, remarks?: string): Promise<boolean> => {
            if (!user?.id) {
                toast.error(
                    t(
                        'ghi.endorsement.toast.notAuthenticated',
                        'User not authenticated'
                    )
                )
                return false
            }
            setIsSubmitting(true)
            try {
                await saveEndorsementAction({
                    endorsementId,
                    userId: user.id,
                    roleCode: 'UW',
                    actionCode: ENDORSEMENT_ACTION_CODES.APPROVE,
                    remarks,
                })
                toast.success(
                    t(
                        'ghi.endorsement.toast.approveSuccess',
                        'Endorsement approved'
                    )
                )
                return true
            } catch (error) {
                logger.error('useGHIEndorsement', 'Approve failed', error)
                toast.error(
                    t(
                        'ghi.endorsement.toast.approveFailed',
                        'Failed to approve endorsement'
                    )
                )
                return false
            } finally {
                setIsSubmitting(false)
            }
        },
        [user?.id]
    )

    const handleReject = useCallback(
        async (endorsementId: string, reason: string): Promise<boolean> => {
            if (!user?.id) {
                toast.error(
                    t(
                        'ghi.endorsement.toast.notAuthenticated',
                        'User not authenticated'
                    )
                )
                return false
            }
            setIsSubmitting(true)
            try {
                await saveEndorsementAction({
                    endorsementId,
                    userId: user.id,
                    roleCode: 'UW',
                    actionCode: ENDORSEMENT_ACTION_CODES.REJECT,
                    rejectionReason: reason,
                })
                toast.success(
                    t(
                        'ghi.endorsement.toast.rejectSuccess',
                        'Endorsement rejected'
                    )
                )
                return true
            } catch (error) {
                logger.error('useGHIEndorsement', 'Reject failed', error)
                toast.error(
                    t(
                        'ghi.endorsement.toast.rejectFailed',
                        'Failed to reject endorsement'
                    )
                )
                return false
            } finally {
                setIsSubmitting(false)
            }
        },
        [user?.id]
    )

    const handleReferBack = useCallback(
        async (endorsementId: string, remarks: string): Promise<boolean> => {
            if (!user?.id) {
                toast.error(
                    t(
                        'ghi.endorsement.toast.notAuthenticated',
                        'User not authenticated'
                    )
                )
                return false
            }
            setIsSubmitting(true)
            try {
                await saveEndorsementAction({
                    endorsementId,
                    userId: user.id,
                    roleCode: 'UW',
                    actionCode: ENDORSEMENT_ACTION_CODES.SEND_BACK,
                    remarks,
                })
                toast.success(
                    t(
                        'ghi.endorsement.toast.referBackSuccess',
                        'Endorsement referred back'
                    )
                )
                return true
            } catch (error) {
                logger.error('useGHIEndorsement', 'Refer back failed', error)
                toast.error(
                    t(
                        'ghi.endorsement.toast.referBackFailed',
                        'Failed to refer back endorsement'
                    )
                )
                return false
            } finally {
                setIsSubmitting(false)
            }
        },
        [user?.id]
    )

    // Reset wizard
    const resetWizard = useCallback(() => {
        setWizardStep('type')
        setSelectedType(null)
        setEffectiveDate('')
        setMembers([])
        setPremiumImpact(null)
        setValidationErrors({})
    }, [])

    return {
        endorsements,
        selectedEndorsement,
        isLoading,
        error,
        isSubmitting,
        filters,
        wizardStep,
        selectedType,
        effectiveDate,
        members,
        premiumImpact,
        validationErrors,
        filteredEndorsements,
        loadEndorsements,
        loadEndorsementDetail,
        setFilters,
        setWizardStep,
        selectType,
        setEffectiveDate,
        addMembers,
        removeMember,
        handleSubmit,
        handleApprove,
        handleReject,
        handleReferBack,
        handleCalculatePremium,
        resetWizard,
    }
}
