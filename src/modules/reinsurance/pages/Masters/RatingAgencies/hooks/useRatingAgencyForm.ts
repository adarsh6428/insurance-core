import { ratingAuthorityService } from '@/services/reinsurance'
import type { RatingAuthority } from '@/types/reinsurance'
import { useCallback, useState } from 'react'
import { type AgencyFormData, initialAgencyForm } from '../types'

// Re-export for convenience
export type { AgencyFormData } from '../types'
export { initialAgencyForm } from '../types'

interface UseRatingAgencyFormOptions {
    onSuccess?: () => void
    onDeleteSuccess?: (agency: RatingAuthority) => void
}

/**
 * Hook for managing Rating Agency form state and CRUD operations
 */
export const useRatingAgencyForm = (options?: UseRatingAgencyFormOptions) => {
    const { onSuccess, onDeleteSuccess } = options || {}

    // Modal state
    const [showModal, setShowModal] = useState(false)
    const [editingAgency, setEditingAgency] = useState<RatingAuthority | null>(
        null
    )
    const [formData, setFormData] = useState<AgencyFormData>(initialAgencyForm)
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    // Open modal for add/edit
    const openModal = useCallback((agency?: RatingAuthority) => {
        if (agency) {
            setEditingAgency(agency)
            setFormData({
                authorityCode: agency.authorityCode,
                authorityName: agency.authorityName,
                countryCode: agency.countryCode || '',
                website: agency.website || '',
                isIrdaiRecognized: agency.isIrdaiRecognized ?? false,
                isActive: agency.isActive ?? true,
            })
        } else {
            setEditingAgency(null)
            setFormData(initialAgencyForm)
        }
        setFormErrors({})
        setShowModal(true)
    }, [])

    // Close modal
    const closeModal = useCallback(() => {
        setShowModal(false)
        setEditingAgency(null)
        setFormData(initialAgencyForm)
        setFormErrors({})
    }, [])

    // Update form field
    const updateField = useCallback(
        <K extends keyof AgencyFormData>(
            field: K,
            value: AgencyFormData[K]
        ) => {
            setFormData((prev) => ({ ...prev, [field]: value }))
            setFormErrors((prev) => {
                const next = { ...prev }
                delete next[field]
                return next
            })
        },
        []
    )

    // Validate form
    const validateForm = useCallback((): boolean => {
        const errors: Record<string, string> = {}
        if (!formData.authorityCode.trim()) {
            errors.authorityCode = 'Agency code is required'
        }
        if (!formData.authorityName.trim()) {
            errors.authorityName = 'Agency name is required'
        }
        // Validate website URL if provided
        if (formData.website.trim()) {
            const urlPattern = /^https?:\/\/.+\..+/
            if (!urlPattern.test(formData.website)) {
                errors.website =
                    'Enter a valid URL (e.g., https://www.example.com)'
            }
        }
        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }, [formData])

    // Save agency (create or update)
    const handleSave = useCallback(async () => {
        if (!validateForm()) return

        setIsSaving(true)
        try {
            const agencyData: Omit<RatingAuthority, 'id'> = {
                authorityCode: formData.authorityCode.toUpperCase(),
                authorityName: formData.authorityName,
                authorityShortName: formData.authorityCode.toUpperCase(),
                countryCode: formData.countryCode,
                countryName: '',
                website: formData.website || undefined,
                isIrdaiRecognized: formData.isIrdaiRecognized,
                isActive: formData.isActive,
                // Base entity fields - will be set by backend
                createdAt: new Date().toISOString(),
                createdBy: '',
                updatedAt: new Date().toISOString(),
                updatedBy: '',
            }

            if (editingAgency) {
                await ratingAuthorityService.update(
                    editingAgency.id,
                    agencyData
                )
            } else {
                await ratingAuthorityService.create(agencyData)
            }

            closeModal()
            onSuccess?.()
        } catch (error) {
            console.error('Failed to save agency:', error)
            alert('Failed to save agency. Please try again.')
        } finally {
            setIsSaving(false)
        }
    }, [validateForm, formData, editingAgency, closeModal, onSuccess])

    // Delete agency
    const handleDelete = useCallback(
        async (agency: RatingAuthority) => {
            if (
                confirm(
                    `Are you sure you want to delete agency "${agency.authorityName}"? This will also delete all associated ratings.`
                )
            ) {
                try {
                    await ratingAuthorityService.delete(agency.id)
                    onDeleteSuccess?.(agency)
                    onSuccess?.()
                } catch (error) {
                    console.error('Failed to delete agency:', error)
                    alert('Failed to delete agency. Please try again.')
                }
            }
        },
        [onSuccess, onDeleteSuccess]
    )

    return {
        // Modal state
        showModal,
        editingAgency,
        formData,
        formErrors,
        isSaving,

        // Actions
        openModal,
        closeModal,
        updateField,
        handleSave,
        handleDelete,
    }
}
