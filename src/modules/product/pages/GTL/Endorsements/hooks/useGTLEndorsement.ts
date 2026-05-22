/**
 * useGTLEndorsement - Orchestrator hook for GTL endorsement flows
 * Manages data loading, wizard state, actions, and premium calculation
 */
import { useState, useCallback, useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { saveEndorsementAction } from '@/services/endorsementService'
import { useAuthStore } from '@/store/authStore'
import { ENDORSEMENT_ACTION_CODES } from '@/types/endorsement.types'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import {
    getMockEndorsements,
    getMockEndorsementById,
    submitGTLEndorsement,
    calculateEndorsementPremium,
    validateEndorsementMembers,
} from '../../services/gtlEndorsementService'
import type {
    IGTLEndorsementRequest,
    IGTLEndorsementMember,
    IGTLEndorsementPremiumImpact,
} from '../../services/gtlEndorsementService'
import { getGTLDemoMode } from '../../store/gtlDemoStore'
import type {
    GTLEndorsementType,
    IGTLEndorsementUploadMember,
} from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

export type GTLEndorsementStatus =
    | 'DRAFT'
    | 'SUBMITTED'
    | 'PENDING_UW'
    | 'APPROVED'
    | 'REJECTED'
    | 'PROCESSED'
    | 'CANCELLED'

type WizardStep = 'type' | 'members' | 'preview'

interface IEndorsementFilters {
    status: GTLEndorsementStatus | ''
    type: GTLEndorsementType | ''
}

interface IUseGTLEndorsementReturn {
    /** List of endorsements for the policy */
    endorsements: IGTLEndorsementRequest[]
    /** Currently selected endorsement (detail view) */
    selectedEndorsement: IGTLEndorsementRequest | null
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
    selectedType: GTLEndorsementType | null
    /** Effective date in create flow */
    effectiveDate: string
    /** Members in create flow */
    members: IGTLEndorsementMember[]
    /** Calculated premium impact */
    premiumImpact: IGTLEndorsementPremiumImpact | null
    /** Validation errors */
    validationErrors: Record<string, string[]>
    /** Filtered endorsements based on current filters */
    filteredEndorsements: IGTLEndorsementRequest[]
    /** Load endorsements for a policy */
    loadEndorsements: (policyId: string) => void
    /** Load a single endorsement by ID */
    loadEndorsementDetail: (endorsementId: string) => void
    /** Set filter values */
    setFilters: (filters: Partial<IEndorsementFilters>) => void
    /** Set wizard step */
    setWizardStep: (step: WizardStep) => void
    /** Select endorsement type */
    selectType: (type: GTLEndorsementType) => void
    /** Set effective date */
    setEffectiveDate: (date: string) => void
    /** Add members */
    addMembers: (newMembers: IGTLEndorsementMember[]) => void
    /** Update a member field */
    updateMember: (serialNo: string, field: string, value: unknown) => void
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
    /** Handle bulk upload of members from parsed Excel */
    handleBulkUpload: (uploadedMembers: IGTLEndorsementUploadMember[]) => void
    /** Reset wizard state */
    resetWizard: () => void
}

// ============================================================================
// Constants
// ============================================================================

export const GTL_ENDORSEMENT_TYPE_LABELS: Record<GTLEndorsementType, string> = {
    MEMBER_ADDITION: 'Member Addition',
    MEMBER_DELETION: 'Member Deletion',
    SALARY_REVISION: 'Salary Revision',
    NOMINATION_CHANGE: 'Nomination Change',
    SCHEME_CHANGE: 'Scheme Change',
    OCCUPATION_RECLASS: 'Occupation Reclass',
}

export const GTL_ENDORSEMENT_STATUS_LABELS: Record<
    GTLEndorsementStatus,
    string
> = {
    DRAFT: 'Draft',
    SUBMITTED: 'Submitted',
    PENDING_UW: 'Pending UW Review',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    PROCESSED: 'Processed',
    CANCELLED: 'Cancelled',
}

export const GTL_ENDORSEMENT_STATUS_COLORS: Record<
    GTLEndorsementStatus,
    { bg: string; text: string; darkBg: string; darkText: string }
> = {
    DRAFT: {
        bg: 'bg-slate-100',
        text: 'text-slate-700',
        darkBg: 'dark:bg-slate-800',
        darkText: 'dark:text-slate-300',
    },
    SUBMITTED: {
        bg: 'bg-blue-100',
        text: 'text-blue-700',
        darkBg: 'dark:bg-blue-900/30',
        darkText: 'dark:text-blue-400',
    },
    PENDING_UW: {
        bg: 'bg-amber-100',
        text: 'text-amber-700',
        darkBg: 'dark:bg-amber-900/30',
        darkText: 'dark:text-amber-400',
    },
    APPROVED: {
        bg: 'bg-emerald-100',
        text: 'text-emerald-700',
        darkBg: 'dark:bg-emerald-900/30',
        darkText: 'dark:text-emerald-400',
    },
    REJECTED: {
        bg: 'bg-rose-100',
        text: 'text-rose-700',
        darkBg: 'dark:bg-rose-900/30',
        darkText: 'dark:text-rose-400',
    },
    PROCESSED: {
        bg: 'bg-green-100',
        text: 'text-green-700',
        darkBg: 'dark:bg-green-900/30',
        darkText: 'dark:text-green-400',
    },
    CANCELLED: {
        bg: 'bg-gray-100',
        text: 'text-gray-700',
        darkBg: 'dark:bg-gray-800',
        darkText: 'dark:text-gray-400',
    },
}

// ============================================================================
// Hook
// ============================================================================

export function useGTLEndorsement(): IUseGTLEndorsementReturn {
    const { t } = useTranslation()
    const user = useAuthStore((s) => s.user)

    // List state
    const [endorsements, setEndorsements] = useState<IGTLEndorsementRequest[]>(
        []
    )
    const [selectedEndorsement, setSelectedEndorsement] =
        useState<IGTLEndorsementRequest | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [filters, setFiltersState] = useState<IEndorsementFilters>({
        status: '',
        type: '',
    })

    // Wizard state
    const [wizardStep, setWizardStep] = useState<WizardStep>('type')
    const [selectedType, setSelectedType] = useState<GTLEndorsementType | null>(
        null
    )
    const [effectiveDate, setEffectiveDate] = useState('')
    const [members, setMembers] = useState<IGTLEndorsementMember[]>([])
    const [premiumImpact, setPremiumImpact] =
        useState<IGTLEndorsementPremiumImpact | null>(null)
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
            setEndorsements(data.length > 0 ? data : getMockEndorsements())
        } catch (err) {
            logger.error(
                'useGTLEndorsement',
                'Failed to load endorsements',
                err
            )
            toast.error(
                t(
                    'gtl.endorsement.toast.loadFailed',
                    'Failed to load endorsements'
                )
            )
            setError(
                t(
                    'gtl.endorsement.error.loadFailed',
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
                'useGTLEndorsement',
                'Failed to load endorsement detail',
                err
            )
            toast.error(
                t(
                    'gtl.endorsement.toast.loadDetailFailed',
                    'Failed to load endorsement details'
                )
            )
            setError(
                t(
                    'gtl.endorsement.error.loadDetailFailed',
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
    const selectType = useCallback((type: GTLEndorsementType) => {
        setSelectedType(type)
    }, [])

    // Member management
    const addMembers = useCallback((newMembers: IGTLEndorsementMember[]) => {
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

    const updateMember = useCallback(
        (serialNo: string, field: string, value: unknown) => {
            setMembers((prev) =>
                prev.map((m) =>
                    m.serialNo === serialNo
                        ? {
                              ...m,
                              memberData: { ...m.memberData, [field]: value },
                          }
                        : m
                )
            )
        },
        []
    )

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
            } catch (calcError) {
                logger.error(
                    'useGTLEndorsement',
                    'Premium calculation failed',
                    calcError
                )
                toast.error(
                    t(
                        'gtl.endorsement.toast.calculateFailed',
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
                        'gtl.endorsement.toast.selectType',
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
                        'gtl.endorsement.toast.validationErrors',
                        'Please fix member validation errors'
                    )
                )
                return false
            }

            setIsSubmitting(true)
            try {
                const result = await submitGTLEndorsement({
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
                            'gtl.endorsement.toast.submitSuccess',
                            'Endorsement submitted successfully'
                        )
                    )
                    resetWizard()
                    return true
                }

                toast.error(
                    t(
                        'gtl.endorsement.toast.submitFailed',
                        'Failed to submit endorsement'
                    )
                )
                return false
            } catch (submitError) {
                logger.error('useGTLEndorsement', 'Submit failed', submitError)
                toast.error(
                    t(
                        'gtl.endorsement.toast.submitFailed',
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
                        'gtl.endorsement.toast.notAuthenticated',
                        'User not authenticated'
                    )
                )
                return false
            }
            if (getGTLDemoMode()) {
                toast.success(
                    t(
                        'gtl.endorsement.toast.approveSuccess',
                        'Endorsement approved'
                    )
                )
                return true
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
                        'gtl.endorsement.toast.approveSuccess',
                        'Endorsement approved'
                    )
                )
                return true
            } catch (approveError) {
                logger.error(
                    'useGTLEndorsement',
                    'Approve failed',
                    approveError
                )
                toast.error(
                    t(
                        'gtl.endorsement.toast.approveFailed',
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
                        'gtl.endorsement.toast.notAuthenticated',
                        'User not authenticated'
                    )
                )
                return false
            }
            if (getGTLDemoMode()) {
                toast.success(
                    t(
                        'gtl.endorsement.toast.rejectSuccess',
                        'Endorsement rejected'
                    )
                )
                return true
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
                        'gtl.endorsement.toast.rejectSuccess',
                        'Endorsement rejected'
                    )
                )
                return true
            } catch (rejectError) {
                logger.error('useGTLEndorsement', 'Reject failed', rejectError)
                toast.error(
                    t(
                        'gtl.endorsement.toast.rejectFailed',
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
                        'gtl.endorsement.toast.notAuthenticated',
                        'User not authenticated'
                    )
                )
                return false
            }
            if (getGTLDemoMode()) {
                toast.success(
                    t(
                        'gtl.endorsement.toast.referBackSuccess',
                        'Endorsement referred back'
                    )
                )
                return true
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
                        'gtl.endorsement.toast.referBackSuccess',
                        'Endorsement referred back'
                    )
                )
                return true
            } catch (referError) {
                logger.error(
                    'useGTLEndorsement',
                    'Refer back failed',
                    referError
                )
                toast.error(
                    t(
                        'gtl.endorsement.toast.referBackFailed',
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

    // Handle bulk upload from EndorsementBulkUpload component
    const handleBulkUpload = useCallback(
        (uploadedMembers: IGTLEndorsementUploadMember[]) => {
            // Convert upload members to endorsement members
            const action =
                selectedType === 'MEMBER_ADDITION'
                    ? ('ADD' as const)
                    : selectedType === 'MEMBER_DELETION'
                      ? ('DELETE' as const)
                      : ('MODIFY' as const)

            setMembers((prev) => {
                const maxSerial =
                    prev.length > 0
                        ? Math.max(...prev.map((m) => parseInt(m.serialNo, 10)))
                        : 0
                const converted: IGTLEndorsementMember[] = uploadedMembers.map(
                    (m, idx) => ({
                        serialNo: String(maxSerial + idx + 1),
                        action,
                        memberData: {
                            insuredName: m.name,
                            age: m.age,
                            gender: m.gender as 'M' | 'F' | undefined,
                            employeeId: m.employeeId,
                            sumAssured: m.newSumAssured || m.sumAssured,
                            salary: m.salary,
                            occupationClass: m.occupationClass,
                            nomineeName: m.nomineeName || '',
                            nomineeRelationship: m.nomineeRelationship || '',
                        },
                    })
                )
                return [...prev, ...converted]
            })
            setValidationErrors({})
            toast.success(
                t(
                    'gtl.endorsement.toast.bulkUploaded',
                    '{{count}} members added from bulk upload',
                    {
                        count: uploadedMembers.length,
                    }
                )
            )
        },
        [selectedType, t]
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
        updateMember,
        removeMember,
        handleSubmit,
        handleApprove,
        handleReject,
        handleReferBack,
        handleCalculatePremium,
        handleBulkUpload,
        resetWizard,
    }
}
