/**
 * useDependentManagement Hook
 *
 * Manages dependent list, add/remove operations (mock), and form state
 * for adding new dependents via the endorsement engine.
 */
import { useState, useCallback } from 'react'

import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'
import { useTranslation } from '@/i18n'
import type { IEmployeeDependent } from '../../types/ghiEmployeePortal.types'

// ============================================================================
// Types
// ============================================================================

export interface IDependentFormData {
    name: string
    relationship: string
    dateOfBirth: string
    gender: string
    documentFile: File | null
}

export interface IDependentFormErrors {
    name?: string
    relationship?: string
    dateOfBirth?: string
    gender?: string
}

interface IUseDependentManagementReturn {
    dependents: IEmployeeDependent[]
    isLoading: boolean
    isAddFormOpen: boolean
    formData: IDependentFormData
    formErrors: IDependentFormErrors
    isSubmitting: boolean
    pendingRemoveId: string | null
    openAddForm: () => void
    closeAddForm: () => void
    updateField: (
        field: keyof IDependentFormData,
        value: string | File | null
    ) => void
    handleAddSubmit: () => Promise<void>
    handleRemove: (memberId: string) => void
    confirmRemove: () => Promise<void>
    cancelRemove: () => void
}

// ============================================================================
// Constants
// ============================================================================

const INITIAL_FORM: IDependentFormData = {
    name: '',
    relationship: '',
    dateOfBirth: '',
    gender: '',
    documentFile: null,
}

const MOCK_DEPENDENTS: IEmployeeDependent[] = [
    {
        memberId: 'MBR-100420002',
        name: 'Priya Sharma',
        relationship: 'SPOUSE',
        dateOfBirth: '1990-11-22',
        gender: 'FEMALE',
        sumInsured: 500000,
        coverageStatus: 'ACTIVE',
    },
    {
        memberId: 'MBR-100420003',
        name: 'Arjun Sharma',
        relationship: 'CHILD',
        dateOfBirth: '2015-03-10',
        gender: 'MALE',
        sumInsured: 500000,
        coverageStatus: 'ACTIVE',
    },
    {
        memberId: 'MBR-100420004',
        name: 'Ananya Sharma',
        relationship: 'CHILD',
        dateOfBirth: '2018-09-05',
        gender: 'FEMALE',
        sumInsured: 500000,
        coverageStatus: 'ACTIVE',
    },
    {
        memberId: 'MBR-100420005',
        name: 'Ramesh Sharma',
        relationship: 'PARENT',
        dateOfBirth: '1958-02-14',
        gender: 'MALE',
        sumInsured: 300000,
        coverageStatus: 'PENDING',
    },
]

// ============================================================================
// Hook
// ============================================================================

export function useDependentManagement(): IUseDependentManagementReturn {
    const { t } = useTranslation()
    const [dependents, setDependents] =
        useState<IEmployeeDependent[]>(MOCK_DEPENDENTS)
    const [isLoading] = useState(false)
    const [isAddFormOpen, setIsAddFormOpen] = useState(false)
    const [formData, setFormData] = useState<IDependentFormData>(INITIAL_FORM)
    const [formErrors, setFormErrors] = useState<IDependentFormErrors>({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null)

    const openAddForm = useCallback(() => {
        setFormData(INITIAL_FORM)
        setFormErrors({})
        setIsAddFormOpen(true)
    }, [])

    const closeAddForm = useCallback(() => {
        setIsAddFormOpen(false)
        setFormData(INITIAL_FORM)
        setFormErrors({})
    }, [])

    const updateField = useCallback(
        (field: keyof IDependentFormData, value: string | File | null) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
            setFormErrors((prev) => ({ ...prev, [field]: undefined }))
        },
        []
    )

    const validate = useCallback((): boolean => {
        const errors: IDependentFormErrors = {}
        if (!formData.name.trim())
            errors.name = t(
                'ghi.dependent.error.nameRequired',
                'Name is required'
            )
        if (!formData.relationship)
            errors.relationship = t(
                'ghi.dependent.error.relationshipRequired',
                'Relationship is required'
            )
        if (!formData.dateOfBirth)
            errors.dateOfBirth = t(
                'ghi.dependent.error.dobRequired',
                'Date of birth is required'
            )
        if (!formData.gender)
            errors.gender = t(
                'ghi.dependent.error.genderRequired',
                'Gender is required'
            )
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [formData])

    const handleAddSubmit = useCallback(async () => {
        if (!validate()) return

        setIsSubmitting(true)
        try {
            logger.info(
                'useDependentManagement',
                'Submitting ADDITION endorsement',
                formData
            )

            // Mock API delay (endorsement request)
            await new Promise((resolve) => setTimeout(resolve, 1200))

            const newDependent: IEmployeeDependent = {
                memberId: `MBR-${Date.now().toString().slice(-8)}`,
                name: formData.name,
                relationship: formData.relationship,
                dateOfBirth: formData.dateOfBirth,
                gender: formData.gender,
                sumInsured: 500000,
                coverageStatus: 'PENDING',
            }

            setDependents((prev) => [...prev, newDependent])
            toast.success(
                t(
                    'ghi.dependent.toast.addSuccess',
                    'Dependent addition request submitted for approval.'
                )
            )
            closeAddForm()
        } catch (err) {
            logger.error(
                'useDependentManagement',
                'Failed to add dependent',
                err
            )
            toast.error(
                t(
                    'ghi.dependent.toast.addFailed',
                    'Failed to submit dependent addition request.'
                )
            )
        } finally {
            setIsSubmitting(false)
        }
    }, [formData, validate, closeAddForm])

    const handleRemove = useCallback((memberId: string) => {
        setPendingRemoveId(memberId)
    }, [])

    const confirmRemove = useCallback(async () => {
        if (!pendingRemoveId) return

        setIsSubmitting(true)
        try {
            logger.info(
                'useDependentManagement',
                'Submitting DELETION endorsement',
                { memberId: pendingRemoveId }
            )

            // Mock API delay (endorsement request)
            await new Promise((resolve) => setTimeout(resolve, 1000))

            setDependents((prev) =>
                prev.map((d) =>
                    d.memberId === pendingRemoveId
                        ? { ...d, coverageStatus: 'INACTIVE' as const }
                        : d
                )
            )
            toast.success(
                t(
                    'ghi.dependent.toast.removeSuccess',
                    'Dependent removal request submitted for approval.'
                )
            )
            setPendingRemoveId(null)
        } catch (err) {
            logger.error(
                'useDependentManagement',
                'Failed to remove dependent',
                err
            )
            toast.error(
                t(
                    'ghi.dependent.toast.removeFailed',
                    'Failed to submit removal request.'
                )
            )
        } finally {
            setIsSubmitting(false)
        }
    }, [pendingRemoveId])

    const cancelRemove = useCallback(() => {
        setPendingRemoveId(null)
    }, [])

    return {
        dependents,
        isLoading,
        isAddFormOpen,
        formData,
        formErrors,
        isSubmitting,
        pendingRemoveId,
        openAddForm,
        closeAddForm,
        updateField,
        handleAddSubmit,
        handleRemove,
        confirmRemove,
        cancelRemove,
    }
}
